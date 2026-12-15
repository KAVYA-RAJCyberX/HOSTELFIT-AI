package com.hostelfit.ai;

import com.hostelfit.entity.ChatConversationEntity;
import com.hostelfit.entity.ChatMessageEntity;
import com.hostelfit.entity.UserPreferencesEntity;
import com.hostelfit.entity.UserProfileEntity;
import com.hostelfit.rag.RagService;
import com.hostelfit.repository.ChatConversationRepository;
import com.hostelfit.repository.ChatMessageRepository;
import com.hostelfit.repository.UserPreferencesRepository;
import com.hostelfit.repository.UserProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@Service
public class AssistantService {

    public record ChatResponse(
            UUID conversationId,
            String reply,
            String model,
            String source,
            boolean providerUnavailable,
            List<String> sourcesRetrieved
    ) {}

    private final OpenAiClientService openAiClient;
    private final RagService ragService;
    private final UserProfileRepository profileRepo;
    private final UserPreferencesRepository prefsRepo;
    private final ChatConversationRepository convRepo;
    private final ChatMessageRepository msgRepo;

    public AssistantService(
            OpenAiClientService openAiClient,
            RagService ragService,
            UserProfileRepository profileRepo,
            UserPreferencesRepository prefsRepo,
            ChatConversationRepository convRepo,
            ChatMessageRepository msgRepo
    ) {
        this.openAiClient = openAiClient;
        this.ragService = ragService;
        this.profileRepo = profileRepo;
        this.prefsRepo = prefsRepo;
        this.convRepo = convRepo;
        this.msgRepo = msgRepo;
    }

    @Transactional
    public ChatResponse chat(UUID userId, UUID conversationId, String rawMessage) {
        if (rawMessage == null || rawMessage.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Message cannot be empty");
        }
        String sanitized = rawMessage.replaceAll("[\\p{Cntrl}&&[^\n\t]]", "").trim();
        if (sanitized.length() > 4000) {
            sanitized = sanitized.substring(0, 4000);
        }

        ChatConversationEntity conv = resolveOrCreateConversation(userId, conversationId, sanitized);
        List<ChatMessageEntity> history = msgRepo
                .findByConversationIdAndUserIdOrderByCreatedAtAsc(conv.getId(), userId);

        UserProfileEntity profile = profileRepo.findById(userId).orElse(null);
        UserPreferencesEntity prefs = prefsRepo.findByUserId(userId).orElse(null);

        // Optional RAG retrieval (only included if high-similarity chunks exist)
        List<RagService.RetrievedChunk> ragChunks = ragService.retrieveRelevant(sanitized, 0.62, 3);
        List<String> sourceLabels = ragChunks.stream()
                .map(c -> c.title() + " (" + c.sourceLabel() + ")")
                .distinct()
                .toList();

        String systemPrompt = buildSystemPrompt(profile, prefs, ragChunks);

        List<Map<String, Object>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", systemPrompt));

        int startIdx = Math.max(0, history.size() - 12);
        for (int i = startIdx; i < history.size(); i++) {
            ChatMessageEntity h = history.get(i);
            messages.add(Map.of("role", h.getRole(), "content", h.getContent()));
        }
        messages.add(Map.of("role", "user", "content", sanitized));

        // Persist user message
        ChatMessageEntity userMsg = new ChatMessageEntity();
        userMsg.setConversationId(conv.getId());
        userMsg.setUserId(userId);
        userMsg.setRole("user");
        userMsg.setContent(sanitized);
        msgRepo.save(userMsg);

        Optional<String> aiReply = openAiClient.chatCompletion(messages, 900, 0.7);
        String finalReply;
        String source;
        boolean unavailable;

        if (aiReply.isPresent()) {
            finalReply = aiReply.get();
            source = "openai";
            unavailable = false;
        } else {
            finalReply = buildHonestFallback(profile, prefs);
            source = "fallback";
            unavailable = true;
        }

        ChatMessageEntity assistantMsg = new ChatMessageEntity();
        assistantMsg.setConversationId(conv.getId());
        assistantMsg.setUserId(userId);
        assistantMsg.setRole("assistant");
        assistantMsg.setContent(finalReply);
        assistantMsg.setSource(source);
        msgRepo.save(assistantMsg);

        conv.setUpdatedAt(Instant.now());
        convRepo.save(conv);

        return new ChatResponse(
                conv.getId(),
                finalReply,
                openAiClient.getConfiguredModel(),
                source,
                unavailable,
                sourceLabels
        );
    }

