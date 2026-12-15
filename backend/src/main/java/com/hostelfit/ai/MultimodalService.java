package com.hostelfit.ai;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class MultimodalService {

    public record MessScanResult(
            boolean uncertain,
            String source,
            String note,
            String extractedJson
    ) {}

    private final OpenAiClientService openAiClient;

    public MultimodalService(OpenAiClientService openAiClient) {
        this.openAiClient = openAiClient;
    }

    public MessScanResult scanMessMenu(String imageBase64, String rawText) {
        boolean hasImage = imageBase64 != null && !imageBase64.isBlank();
        boolean hasText = rawText != null && !rawText.isBlank();

        if (!hasImage && !hasText) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide a mess menu image or menu text.");
        }

        if (hasImage && !imageBase64.matches("^data:image/(png|jpeg|jpg|webp);base64,.*")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only PNG, JPEG, or WebP images are supported.");
        }

        if (!openAiClient.isConfigured()) {
            return new MessScanResult(
                    true,
                    hasImage ? "ocr-template" : "text-parser",
                    "Live Vision OCR requires OPENAI_API_KEY. Please review and edit extracted items before saving.",
                    "[]"
            );
        }

        List<Object> userParts = hasImage
                ? List.of(
                        Map.of("type", "text", "text", "Extract the 7-day hostel mess menu into JSON {uncertain:boolean, days:[{day,breakfast,lunch,eveningSnack,dinner}]}. Set uncertain=true if blurry."),
                        Map.of("type", "image_url", "image_url", Map.of("url", imageBase64))
                )
                : List.of(Map.of("type", "text", "text", "Extract the 7-day hostel mess menu into JSON {uncertain:boolean, days:[...]} from:\n" + rawText));

        Optional<String> ai = openAiClient.chatCompletion(
                List.of(
                        Map.of("role", "system", "content", "You are a structured hostel mess menu OCR parser. Return valid JSON only."),
                        Map.of("role", "user", "content", userParts)
                ),
                1400,
                0.2
        );

        if (ai.isEmpty()) {
            return new MessScanResult(
                    true,
                    "fallback",
                    "OCR provider unavailable. Review and edit items manually before saving.",
                    "[]"
            );
        }

        return new MessScanResult(
                ai.get().contains("\"uncertain\":true") || ai.get().contains("\"uncertain\": true"),
                "openai-vision",
                "Extracted via OpenAI Vision. Review and confirm items before saving.",
                ai.get()
        );
    }
}
