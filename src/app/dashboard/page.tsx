"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Droplets,
  Dumbbell,
  Flame,
  Moon,
  Plus,
  Sparkles,
  Store,
  Utensils,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { getTodayWeekday } from "@/lib/demo-data";
import { MEAL_CATEGORY_LABELS } from "@/lib/planner-engine";

function getGreeting(): string {
  if (typeof window === "undefined") return "Welcome";
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatTodayDate(): string {
  if (typeof window === "undefined") return "Today";
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

const SLOT_BADGE: Record<string, string> = {
  lecture: "bg-[#F3F1EA] text-[#5E6B63]",
  practical: "bg-[#F3F1EA] text-[#5E6B63]",
  study: "bg-[#EAF2F7] text-[#3B647E]",
  meal: "bg-[#FDF3E7] text-[#9A5B1A]",
  exercise: "bg-[#E7F0EA] text-[#3E6449]",
  sleep: "bg-[#EEF0F6] text-[#49516F]",
  break: "bg-[#FAF9F5] text-[#5E6B63]",
};

export default function DashboardPage() {
  const {
    user,
    preferences,
    schedule,
    weeklyMealPlans,
    weeklyActivityPlan,
    habits,
    progressRecords,
    toggleScheduleComplete,
    toggleHabit,
    logWaterGlass,
    logEnergyRating,
  } = useApp();

  const today = getTodayWeekday();
  const todaySchedule = schedule.filter((s) => s.day === today);
  const todayMealPlan =
    weeklyMealPlans.find((m) => m.day === today) || weeklyMealPlans[0];
  const todayActivity =
    weeklyActivityPlan.find((a) => a.day === today) || weeklyActivityPlan[0];
  const todayProgress = progressRecords[progressRecords.length - 1];

  const completedScheduleCount = todaySchedule.filter((s) => s.completed).length;
  const completedHabitsCount = habits.filter((h) => h.completed).length;

  // Determine next meal reminder
  const nowHHMM =
    typeof window === "undefined"
      ? "08:00"
      : new Date().toTimeString().slice(0, 5);
  const nextMealSlot =
    todaySchedule.find((s) => s.type === "meal" && s.startTime >= nowHHMM) ||
    todaySchedule.find((s) => s.type === "meal");

  const nextMealPlanItem =
    todayMealPlan?.meals.find((m) => !m.completed) || todayMealPlan?.meals[0];

  // Weekly consistency
  const weeklyActivityMins = progressRecords.reduce(
    (sum, r) => sum + r.activityMinutes,
    0
  );
  const avgSleep = (
    progressRecords.reduce((sum, r) => sum + r.sleepHours, 0) /
    Math.max(1, progressRecords.length)
  ).toFixed(1);

  return (
    <AppShell
      title={`${getGreeting()}, ${user.fullName.split(" ")[0]}`}
      subtitle={`${formatTodayDate()} · Balanced hostel routine`}
    >
      <div className="space-y-6">
        {/* Top Wellness Summary Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Next Meal Reminder */}
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 shadow-[0_2px_12px_rgba(31,41,35,0.03)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#5E6B63]">Next Meal</span>
              <span className="w-8 h-8 rounded-2xl bg-[#FDF3E7] text-[#D98A3C] flex items-center justify-center">
                <Utensils className="w-4 h-4" />
              </span>
            </div>
            <p className="text-sm font-semibold truncate">
              {nextMealPlanItem?.title || "Hostel Mess Meal"}
            </p>
            <p className="text-xs text-[#5E6B63] mt-1">
              {nextMealSlot ? `Around ${nextMealSlot.startTime}` : "On schedule"}
            </p>
          </div>

          {/* Activity Recommendation */}
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 shadow-[0_2px_12px_rgba(31,41,35,0.03)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#5E6B63]">
                Today&apos;s Movement
              </span>
              <span className="w-8 h-8 rounded-2xl bg-[#E7F0EA] text-[#4E7A5B] flex items-center justify-center">
                <Dumbbell className="w-4 h-4" />
              </span>
            </div>
            <p className="text-sm font-semibold truncate">
              {todayActivity?.focusTitle || "Gentle Walk"}
            </p>
            <p className="text-xs text-[#5E6B63] mt-1">
              {todayActivity?.totalMinutes || 20} min ·{" "}
              {todayActivity?.recommendedSlot || "Free window"}
            </p>
          </div>

          {/* Hydration Reminder */}
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 shadow-[0_2px_12px_rgba(31,41,35,0.03)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#5E6B63]">Hydration</span>
              <span className="w-8 h-8 rounded-2xl bg-[#EAF2F7] text-[#4A7C9B] flex items-center justify-center">
                <Droplets className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold tabular-nums">
                  {todayProgress?.waterGlasses ?? 5} / 8
                </p>
                <p className="text-[11px] text-[#5E6B63]">glasses today</p>
              </div>
              <button
                onClick={() => logWaterGlass(1)}
                className="px-2.5 py-1.5 rounded-xl bg-[#EAF2F7] hover:bg-[#DCEAF3] text-[#3B647E] text-xs font-medium flex items-center gap-1 transition"
                aria-label="Add one glass of water"
              >
                <Plus className="w-3.5 h-3.5" /> 1
              </button>
            </div>
          </div>

          {/* Sleep Schedule */}
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 shadow-[0_2px_12px_rgba(31,41,35,0.03)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#5E6B63]">
                Sleep Schedule
              </span>
              <span className="w-8 h-8 rounded-2xl bg-[#EEF0F6] text-[#49516F] flex items-center justify-center">
                <Moon className="w-4 h-4" />
              </span>
            </div>
            <p className="text-sm font-semibold tabular-nums">
              {preferences.sleepTime} → {preferences.wakeUpTime}
            </p>
            <p className="text-xs text-[#5E6B63] mt-1">
              7-day avg: {avgSleep} hrs/night
            </p>
          </div>
        </div>

        {/* Main Grid: Timeline + Habits & Meals */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Daily Routine Timeline */}
          <section className="lg:col-span-7 bg-white rounded-3xl border border-[#E4E2D8] p-5 sm:p-6 shadow-[0_2px_12px_rgba(31,41,35,0.03)]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-semibold">
                  Today&apos;s Routine Timeline
                </h2>
                <p className="text-xs text-[#5E6B63]">
                  {completedScheduleCount} of {todaySchedule.length} blocks completed
                </p>
              </div>
              <Link
                href="/planner"
                className="text-xs font-medium text-[#4E7A5B] hover:underline flex items-center gap-1"
              >
                Edit Timetable <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {todaySchedule.map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggleScheduleComplete(item.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition flex items-start gap-3 ${
                    item.completed
                      ? "bg-[#FAF9F5] border-[#E4E2D8] opacity-70"
                      : "bg-white border-[#E4E2D8] hover:border-[#4E7A5B]/50"
                  }`}
                >
                  <span className="mt-0.5 text-[#4E7A5B] shrink-0">
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#B7B4A8]" />
                    )}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          item.completed ? "line-through text-[#5E6B63]" : ""
                        }`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                          SLOT_BADGE[item.type] || "bg-[#F3F1EA] text-[#5E6B63]"
                        }`}
                      >
                        {item.type}
                      </span>
                    </div>
                    <p className="text-xs text-[#5E6B63] mt-0.5 tabular-nums">
                      {item.startTime} – {item.endTime}
                      {item.notes ? ` · ${item.notes}` : ""}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Right Column: Habits, Meal Highlights, Weekly Consistency */}
          <div className="lg:col-span-5 space-y-6">
            {/* Daily Habit Checklist */}
            <section className="bg-white rounded-3xl border border-[#E4E2D8] p-5 sm:p-6 shadow-[0_2px_12px_rgba(31,41,35,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-base font-semibold">Daily Habit Checklist</h2>
                  <p className="text-xs text-[#5E6B63]">
                    {completedHabitsCount} of {habits.length} completed today
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#E7F0EA] text-[#3E6449] text-xs font-medium">
                  {Math.round((completedHabitsCount / Math.max(1, habits.length)) * 100)}%
                </span>
              </div>

              <div className="space-y-2">
                {habits.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => toggleHabit(h.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-2xl border transition flex items-center gap-3 ${
                      h.completed
                        ? "bg-[#E7F0EA]/50 border-[#DCE8DF]"
                        : "bg-[#FAF9F5] border-transparent hover:border-[#E4E2D8]"
                    }`}
                  >
                    {h.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#4E7A5B] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#B7B4A8] shrink-0" />
                    )}
                    <span
                      className={`text-xs sm:text-sm ${
                        h.completed ? "text-[#3E6449] font-medium" : "text-[#1F2923]"
                      }`}
                    >
                      {h.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Energy Check-in */}
              <div className="mt-4 pt-4 border-t border-[#E4E2D8] flex items-center justify-between">
                <span className="text-xs font-medium text-[#5E6B63]">
                  Today&apos;s Energy:
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => logEnergyRating(rating)}
                      className={`w-7 h-7 rounded-full text-xs font-semibold transition ${
                        (todayProgress?.energyRating ?? 4) >= rating
                          ? "bg-[#4E7A5B] text-white"
                          : "bg-[#F3F1EA] text-[#5E6B63]"
                      }`}
                    >
                      {rating}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Meal Recommendations Snapshot */}
            <section className="bg-white rounded-3xl border border-[#E4E2D8] p-5 sm:p-6 shadow-[0_2px_12px_rgba(31,41,35,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold">Today&apos;s Mess &amp; Meal Plan</h2>
                <Link
                  href="/meals"
                  className="text-xs font-medium text-[#4E7A5B] hover:underline"
                >
                  Full Plan →
                </Link>
              </div>
              <div className="space-y-2.5">
                {todayMealPlan?.meals.slice(0, 3).map((meal) => (
                  <div
                    key={meal.id}
                    className="p-3 rounded-2xl bg-[#FAF9F5] border border-[#E4E2D8]/80"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#5E6B63] mb-0.5">
                      <span className="font-medium uppercase tracking-wide">
                        {MEAL_CATEGORY_LABELS[meal.category]}
                      </span>
                      <span className="capitalize">{meal.source.replace("_", " ")}</span>
                    </div>
                    <p className="text-sm font-medium">{meal.title}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href="/outside-food"
                  className="flex-1 py-2 px-3 rounded-2xl bg-[#F3F1EA] hover:bg-[#E7F0EA] text-xs font-medium text-center flex items-center justify-center gap-1.5 transition"
                >
                  <Store className="w-3.5 h-3.5 text-[#4E7A5B]" />
                  Eat Smart Outside
                </Link>
                <Link
                  href="/assistant"
                  className="flex-1 py-2 px-3 rounded-2xl bg-[#E7F0EA] hover:bg-[#DCE8DF] text-[#3E6449] text-xs font-medium text-center flex items-center justify-center gap-1.5 transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Ask AI Coach
                </Link>
              </div>
            </section>

            {/* Weekly Consistency Summary */}
            <section className="bg-[#F3F1EA] rounded-3xl border border-[#E4E2D8] p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-[#D98A3C]" />
                  <h2 className="text-sm font-semibold">Weekly Consistency</h2>
                </div>
                <Link
                  href="/progress"
                  className="text-xs font-medium text-[#4E7A5B] hover:underline"
                >
                  View Charts →
                </Link>
              </div>
              <p className="text-xs text-[#5E6B63]">
                You&apos;ve logged{" "}
                <strong className="text-[#1F2923]">{weeklyActivityMins} active min</strong>{" "}
                and averaged{" "}
                <strong className="text-[#1F2923]">{avgSleep} hrs sleep</strong> over the
                past 7 days. Steady, small steps count.
              </p>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
