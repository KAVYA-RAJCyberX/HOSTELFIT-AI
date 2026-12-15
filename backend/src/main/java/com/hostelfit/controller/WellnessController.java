package com.hostelfit.controller;

import com.hostelfit.dto.DomainDtos;
import com.hostelfit.entity.ActivityPlanEntity;
import com.hostelfit.entity.ProgressRecordEntity;
import com.hostelfit.entity.ScheduleEntity;
import com.hostelfit.security.AuthenticatedUserResolver;
import com.hostelfit.service.WellnessPlanningService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Fitness, Schedule & Progress", description = "Movement plans, conflict-free schedules, and habit progress")
public class WellnessController {

    private final AuthenticatedUserResolver userResolver;
    private final WellnessPlanningService wellnessService;

    public WellnessController(AuthenticatedUserResolver userResolver, WellnessPlanningService wellnessService) {
        this.userResolver = userResolver;
        this.wellnessService = wellnessService;
    }

    @GetMapping("/activities")
    @Operation(summary = "Get user's weekly movement plan")
    public List<ActivityPlanEntity> getActivities(Authentication auth) {
        return wellnessService.listActivities(userResolver.requireUserId(auth));
    }

    @PostMapping("/activities/generate")
    @Operation(summary = "Generate weekly movement plan adapted to user space and duration")
    public List<ActivityPlanEntity> generateActivities(Authentication auth) {
        return wellnessService.generateWeeklyActivities(userResolver.requireUserId(auth));
    }

    @GetMapping("/schedule")
    @Operation(summary = "Get user's weekly schedule")
    public List<ScheduleEntity> getSchedule(Authentication auth) {
        return wellnessService.listSchedule(userResolver.requireUserId(auth));
    }

    @PostMapping("/schedule/generate")
    @Operation(summary = "Generate conflict-free weekly schedule")
    public List<ScheduleEntity> generateSchedule(
            Authentication auth,
            @RequestBody(required = false) DomainDtos.ScheduleGenerateRequest req
    ) {
        boolean examMode = req != null && req.examWeekMode();
        return wellnessService.generateConflictFreeSchedule(userResolver.requireUserId(auth), examMode);
    }

    @PutMapping("/schedule")
    @Operation(summary = "Add or update a schedule slot")
    public ScheduleEntity updateSchedule(
            Authentication auth,
            @Valid @RequestBody DomainDtos.ScheduleUpdateRequest req
    ) {
        ScheduleEntity slot = new ScheduleEntity();
        slot.setDayOfWeek(req.dayOfWeek());
        slot.setTitle(req.title());
        slot.setSlotType(req.slotType());
        slot.setStartTime(req.startTime());
        slot.setEndTime(req.endTime());
        slot.setCompleted(req.completed());
        slot.setFixed(req.fixed());
        slot.setNotes(req.notes());
        return wellnessService.saveScheduleSlot(userResolver.requireUserId(auth), slot);
    }

    @GetMapping("/progress")
    @Operation(summary = "Get recent progress records")
    public List<ProgressRecordEntity> getProgress(Authentication auth) {
        return wellnessService.getProgress(userResolver.requireUserId(auth));
    }

    @PostMapping("/habits/log")
    @Operation(summary = "Log daily habit completion, hydration, and energy")
    public ProgressRecordEntity logHabit(
            Authentication auth,
            @Valid @RequestBody DomainDtos.HabitLogRequest req
    ) {
        return wellnessService.logHabit(
                userResolver.requireUserId(auth),
                req.habitKey(),
                req.label(),
                req.category(),
                req.completed(),
                req.waterGlasses(),
                req.energyRating()
        );
    }
}
