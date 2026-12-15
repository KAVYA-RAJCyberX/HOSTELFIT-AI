package com.hostelfit.controller;

import com.hostelfit.entity.UserProfileEntity;
import com.hostelfit.security.AuthenticatedUserResolver;
import com.hostelfit.service.ProfileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Verified Supabase JWT user identity")
public class AuthController {

    private final AuthenticatedUserResolver userResolver;
    private final ProfileService profileService;

    public AuthController(AuthenticatedUserResolver userResolver, ProfileService profileService) {
        this.userResolver = userResolver;
        this.profileService = profileService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user from verified Supabase JWT")
    public Map<String, Object> me(Authentication authentication) {
        UUID userId = userResolver.requireUserId(authentication);
        String email = userResolver.extractEmail(authentication);
        UserProfileEntity profile = profileService.getOrCreateProfile(userId, email);
        return Map.of(
                "userId", userId,
                "email", profile.getEmail(),
                "fullName", profile.getFullName(),
                "onboardingCompleted", profile.isOnboardingCompleted()
        );
    }
}
