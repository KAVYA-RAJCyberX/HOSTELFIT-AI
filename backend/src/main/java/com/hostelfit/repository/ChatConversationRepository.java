package com.hostelfit.repository;

import com.hostelfit.entity.ChatConversationEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChatConversationRepository extends JpaRepository<ChatConversationEntity, UUID> {
    List<ChatConversationEntity> findByUserIdOrderByUpdatedAtDesc(UUID userId);
    Optional<ChatConversationEntity> findByIdAndUserId(UUID id, UUID userId);
}
