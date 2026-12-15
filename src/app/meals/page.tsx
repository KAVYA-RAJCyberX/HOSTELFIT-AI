"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  Circle,
  Info,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { WEEKDAYS, getTodayWeekday } from "@/lib/demo-data";
import { MEAL_CATEGORY_LABELS, isMinorUser } from "@/lib/planner-engine";
import { PlannedMeal, Weekday } from "@/types";

export default function MealsPage() {
  const {
    user,
    preferences,
    messMenu,
    weeklyMealPlans,
    regenerateMealPlans,
    replaceMealInPlan,
    toggleMealComplete,
  } = useApp();

  const [selectedDay, setSelectedDay] = useState<Weekday>(getTodayWeekday());
  const [viewMode, setViewMode] = useState<"day" | "week">("day");
  const [dietFilter, setDietFilter] = useState<
    "all" | "vegetarian" | "non-vegetarian" | "vegan"
  >("all");
  const [loadingAI, setLoadingAI] = useState(false);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [aiBanner, setAiBanner] = useState<string | null>(null);

  const currentPlan =
    weeklyMealPlans.find((p) => p.day === selectedDay) || weeklyMealPlans[0];

  const handleGenerateTodayAI = async () => {
    setLoadingAI(true);
    setAiBanner(null);
    try {
      const res = await fetch("/api/ai/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          day: selectedDay,
          user,
          preferences,
          messMenu,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.plan?.meals) {
          data.plan.meals.forEach((m: PlannedMeal) => {
            replaceMealInPlan(selectedDay, m.id, m);
          });
          setAiBanner(
            data.source === "openai"
              ? `Fresh OpenAI meal plan generated for ${selectedDay}!`
              : `Refreshed ${selectedDay}'s plan from your mess menu & budget.`
          );
        }
      } else {
        regenerateMealPlans(selectedDay);
      }
    } catch {
      regenerateMealPlans(selectedDay);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleReplaceMeal = async (meal: PlannedMeal) => {
    setReplacingId(meal.id);
    try {
      const res = await fetch("/api/ai/meal-replacement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          day: selectedDay,
          currentMeal: {
            id: meal.id,
            category: meal.category,
            title: meal.title,
            affordableAlternative: meal.affordableAlternative,
          },
          dietaryPreference: user.dietaryPreference,
          allergies: user.allergies,
          budgetInr: preferences.dailyFoodBudgetInr,
          ageRange: user.ageRange,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const candidate: PlannedMeal | undefined = data.meal;
        if (candidate && candidate.title !== meal.title) {
          replaceMealInPlan(selectedDay, meal.id, candidate);
          setReplacingId(null);
          return;
        }
      }
      replaceMealInPlan(selectedDay, meal.id, {
        ...meal,
        title: meal.affordableAlternative.split("(")[0].trim(),
        source: "outside",
        whySuggested: `Swapped to a budget-friendly alternative suited to your ₹${preferences.dailyFoodBudgetInr}/day budget.`,
        affordableAlternative: meal.title,
      });
    } finally {
      setReplacingId(null);
    }
  };

  const filteredMeals = currentPlan.meals.filter((m) =>
    dietFilter === "all" ? true : m.dietType === dietFilter
  );

  return (
    <AppShell
      title="AI Meal Planner"
      subtitle="Balanced meals built around your hostel mess, budget & college timetable"
    >
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setViewMode("day")}
              className={`px-4 py-2 rounded-2xl text-xs font-medium transition ${
                viewMode === "day"
                  ? "bg-[#4E7A5B] text-white"
                  : "bg-[#F3F1EA] text-[#5E6B63]"
              }`}
            >
              Daily Plan
            </button>
            <button
              onClick={() => setViewMode("week")}
              className={`px-4 py-2 rounded-2xl text-xs font-medium transition ${
                viewMode === "week"
                  ? "bg-[#4E7A5B] text-white"
                  : "bg-[#F3F1EA] text-[#5E6B63]"
              }`}
            >
              7-Day Overview
            </button>

            <select
              value={dietFilter}
              onChange={(e) =>
                setDietFilter(e.target.value as typeof dietFilter)
              }
              aria-label="Filter by dietary preference"
              className="px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs font-medium"
            >
              <option value="all">All ({user.dietaryPreference})</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="non-vegetarian">Non-Vegetarian</option>
              <option value="vegan">Vegan</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/mess-scanner"
              className="px-4 py-2 rounded-2xl border border-[#E4E2D8] hover:bg-[#F3F1EA] text-xs font-medium flex items-center gap-1.5 transition"
            >
              <Camera className="w-3.5 h-3.5 text-[#4E7A5B]" />
              Mess Menu Scanner
            </Link>
            <button
              onClick={handleGenerateTodayAI}
              disabled={loadingAI}
              className="px-4 py-2 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-xs font-medium flex items-center gap-1.5 transition disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {loadingAI ? "Generating..." : "Regenerate Today"}
            </button>
            <button
              onClick={() => regenerateMealPlans()}
              className="px-3.5 py-2 rounded-2xl bg-[#E7F0EA] hover:bg-[#DCE8DF] text-[#3E6449] text-xs font-medium flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh 7-Day Plan
            </button>
          </div>
        </div>

        {isMinorUser(user) && (
          <div className="p-3.5 rounded-2xl bg-[#E7F0EA] border border-[#DCE8DF] text-xs text-[#3E6449] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Age-appropriate nutrition active: balanced meals for growth and focus—no calorie deficits or meal-skipping.
          </div>
        )}

        {aiBanner && (
          <div className="p-3.5 rounded-2xl bg-[#E7F0EA] border border-[#DCE8DF] text-xs text-[#3E6449]">
            {aiBanner}
          </div>
        )}

        {viewMode === "day" ? (
          <>
            {/* Day Selector Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {WEEKDAYS.map((day) => (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition ${
                    selectedDay === day
                      ? "bg-[#1F2923] text-white"
                      : "bg-white border border-[#E4E2D8] text-[#5E6B63] hover:bg-[#F3F1EA]"
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>

            {/* Meal Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMeals.map((meal) => (
                <div
                  key={meal.id}
                  className="bg-white rounded-3xl border border-[#E4E2D8] p-5 shadow-[0_2px_12px_rgba(31,41,35,0.03)] flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-1 rounded-full bg-[#FDF3E7] text-[#9A5B1A] text-[11px] font-semibold uppercase tracking-wide">
                        {MEAL_CATEGORY_LABELS[meal.category]}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#F3F1EA] text-[#5E6B63] capitalize">
                          {meal.source.replace("_", " ")}
                        </span>
                        <button
                          onClick={() => toggleMealComplete(selectedDay, meal.id)}
                          aria-label="Mark meal completed"
                          className="text-[#4E7A5B]"
                        >
                          {meal.completed ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : (
                            <Circle className="w-5 h-5 text-[#B7B4A8]" />
                          )}
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-semibold mb-1.5">{meal.title}</h3>

                    <p className="text-xs text-[#5E6B63] mb-3">
                      <strong className="text-[#1F2923]">Why suggested:</strong>{" "}
                      {meal.whySuggested}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {meal.ingredients.map((ing, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-0.5 rounded-full bg-[#FAF9F5] border border-[#E4E2D8] text-[11px] text-[#5E6B63]"
                        >
                          {ing}
                        </span>
                      ))}
                    </div>

                    {meal.nutritionInfo && (
                      <div className="p-2.5 rounded-2xl bg-[#FAF9F5] text-xs text-[#5E6B63] flex items-start gap-2 mb-2">
                        <Info className="w-3.5 h-3.5 text-[#4E7A5B] shrink-0 mt-0.5" />
                        <span>
                          {meal.nutritionInfo}
                          {meal.verifiedNutritionAvailable
                            ? " (Verified estimate)"
                            : ""}
                        </span>
                      </div>
                    )}

                    <div className="p-2.5 rounded-2xl bg-[#F3F1EA] text-xs text-[#5E6B63] flex items-start gap-2">
                      <Wallet className="w-3.5 h-3.5 text-[#4E7A5B] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#1F2923]">Affordable swap:</strong>{" "}
                        {meal.affordableAlternative}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E4E2D8] flex items-center justify-between">
                    <span className="text-xs font-medium text-[#5E6B63]">
                      Extra cost:{" "}
                      <strong className="text-[#1F2923]">
                        {meal.estimatedCostInr === 0
                          ? "Included in Mess"
                          : `~₹${meal.estimatedCostInr}`}
                      </strong>
                    </span>
                    <button
                      onClick={() => handleReplaceMeal(meal)}
                      disabled={replacingId === meal.id}
                      className="px-3 py-1.5 rounded-xl bg-[#E7F0EA] hover:bg-[#DCE8DF] text-[#3E6449] text-xs font-medium flex items-center gap-1.5 transition"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          replacingId === meal.id ? "animate-spin" : ""
                        }`}
                      />
                      Replace Meal
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* 7-Day Overview */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {weeklyMealPlans.map((dayPlan) => (
              <div
                key={dayPlan.day}
                className="bg-white rounded-3xl border border-[#E4E2D8] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{dayPlan.day}</h3>
                  <button
                    onClick={() => {
                      setSelectedDay(dayPlan.day);
                      setViewMode("day");
                    }}
                    className="text-xs text-[#4E7A5B] font-medium hover:underline"
                  >
                    Open Day →
                  </button>
                </div>
                <div className="space-y-2">
                  {dayPlan.meals.map((m) => (
                    <div
                      key={m.id}
                      className="p-2.5 rounded-2xl bg-[#FAF9F5] border border-[#E4E2D8]/60"
                    >
                      <span className="text-[10px] font-semibold uppercase text-[#5E6B63]">
                        {MEAL_CATEGORY_LABELS[m.category]}
                      </span>
                      <p className="text-xs font-medium text-[#1F2923] truncate">
                        {m.title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
