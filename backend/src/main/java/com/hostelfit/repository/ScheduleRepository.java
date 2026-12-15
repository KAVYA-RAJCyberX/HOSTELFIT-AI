package com.hostelfit.repository;

import com.hostelfit.entity.ScheduleEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ScheduleRepository extends JpaRepository<ScheduleEntity, UUID> {
    List<ScheduleEntity> findByUserIdOrderByStartTimeAsc(UUID userId);
    void deleteByUserId(UUID userId);
}
