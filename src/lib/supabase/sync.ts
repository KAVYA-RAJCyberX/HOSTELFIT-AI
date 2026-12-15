import {
  ActivityPlanDay,
  ChatConversation,
  DailyMealPlan,
  HabitCheckItem,
  MessMenu,
  NotificationItem,
  ProgressRecord,
  ScheduleItem,
  UserPreferences,
  UserProfile,
  Weekday,
} from "@/types";
import { createClient } from "./client";

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface SupabaseUserBundle {
  user?: Partial<UserProfile>;
  preferences?: Partial<UserPreferences>;
  messMenu?: MessMenu;
  schedule?: ScheduleItem[];
  weeklyMealPlans?: DailyMealPlan[];
  weeklyActivityPlan?: ActivityPlanDay[];
  habits?: HabitCheckItem[];
  progressRecords?: ProgressRecord[];
  notifications?: NotificationItem[];
}

export async function loadUserBundleFromSupabase(
  userId: string
): Promise<SupabaseUserBundle | null> {
  const supabase = createClient();
  if (!supabase) return null;

  try {
    const [
      userRes,
      prefsRes,
      messRes,
      schedRes,
      mealsRes,
      actRes,
      habitsRes,
      progRes,
      notifRes,
    ] = await Promise.all([
      supabase.from("users").select("*").eq("id", userId).maybeSingle(),
      supabase
        .from("user_preferences")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("mess_menus")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase.from("schedules").select("*").eq("user_id", userId),
      supabase
        .from("meal_plans")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(7),
      supabase.from("activity_plans").select("*").eq("user_id", userId),
      supabase
        .from("habit_tracking")
        .select("*")
        .eq("user_id", userId)
        .eq("log_date", todayDateStr()),
      supabase
        .from("progress_records")
        .select("*")
        .eq("user_id", userId)
        .order("record_date", { ascending: true })
        .limit(7),
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(15),
    ]);

    const bundle: SupabaseUserBundle = {};

    if (userRes.data) {
      const u = userRes.data;
      bundle.user = {
        id: u.id,
        email: u.email,
        fullName: u.full_name || "",
        age: u.age ?? undefined,
        ageRange: u.age_range,
        heightCm: u.height_cm ?? undefined,
        weightKg: u.weight_kg ?? undefined,
        dietaryPreference: u.dietary_preference,
        allergies: u.allergies || [],
        healthConsiderations: u.health_considerations ?? undefined,
        onboardingCompleted: Boolean(u.onboarding_completed),
        createdAt: u.created_at,
      };
    }

    if (prefsRes.data) {
      const p = prefsRes.data;
      bundle.preferences = {
        userId: p.user_id,
        livingSituation: p.living_situation,
        messAvailable: p.mess_available,
        kitchenAvailable: p.kitchen_available,
        foodDeliveryFrequency: p.food_delivery_frequency,
        dailyFoodBudgetInr: p.daily_food_budget_inr,
        budgetTier: p.budget_tier,
        availableFoodOptions: p.available_food_options || [],
        preferredCuisine: p.preferred_cuisine || [],
        fitnessExperience: p.fitness_experience,
        gymAvailable: p.gym_available,
        homeWorkoutPreference: p.home_workout_preference,
        walkingPreference: p.walking_preference,
        availableExerciseSpace: p.available_exercise_space,
        comfortableActivityDurationMin: p.comfortable_activity_duration_min,
        physicalLimitations: p.physical_limitations ?? undefined,
        wakeUpTime: p.wake_up_time,
        sleepTime: p.sleep_time,
        lunchTime: p.lunch_time,
        dinnerTime: p.dinner_time,
        lectureBlocks: p.lecture_blocks || [],
        practicalBlocks: p.practical_blocks || [],
        studyBlocks: p.study_blocks || [],
        freeTimeNotes: p.free_time_notes ?? undefined,
        weeklyHolidays: p.weekly_holidays || ["Sunday"],
        preferredReminders: p.preferred_reminders,
        preferredMeals: p.preferred_meals || [],
        exercisePreferences: p.exercise_preferences || [],
        weeklyPlanningDay: p.weekly_planning_day,
      };
    }

    if (messRes.data && Array.isArray(messRes.data.menu_days)) {
      bundle.messMenu = {
        id: messRes.data.id,
        name: messRes.data.name,
        updatedAt: messRes.data.updated_at,
        source: messRes.data.source,
        days: messRes.data.menu_days,
      };
    }

    if (schedRes.data && schedRes.data.length > 0) {
      bundle.schedule = schedRes.data.map((s) => ({
        id: s.id,
        day: s.day_of_week as Weekday,
        title: s.title,
        type: s.slot_type,
        startTime: s.start_time,
        endTime: s.end_time,
        completed: Boolean(s.completed),
        isFixed: Boolean(s.is_fixed),
        notes: s.notes ?? undefined,
      }));
    }

    if (mealsRes.data && mealsRes.data.length > 0) {
      bundle.weeklyMealPlans = mealsRes.data.map((m) => ({
        day: m.day_of_week as Weekday,
        meals: m.meals || [],
        totalEstimatedCostInr: m.total_estimated_cost_inr || 0,
        ageSafeNote: m.age_safe_note ?? undefined,
      }));
    }

    if (actRes.data && actRes.data.length > 0) {
      bundle.weeklyActivityPlan = actRes.data.map((a) => ({
        day: a.day_of_week as Weekday,
        isRestDay: Boolean(a.is_rest_day),
        focusTitle: a.focus_title,
        exercises: a.exercises || [],
        totalMinutes: a.total_minutes || 0,
        recommendedSlot: a.recommended_slot ?? undefined,
        completed: Boolean(a.completed),
      }));
    }

    if (habitsRes.data && habitsRes.data.length > 0) {
      bundle.habits = habitsRes.data.map((h) => ({
        id: h.habit_key,
        label: h.label,
        category: h.category,
        completed: Boolean(h.completed),
      }));
    }

    if (progRes.data && progRes.data.length > 0) {
      bundle.progressRecords = progRes.data.map((r) => ({
        date: r.record_date,
        dayLabel: new Date(r.record_date).toLocaleDateString("en-US", {
          weekday: "short",
        }),
        activityMinutes: r.activity_minutes,
        mealsConsistentCount: r.meals_consistent_count,
        waterGlasses: r.water_glasses,
        sleepHours: Number(r.sleep_hours),
        energyRating: r.energy_rating,
        habitsCompleted: r.habits_completed,
        habitsTotal: r.habits_total,
      }));
    }

    if (notifRes.data && notifRes.data.length > 0) {
      bundle.notifications = notifRes.data.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.notification_type,
        time: n.scheduled_time || "",
        read: Boolean(n.is_read),
      }));
    }

    return bundle;
  } catch (err) {
    console.warn("Supabase bundle load fallback:", err);
    return null;
  }
}

