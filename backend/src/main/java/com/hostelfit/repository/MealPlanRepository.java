package com.hostelfit.repository;

import com.hostelfit.entity.MealPlanEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MealPlanRepository extends JpaRepository<MealPlanEntity, UUID> {
    List<MealPlanEntity> findByUserIdOrderByCreatedAtDesc(UUID userId);
    Optional<MealPlanEntity> findByIdAndUserId(UUID id, UUID userId);
    void deleteByUserId(UUID userId);
}
