package com.hostelfit.controller;

import com.hostelfit.dto.ProfileDtos;
import com.hostelfit.entity.UserPreferencesEntity;
import com.hostelfit.entity.UserProfileEntity;
import com.hostelfit.security.AuthenticatedUserResolver;
import com.hostelfit.service.ProfileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Profile & Preferences", description = "User profile and onboarding preferences")
public class ProfileController {

    private final AuthenticatedUserResolver userResolver;
    private final ProfileService profileService;

    public ProfileController(AuthenticatedUserResolver userResolver, ProfileService profileService) {
        this.userResolver = userResolver;
        this.profileService = profileService;
    }

    @GetMapping("/profile")
    @Operation(summary = "Get authenticated user's profile")
    public UserProfileEntity getProfile(Authentication auth) {
        UUID userId = userResolver.requireUserId(auth);
        return profileService.getOrCreateProfile(userId, userResolver.extractEmail(auth));
    }

    @PutMapping("/profile")
    @Operation(summary = "Update authenticated user's profile")
    public UserProfileEntity updateProfile(
            Authentication auth,
            @Valid @RequestBody ProfileDtos.ProfileUpdateRequest req
    ) {
        UUID userId = userResolver.requireUserId(auth);
        return profileService.updateProfile(userId, userResolver.extractEmail(auth), req);
    }

    @GetMapping("/preferences")
    @Operation(summary = "Get authenticated user's preferences")
    public UserPreferencesEntity getPreferences(Authentication auth) {
        UUID userId = userResolver.requireUserId(auth);
        return profileService.getOrCreatePreferences(userId);
    }

    @PutMapping("/preferences")
    @Operation(summary = "Update authenticated user's preferences")
    public UserPreferencesEntity updatePreferences(
            Authentication auth,
            @Valid @RequestBody ProfileDtos.PreferencesUpdateRequest req
    ) {
        UUID userId = userResolver.requireUserId(auth);
        return profileService.updatePreferences(userId, req);
    }
}
