package com.hostelfit.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "activity_plans")
public class ActivityPlanEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "day_of_week", nullable = false)
    private String dayOfWeek;

    @Column(name = "is_rest_day", nullable = false)
    private boolean restDay = false;

    @Column(name = "focus_title", nullable = false)
    private String focusTitle;

    @Column(name = "exercises_json", columnDefinition = "text", nullable = false)
    private String exercisesJson = "[]";

    @Column(name = "total_minutes", nullable = false)
    private int totalMinutes = 0;

    @Column(name = "recommended_slot")
    private String recommendedSlot;

    @Column(nullable = false)
    private boolean completed = false;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getDayOfWeek() { return dayOfWeek; }
    public void setDayOfWeek(String dayOfWeek) { this.dayOfWeek = dayOfWeek; }
    public boolean isRestDay() { return restDay; }
    public void setRestDay(boolean restDay) { this.restDay = restDay; }
    public String getFocusTitle() { return focusTitle; }
    public void setFocusTitle(String focusTitle) { this.focusTitle = focusTitle; }
    public String getExercisesJson() { return exercisesJson; }
    public void setExercisesJson(String exercisesJson) { this.exercisesJson = exercisesJson; }
    public int getTotalMinutes() { return totalMinutes; }
    public void setTotalMinutes(int totalMinutes) { this.totalMinutes = totalMinutes; }
    public String getRecommendedSlot() { return recommendedSlot; }
    public void setRecommendedSlot(String recommendedSlot) { this.recommendedSlot = recommendedSlot; }
    public boolean isCompleted() { return completed; }
    public void setCompleted(boolean completed) { this.completed = completed; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
