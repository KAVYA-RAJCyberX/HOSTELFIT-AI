package com.hostelfit.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "meal_plans")
public class MealPlanEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "plan_date", nullable = false)
    private LocalDate planDate = LocalDate.now();

    @Column(name = "day_of_week", nullable = false)
    private String dayOfWeek;

    @Column(name = "meals_json", columnDefinition = "text", nullable = false)
    private String mealsJson = "[]";

    @Column(name = "total_estimated_cost_inr", nullable = false)
    private int totalEstimatedCostInr = 0;

    @Column(name = "age_safe_note")
    private String ageSafeNote;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public LocalDate getPlanDate() { return planDate; }
    public void setPlanDate(LocalDate planDate) { this.planDate = planDate; }
    public String getDayOfWeek() { return dayOfWeek; }
    public void setDayOfWeek(String dayOfWeek) { this.dayOfWeek = dayOfWeek; }
    public String getMealsJson() { return mealsJson; }
    public void setMealsJson(String mealsJson) { this.mealsJson = mealsJson; }
    public int getTotalEstimatedCostInr() { return totalEstimatedCostInr; }
    public void setTotalEstimatedCostInr(int totalEstimatedCostInr) { this.totalEstimatedCostInr = totalEstimatedCostInr; }
    public String getAgeSafeNote() { return ageSafeNote; }
    public void setAgeSafeNote(String ageSafeNote) { this.ageSafeNote = ageSafeNote; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
