package com.hostelfit.repository;

import com.hostelfit.entity.ProgressRecordEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProgressRecordRepository extends JpaRepository<ProgressRecordEntity, UUID> {
    List<ProgressRecordEntity> findTop14ByUserIdOrderByRecordDateAsc(UUID userId);
    Optional<ProgressRecordEntity> findByUserIdAndRecordDate(UUID userId, LocalDate recordDate);
}
