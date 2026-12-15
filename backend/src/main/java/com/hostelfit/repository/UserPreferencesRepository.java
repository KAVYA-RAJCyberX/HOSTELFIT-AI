package com.hostelfit.repository;

import com.hostelfit.entity.UserPreferencesEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface UserPreferencesRepository extends JpaRepository<UserPreferencesEntity, UUID> {
    Optional<UserPreferencesEntity> findByUserId(UUID userId);
}
