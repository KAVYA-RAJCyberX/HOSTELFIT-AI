package com.hostelfit.controller;

import com.hostelfit.dto.DomainDtos;
import com.hostelfit.entity.MealPlanEntity;
import com.hostelfit.security.AuthenticatedUserResolver;
import com.hostelfit.service.MealPlannerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/meals")
@Tag(name = "Meal Planner", description = "Personalized daily & weekly hostel meal planning")
public class MealController {

    private final AuthenticatedUserResolver userResolver;
    private final MealPlannerService mealPlannerService;

    public MealController(AuthenticatedUserResolver userResolver, MealPlannerService mealPlannerService) {
        this.userResolver = userResolver;
        this.mealPlannerService = mealPlannerService;
    }

    @GetMapping
    @Operation(summary = "Get saved meal plans for the authenticated user")
    public List<MealPlanEntity> list(Authentication auth) {
        return mealPlannerService.listPlans(userResolver.requireUserId(auth));
    }

    @PostMapping("/generate")
    @Operation(summary = "Generate a meal plan for a given weekday")
    public MealPlanEntity generate(
            Authentication auth,
            @Valid @RequestBody DomainDtos.MealGenerateRequest req
    ) {
        return mealPlannerService.generatePlan(userResolver.requireUserId(auth), req.dayOfWeek());
    }

    @PostMapping("/{id}/replace")
    @Operation(summary = "Replace a meal category in an existing meal plan")
    public MealPlanEntity replace(
            Authentication auth,
            @PathVariable UUID id,
            @Valid @RequestBody DomainDtos.MealReplaceRequest req
    ) {
        return mealPlannerService.replaceMeal(userResolver.requireUserId(auth), id, req.category(), req.reason());
    }
}
