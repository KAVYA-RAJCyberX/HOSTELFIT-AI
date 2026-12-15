package com.hostelfit.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public class DomainDtos {

    public record MessMenuRequest(
            @NotBlank @Size(max = 160) String name,
            @NotBlank String source,
            boolean active,
            @NotBlank String menuDaysJson
    ) {}

    public record MealGenerateRequest(
            @NotBlank String dayOfWeek
    ) {}

    public record MealReplaceRequest(
            @NotBlank String category,
            @Size(max = 300) String reason
    ) {}

    public record ScheduleGenerateRequest(
            boolean examWeekMode
    ) {}

    public record ScheduleUpdateRequest(
            @NotBlank String dayOfWeek,
            @NotBlank @Size(max = 160) String title,
            @NotBlank String slotType,
            @NotBlank String startTime,
            @NotBlank String endTime,
            boolean completed,
            boolean fixed,
            String notes
    ) {}

    public record HabitLogRequest(
            @NotBlank String habitKey,
            @NotBlank String label,
            @NotBlank String category,
            boolean completed,
            Integer waterGlasses,
            Integer energyRating
    ) {}

    public record AiChatRequest(
            UUID conversationId,
            @NotBlank @Size(max = 4000) String message
    ) {}

    public record MessScanRequest(
            @Size(max = 5_000_000) String imageBase64,
            @Size(max = 15_000) String rawText
    ) {}

    public record RagIngestRequest(
            @NotBlank @Size(max = 160) String title,
            @NotBlank String category,
            @NotBlank String sourceLabel,
            @NotBlank @Size(max = 20_000) String content
    ) {}
}
