package com.hostelfit.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_preferences")
public class UserPreferencesEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "living_situation", nullable = false)
    private String livingSituation = "hostel";

    @Column(name = "mess_available", nullable = false)
    private boolean messAvailable = true;

    @Column(name = "kitchen_available", nullable = false)
    private boolean kitchenAvailable = false;

    @Column(name = "daily_food_budget_inr", nullable = false)
    private int dailyFoodBudgetInr = 150;

    @Column(name = "fitness_experience", nullable = false)
    private String fitnessExperience = "beginner";

    @Column(name = "gym_available", nullable = false)
    private boolean gymAvailable = false;

    @Column(name = "available_exercise_space", nullable = false)
    private String availableExerciseSpace = "hostel_room";

    @Column(name = "comfortable_activity_duration_min", nullable = false)
    private int comfortableActivityDurationMin = 25;

    @Column(name = "wake_up_time", nullable = false)
    private String wakeUpTime = "07:00";

    @Column(name = "sleep_time", nullable = false)
    private String sleepTime = "23:15";

    @Column(name = "lunch_time", nullable = false)
    private String lunchTime = "13:00";

    @Column(name = "dinner_time", nullable = false)
    private String dinnerTime = "20:00";

    @Column(name = "payload_json", columnDefinition = "text")
    private String payloadJson = "{}";

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getLivingSituation() { return livingSituation; }
    public void setLivingSituation(String livingSituation) { this.livingSituation = livingSituation; }
    public boolean isMessAvailable() { return messAvailable; }
    public void setMessAvailable(boolean messAvailable) { this.messAvailable = messAvailable; }
    public boolean isKitchenAvailable() { return kitchenAvailable; }
    public void setKitchenAvailable(boolean kitchenAvailable) { this.kitchenAvailable = kitchenAvailable; }
    public int getDailyFoodBudgetInr() { return dailyFoodBudgetInr; }
    public void setDailyFoodBudgetInr(int dailyFoodBudgetInr) { this.dailyFoodBudgetInr = dailyFoodBudgetInr; }
    public String getFitnessExperience() { return fitnessExperience; }
    public void setFitnessExperience(String fitnessExperience) { this.fitnessExperience = fitnessExperience; }
    public boolean isGymAvailable() { return gymAvailable; }
    public void setGymAvailable(boolean gymAvailable) { this.gymAvailable = gymAvailable; }
    public String getAvailableExerciseSpace() { return availableExerciseSpace; }
    public void setAvailableExerciseSpace(String availableExerciseSpace) { this.availableExerciseSpace = availableExerciseSpace; }
    public int getComfortableActivityDurationMin() { return comfortableActivityDurationMin; }
    public void setComfortableActivityDurationMin(int comfortableActivityDurationMin) { this.comfortableActivityDurationMin = comfortableActivityDurationMin; }
    public String getWakeUpTime() { return wakeUpTime; }
    public void setWakeUpTime(String wakeUpTime) { this.wakeUpTime = wakeUpTime; }
    public String getSleepTime() { return sleepTime; }
    public void setSleepTime(String sleepTime) { this.sleepTime = sleepTime; }
    public String getLunchTime() { return lunchTime; }
    public void setLunchTime(String lunchTime) { this.lunchTime = lunchTime; }
    public String getDinnerTime() { return dinnerTime; }
    public void setDinnerTime(String dinnerTime) { this.dinnerTime = dinnerTime; }
    public String getPayloadJson() { return payloadJson; }
    public void setPayloadJson(String payloadJson) { this.payloadJson = payloadJson; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
