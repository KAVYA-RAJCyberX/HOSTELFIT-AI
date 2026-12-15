"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  ActivityPlanDay,
  ChatMessage,
  DailyMealPlan,
  HabitCheckItem,
  MessMenu,
  NotificationItem,
  PlannedMeal,
  ProgressRecord,
  ScheduleItem,
  UserPreferences,
  UserProfile,
  Weekday,
} from "@/types";
import {
  DEMO_HABITS,
  DEMO_MESS_MENU,
  DEMO_NOTIFICATIONS,
  DEMO_PREFERENCES,
  DEMO_PROGRESS_RECORDS,
  DEMO_USER,
  WEEKDAYS,
  getTodayWeekday,
} from "@/lib/demo-data";
import {
  generateDailyMealPlan,
  generateWeeklyActivityPlan,
  generateWeeklySchedule,
} from "@/lib/planner-engine";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  loadUserBundleFromSupabase,
  markNotificationReadInSupabase,
  syncActivityPlansToSupabase,
  syncHabitsToSupabase,
  syncMealPlansToSupabase,
  syncMessMenuToSupabase,
  syncSchedulesToSupabase,
  syncTodayProgressToSupabase,
  upsertUserPreferencesToSupabase,
  upsertUserProfileToSupabase,
} from "@/lib/supabase/sync";

interface AppState {
  isAuthenticated: boolean;
  isDemoMode: boolean;
  isLoading: boolean;
  user: UserProfile;
  preferences: UserPreferences;
  messMenu: MessMenu;
  schedule: ScheduleItem[];
  weeklyMealPlans: DailyMealPlan[];
  weeklyActivityPlan: ActivityPlanDay[];
  habits: HabitCheckItem[];
  progressRecords: ProgressRecord[];
  notifications: NotificationItem[];
  chatMessages: ChatMessage[];
}

interface AppContextValue extends AppState {
  supabaseEnabled: boolean;
  enterDemoMode: () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  updateUserProfile: (patch: Partial<UserProfile>) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  completeOnboarding: (userPatch: Partial<UserProfile>, prefsPatch: Partial<UserPreferences>) => void;
  toggleScheduleComplete: (id: string) => void;
  regenerateSchedule: () => void;
  addScheduleItem: (item: Omit<ScheduleItem, "id">) => void;
  updateScheduleItem: (id: string, patch: Partial<ScheduleItem>) => void;
  deleteScheduleItem: (id: string) => void;
  updateMessMenu: (menu: MessMenu) => void;
  regenerateMealPlans: (day?: Weekday) => void;
  replaceMealInPlan: (day: Weekday, mealId: string, replacement: PlannedMeal) => void;
  toggleMealComplete: (day: Weekday, mealId: string) => void;
  toggleHabit: (id: string) => void;
  logWaterGlass: (delta: number) => void;
  logEnergyRating: (rating: number) => void;
  toggleActivityDayComplete: (day: Weekday) => void;
  regenerateActivityPlan: () => void;
  markNotificationRead: (id: string) => void;
  appendChatMessages: (msgs: ChatMessage[]) => void;
  resetDemoData: () => void;
}

const STORAGE_KEY = "hostelfit_ai_state_v1";

