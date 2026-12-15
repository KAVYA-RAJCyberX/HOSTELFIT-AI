package com.hostelfit.service;

import com.hostelfit.entity.ActivityPlanEntity;
import com.hostelfit.entity.HabitTrackingEntity;
import com.hostelfit.entity.ProgressRecordEntity;
import com.hostelfit.entity.ScheduleEntity;
import com.hostelfit.entity.UserPreferencesEntity;
import com.hostelfit.repository.ActivityPlanRepository;
import com.hostelfit.repository.HabitTrackingRepository;
import com.hostelfit.repository.ProgressRecordRepository;
import com.hostelfit.repository.ScheduleRepository;
import com.hostelfit.repository.UserPreferencesRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class WellnessPlanningService {

    private final ActivityPlanRepository activityRepo;
    private final ScheduleRepository scheduleRepo;
    private final HabitTrackingRepository habitRepo;
    private final ProgressRecordRepository progressRepo;
    private final UserPreferencesRepository prefsRepo;

    public WellnessPlanningService(
            ActivityPlanRepository activityRepo,
            ScheduleRepository scheduleRepo,
            HabitTrackingRepository habitRepo,
            ProgressRecordRepository progressRepo,
            UserPreferencesRepository prefsRepo
    ) {
        this.activityRepo = activityRepo;
        this.scheduleRepo = scheduleRepo;
        this.habitRepo = habitRepo;
        this.progressRepo = progressRepo;
        this.prefsRepo = prefsRepo;
    }

    public List<ActivityPlanEntity> listActivities(UUID userId) {
        return activityRepo.findByUserId(userId);
    }

    @Transactional
    public List<ActivityPlanEntity> generateWeeklyActivities(UUID userId) {
        UserPreferencesEntity prefs = prefsRepo.findByUserId(userId).orElse(null);
        int duration = prefs != null ? Math.min(45, Math.max(15, prefs.getComfortableActivityDurationMin())) : 25;
        boolean gym = prefs != null && prefs.isGymAvailable();

        activityRepo.deleteByUserId(userId);
        List<String> days = List.of("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday");
        List<ActivityPlanEntity> created = new ArrayList<>();

        for (int i = 0; i < days.size(); i++) {
            String day = days.get(i);
            boolean rest = "Sunday".equals(day) || "Thursday".equals(day);
            ActivityPlanEntity entity = new ActivityPlanEntity();
            entity.setUserId(userId);
            entity.setDayOfWeek(day);
            entity.setRestDay(rest);
            entity.setFocusTitle(rest ? "Active Rest & Mobility" : (gym ? "Balanced Gym & Walk" : "Hostel Room Movement"));
            entity.setTotalMinutes(rest ? 12 : duration);
            entity.setRecommendedSlot("17:25 - 17:50");
            entity.setExercisesJson(rest
                    ? "[{\"name\":\"Hostel Room Morning Mobility Flow\",\"durationMin\":12}]"
                    : "[{\"name\":\"No-Equipment Hostel Strength Circuit\",\"durationMin\":" + duration + "}]");
            created.add(activityRepo.save(entity));
        }
        return created;
    }

    public List<ScheduleEntity> listSchedule(UUID userId) {
        return scheduleRepo.findByUserIdOrderByStartTimeAsc(userId);
    }

    @Transactional
    public List<ScheduleEntity> generateConflictFreeSchedule(UUID userId, boolean examWeekMode) {
        UserPreferencesEntity prefs = prefsRepo.findByUserId(userId).orElse(null);
        String wake = prefs != null ? prefs.getWakeUpTime() : "07:00";
        String lunch = prefs != null ? prefs.getLunchTime() : "13:00";
        String dinner = prefs != null ? prefs.getDinnerTime() : "20:00";
        String sleep = prefs != null ? prefs.getSleepTime() : "23:15";

        scheduleRepo.deleteByUserId(userId);
        List<ScheduleEntity> slots = new ArrayList<>();
        for (String day : List.of("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")) {
            slots.add(buildSlot(userId, day, "Breakfast & Hydration", "meal", wake, "08:00", false));
            if (!"Sunday".equals(day)) {
                slots.add(buildSlot(userId, day, "Morning Lectures", "lecture", "09:00", "12:00", true));
            }
            slots.add(buildSlot(userId, day, "Lunch Break", "meal", lunch, "13:40", false));
            slots.add(buildSlot(userId, day,
                    examWeekMode ? "15-Min Gentle Study Stretch" : "Hostel Movement Window",
                    "exercise", "17:25", examWeekMode ? "17:40" : "17:50", false));
            slots.add(buildSlot(userId, day, "Dinner", "meal", dinner, "20:45", false));
            slots.add(buildSlot(userId, day, "Sleep Wind-Down", "sleep", "22:55", sleep, true));
        }
        return scheduleRepo.saveAll(slots);
    }

    @Transactional
    public ScheduleEntity saveScheduleSlot(UUID userId, ScheduleEntity slot) {
        slot.setUserId(userId);
        return scheduleRepo.save(slot);
    }

    public List<ProgressRecordEntity> getProgress(UUID userId) {
        return progressRepo.findTop14ByUserIdOrderByRecordDateAsc(userId);
    }

    @Transactional
    public ProgressRecordEntity logHabit(
            UUID userId,
            String habitKey,
            String label,
            String category,
            boolean completed,
            Integer waterGlasses,
            Integer energyRating
    ) {
        LocalDate today = LocalDate.now();
        HabitTrackingEntity habit = habitRepo
                .findByUserIdAndLogDateAndHabitKey(userId, today, habitKey)
                .orElseGet(() -> {
                    HabitTrackingEntity h = new HabitTrackingEntity();
                    h.setUserId(userId);
                    h.setLogDate(today);
                    h.setHabitKey(habitKey);
                    return h;
                });
        habit.setLabel(label);
        habit.setCategory(category);
        habit.setCompleted(completed);
        habitRepo.save(habit);

        List<HabitTrackingEntity> todaysHabits = habitRepo.findByUserIdAndLogDate(userId, today);
        int completedCount = (int) todaysHabits.stream().filter(HabitTrackingEntity::isCompleted).count();

        ProgressRecordEntity record = progressRepo
                .findByUserIdAndRecordDate(userId, today)
                .orElseGet(() -> {
                    ProgressRecordEntity r = new ProgressRecordEntity();
                    r.setUserId(userId);
                    r.setRecordDate(today);
                    return r;
                });
        record.setHabitsCompleted(completedCount);
        record.setHabitsTotal(Math.max(1, todaysHabits.size()));
        if (waterGlasses != null) record.setWaterGlasses(Math.max(0, Math.min(12, waterGlasses)));
        if (energyRating != null) record.setEnergyRating(Math.max(1, Math.min(5, energyRating)));
        return progressRepo.save(record);
    }

    private ScheduleEntity buildSlot(
            UUID userId,
            String day,
            String title,
            String type,
            String start,
            String end,
            boolean fixed
    ) {
        ScheduleEntity s = new ScheduleEntity();
        s.setUserId(userId);
        s.setDayOfWeek(day);
        s.setTitle(title);
        s.setSlotType(type);
        s.setStartTime(start);
        s.setEndTime(end);
        s.setFixed(fixed);
        return s;
    }
}