export async function upsertUserProfileToSupabase(user: UserProfile) {
  const supabase = createClient();
  if (!supabase) return;
  await supabase.from("users").upsert({
    id: user.id,
    email: user.email,
    full_name: user.fullName,
    age: user.age ?? null,
    age_range: user.ageRange,
    height_cm: user.heightCm ?? null,
    weight_kg: user.weightKg ?? null,
    dietary_preference: user.dietaryPreference,
    allergies: user.allergies,
    health_considerations: user.healthConsiderations ?? null,
    onboarding_completed: user.onboardingCompleted,
    updated_at: new Date().toISOString(),
  });
}

export async function upsertUserPreferencesToSupabase(prefs: UserPreferences) {
  const supabase = createClient();
  if (!supabase) return;
  await supabase.from("user_preferences").upsert(
    {
      user_id: prefs.userId,
      living_situation: prefs.livingSituation,
      mess_available: prefs.messAvailable,
      kitchen_available: prefs.kitchenAvailable,
      food_delivery_frequency: prefs.foodDeliveryFrequency,
      daily_food_budget_inr: prefs.dailyFoodBudgetInr,
      budget_tier: prefs.budgetTier,
      available_food_options: prefs.availableFoodOptions,
      preferred_cuisine: prefs.preferredCuisine,
      fitness_experience: prefs.fitnessExperience,
      gym_available: prefs.gymAvailable,
      home_workout_preference: prefs.homeWorkoutPreference,
      walking_preference: prefs.walkingPreference,
      available_exercise_space: prefs.availableExerciseSpace,
      comfortable_activity_duration_min: prefs.comfortableActivityDurationMin,
      physical_limitations: prefs.physicalLimitations ?? null,
      wake_up_time: prefs.wakeUpTime,
      sleep_time: prefs.sleepTime,
      lunch_time: prefs.lunchTime,
      dinner_time: prefs.dinnerTime,
      lecture_blocks: prefs.lectureBlocks,
      practical_blocks: prefs.practicalBlocks,
      study_blocks: prefs.studyBlocks,
      free_time_notes: prefs.freeTimeNotes ?? null,
      weekly_holidays: prefs.weeklyHolidays,
      preferred_reminders: prefs.preferredReminders,
      preferred_meals: prefs.preferredMeals,
      exercise_preferences: prefs.exercisePreferences,
      weekly_planning_day: prefs.weeklyPlanningDay,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
}

export async function syncMessMenuToSupabase(userId: string, menu: MessMenu) {
  const supabase = createClient();
  if (!supabase) return;
  await supabase.from("mess_menus").delete().eq("user_id", userId);
  await supabase.from("mess_menus").insert({
    user_id: userId,
    name: menu.name,
    source: menu.source,
    menu_days: menu.days,
    updated_at: new Date().toISOString(),
  });
}

export async function syncSchedulesToSupabase(
  userId: string,
  schedule: ScheduleItem[]
) {
  const supabase = createClient();
  if (!supabase) return;
  await supabase.from("schedules").delete().eq("user_id", userId);
  if (schedule.length === 0) return;
  await supabase.from("schedules").insert(
    schedule.map((s) => ({
      user_id: userId,
      day_of_week: s.day,
      title: s.title,
      slot_type: s.type,
      start_time: s.startTime,
      end_time: s.endTime,
      completed: s.completed,
      is_fixed: Boolean(s.isFixed),
      notes: s.notes ?? null,
    }))
  );
}

export async function syncMealPlansToSupabase(
  userId: string,
  plans: DailyMealPlan[]
) {
  const supabase = createClient();
  if (!supabase) return;
  await supabase.from("meal_plans").delete().eq("user_id", userId);
  if (plans.length === 0) return;
  const dateStr = todayDateStr();
  await supabase.from("meal_plans").insert(
    plans.map((p) => ({
      user_id: userId,
      plan_date: dateStr,
      day_of_week: p.day,
      meals: p.meals,
      total_estimated_cost_inr: p.totalEstimatedCostInr,
      age_safe_note: p.ageSafeNote ?? null,
    }))
  );
}

export async function syncActivityPlansToSupabase(
  userId: string,
  plans: ActivityPlanDay[]
) {
  const supabase = createClient();
  if (!supabase) return;
  await supabase.from("activity_plans").delete().eq("user_id", userId);
  if (plans.length === 0) return;
  await supabase.from("activity_plans").insert(
    plans.map((p) => ({
      user_id: userId,
      day_of_week: p.day,
      is_rest_day: p.isRestDay,
      focus_title: p.focusTitle,
      exercises: p.exercises,
      total_minutes: p.totalMinutes,
      recommended_slot: p.recommendedSlot ?? null,
      completed: p.completed,
    }))
  );
}

export async function syncHabitsToSupabase(
  userId: string,
  habits: HabitCheckItem[]
) {
  const supabase = createClient();
  if (!supabase) return;
  const logDate = todayDateStr();
  await supabase.from("habit_tracking").upsert(
    habits.map((h) => ({
      user_id: userId,
      log_date: logDate,
      habit_key: h.id,
      label: h.label,
      category: h.category,
      completed: h.completed,
    })),
    { onConflict: "user_id,log_date,habit_key" }
  );
}

export async function syncTodayProgressToSupabase(
  userId: string,
  record: ProgressRecord
) {
  const supabase = createClient();
  if (!supabase) return;
  await supabase.from("progress_records").upsert(
    {
      user_id: userId,
      record_date: record.date || todayDateStr(),
      activity_minutes: record.activityMinutes,
      meals_consistent_count: record.mealsConsistentCount,
      water_glasses: record.waterGlasses,
      sleep_hours: record.sleepHours,
      energy_rating: record.energyRating,
      habits_completed: record.habitsCompleted,
      habits_total: record.habitsTotal,
    },
    { onConflict: "user_id,record_date" }
  );
}

export async function markNotificationReadInSupabase(
  userId: string,
  notifId: string
) {
  const supabase = createClient();
  if (!supabase) return;
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notifId)
    .eq("user_id", userId);
}

export async function loadConversationsFromSupabase(
  userId: string
): Promise<ChatConversation[] | null> {
  const supabase = createClient();
  if (!supabase) return null;
  try {
    const { data: convs } = await supabase
      .from("chat_conversations")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(20);

    if (!convs || convs.length === 0) return null;

    const { data: msgs } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    return convs.map((c) => ({
      id: c.id,
      title: c.title,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
      messages: (msgs || [])
        .filter((m) => m.conversation_id === c.id)
        .map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: m.created_at,
          source: m.source || undefined,
        })),
    }));
  } catch {
    return null;
  }
}

export async function syncConversationToSupabase(
  userId: string,
  conv: ChatConversation
) {
  const supabase = createClient();
  if (!supabase) return;
  try {
    await supabase.from("chat_conversations").upsert({
      id: conv.id,
      user_id: userId,
      title: conv.title,
      created_at: conv.createdAt,
      updated_at: conv.updatedAt,
    });
    if (conv.messages.length > 0) {
      await supabase.from("chat_messages").upsert(
        conv.messages.map((m) => ({
          id: m.id,
          conversation_id: conv.id,
          user_id: userId,
          role: m.role,
          content: m.content,
          source: m.source ?? null,
          created_at: m.timestamp,
        }))
      );
    }
  } catch {
    // Graceful no-op if migration not yet applied
  }
}

export async function deleteConversationFromSupabase(
  userId: string,
  conversationId: string
) {
  const supabase = createClient();
  if (!supabase) return;
  try {
    await supabase
      .from("chat_conversations")
      .delete()
      .eq("id", conversationId)
      .eq("user_id", userId);
  } catch {
    // Graceful no-op
  }
}
