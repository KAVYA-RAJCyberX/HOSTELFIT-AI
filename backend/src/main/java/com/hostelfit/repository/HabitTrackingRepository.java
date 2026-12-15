package com.hostelfit.repository;

import com.hostelfit.entity.HabitTrackingEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface HabitTrackingRepository extends JpaRepository<HabitTrackingEntity, UUID> {
    List<HabitTrackingEntity> findByUserIdAndLogDate(UUID userId, LocalDate logDate);
    Optional<HabitTrackingEntity> findByUserIdAndLogDateAndHabitKey(UUID userId, LocalDate logDate, String habitKey);
}
