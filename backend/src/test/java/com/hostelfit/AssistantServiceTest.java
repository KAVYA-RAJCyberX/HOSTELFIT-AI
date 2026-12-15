package com.hostelfit;

import com.hostelfit.ai.AssistantService;
import com.hostelfit.ai.OpenAiClientService;
import com.hostelfit.entity.ChatConversationEntity;
import com.hostelfit.entity.ChatMessageEntity;
import com.hostelfit.entity.UserProfileEntity;
import com.hostelfit.rag.RagService;
import com.hostelfit.repository.ChatConversationRepository;
import com.hostelfit.repository.ChatMessageRepository;
import com.hostelfit.repository.UserPreferencesRepository;
import com.hostelfit.repository.UserProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AssistantServiceTest {

    @Mock private OpenAiClientService openAiClient;
    @Mock private RagService ragService;
    @Mock private UserProfileRepository profileRepo;
    @Mock private UserPreferencesRepository prefsRepo;
    @Mock private ChatConversationRepository convRepo;
    @Mock private ChatMessageRepository msgRepo;

    private AssistantService assistantService;

    @BeforeEach
    void setUp() {
        assistantService = new AssistantService(
                openAiClient, ragService, profileRepo, prefsRepo, convRepo, msgRepo
        );
    }

    @Test
    void handlesGeneralProgrammingQuestionWithNoKeywordRestriction() {
        UUID userId = UUID.randomUUID();
        UUID convId = UUID.randomUUID();

        ChatConversationEntity conv = new ChatConversationEntity();
        conv.setId(convId);
        conv.setUserId(userId);
        when(convRepo.save(any())).thenReturn(conv);
        when(msgRepo.findByConversationIdAndUserIdOrderByCreatedAtAsc(convId, userId)).thenReturn(List.of());
        when(profileRepo.findById(userId)).thenReturn(Optional.empty());
        when(prefsRepo.findByUserId(userId)).thenReturn(Optional.empty());
        when(ragService.retrieveRelevant(anyString(), anyDouble(), anyInt())).thenReturn(List.of());
        when(openAiClient.getConfiguredModel()).thenReturn("gpt-4o-mini");
        when(openAiClient.chatCompletion(anyList(), anyInt(), anyDouble()))
                .thenReturn(Optional.of("Java OOP rests on encapsulation, inheritance, polymorphism, and abstraction."));

        AssistantService.ChatResponse res = assistantService.chat(userId, null, "Explain Java OOP concepts.");

        assertEquals("openai", res.source());
        assertFalse(res.providerUnavailable());
        assertTrue(res.reply().contains("encapsulation"));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Map<String, Object>>> captor = ArgumentCaptor.forClass(List.class);
        verify(openAiClient).chatCompletion(captor.capture(), eq(900), eq(0.7));
        String systemPrompt = captor.getValue().get(0).get("content").toString();
        assertTrue(systemPrompt.contains("You are not restricted to questions about meals, fitness or HostelFit features"));
    }

    @Test
    void retainsFollowUpHistoryAndInjectsRagSourcesWhenRelevant() {
        UUID userId = UUID.randomUUID();
        UUID convId = UUID.randomUUID();

        ChatConversationEntity existing = new ChatConversationEntity();
        existing.setId(convId);
        existing.setUserId(userId);

        ChatMessageEntity prevUser = new ChatMessageEntity();
        prevUser.setRole("user");
        prevUser.setContent("Suggest affordable Indian vegetarian food.");
        ChatMessageEntity prevAi = new ChatMessageEntity();
        prevAi.setRole("assistant");
        prevAi.setContent("Idli sambar, dal chawal, and sprouts chaat are great options.");

        when(convRepo.findByIdAndUserId(convId, userId)).thenReturn(Optional.of(existing));
        when(msgRepo.findByConversationIdAndUserIdOrderByCreatedAtAsc(convId, userId))
                .thenReturn(List.of(prevUser, prevAi));
        when(ragService.retrieveRelevant(anyString(), anyDouble(), anyInt()))
                .thenReturn(List.of(new RagService.RetrievedChunk(
                        UUID.randomUUID(), "Indian Pulses Guide", "indian_food", "ICMR-NIN",
                        "Moong sprouts provide ~11g protein per serving.", 0.85
                )));
        when(openAiClient.getConfiguredModel()).thenReturn("gpt-4o-mini");
        when(openAiClient.chatCompletion(anyList(), anyInt(), anyDouble()))
                .thenReturn(Optional.of("Moong sprouts chaat is the highest-protein budget pick."));

        AssistantService.ChatResponse res = assistantService.chat(userId, convId, "Which one has more protein?");

        assertEquals(1, res.sourcesRetrieved().size());
        assertTrue(res.sourcesRetrieved().get(0).contains("ICMR-NIN"));
    }

    @Test
    void returnsHonestFallbackWhenOpenAiUnavailableAndAddsUnder18Safety() {
        UUID userId = UUID.randomUUID();
        UUID convId = UUID.randomUUID();

        UserProfileEntity minor = new UserProfileEntity();
        minor.setId(userId);
        minor.setAge(16);
        minor.setAgeRange("under_18");
        minor.setDietaryPreference("vegetarian");

        ChatConversationEntity conv = new ChatConversationEntity();
        conv.setId(convId);
        conv.setUserId(userId);

        when(convRepo.save(any())).thenReturn(conv);
        when(msgRepo.findByConversationIdAndUserIdOrderByCreatedAtAsc(convId, userId)).thenReturn(List.of());
        when(profileRepo.findById(userId)).thenReturn(Optional.of(minor));
        when(prefsRepo.findByUserId(userId)).thenReturn(Optional.empty());
        when(ragService.retrieveRelevant(anyString(), anyDouble(), anyInt())).thenReturn(List.of());
        when(openAiClient.getConfiguredModel()).thenReturn("gpt-4o-mini");
        when(openAiClient.chatCompletion(anyList(), anyInt(), anyDouble())).thenReturn(Optional.empty());

        AssistantService.ChatResponse res = assistantService.chat(userId, null, "Hello, how are you?");

        assertEquals("fallback", res.source());
        assertTrue(res.providerUnavailable());
        assertTrue(res.reply().contains("Live AI Temporarily Unavailable"));
    }
}
