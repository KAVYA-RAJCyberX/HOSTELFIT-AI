"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { WEEKDAYS, getTodayWeekday } from "@/lib/demo-data";
import { ScheduleItemType, Weekday } from "@/types";

const TYPE_STYLE: Record<ScheduleItemType, string> = {
  lecture: "bg-[#F3F1EA] text-[#5E6B63]",
  practical: "bg-[#F3F1EA] text-[#5E6B63]",
  study: "bg-[#EAF2F7] text-[#3B647E]",
  meal: "bg-[#FDF3E7] text-[#9A5B1A]",
  exercise: "bg-[#E7F0EA] text-[#3E6449]",
  break: "bg-[#FAF9F5] text-[#5E6B63]",
  sleep: "bg-[#EEF0F6] text-[#49516F]",
  hydration: "bg-[#EAF2F7] text-[#3B647E]",
};

export default function PlannerPage() {
  const {
    preferences,
    schedule,
    toggleScheduleComplete,
    regenerateSchedule,
    addScheduleItem,
    deleteScheduleItem,
  } = useApp();

  const [selectedDay, setSelectedDay] = useState<Weekday>(getTodayWeekday());
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<ScheduleItemType>("study");
  const [newStart, setNewStart] = useState("16:30");
  const [newEnd, setNewEnd] = useState("17:15");
  const [newNotes, setNewNotes] = useState("");

  const dayItems = schedule.filter((s) => s.day === selectedDay);
  const isHoliday = preferences.weeklyHolidays.includes(selectedDay);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addScheduleItem({
      day: selectedDay,
      title: newTitle.trim(),
      type: newType,
      startTime: newStart,
      endTime: newEnd,
      completed: false,
      notes: newNotes.trim() || undefined,
    });
    setNewTitle("");
    setNewNotes("");
    setShowAdd(false);
  };

  return (
    <AppShell
      title="AI Schedule Generator"
      subtitle="Smartly fits meals, movement, and study around your lectures & sleep"
    >
      <div className="space-y-6">
        {/* Top Controls */}
        <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            {WEEKDAYS.map((day) => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  selectedDay === day
                    ? "bg-[#1F2923] text-white"
                    : "bg-[#F3F1EA] text-[#5E6B63] hover:bg-[#E7F0EA]"
                }`}
              >
                {day.slice(0, 3)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAdd((s) => !s)}
              className="px-4 py-2 rounded-2xl border border-[#E4E2D8] hover:bg-[#F3F1EA] text-xs font-medium flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Block
            </button>
            <button
              onClick={regenerateSchedule}
              className="px-4 py-2 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-xs font-medium flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Auto-Sync Free Slots
            </button>
          </div>
        </div>

        {/* Add Custom Block Form */}
        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-3xl border border-[#E4E2D8] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#5E6B63] mb-1">
                Activity Title
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Evening Walk or Physics Lab"
                className="w-full px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1">
                Category
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as ScheduleItemType)}
                className="w-full px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              >
                <option value="lecture">Lecture</option>
                <option value="practical">Practical</option>
                <option value="study">Study</option>
                <option value="meal">Meal</option>
                <option value="exercise">Exercise</option>
                <option value="break">Break</option>
              </select>
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium text-[#5E6B63] mb-1">
                  Start
                </label>
                <input
                  type="time"
                  value={newStart}
                  onChange={(e) => setNewStart(e.target.value)}
                  className="w-full px-2 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-medium text-[#5E6B63] mb-1">
                  End
                </label>
                <input
                  type="time"
                  value={newEnd}
                  onChange={(e) => setNewEnd(e.target.value)}
                  className="w-full px-2 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="py-2.5 px-4 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-sm font-medium"
            >
              Save Block
            </button>
          </form>
        )}

        {/* Day Banner */}
        <div className="p-4 rounded-3xl bg-[#E7F0EA]/70 border border-[#DCE8DF] flex items-center justify-between gap-3 text-xs text-[#3E6449]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              {isHoliday
                ? `${selectedDay} is marked as a weekly holiday—lectures are paused and movement is scheduled gently.`
                : `${selectedDay}: Exercise and meals are placed in conflict-free windows outside your lectures and practicals.`}
            </span>
          </div>
          <span className="font-semibold whitespace-nowrap">
            {dayItems.length} blocks
          </span>
        </div>

        {/* Schedule List */}
        <div className="bg-white rounded-3xl border border-[#E4E2D8] p-5 sm:p-6 space-y-3">
          {dayItems.map((item) => (
            <div
              key={item.id}
              className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 ${
                item.completed
                  ? "bg-[#FAF9F5] border-[#E4E2D8] opacity-70"
                  : "bg-white border-[#E4E2D8]"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <button
                  onClick={() => toggleScheduleComplete(item.id)}
                  aria-label="Toggle completed"
                  className="mt-0.5 text-[#4E7A5B] shrink-0"
                >
                  {item.completed ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#B7B4A8]" />
                  )}
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-medium ${
                        item.completed ? "line-through text-[#5E6B63]" : ""
                      }`}
                    >
                      {item.title}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                        TYPE_STYLE[item.type]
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
              </div>

              <button
                onClick={() => deleteScheduleItem(item.id)}
                aria-label="Delete schedule item"
                className="p-2 rounded-xl text-[#5E6B63] hover:bg-red-50 hover:text-red-600 transition shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
