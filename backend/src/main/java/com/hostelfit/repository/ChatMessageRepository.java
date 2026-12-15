package com.hostelfit.repository;

import com.hostelfit.entity.ChatMessageEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, UUID> {
    List<ChatMessageEntity> findByConversationIdAndUserIdOrderByCreatedAtAsc(UUID conversationId, UUID userId);
    void deleteByConversationIdAndUserId(UUID conversationId, UUID userId);
}
