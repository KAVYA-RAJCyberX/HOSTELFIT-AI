package com.hostelfit.service;

import com.hostelfit.ai.OpenAiClientService;
import com.hostelfit.entity.MealPlanEntity;
import com.hostelfit.entity.UserPreferencesEntity;
import com.hostelfit.entity.UserProfileEntity;
import com.hostelfit.repository.MealPlanRepository;
import com.hostelfit.repository.UserPreferencesRepository;
import com.hostelfit.repository.UserProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class MealPlannerService {

    private final MealPlanRepository mealPlanRepo;
    private final UserProfileRepository profileRepo;
    private final UserPreferencesRepository prefsRepo;
    private final OpenAiClientService openAiClient;

    public MealPlannerService(
            MealPlanRepository mealPlanRepo,
            UserProfileRepository profileRepo,
            UserPreferencesRepository prefsRepo,
            OpenAiClientService openAiClient
    ) {
        this.mealPlanRepo = mealPlanRepo;
        this.profileRepo = profileRepo;
        this.prefsRepo = prefsRepo;
        this.openAiClient = openAiClient;
    }

    public List<MealPlanEntity> listPlans(UUID userId) {
        return mealPlanRepo.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional
    public MealPlanEntity generatePlan(UUID userId, String dayOfWeek) {
        UserProfileEntity profile = profileRepo.findById(userId).orElse(null);
        UserPreferencesEntity prefs = prefsRepo.findByUserId(userId).orElse(null);

        boolean isMinor = profile != null &&
                ("under_18".equals(profile.getAgeRange()) ||
                 (profile.getAge() != null && profile.getAge() < 18));

        String diet = profile != null ? profile.getDietaryPreference() : "vegetarian";
        int budget = prefs != null ? prefs.getDailyFoodBudgetInr() : 150;

        String defaultMealsJson = """
                [
                  {"category":"breakfast","title":"Vegetable Poha + Fruit","source":"mess","estimatedCostInr":0},
                  {"category":"mid_morning_snack","title":"Banana + Buttermilk","source":"hostel_quick","estimatedCostInr":25},
                  {"category":"lunch","title":"Dal, Rice, Roti & Cucumber Salad","source":"mess","estimatedCostInr":0},
                  {"category":"evening_snack","title":"Moong Sprouts Chaat","source":"outside","estimatedCostInr":35},
                  {"category":"dinner","title":"Mixed Veg, Dal & 2 Rotis","source":"mess","estimatedCostInr":0}
                ]
                """;

        String mealsJson = defaultMealsJson;
        if (openAiClient.isConfigured()) {
            Optional<String> ai = openAiClient.chatCompletion(
                    List.of(
                            Map.of("role", "system", "content",
                                    "Return ONLY a JSON array of 5 student meals (breakfast, mid_morning_snack, lunch, evening_snack, dinner) with fields category, title, source, estimatedCostInr. Respect diet=" + diet + ", budget=" + budget + ". Never suggest meal skipping or calorie deficits."),
                            Map.of("role", "user", "content", "Generate 5 balanced meals for " + dayOfWeek)
                    ),
                    650,
                    0.5
            );
            if (ai.isPresent() && ai.get().trim().startsWith("[")) {
                mealsJson = ai.get().trim();
            }
        }

        MealPlanEntity plan = new MealPlanEntity();
        plan.setUserId(userId);
        plan.setPlanDate(LocalDate.now());
        plan.setDayOfWeek(dayOfWeek);
        plan.setMealsJson(mealsJson);
        plan.setTotalEstimatedCostInr(Math.min(budget, 60));
        if (isMinor) {
            plan.setAgeSafeNote("Age-appropriate balanced nutrition plan—no calorie restriction.");
        }
        return mealPlanRepo.save(plan);
    }

    @Transactional
    public MealPlanEntity replaceMeal(UUID userId, UUID planId, String category, String reason) {
        MealPlanEntity plan = mealPlanRepo.findByIdAndUserId(planId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Meal plan not found"));
        // Persist replacement metadata cleanly
        if (reason != null && !reason.isBlank()) {
            plan.setAgeSafeNote("Updated " + category + ": " + reason);
        }
        return mealPlanRepo.save(plan);
    }
}
