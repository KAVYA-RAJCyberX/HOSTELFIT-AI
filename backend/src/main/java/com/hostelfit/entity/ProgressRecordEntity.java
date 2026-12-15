package com.hostelfit.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "progress_records")
public class ProgressRecordEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "record_date", nullable = false)
    private LocalDate recordDate = LocalDate.now();

    @Column(name = "activity_minutes", nullable = false)
    private int activityMinutes = 0;

    @Column(name = "meals_consistent_count", nullable = false)
    private int mealsConsistentCount = 0;

    @Column(name = "water_glasses", nullable = false)
    private int waterGlasses = 0;

    @Column(name = "sleep_hours", nullable = false)
    private double sleepHours = 7.0;

    @Column(name = "energy_rating", nullable = false)
    private int energyRating = 3;

    @Column(name = "habits_completed", nullable = false)
    private int habitsCompleted = 0;

    @Column(name = "habits_total", nullable = false)
    private int habitsTotal = 6;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public LocalDate getRecordDate() { return recordDate; }
    public void setRecordDate(LocalDate recordDate) { this.recordDate = recordDate; }
    public int getActivityMinutes() { return activityMinutes; }
    public void setActivityMinutes(int activityMinutes) { this.activityMinutes = activityMinutes; }
    public int getMealsConsistentCount() { return mealsConsistentCount; }
    public void setMealsConsistentCount(int mealsConsistentCount) { this.mealsConsistentCount = mealsConsistentCount; }
    public int getWaterGlasses() { return waterGlasses; }
    public void setWaterGlasses(int waterGlasses) { this.waterGlasses = waterGlasses; }
    public double getSleepHours() { return sleepHours; }
    public void setSleepHours(double sleepHours) { this.sleepHours = sleepHours; }
    public int getEnergyRating() { return energyRating; }
    public void setEnergyRating(int energyRating) { this.energyRating = energyRating; }
    public int getHabitsCompleted() { return habitsCompleted; }
    public void setHabitsCompleted(int habitsCompleted) { this.habitsCompleted = habitsCompleted; }
    public int getHabitsTotal() { return habitsTotal; }
    public void setHabitsTotal(int habitsTotal) { this.habitsTotal = habitsTotal; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
