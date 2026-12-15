"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Droplets, Flame, Moon, Sparkles, Utensils } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";

export default function ProgressPage() {
  const { progressRecords, habits, toggleHabit } = useApp();

  const totalActivityMins = progressRecords.reduce(
    (s, r) => s + r.activityMinutes,
    0
  );
  const avgSleep = (
    progressRecords.reduce((s, r) => s + r.sleepHours, 0) /
    Math.max(1, progressRecords.length)
  ).toFixed(1);
  const avgWater = (
    progressRecords.reduce((s, r) => s + r.waterGlasses, 0) /
    Math.max(1, progressRecords.length)
  ).toFixed(1);
  const avgEnergy = (
    progressRecords.reduce((s, r) => s + r.energyRating, 0) /
    Math.max(1, progressRecords.length)
  ).toFixed(1);

  return (
    <AppShell
      title="Progress & Habit Insights"
      subtitle="Supportive weekly trends for movement, sleep, hydration & energy"
    >
      <div className="space-y-6">
        {/* Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-[#5E6B63]">Weekly Movement</span>
              <Flame className="w-4 h-4 text-[#4E7A5B]" />
            </div>
            <p className="text-2xl font-semibold tabular-nums">
              {totalActivityMins} <span className="text-xs font-normal">min</span>
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-[#5E6B63]">Avg Sleep</span>
              <Moon className="w-4 h-4 text-[#49516F]" />
            </div>
            <p className="text-2xl font-semibold tabular-nums">
              {avgSleep} <span className="text-xs font-normal">hrs</span>
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-[#5E6B63]">Avg Hydration</span>
              <Droplets className="w-4 h-4 text-[#4A7C9B]" />
            </div>
            <p className="text-2xl font-semibold tabular-nums">
              {avgWater} <span className="text-xs font-normal">glasses</span>
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-[#5E6B63]">Avg Energy</span>
              <Sparkles className="w-4 h-4 text-[#D98A3C]" />
            </div>
            <p className="text-2xl font-semibold tabular-nums">
              {avgEnergy} <span className="text-xs font-normal">/ 5</span>
            </p>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly Activity Minutes */}
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-5 sm:p-6">
            <h2 className="text-base font-semibold mb-1">
              Weekly Activity Minutes
            </h2>
            <p className="text-xs text-[#5E6B63] mb-4">
              Every gentle walk or room stretch counts
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progressRecords}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E2D8" />
                  <XAxis dataKey="dayLabel" tick={{ fontSize: 12, fill: "#5E6B63" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#5E6B63" }} />
                  <Tooltip />
                  <Bar
                    dataKey="activityMinutes"
                    name="Activity (min)"
                    fill="#4E7A5B"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sleep & Energy Trend */}
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-5 sm:p-6">
            <h2 className="text-base font-semibold mb-1">
              Sleep Routine (Hours / Night)
            </h2>
            <p className="text-xs text-[#5E6B63] mb-4">
              Consistent sleep supports focus and recovery
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={progressRecords}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E2D8" />
                  <XAxis dataKey="dayLabel" tick={{ fontSize: 12, fill: "#5E6B63" }} />
                  <YAxis domain={[5, 9.5]} tick={{ fontSize: 12, fill: "#5E6B63" }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="sleepHours"
                    name="Sleep (hrs)"
                    stroke="#4A7C9B"
                    fill="#EAF2F7"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Meal Consistency & Hydration */}
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-1">
              <Utensils className="w-4 h-4 text-[#D98A3C]" />
              <h2 className="text-base font-semibold">
                Meal Consistency &amp; Hydration
              </h2>
            </div>
            <p className="text-xs text-[#5E6B63] mb-4">
              Balanced meals completed (out of 5) &amp; daily water glasses
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progressRecords}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E2D8" />
                  <XAxis dataKey="dayLabel" tick={{ fontSize: 12, fill: "#5E6B63" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#5E6B63" }} />
                  <Tooltip />
                  <Bar
                    dataKey="mealsConsistentCount"
                    name="Meals on track"
                    fill="#D98A3C"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="waterGlasses"
                    name="Water (glasses)"
                    fill="#4A7C9B"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily Energy & Habit Completion */}
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-semibold mb-1">
                Today&apos;s Habit Check-In
              </h2>
              <p className="text-xs text-[#5E6B63] mb-4">
                No streaks pressure—just gentle daily check-ins
              </p>
              <div className="space-y-2">
                {habits.map((h) => (
                  <label
                    key={h.id}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#FAF9F5] border border-[#E4E2D8]/80 text-xs sm:text-sm cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={h.completed}
                      onChange={() => toggleHabit(h.id)}
                      className="accent-[#4E7A5B]"
                    />
                    <span className={h.completed ? "text-[#3E6449] font-medium" : ""}>
                      {h.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
