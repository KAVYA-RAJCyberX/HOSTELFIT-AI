package com.hostelfit.repository;

import com.hostelfit.entity.ActivityPlanEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ActivityPlanRepository extends JpaRepository<ActivityPlanEntity, UUID> {
    List<ActivityPlanEntity> findByUserId(UUID userId);
    void deleteByUserId(UUID userId);
}
