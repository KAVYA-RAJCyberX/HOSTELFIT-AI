package com.hostelfit.controller;

import com.hostelfit.ai.AssistantService;
import com.hostelfit.ai.MultimodalService;
import com.hostelfit.dto.DomainDtos;
import com.hostelfit.entity.ChatConversationEntity;
import com.hostelfit.entity.ChatMessageEntity;
import com.hostelfit.rag.RagService;
import com.hostelfit.security.AuthenticatedUserResolver;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/ai")
@Tag(name = "AI & RAG", description = "General-purpose conversational AI, pgvector RAG, and multimodal mess scanner")
public class AiController {

    private final AuthenticatedUserResolver userResolver;
    private final AssistantService assistantService;
    private final MultimodalService multimodalService;
    private final RagService ragService;

    public AiController(
            AuthenticatedUserResolver userResolver,
            AssistantService assistantService,
            MultimodalService multimodalService,
            RagService ragService
    ) {
        this.userResolver = userResolver;
        this.assistantService = assistantService;
        this.multimodalService = multimodalService;
        this.ragService = ragService;
    }

    @PostMapping("/chat")
    @Operation(summary = "Send a message to the general-purpose HostelFit AI assistant")
    public AssistantService.ChatResponse chat(
            Authentication auth,
            @Valid @RequestBody DomainDtos.AiChatRequest req
    ) {
        return assistantService.chat(userResolver.requireUserId(auth), req.conversationId(), req.message());
    }

    @GetMapping("/conversations")
    @Operation(summary = "List user's AI conversations")
    public List<ChatConversationEntity> listConversations(Authentication auth) {
        return assistantService.listConversations(userResolver.requireUserId(auth));
    }

    @GetMapping("/conversations/{id}")
    @Operation(summary = "Get messages for a specific conversation owned by the user")
    public List<ChatMessageEntity> getConversation(Authentication auth, @PathVariable UUID id) {
        return assistantService.getConversationMessages(userResolver.requireUserId(auth), id);
    }

    @DeleteMapping("/conversations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a conversation owned by the user")
    public void deleteConversation(Authentication auth, @PathVariable UUID id) {
        assistantService.deleteConversation(userResolver.requireUserId(auth), id);
    }

    @PostMapping("/mess-scan")
    @Operation(summary = "Extract structured weekly mess menu from image or pasted text")
    public MultimodalService.MessScanResult scanMess(
            Authentication auth,
            @Valid @RequestBody DomainDtos.MessScanRequest req
    ) {
        userResolver.requireUserId(auth);
        return multimodalService.scanMessMenu(req.imageBase64(), req.rawText());
    }

    @PostMapping("/rag/ingest")
    @Operation(summary = "Ingest a shared knowledge document into pgvector")
    public Map<String, Object> ingestKnowledge(
            Authentication auth,
            @Valid @RequestBody DomainDtos.RagIngestRequest req
    ) {
        userResolver.requireUserId(auth);
        int chunks = ragService.ingestDocument(req.title(), req.category(), req.sourceLabel(), req.content());
        return Map.of("chunksStored", chunks, "title", req.title());
    }
}
