"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  ActivityPlanDay,
  BrowserNotificationSettings,
  ChatConversation,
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
  deleteConversationFromSupabase,
  loadConversationsFromSupabase,
  loadUserBundleFromSupabase,
  markNotificationReadInSupabase,
  syncActivityPlansToSupabase,
  syncConversationToSupabase,
  syncHabitsToSupabase,
  syncMealPlansToSupabase,
  syncMessMenuToSupabase,
  syncSchedulesToSupabase,
  syncTodayProgressToSupabase,
  upsertUserPreferencesToSupabase,
  upsertUserProfileToSupabase,
} from "@/lib/supabase/sync";
import {
  clearUserScopedState,
  loadUserScopedState,
  saveUserScopedState,
} from "@/lib/storage-isolation";

interface AppState {
  isAuthenticated: boolean;
  isDemoMode: boolean;
  isLoading: boolean;
  user: UserProfile;
  preferences: UserPreferences;
  messMenus: MessMenu[];
  activeMessMenuId: string;
  messMenu: MessMenu;
  schedule: ScheduleItem[];
  examWeekMode: boolean;
  weeklyMealPlans: DailyMealPlan[];
  weeklyActivityPlan: ActivityPlanDay[];
  habits: HabitCheckItem[];
  progressRecords: ProgressRecord[];
  notifications: NotificationItem[];
  browserNotifications: BrowserNotificationSettings;
  conversations: ChatConversation[];
  activeConversationId: string;
  chatMessages: ChatMessage[];
}

interface AppContextValue extends AppState {
  supabaseEnabled: boolean;
  enterDemoMode: () => void;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<{ error?: string }>;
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
  completeOnboarding: (
    userPatch: Partial<UserProfile>,
    prefsPatch: Partial<UserPreferences>
  ) => void;
  toggleScheduleComplete: (id: string) => void;
  regenerateSchedule: () => void;
  setExamWeekMode: (enabled: boolean) => void;
  addScheduleItem: (item: Omit<ScheduleItem, "id">) => void;
  updateScheduleItem: (id: string, patch: Partial<ScheduleItem>) => void;
  deleteScheduleItem: (id: string) => void;
  updateMessMenu: (menu: MessMenu) => void;
  addMessMenu: (menu: MessMenu) => void;
  selectMessMenu: (id: string) => void;
  regenerateMealPlans: (day?: Weekday) => void;
  replaceMealInPlan: (
    day: Weekday,
    mealId: string,
    replacement: PlannedMeal
  ) => void;
  toggleMealComplete: (day: Weekday, mealId: string) => void;
  toggleHabit: (id: string) => void;
  logWaterGlass: (delta: number) => void;
  logEnergyRating: (rating: number) => void;
  toggleActivityDayComplete: (day: Weekday) => void;
  regenerateActivityPlan: () => void;
  markNotificationRead: (id: string) => void;
  updateBrowserNotifications: (
    patch: Partial<BrowserNotificationSettings>
  ) => void;
  createConversation: (title?: string) => string;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  clearActiveConversation: () => void;
  appendChatMessages: (msgs: ChatMessage[], conversationId?: string) => void;
  updateChatMessage: (
    conversationId: string,
    messageId: string,
    patch: Partial<ChatMessage>
  ) => void;
  resetDemoData: () => void;
}

function makeDefaultConversation(): ChatConversation {
  return {
    id: "conv-welcome",
    title: "Wellness & Hostel Chat",
    createdAt: "2026-12-15T08:00:00.000Z",
    updatedAt: "2026-12-15T08:00:00.000Z",
    messages: [
      {
        id: "welcome-msg",
        role: "assistant",
        content:
          "Hi! I'm **HostelFit AI**. Ask me anything—from organizing meals around your lectures or swapping today's mess food, to general questions, study routines, or explanations.",
        timestamp: "2026-12-15T08:00:00.000Z",
        source: "openai",
      },
    ],
  };
}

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
  const defaultConv = makeDefaultConversation();

  return {
    isAuthenticated: authenticated,
    isDemoMode: demo,
    isLoading: false,
    user: DEMO_USER,
    preferences: DEMO_PREFERENCES,
    messMenus: [DEMO_MESS_MENU],
    activeMessMenuId: DEMO_MESS_MENU.id,
    messMenu: DEMO_MESS_MENU,
    schedule,
    examWeekMode: false,
    weeklyMealPlans,
    weeklyActivityPlan,
    habits: DEMO_HABITS,
    progressRecords: DEMO_PROGRESS_RECORDS,
    notifications: DEMO_NOTIFICATIONS,
    browserNotifications: {
      enabled: false,
      quietStart: "22:30",
      quietEnd: "07:00",
    },
    conversations: [defaultConv],
    activeConversationId: defaultConv.id,
    chatMessages: defaultConv.messages,
  };
}

