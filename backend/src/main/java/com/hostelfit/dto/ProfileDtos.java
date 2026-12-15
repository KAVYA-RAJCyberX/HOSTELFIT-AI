package com.hostelfit.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public class ProfileDtos {

    public record ProfileUpdateRequest(
            @NotBlank @Size(max = 120) String fullName,
            @Min(10) @Max(100) Integer age,
            @NotBlank String ageRange,
            Double heightCm,
            Double weightKg,
            @NotBlank String dietaryPreference,
            List<String> allergies,
            @Size(max = 400) String healthConsiderations,
            boolean onboardingCompleted
    ) {}

    public record PreferencesUpdateRequest(
            @NotBlank String livingSituation,
            boolean messAvailable,
            boolean kitchenAvailable,
            @Min(0) @Max(5000) int dailyFoodBudgetInr,
            @NotBlank String fitnessExperience,
            boolean gymAvailable,
            @NotBlank String availableExerciseSpace,
            @Min(5) @Max(180) int comfortableActivityDurationMin,
            @NotBlank String wakeUpTime,
            @NotBlank String sleepTime,
            @NotBlank String lunchTime,
            @NotBlank String dinnerTime,
            String payloadJson
    ) {}
}
