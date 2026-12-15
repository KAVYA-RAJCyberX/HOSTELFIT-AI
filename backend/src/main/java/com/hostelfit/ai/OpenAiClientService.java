package com.hostelfit.ai;

import com.hostelfit.config.AppProperties;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class OpenAiClientService {

    private final AppProperties appProperties;
    private final RestClient restClient;

    public OpenAiClientService(AppProperties appProperties) {
        this.appProperties = appProperties;
        this.restClient = RestClient.builder()
                .baseUrl(appProperties.getOpenai().getBaseUrl())
                .build();
    }

    public boolean isConfigured() {
        return appProperties.getOpenai().isConfigured();
    }

    public String getConfiguredModel() {
        return appProperties.getOpenai().getModel();
    }

    public Optional<String> chatCompletion(List<Map<String, Object>> messages, int maxTokens, double temperature) {
        if (!isConfigured()) {
            return Optional.empty();
        }
        try {
            Map<String, Object> body = Map.of(
                    "model", appProperties.getOpenai().getModel(),
                    "messages", messages,
                    "max_tokens", maxTokens,
                    "temperature", temperature
            );

            @SuppressWarnings("unchecked")
            Map<String, Object> response = restClient.post()
                    .uri("/chat/completions")
                    .header("Authorization", "Bearer " + appProperties.getOpenai().getApiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            if (response == null) return Optional.empty();
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> choices = (List<Map<String, Object>>) response.get("choices");
            if (choices == null || choices.isEmpty()) return Optional.empty();
            @SuppressWarnings("unchecked")
            Map<String, Object> msg = (Map<String, Object>) choices.get(0).get("message");
            if (msg == null || msg.get("content") == null) return Optional.empty();
            String content = msg.get("content").toString().trim();
            return content.isEmpty() ? Optional.empty() : Optional.of(content);
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    @SuppressWarnings("unchecked")
    public Optional<List<Double>> createEmbedding(String input) {
        if (!isConfigured() || input == null || input.isBlank()) {
            return Optional.empty();
        }
        try {
            Map<String, Object> body = Map.of(
                    "model", appProperties.getOpenai().getEmbeddingModel(),
                    "input", input
            );
            Map<String, Object> response = restClient.post()
                    .uri("/embeddings")
                    .header("Authorization", "Bearer " + appProperties.getOpenai().getApiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(Map.class);
            if (response == null) return Optional.empty();
            List<Map<String, Object>> data = (List<Map<String, Object>>) response.get("data");
            if (data == null || data.isEmpty()) return Optional.empty();
            List<Number> raw = (List<Number>) data.get(0).get("embedding");
            if (raw == null) return Optional.empty();
            return Optional.of(raw.stream().map(Number::doubleValue).toList());
        } catch (Exception ex) {
            return Optional.empty();
        }
    }
}
