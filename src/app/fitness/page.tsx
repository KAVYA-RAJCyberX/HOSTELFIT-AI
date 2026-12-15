"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  Dumbbell,
  MapPin,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { EXERCISE_LIBRARY, getTodayWeekday } from "@/lib/demo-data";
import { ExerciseCategory, ExerciseLocation } from "@/types";

export default function FitnessPage() {
  const {
    preferences,
    weeklyActivityPlan,
    toggleActivityDayComplete,
    regenerateActivityPlan,
  } = useApp();

  const today = getTodayWeekday();
  const [tab, setTab] = useState<"calendar" | "library">("calendar");
  const [locationFilter, setLocationFilter] = useState<"all" | ExerciseLocation>(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<"all" | ExerciseCategory>(
    "all"
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredLibrary = EXERCISE_LIBRARY.filter((ex) => {
    if (locationFilter !== "all" && ex.location !== locationFilter) return false;
    if (categoryFilter !== "all" && ex.category !== categoryFilter) return false;
    return true;
  });

  return (
    <AppShell
      title="Exercise & Movement Planner"
      subtitle={`Adapted to your ${preferences.availableExerciseSpace.replace("_", " ")} space & ${preferences.comfortableActivityDurationMin}-min comfort window`}
    >
      <div className="space-y-6">
        {/* Top Controls */}
        <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab("calendar")}
              className={`px-4 py-2 rounded-2xl text-xs font-medium transition ${
                tab === "calendar"
                  ? "bg-[#4E7A5B] text-white"
                  : "bg-[#F3F1EA] text-[#5E6B63]"
              }`}
            >
              Weekly Activity Calendar
            </button>
            <button
              onClick={() => setTab("library")}
              className={`px-4 py-2 rounded-2xl text-xs font-medium transition ${
                tab === "library"
                  ? "bg-[#4E7A5B] text-white"
                  : "bg-[#F3F1EA] text-[#5E6B63]"
              }`}
            >
              Activity Library ({EXERCISE_LIBRARY.length})
            </button>
          </div>

          <button
            onClick={regenerateActivityPlan}
            className="px-4 py-2 rounded-2xl bg-[#E7F0EA] hover:bg-[#DCE8DF] text-[#3E6449] text-xs font-medium flex items-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Adapt to Timetable
          </button>
        </div>

        {tab === "calendar" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {weeklyActivityPlan.map((dayPlan) => {
              const isToday = dayPlan.day === today;
              return (
                <div
                  key={dayPlan.day}
                  className={`rounded-3xl border p-5 flex flex-col justify-between gap-4 transition ${
                    isToday
                      ? "bg-white border-[#4E7A5B] shadow-[0_4px_18px_rgba(78,122,91,0.10)]"
                      : "bg-white border-[#E4E2D8]"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <h2 className="font-semibold text-base">{dayPlan.day}</h2>
                        {isToday && (
                          <span className="px-2 py-0.5 rounded-full bg-[#4E7A5B] text-white text-[10px] font-medium">
                            Today
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => toggleActivityDayComplete(dayPlan.day)}
                        aria-label={`Mark ${dayPlan.day} activity completed`}
                        className="text-[#4E7A5B]"
                      >
                        {dayPlan.completed ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <Circle className="w-5 h-5 text-[#B7B4A8]" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#5E6B63]">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-medium ${
                          dayPlan.isRestDay
                            ? "bg-[#EAF2F7] text-[#3B647E]"
                            : "bg-[#E7F0EA] text-[#3E6449]"
                        }`}
                      >
                        {dayPlan.isRestDay ? "Rest & Recovery" : dayPlan.focusTitle}
                      </span>
                      <span className="tabular-nums">{dayPlan.totalMinutes} min</span>
                    </div>

                    {dayPlan.recommendedSlot && (
                      <p className="text-xs text-[#5E6B63] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#4E7A5B]" />
                        Suggested window: {dayPlan.recommendedSlot}
                      </p>
                    )}

                    <div className="space-y-2 pt-1">
                      {dayPlan.exercises.map((ex) => (
                        <div
                          key={ex.id}
                          className="p-3 rounded-2xl bg-[#FAF9F5] border border-[#E4E2D8]/80"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold">{ex.name}</span>
                            <span className="text-[11px] text-[#5E6B63] capitalize">
                              {ex.difficulty}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#5E6B63] mt-1">
                            {ex.instructions[0]}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => toggleActivityDayComplete(dayPlan.day)}
                    className={`w-full py-2 rounded-2xl text-xs font-medium transition ${
                      dayPlan.completed
                        ? "bg-[#E7F0EA] text-[#3E6449]"
                        : "bg-[#F3F1EA] hover:bg-[#E7F0EA] text-[#1F2923]"
                    }`}
                  >
                    {dayPlan.completed ? "Completed ✓" : "Mark Session Done"}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          /* Activity Library */
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 flex flex-wrap gap-3">
              <select
                value={locationFilter}
                onChange={(e) =>
                  setLocationFilter(e.target.value as typeof locationFilter)
                }
                aria-label="Filter by location"
                className="px-3.5 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs font-medium"
              >
                <option value="all">All Locations</option>
                <option value="hostel_room">Hostel Room</option>
                <option value="home">Home</option>
                <option value="outdoor">Outdoor / Campus</option>
                <option value="gym">Gym</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as typeof categoryFilter)
                }
                aria-label="Filter by category"
                className="px-3.5 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs font-medium"
              >
                <option value="all">All Categories</option>
                <option value="walking">Walking</option>
                <option value="beginner_strength">Beginner Strength</option>
                <option value="yoga">Yoga</option>
                <option value="stretching">Stretching</option>
                <option value="cardio">Cardio</option>
                <option value="mobility">Mobility</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredLibrary.map((ex) => {
                const expanded = expandedId === ex.id;
                return (
                  <div
                    key={ex.id}
                    className="bg-white rounded-3xl border border-[#E4E2D8] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap gap-1.5 mb-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#E7F0EA] text-[#3E6449] text-[11px] font-medium capitalize">
                            {ex.category.replace("_", " ")}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F3F1EA] text-[#5E6B63] text-[11px] flex items-center gap-1 capitalize">
                            <MapPin className="w-3 h-3" />
                            {ex.location.replace("_", " ")}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold">{ex.name}</h3>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-[#FAF9F5] border border-[#E4E2D8] text-xs font-medium tabular-nums">
                        {ex.durationMin}m · {ex.difficulty}
                      </span>
                    </div>

                    <p className="text-xs text-[#5E6B63]">{ex.benefits}</p>

                    <div className="text-xs text-[#5E6B63] flex items-center gap-1.5">
                      <Dumbbell className="w-3.5 h-3.5 text-[#4E7A5B]" />
                      Equipment: <strong className="text-[#1F2923]">{ex.equipmentNeeded}</strong>
                    </div>

                    <button
                      onClick={() => setExpandedId(expanded ? null : ex.id)}
                      className="text-xs font-medium text-[#4E7A5B] hover:underline"
                    >
                      {expanded ? "Hide instructions" : "View step-by-step instructions →"}
                    </button>

                    {expanded && (
                      <div className="pt-2 border-t border-[#E4E2D8] space-y-2">
                        <ol className="list-decimal list-inside space-y-1 text-xs text-[#1F2923]">
                          {ex.instructions.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                        {ex.lowImpactAlternative && (
                          <div className="p-2.5 rounded-2xl bg-[#FAF9F5] text-xs text-[#5E6B63] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#4E7A5B]" />
                            Gentle alternative: {ex.lowImpactAlternative}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
