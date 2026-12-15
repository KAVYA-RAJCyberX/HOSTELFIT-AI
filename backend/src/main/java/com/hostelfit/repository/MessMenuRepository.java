package com.hostelfit.repository;

import com.hostelfit.entity.MessMenuEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MessMenuRepository extends JpaRepository<MessMenuEntity, UUID> {
    List<MessMenuEntity> findByUserIdOrderByUpdatedAtDesc(UUID userId);
    Optional<MessMenuEntity> findByIdAndUserId(UUID id, UUID userId);
}