function buildInitialState(authenticated = false, demo = false): AppState {
  const schedule = generateWeeklySchedule(DEMO_PREFERENCES);
  const weeklyMealPlans = WEEKDAYS.map((day) =>
    generateDailyMealPlan(day, DEMO_USER, DEMO_PREFERENCES, DEMO_MESS_MENU)
  );
  const weeklyActivityPlan = generateWeeklyActivityPlan(
    DEMO_USER,
    DEMO_PREFERENCES,
    schedule
  );

  return {
    isAuthenticated: authenticated,
    isDemoMode: demo,
    isLoading: false,
    user: DEMO_USER,
    preferences: DEMO_PREFERENCES,
    messMenu: DEMO_MESS_MENU,
    schedule,
    weeklyMealPlans,
    weeklyActivityPlan,
    habits: DEMO_HABITS,
    progressRecords: DEMO_PROGRESS_RECORDS,
    notifications: DEMO_NOTIFICATIONS,
    chatMessages: [
      {
        id: "welcome-msg",
        role: "assistant",
        content:
          "Hi! I'm your HostelFit AI wellness companion. Ask me about hostel mess combinations, budget outside food, quick room workouts around your lectures, or building a calmer sleep routine.",
        timestamp: "2026-12-15T08:00:00.000Z",
      },
    ],
  };
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => ({
    ...buildInitialState(false, false),
    isLoading: true,
  }));
  const supabaseEnabled = isSupabaseConfigured();

  // Hydrate from localStorage + Supabase session
  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AppState>;
          if (mounted && parsed.user) {
            setState((prev) => ({
              ...prev,
              ...parsed,
              isLoading: false,
            }));
            return;
          }
        }

        if (supabaseEnabled) {
          const supabase = createClient();
          if (supabase) {
            const { data } = await supabase.auth.getUser();
            if (data.user && mounted) {
              const base = buildInitialState(true, false);
              const bundle = await loadUserBundleFromSupabase(data.user.id);
              const mergedUser: UserProfile = {
                ...base.user,
                id: data.user.id,
                email: data.user.email || base.user.email,
                fullName:
                  (data.user.user_metadata?.full_name as string) ||
                  base.user.fullName,
                onboardingCompleted: false,
                ...(bundle?.user || {}),
              };
              const mergedPrefs: UserPreferences = {
                ...base.preferences,
                userId: data.user.id,
                ...(bundle?.preferences || {}),
              };
              const mergedMess = bundle?.messMenu || base.messMenu;
              const mergedSchedule =
                bundle?.schedule || generateWeeklySchedule(mergedPrefs);
              const mergedMeals =
                bundle?.weeklyMealPlans ||
                WEEKDAYS.map((day) =>
                  generateDailyMealPlan(day, mergedUser, mergedPrefs, mergedMess)
                );
              const mergedActivity =
                bundle?.weeklyActivityPlan ||
                generateWeeklyActivityPlan(mergedUser, mergedPrefs, mergedSchedule);

              if (mounted) {
                setState({
                  ...base,
                  user: mergedUser,
                  preferences: mergedPrefs,
                  messMenu: mergedMess,
                  schedule: mergedSchedule,
                  weeklyMealPlans: mergedMeals,
                  weeklyActivityPlan: mergedActivity,
                  habits: bundle?.habits || base.habits,
                  progressRecords: bundle?.progressRecords || base.progressRecords,
                  notifications: bundle?.notifications || base.notifications,
                  isLoading: false,
                });
              }
              return;
            }
          }
        }
      } catch {
        // Fallback cleanly
      }
      if (mounted) {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    }

    hydrate();
    return () => {
      mounted = false;
    };
  }, [supabaseEnabled]);

  // Persist state to localStorage whenever authenticated
  useEffect(() => {
    if (!state.isLoading && state.isAuthenticated) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore quota errors
      }
    }
  }, [state]);

  const enterDemoMode = () => {
    const demoState = buildInitialState(true, true);
    setState(demoState);
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!supabaseEnabled) {
      // Allow local sign-in with any valid email/password in demo mode
      const base = buildInitialState(true, true);
      setState({
        ...base,
        user: {
          ...base.user,
          email,
          fullName: email.split("@")[0].replace(/[._]/g, " "),
        },
      });
      return {};
    }

    const supabase = createClient()!;
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) return { error: error.message };
    if (data.user) {
      const base = buildInitialState(true, false);
      const bundle = await loadUserBundleFromSupabase(data.user.id);
      setState({
        ...base,
        user: {
          ...base.user,
          id: data.user.id,
          email: data.user.email || email,
          fullName:
            (data.user.user_metadata?.full_name as string) ||
            email.split("@")[0],
          ...(bundle?.user || {}),
        },
        preferences: {
          ...base.preferences,
          userId: data.user.id,
          ...(bundle?.preferences || {}),
        },
        messMenu: bundle?.messMenu || base.messMenu,
        schedule: bundle?.schedule || base.schedule,
        weeklyMealPlans: bundle?.weeklyMealPlans || base.weeklyMealPlans,
        weeklyActivityPlan: bundle?.weeklyActivityPlan || base.weeklyActivityPlan,
        habits: bundle?.habits || base.habits,
        progressRecords: bundle?.progressRecords || base.progressRecords,
        notifications: bundle?.notifications || base.notifications,
      });
    }
    return {};
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
    fullName: string
  ) => {
    if (!supabaseEnabled) {
      const base = buildInitialState(true, true);
      setState({
        ...base,
        user: {
          ...base.user,
          email,
          fullName,
          onboardingCompleted: false,
        },
      });
      return {};
    }

    const supabase = createClient()!;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) return { error: error.message };
    if (data.user && !data.session) {
      return { needsConfirmation: true };
    }
    if (data.user) {
      const base = buildInitialState(true, false);
      setState({
        ...base,
        user: {
          ...base.user,
          id: data.user.id,
          email,
          fullName,
          onboardingCompleted: false,
        },
      });
    }
    return {};
  };

  const signInWithGoogle = async () => {
    if (!supabaseEnabled) {
      return {
        error:
          "Google OAuth requires Supabase credentials in .env.local. Use Demo Mode or Email login for local preview.",
      };
    }
    const supabase = createClient()!;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (error) return { error: error.message };
    return {};
  };

  const sendPasswordReset = async (email: string) => {
    if (!supabaseEnabled) {
      return {};
    }
    const supabase = createClient()!;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) return { error: error.message };
    return {};
  };

  const signOut = async () => {
    if (supabaseEnabled) {
      const supabase = createClient();
      await supabase?.auth.signOut();
    }
    localStorage.removeItem(STORAGE_KEY);
    setState({ ...buildInitialState(false, false), isLoading: false });
  };

  const updateUserProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => {
      const nextUser = { ...prev.user, ...patch };
      const weeklyMealPlans = WEEKDAYS.map((day) =>
        generateDailyMealPlan(day, nextUser, prev.preferences, prev.messMenu)
      );
      if (supabaseEnabled && !prev.isDemoMode) {
        void upsertUserProfileToSupabase(nextUser);
        void syncMealPlansToSupabase(nextUser.id, weeklyMealPlans);
      }
      return { ...prev, user: nextUser, weeklyMealPlans };
    });
  };

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setState((prev) => {
      const nextPrefs = { ...prev.preferences, ...patch };
      const schedule = generateWeeklySchedule(nextPrefs);
      const weeklyActivityPlan = generateWeeklyActivityPlan(
        prev.user,
        nextPrefs,
        schedule
      );
      const weeklyMealPlans = WEEKDAYS.map((day) =>
        generateDailyMealPlan(day, prev.user, nextPrefs, prev.messMenu)
      );
      if (supabaseEnabled && !prev.isDemoMode) {
        void upsertUserPreferencesToSupabase(nextPrefs);
        void syncSchedulesToSupabase(prev.user.id, schedule);
        void syncActivityPlansToSupabase(prev.user.id, weeklyActivityPlan);
        void syncMealPlansToSupabase(prev.user.id, weeklyMealPlans);
      }
      return {
        ...prev,
        preferences: nextPrefs,
        schedule,
        weeklyActivityPlan,
        weeklyMealPlans,
      };
    });
  };

  const completeOnboarding = (
    userPatch: Partial<UserProfile>,
    prefsPatch: Partial<UserPreferences>
  ) => {
    setState((prev) => {
      const nextUser = {
        ...prev.user,
        ...userPatch,
        onboardingCompleted: true,
      };
      const nextPrefs = { ...prev.preferences, ...prefsPatch };
      const schedule = generateWeeklySchedule(nextPrefs);
      const weeklyActivityPlan = generateWeeklyActivityPlan(
        nextUser,
        nextPrefs,
        schedule
      );
      const weeklyMealPlans = WEEKDAYS.map((day) =>
        generateDailyMealPlan(day, nextUser, nextPrefs, prev.messMenu)
      );
      if (supabaseEnabled && !prev.isDemoMode) {
        void upsertUserProfileToSupabase(nextUser);
        void upsertUserPreferencesToSupabase(nextPrefs);
        void syncSchedulesToSupabase(nextUser.id, schedule);
        void syncActivityPlansToSupabase(nextUser.id, weeklyActivityPlan);
        void syncMealPlansToSupabase(nextUser.id, weeklyMealPlans);
      }
      return {
        ...prev,
        user: nextUser,
        preferences: nextPrefs,
        schedule,
        weeklyActivityPlan,
        weeklyMealPlans,
      };
    });
  };

  const toggleScheduleComplete = (id: string) => {
    setState((prev) => {
      const schedule = prev.schedule.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      );
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncSchedulesToSupabase(prev.user.id, schedule);
      }
      return { ...prev, schedule };
    });
  };

  const regenerateSchedule = () => {
    setState((prev) => {
      const schedule = generateWeeklySchedule(prev.preferences);
      const weeklyActivityPlan = generateWeeklyActivityPlan(
        prev.user,
        prev.preferences,
        schedule
      );
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncSchedulesToSupabase(prev.user.id, schedule);
        void syncActivityPlansToSupabase(prev.user.id, weeklyActivityPlan);
      }
      return { ...prev, schedule, weeklyActivityPlan };
    });
  };

  const addScheduleItem = (item: Omit<ScheduleItem, "id">) => {
    setState((prev) => {
      const schedule = [
        ...prev.schedule,
        { ...item, id: `custom-${Date.now()}` },
      ].sort((a, b) => a.startTime.localeCompare(b.startTime));
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncSchedulesToSupabase(prev.user.id, schedule);
      }
      return { ...prev, schedule };
    });
  };

  const updateScheduleItem = (id: string, patch: Partial<ScheduleItem>) => {
    setState((prev) => {
      const schedule = prev.schedule
        .map((s) => (s.id === id ? { ...s, ...patch } : s))
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncSchedulesToSupabase(prev.user.id, schedule);
      }
      return { ...prev, schedule };
    });
  };

  const deleteScheduleItem = (id: string) => {
    setState((prev) => {
      const schedule = prev.schedule.filter((s) => s.id !== id);
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncSchedulesToSupabase(prev.user.id, schedule);
      }
      return { ...prev, schedule };
    });
  };

  const updateMessMenu = (menu: MessMenu) => {
    setState((prev) => {
      const weeklyMealPlans = WEEKDAYS.map((day) =>
        generateDailyMealPlan(day, prev.user, prev.preferences, menu)
      );
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncMessMenuToSupabase(prev.user.id, menu);
        void syncMealPlansToSupabase(prev.user.id, weeklyMealPlans);
      }
      return { ...prev, messMenu: menu, weeklyMealPlans };
    });
  };

  const regenerateMealPlans = (day?: Weekday) => {
    setState((prev) => {
      const weeklyMealPlans = day
        ? prev.weeklyMealPlans.map((p) =>
            p.day === day
              ? generateDailyMealPlan(day, prev.user, prev.preferences, prev.messMenu)
              : p
          )
        : WEEKDAYS.map((d) =>
            generateDailyMealPlan(d, prev.user, prev.preferences, prev.messMenu)
          );
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncMealPlansToSupabase(prev.user.id, weeklyMealPlans);
      }
      return { ...prev, weeklyMealPlans };
    });
  };

  const replaceMealInPlan = (
    day: Weekday,
    mealId: string,
    replacement: PlannedMeal
  ) => {
    setState((prev) => {
      const weeklyMealPlans = prev.weeklyMealPlans.map((plan) => {
        if (plan.day !== day) return plan;
        const nextMeals = plan.meals.map((m) =>
          m.id === mealId ? { ...replacement, id: mealId } : m
        );
        return {
          ...plan,
          meals: nextMeals,
          totalEstimatedCostInr: nextMeals.reduce(
            (s, m) => s + m.estimatedCostInr,
            0
          ),
        };
      });
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncMealPlansToSupabase(prev.user.id, weeklyMealPlans);
      }
      return { ...prev, weeklyMealPlans };
    });
  };

  const toggleMealComplete = (day: Weekday, mealId: string) => {
    setState((prev) => {
      const weeklyMealPlans = prev.weeklyMealPlans.map((plan) => {
        if (plan.day !== day) return plan;
        return {
          ...plan,
          meals: plan.meals.map((m) =>
            m.id === mealId ? { ...m, completed: !m.completed } : m
          ),
        };
      });
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncMealPlansToSupabase(prev.user.id, weeklyMealPlans);
      }
      return { ...prev, weeklyMealPlans };
    });
  };

  const toggleHabit = (id: string) => {
    setState((prev) => {
      const habits = prev.habits.map((h) =>
        h.id === id ? { ...h, completed: !h.completed } : h
      );
      const completedCount = habits.filter((h) => h.completed).length;
      const records = [...prev.progressRecords];
      if (records.length > 0) {
        records[records.length - 1] = {
          ...records[records.length - 1],
          habitsCompleted: completedCount,
          habitsTotal: habits.length,
        };
      }
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncHabitsToSupabase(prev.user.id, habits);
        if (records.length > 0) {
          void syncTodayProgressToSupabase(
            prev.user.id,
            records[records.length - 1]
          );
        }
      }
      return { ...prev, habits, progressRecords: records };
    });
  };

  const logWaterGlass = (delta: number) => {
    setState((prev) => {
      const records = [...prev.progressRecords];
      if (records.length > 0) {
        const last = records[records.length - 1];
        records[records.length - 1] = {
          ...last,
          waterGlasses: Math.max(0, Math.min(12, last.waterGlasses + delta)),
        };
        if (supabaseEnabled && !prev.isDemoMode) {
          void syncTodayProgressToSupabase(
            prev.user.id,
            records[records.length - 1]
          );
        }
      }
      return { ...prev, progressRecords: records };
    });
  };

  const logEnergyRating = (rating: number) => {
    setState((prev) => {
      const records = [...prev.progressRecords];
      if (records.length > 0) {
        records[records.length - 1] = {
          ...records[records.length - 1],
          energyRating: Math.max(1, Math.min(5, rating)),
        };
        if (supabaseEnabled && !prev.isDemoMode) {
          void syncTodayProgressToSupabase(
            prev.user.id,
            records[records.length - 1]
          );
        }
      }
      return { ...prev, progressRecords: records };
    });
  };

  const toggleActivityDayComplete = (day: Weekday) => {
    setState((prev) => {
      const weeklyActivityPlan = prev.weeklyActivityPlan.map((d) =>
        d.day === day ? { ...d, completed: !d.completed } : d
      );
      const today = getTodayWeekday();
      const records = [...prev.progressRecords];
      if (day === today && records.length > 0) {
        const dayPlan = weeklyActivityPlan.find((d) => d.day === day);
        records[records.length - 1] = {
          ...records[records.length - 1],
          activityMinutes: dayPlan?.completed ? dayPlan.totalMinutes : 0,
        };
      }
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncActivityPlansToSupabase(prev.user.id, weeklyActivityPlan);
        if (day === today && records.length > 0) {
          void syncTodayProgressToSupabase(
            prev.user.id,
            records[records.length - 1]
          );
        }
      }
      return { ...prev, weeklyActivityPlan, progressRecords: records };
    });
  };

  const regenerateActivityPlan = () => {
    setState((prev) => {
      const weeklyActivityPlan = generateWeeklyActivityPlan(
        prev.user,
        prev.preferences,
        prev.schedule
      );
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncActivityPlansToSupabase(prev.user.id, weeklyActivityPlan);
      }
      return { ...prev, weeklyActivityPlan };
    });
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => {
      if (supabaseEnabled && !prev.isDemoMode) {
        void markNotificationReadInSupabase(prev.user.id, id);
      }
      return {
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
      };
    });
  };

  const appendChatMessages = (msgs: ChatMessage[]) => {
    setState((prev) => ({
      ...prev,
      chatMessages: [...prev.chatMessages, ...msgs],
    }));
  };

  const resetDemoData = () => {
    const fresh = buildInitialState(true, true);
    setState(fresh);
  };

  return (
    <AppContext.Provider
      value={{
        ...state,
        supabaseEnabled,
        enterDemoMode,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        sendPasswordReset,
        signOut,
        updateUserProfile,
        updatePreferences,
        completeOnboarding,
        toggleScheduleComplete,
        regenerateSchedule,
        addScheduleItem,
        updateScheduleItem,
        deleteScheduleItem,
        updateMessMenu,
        regenerateMealPlans,
        replaceMealInPlan,
        toggleMealComplete,
        toggleHabit,
        logWaterGlass,
        logEnergyRating,
        toggleActivityDayComplete,
        regenerateActivityPlan,
        markNotificationRead,
        appendChatMessages,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
