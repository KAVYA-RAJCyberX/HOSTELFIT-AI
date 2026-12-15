package com.hostelfit.service;

import com.hostelfit.dto.ProfileDtos;
import com.hostelfit.entity.UserPreferencesEntity;
import com.hostelfit.entity.UserProfileEntity;
import com.hostelfit.repository.UserPreferencesRepository;
import com.hostelfit.repository.UserProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class ProfileService {

    private final UserProfileRepository profileRepo;
    private final UserPreferencesRepository prefsRepo;

    public ProfileService(UserProfileRepository profileRepo, UserPreferencesRepository prefsRepo) {
        this.profileRepo = profileRepo;
        this.prefsRepo = prefsRepo;
    }

    public UserProfileEntity getOrCreateProfile(UUID userId, String email) {
        return profileRepo.findById(userId).orElseGet(() -> {
            UserProfileEntity p = new UserProfileEntity();
            p.setId(userId);
            p.setEmail(email != null ? email : userId + "@hostelfit.local");
            p.setFullName("Student");
            return profileRepo.save(p);
        });
    }

    @Transactional
    public UserProfileEntity updateProfile(UUID userId, String email, ProfileDtos.ProfileUpdateRequest req) {
        UserProfileEntity p = getOrCreateProfile(userId, email);
        p.setFullName(req.fullName().trim());
        p.setAge(req.age());
        p.setAgeRange(req.ageRange());
        p.setHeightCm(req.heightCm());
        p.setWeightKg(req.weightKg());
        p.setDietaryPreference(req.dietaryPreference());
        p.setAllergiesCsv(req.allergies() != null ? String.join(",", req.allergies()) : "");
        p.setHealthConsiderations(req.healthConsiderations());
        p.setOnboardingCompleted(req.onboardingCompleted());
        p.setUpdatedAt(Instant.now());
        return profileRepo.save(p);
    }

    public UserPreferencesEntity getOrCreatePreferences(UUID userId) {
        return prefsRepo.findByUserId(userId).orElseGet(() -> {
            UserPreferencesEntity prefs = new UserPreferencesEntity();
            prefs.setUserId(userId);
            return prefsRepo.save(prefs);
        });
    }

    @Transactional
    public UserPreferencesEntity updatePreferences(UUID userId, ProfileDtos.PreferencesUpdateRequest req) {
        UserPreferencesEntity prefs = getOrCreatePreferences(userId);
        prefs.setLivingSituation(req.livingSituation());
        prefs.setMessAvailable(req.messAvailable());
        prefs.setKitchenAvailable(req.kitchenAvailable());
        prefs.setDailyFoodBudgetInr(req.dailyFoodBudgetInr());
        prefs.setFitnessExperience(req.fitnessExperience());
        prefs.setGymAvailable(req.gymAvailable());
        prefs.setAvailableExerciseSpace(req.availableExerciseSpace());
        prefs.setComfortableActivityDurationMin(req.comfortableActivityDurationMin());
        prefs.setWakeUpTime(req.wakeUpTime());
        prefs.setSleepTime(req.sleepTime());
        prefs.setLunchTime(req.lunchTime());
        prefs.setDinnerTime(req.dinnerTime());
        if (req.payloadJson() != null) {
            prefs.setPayloadJson(req.payloadJson());
        }
        prefs.setUpdatedAt(Instant.now());
        return prefsRepo.save(prefs);
    }
}
