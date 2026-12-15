package com.hostelfit.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;

@Component
@ConfigurationProperties(prefix = "hostelfit")
public class AppProperties {

    private final Cors cors = new Cors();
    private final OpenAi openai = new OpenAi();
    private final RateLimit rateLimit = new RateLimit();

    public Cors getCors() { return cors; }
    public OpenAi getOpenai() { return openai; }
    public RateLimit getRateLimit() { return rateLimit; }

    public static class Cors {
        private String allowedOrigins = "http://localhost:3000";
        public String getAllowedOrigins() { return allowedOrigins; }
        public void setAllowedOrigins(String allowedOrigins) { this.allowedOrigins = allowedOrigins; }
        public List<String> getOriginList() {
            return Arrays.stream(allowedOrigins.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList();
        }
    }

    public static class OpenAi {
        private String apiKey = "";
        private String model = "gpt-4o-mini";
        private String embeddingModel = "text-embedding-3-small";
        private String baseUrl = "https://api.openai.com/v1";

        public String getApiKey() { return apiKey; }
        public void setApiKey(String apiKey) { this.apiKey = apiKey; }
        public String getModel() { return model; }
        public void setModel(String model) { this.model = model; }
        public String getEmbeddingModel() { return embeddingModel; }
        public void setEmbeddingModel(String embeddingModel) { this.embeddingModel = embeddingModel; }
        public String getBaseUrl() { return baseUrl; }
        public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }

        public boolean isConfigured() {
            return apiKey != null && !apiKey.isBlank() && !apiKey.contains("your-openai-api-key");
        }
    }

    public static class RateLimit {
        private int aiRequestsPerMinute = 25;
        public int getAiRequestsPerMinute() { return aiRequestsPerMinute; }
        public void setAiRequestsPerMinute(int aiRequestsPerMinute) {
            this.aiRequestsPerMinute = aiRequestsPerMinute;
        }
    }
}