    public List<ChatConversationEntity> listConversations(UUID userId) {
        return convRepo.findByUserIdOrderByUpdatedAtDesc(userId);
    }

    public List<ChatMessageEntity> getConversationMessages(UUID userId, UUID conversationId) {
        convRepo.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation not found"));
        return msgRepo.findByConversationIdAndUserIdOrderByCreatedAtAsc(conversationId, userId);
    }

    @Transactional
    public void deleteConversation(UUID userId, UUID conversationId) {
        ChatConversationEntity conv = convRepo.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation not found"));
        msgRepo.deleteByConversationIdAndUserId(conversationId, userId);
        convRepo.delete(conv);
    }

    private ChatConversationEntity resolveOrCreateConversation(UUID userId, UUID convId, String firstMessage) {
        if (convId != null) {
            return convRepo.findByIdAndUserId(convId, userId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation not found"));
        }
        ChatConversationEntity created = new ChatConversationEntity();
        created.setUserId(userId);
        String title = firstMessage.length() > 45 ? firstMessage.substring(0, 45) + "..." : firstMessage;
        created.setTitle(title);
        return convRepo.save(created);
    }

    public String buildSystemPrompt(
            UserProfileEntity profile,
            UserPreferencesEntity prefs,
            List<RagService.RetrievedChunk> ragChunks
    ) {
        boolean isMinor = profile != null &&
                ("under_18".equals(profile.getAgeRange()) ||
                 (profile.getAge() != null && profile.getAge() < 18));

        StringBuilder sb = new StringBuilder();
        sb.append("""
                You are HostelFit AI, a helpful general-purpose conversational assistant with additional knowledge of hostel student life, food, daily routines and general wellness.
                You are not restricted to questions about meals, fitness or HostelFit features.
                Understand the user's actual intent and answer questions clearly, accurately and helpfully.
                Use application context only when relevant.
                If the user asks a programming question, answer the programming question. If the user asks about careers, answer about careers. If the user asks about food, use relevant food and preference context.
                Do not force unrelated questions into wellness topics.
                Safety boundaries:
                - Do not diagnose medical conditions or prescribe medication.
                - Do not recommend restrictive diets, calorie-deficit targets, meal skipping, or aggressive exercise goals.
                """);
        if (isMinor) {
            sb.append("- IMPORTANT: User is under 18. Keep all food and activity suggestions strictly age-appropriate.\n");
        }
        if (profile != null) {
            sb.append("\nOptional User Context (use ONLY if relevant):\n")
              .append("- Diet: ").append(profile.getDietaryPreference()).append("\n");
            if (profile.getAllergiesCsv() != null && !profile.getAllergiesCsv().isBlank()) {
                sb.append("- Allergies: ").append(profile.getAllergiesCsv()).append("\n");
            }
        }
        if (prefs != null) {
            sb.append("- Living: ").append(prefs.getLivingSituation())
              .append(", Mess available: ").append(prefs.isMessAvailable())
              .append(", Daily extra budget: ₹").append(prefs.getDailyFoodBudgetInr())
              .append(", Sleep: ").append(prefs.getSleepTime())
              .append(", Wake: ").append(prefs.getWakeUpTime()).append("\n");
        }
        if (ragChunks != null && !ragChunks.isEmpty()) {
            sb.append("\nRetrieved Knowledge Context (cite source_label if used):\n");
            for (RagService.RetrievedChunk chunk : ragChunks) {
                sb.append("- [").append(chunk.title()).append(" | ").append(chunk.sourceLabel()).append("]: ")
                  .append(chunk.content()).append("\n");
            }
        }
        return sb.toString();
    }

    private String buildHonestFallback(UserProfileEntity profile, UserPreferencesEntity prefs) {
        StringBuilder sb = new StringBuilder();
        sb.append("> **Live AI Temporarily Unavailable** — OpenAI is not configured or unreachable right now. This is a local deterministic fallback, not an AI-generated reply.\n\n");
        if (profile != null || prefs != null) {
            sb.append("### Saved HostelFit Summary\n");
            if (profile != null) {
                sb.append("- Diet: ").append(profile.getDietaryPreference()).append("\n");
            }
            if (prefs != null) {
                sb.append("- Extra food budget: ₹").append(prefs.getDailyFoodBudgetInr()).append("/day\n");
                sb.append("- Routine window: Wake ").append(prefs.getWakeUpTime())
                  .append(", Sleep ").append(prefs.getSleepTime()).append("\n");
            }
        }
        sb.append("\nConfigure `OPENAI_API_KEY` on the Spring Boot backend and click **Retry** for full conversational responses.");
        return sb.toString();
    }
}
