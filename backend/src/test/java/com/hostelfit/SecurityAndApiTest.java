package com.hostelfit;

import com.hostelfit.security.RateLimitFilter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityAndApiTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private RateLimitFilter rateLimitFilter;

    @BeforeEach
    void resetRateLimits() {
        rateLimitFilter.clearForTests();
    }

    @Test
    void unauthenticatedRequestsAreRejectedWith401() throws Exception {
        mockMvc.perform(get("/api/v1/profile"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/ai/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Hello\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void healthEndpointIsPubliclyAccessible() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void authenticatedUserCanAccessOwnProfileAndPreventIdorBetweenUsers() throws Exception {
        String userA = UUID.randomUUID().toString();
        String userB = UUID.randomUUID().toString();

        // User A creates a mess menu
        String menuResponse = mockMvc.perform(post("/api/v1/mess-menu")
                        .with(jwt().jwt(j -> j.subject(userA).claim("email", "a@uni.edu")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Block A\",\"source\":\"manual\",\"active\":true,\"menuDaysJson\":\"[]\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        String menuId = menuResponse.replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");

        // User B cannot delete User A's mess menu (IDOR protection)
        mockMvc.perform(delete("/api/v1/mess-menu/" + menuId)
                        .with(jwt().jwt(j -> j.subject(userB).claim("email", "b@uni.edu"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void emptyAiChatMessageReturns400AndExceedingRateLimitReturns429() throws Exception {
        String userId = UUID.randomUUID().toString();

        mockMvc.perform(post("/api/v1/ai/chat")
                        .with(jwt().jwt(j -> j.subject(userId)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"   \"}"))
                .andExpect(status().isBadRequest());

        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/v1/ai/chat")
                            .with(jwt().jwt(j -> j.subject(userId)))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"message\":\"Hello " + i + "\"}"))
                    .andExpect(status().isOk());
        }

        mockMvc.perform(post("/api/v1/ai/chat")
                        .with(jwt().jwt(j -> j.subject(userId)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Over limit\"}"))
                .andExpect(status().isTooManyRequests());
    }
}