function deriveActiveMessages(
  conversations: ChatConversation[],
  activeId: string
): ChatMessage[] {
  const found =
    conversations.find((c) => c.id === activeId) || conversations[0];
  return found ? found.messages : [];
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => ({
    ...buildInitialState(false, false),
    isLoading: true,
  }));
  const supabaseEnabled = isSupabaseConfigured();

  // Hydrate from Supabase session or user-isolated localStorage
  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      try {
        if (supabaseEnabled) {
          const supabase = createClient();
          if (supabase) {
            const { data } = await supabase.auth.getUser();
            if (data.user && mounted) {
              const cached = loadUserScopedState<Partial<AppState>>(
                localStorage,
                data.user.id
              );
              const base = buildInitialState(true, false);
              const [bundle, sbConvs] = await Promise.all([
                loadUserBundleFromSupabase(data.user.id),
                loadConversationsFromSupabase(data.user.id),
              ]);

              const mergedUser: UserProfile = {
                ...base.user,
                id: data.user.id,
                email: data.user.email || base.user.email,
                fullName:
                  (data.user.user_metadata?.full_name as string) ||
                  base.user.fullName,
                onboardingCompleted: false,
                ...(cached?.user || {}),
                ...(bundle?.user || {}),
              };
              const mergedPrefs: UserPreferences = {
                ...base.preferences,
                userId: data.user.id,
                ...(cached?.preferences || {}),
                ...(bundle?.preferences || {}),
              };
              const mergedMess =
                bundle?.messMenu || cached?.messMenu || base.messMenu;
              const mergedMenus = cached?.messMenus?.length
                ? cached.messMenus
                : [mergedMess];
              const mergedSchedule =
                bundle?.schedule ||
                cached?.schedule ||
                generateWeeklySchedule(mergedPrefs);
              const mergedMeals =
                bundle?.weeklyMealPlans ||
                cached?.weeklyMealPlans ||
                WEEKDAYS.map((day) =>
                  generateDailyMealPlan(day, mergedUser, mergedPrefs, mergedMess)
                );
              const mergedActivity =
                bundle?.weeklyActivityPlan ||
                cached?.weeklyActivityPlan ||
                generateWeeklyActivityPlan(
                  mergedUser,
                  mergedPrefs,
                  mergedSchedule
                );
              const mergedConvs =
                sbConvs && sbConvs.length > 0
                  ? sbConvs
                  : cached?.conversations?.length
                  ? cached.conversations
                  : base.conversations;
              const activeConvId =
                cached?.activeConversationId &&
                mergedConvs.some((c) => c.id === cached.activeConversationId)
                  ? cached.activeConversationId
                  : mergedConvs[0].id;

              if (mounted) {
                setState({
                  ...base,
                  user: mergedUser,
                  preferences: mergedPrefs,
                  messMenus: mergedMenus,
                  activeMessMenuId: mergedMess.id,
                  messMenu: mergedMess,
                  schedule: mergedSchedule,
                  weeklyMealPlans: mergedMeals,
                  weeklyActivityPlan: mergedActivity,
                  habits: bundle?.habits || cached?.habits || base.habits,
                  progressRecords:
                    bundle?.progressRecords ||
                    cached?.progressRecords ||
                    base.progressRecords,
                  notifications:
                    bundle?.notifications ||
                    cached?.notifications ||
                    base.notifications,
                  conversations: mergedConvs,
                  activeConversationId: activeConvId,
                  chatMessages: deriveActiveMessages(mergedConvs, activeConvId),
                  isLoading: false,
                });
              }
              return;
            }
          }
        }

        // Local/Demo fallback hydration (strictly scoped by active user ID)
        const cached = loadUserScopedState<Partial<AppState>>(localStorage);
        if (mounted && cached?.user) {
          const base = buildInitialState(true, Boolean(cached.isDemoMode));
          const convs = cached.conversations?.length
            ? cached.conversations
            : base.conversations;
          const activeConvId =
            cached.activeConversationId &&
            convs.some((c) => c.id === cached.activeConversationId)
              ? cached.activeConversationId
              : convs[0].id;
          setState({
            ...base,
            ...cached,
            conversations: convs,
            activeConversationId: activeConvId,
            chatMessages: deriveActiveMessages(convs, activeConvId),
            isLoading: false,
          });
          return;
        }
      } catch {
        // Fallback cleanly
      }
      if (mounted) {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    }

    hydrate();

    let authSub: { unsubscribe: () => void } | null = null;
    if (supabaseEnabled) {
      const supabase = createClient();
      if (supabase) {
        const { data } = supabase.auth.onAuthStateChange((event, session) => {
          if (!mounted) return;
          if (event === "SIGNED_IN" && session?.user) {
            void hydrate();
          } else if (event === "SIGNED_OUT") {
            setState({ ...buildInitialState(false, false), isLoading: false });
          }
        });
        authSub = data.subscription;
      }
    }

    return () => {
      mounted = false;
      authSub?.unsubscribe();
    };
  }, [supabaseEnabled]);

  // Persist state scoped strictly to the authenticated user's ID
  useEffect(() => {
    if (!state.isLoading && state.isAuthenticated && state.user.id) {
      try {
        saveUserScopedState(localStorage, state.user.id, state);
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
      const localId = `local-${email.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
      const existing = loadUserScopedState<AppState>(localStorage, localId);
      if (existing && existing.user) {
        setState({ ...existing, isAuthenticated: true, isLoading: false });
        return {};
      }
      const base = buildInitialState(true, true);
      setState({
        ...base,
        user: {
          ...base.user,
          id: localId,
          email,
          fullName: email.split("@")[0].replace(/[._]/g, " "),
        },
        preferences: {
          ...base.preferences,
          userId: localId,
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
      const [bundle, sbConvs] = await Promise.all([
        loadUserBundleFromSupabase(data.user.id),
        loadConversationsFromSupabase(data.user.id),
      ]);
      const convs =
        sbConvs && sbConvs.length > 0 ? sbConvs : base.conversations;
      const activeConvId = convs[0].id;
      const mess = bundle?.messMenu || base.messMenu;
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
        messMenus: [mess],
        activeMessMenuId: mess.id,
        messMenu: mess,
        schedule: bundle?.schedule || base.schedule,
        weeklyMealPlans: bundle?.weeklyMealPlans || base.weeklyMealPlans,
        weeklyActivityPlan:
          bundle?.weeklyActivityPlan || base.weeklyActivityPlan,
        habits: bundle?.habits || base.habits,
        progressRecords: bundle?.progressRecords || base.progressRecords,
        notifications: bundle?.notifications || base.notifications,
        conversations: convs,
        activeConversationId: activeConvId,
        chatMessages: deriveActiveMessages(convs, activeConvId),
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
      const localId = `local-${email.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
      const base = buildInitialState(true, true);
      setState({
        ...base,
        user: {
          ...base.user,
          id: localId,
          email,
          fullName,
          onboardingCompleted: false,
        },
        preferences: {
          ...base.preferences,
          userId: localId,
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
        preferences: {
          ...base.preferences,
          userId: data.user.id,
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
        redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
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
    const currentId = state.user.id;
    if (supabaseEnabled) {
      const supabase = createClient();
      await supabase?.auth.signOut();
    }
    clearUserScopedState(localStorage, currentId);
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
      const effectivePrefs = prev.examWeekMode
        ? {
            ...prev.preferences,
            comfortableActivityDurationMin: Math.min(
              15,
              prev.preferences.comfortableActivityDurationMin || 15
            ),
          }
        : prev.preferences;
      const schedule = generateWeeklySchedule(effectivePrefs);
      const weeklyActivityPlan = generateWeeklyActivityPlan(
        prev.user,
        effectivePrefs,
        schedule
      );
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncSchedulesToSupabase(prev.user.id, schedule);
        void syncActivityPlansToSupabase(prev.user.id, weeklyActivityPlan);
      }
      return { ...prev, schedule, weeklyActivityPlan };
    });
  };

  const setExamWeekMode = (enabled: boolean) => {
    setState((prev) => {
      const effectivePrefs = enabled
        ? {
            ...prev.preferences,
            comfortableActivityDurationMin: Math.min(
              15,
              prev.preferences.comfortableActivityDurationMin || 15
            ),
          }
        : prev.preferences;
      const schedule = generateWeeklySchedule(effectivePrefs);
      const weeklyActivityPlan = generateWeeklyActivityPlan(
        prev.user,
        effectivePrefs,
        schedule
      );
      return {
        ...prev,
        examWeekMode: enabled,
        schedule,
        weeklyActivityPlan,
      };
    });
  };

  const addScheduleItem = (item: Omit<ScheduleItem, "id">) => {
    setState((prev) => {
      const schedule = [
        ...prev.schedule,
        { ...item, id: `custom-${crypto.randomUUID()}` },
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
      const messMenus = prev.messMenus.some((m) => m.id === menu.id)
        ? prev.messMenus.map((m) => (m.id === menu.id ? menu : m))
        : [...prev.messMenus, menu];
      const weeklyMealPlans = WEEKDAYS.map((day) =>
        generateDailyMealPlan(day, prev.user, prev.preferences, menu)
      );
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncMessMenuToSupabase(prev.user.id, menu);
        void syncMealPlansToSupabase(prev.user.id, weeklyMealPlans);
      }
      return {
        ...prev,
        messMenus,
        activeMessMenuId: menu.id,
        messMenu: menu,
        weeklyMealPlans,
      };
    });
  };

  const addMessMenu = (menu: MessMenu) => {
    setState((prev) => {
      const messMenus = [...prev.messMenus, menu];
      const weeklyMealPlans = WEEKDAYS.map((day) =>
        generateDailyMealPlan(day, prev.user, prev.preferences, menu)
      );
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncMessMenuToSupabase(prev.user.id, menu);
        void syncMealPlansToSupabase(prev.user.id, weeklyMealPlans);
      }
      return {
        ...prev,
        messMenus,
        activeMessMenuId: menu.id,
        messMenu: menu,
        weeklyMealPlans,
      };
    });
  };

  const selectMessMenu = (id: string) => {
    setState((prev) => {
      const found = prev.messMenus.find((m) => m.id === id);
      if (!found) return prev;
      const weeklyMealPlans = WEEKDAYS.map((day) =>
        generateDailyMealPlan(day, prev.user, prev.preferences, found)
      );
      return {
        ...prev,
        activeMessMenuId: found.id,
        messMenu: found,
        weeklyMealPlans,
      };
    });
  };

  const regenerateMealPlans = (day?: Weekday) => {
    setState((prev) => {
      const weeklyMealPlans = day
        ? prev.weeklyMealPlans.map((p) =>
            p.day === day
              ? generateDailyMealPlan(
                  day,
                  prev.user,
                  prev.preferences,
                  prev.messMenu
                )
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

  const updateBrowserNotifications = (
    patch: Partial<BrowserNotificationSettings>
  ) => {
    setState((prev) => ({
      ...prev,
      browserNotifications: { ...prev.browserNotifications, ...patch },
    }));
  };

  const createConversation = (title?: string): string => {
    const id = `conv-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const newConv: ChatConversation = {
      id,
      title: title || "New Conversation",
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    setState((prev) => {
      const conversations = [newConv, ...prev.conversations];
      if (supabaseEnabled && !prev.isDemoMode) {
        void syncConversationToSupabase(prev.user.id, newConv);
      }
      return {
        ...prev,
        conversations,
        activeConversationId: id,
        chatMessages: [],
      };
    });
    return id;
  };

  const selectConversation = (id: string) => {
    setState((prev) => {
      if (!prev.conversations.some((c) => c.id === id)) return prev;
      return {
        ...prev,
        activeConversationId: id,
        chatMessages: deriveActiveMessages(prev.conversations, id),
      };
    });
  };

  const deleteConversation = (id: string) => {
    setState((prev) => {
      const remaining = prev.conversations.filter((c) => c.id !== id);
      const nextConvs =
        remaining.length > 0 ? remaining : [makeDefaultConversation()];
      const nextActive =
        prev.activeConversationId === id
          ? nextConvs[0].id
          : prev.activeConversationId;
      if (supabaseEnabled && !prev.isDemoMode) {
        void deleteConversationFromSupabase(prev.user.id, id);
      }
      return {
        ...prev,
        conversations: nextConvs,
        activeConversationId: nextActive,
        chatMessages: deriveActiveMessages(nextConvs, nextActive),
      };
    });
  };

  const clearActiveConversation = () => {
    setState((prev) => {
      const conversations = prev.conversations.map((c) =>
        c.id === prev.activeConversationId
          ? { ...c, messages: [], updatedAt: new Date().toISOString() }
          : c
      );
      return { ...prev, conversations, chatMessages: [] };
    });
  };

  const appendChatMessages = (
    msgs: ChatMessage[],
    conversationId?: string
  ) => {
    setState((prev) => {
      const targetId = conversationId || prev.activeConversationId;
      const now = new Date().toISOString();
      const conversations = prev.conversations.map((c) => {
        if (c.id !== targetId) return c;
        const firstUserMsg = msgs.find((m) => m.role === "user");
        const autoTitle =
          c.messages.length <= 1 &&
          (c.title === "New Conversation" || c.title === "Wellness & Hostel Chat") &&
          firstUserMsg
            ? firstUserMsg.content.slice(0, 42) +
              (firstUserMsg.content.length > 42 ? "…" : "")
            : c.title;
        const updated: ChatConversation = {
          ...c,
          title: autoTitle,
          updatedAt: now,
          messages: [...c.messages, ...msgs],
        };
        if (supabaseEnabled && !prev.isDemoMode) {
          void syncConversationToSupabase(prev.user.id, updated);
        }
        return updated;
      });
      return {
        ...prev,
        conversations,
        chatMessages: deriveActiveMessages(
          conversations,
          prev.activeConversationId
        ),
      };
    });
  };

  const updateChatMessage = (
    conversationId: string,
    messageId: string,
    patch: Partial<ChatMessage>
  ) => {
    setState((prev) => {
      const conversations = prev.conversations.map((c) => {
        if (c.id !== conversationId) return c;
        const updated: ChatConversation = {
          ...c,
          updatedAt: new Date().toISOString(),
          messages: c.messages.map((m) =>
            m.id === messageId ? { ...m, ...patch } : m
          ),
        };
        if (supabaseEnabled && !prev.isDemoMode && patch.content !== undefined) {
          void syncConversationToSupabase(prev.user.id, updated);
        }
        return updated;
      });
      return {
        ...prev,
        conversations,
        chatMessages: deriveActiveMessages(
          conversations,
          prev.activeConversationId
        ),
      };
    });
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
        setExamWeekMode,
        addScheduleItem,
        updateScheduleItem,
        deleteScheduleItem,
        updateMessMenu,
        addMessMenu,
        selectMessMenu,
        regenerateMealPlans,
        replaceMealInPlan,
        toggleMealComplete,
        toggleHabit,
        logWaterGlass,
        logEnergyRating,
        toggleActivityDayComplete,
        regenerateActivityPlan,
        markNotificationRead,
        updateBrowserNotifications,
        createConversation,
        selectConversation,
        deleteConversation,
        clearActiveConversation,
        appendChatMessages,
        updateChatMessage,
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
