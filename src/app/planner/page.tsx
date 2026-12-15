"use client";

import React, { useState } from "react";
import {
  BookOpenCheck,
  Check,
  CheckCircle2,
  Circle,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { WEEKDAYS, getTodayWeekday } from "@/lib/demo-data";
import {
  ImportedTimetableSlot,
  ScheduleItemType,
  TimeBlock,
  Weekday,
} from "@/types";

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
    examWeekMode,
    setExamWeekMode,
    updatePreferences,
    toggleScheduleComplete,
    regenerateSchedule,
    addScheduleItem,
    deleteScheduleItem,
  } = useApp();

  const [selectedDay, setSelectedDay] = useState<Weekday>(getTodayWeekday());
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<ScheduleItemType>("study");
  const [newStart, setNewStart] = useState("16:30");
  const [newEnd, setNewEnd] = useState("17:15");
  const [newNotes, setNewNotes] = useState("");

  // Timetable Import state
  const [importFileDataUrl, setImportFileDataUrl] = useState<string | null>(
    null
  );
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importNote, setImportNote] = useState<string | null>(null);
  const [importedSlots, setImportedSlots] = useState<ImportedTimetableSlot[]>(
    []
  );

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4.5 * 1024 * 1024) {
      setImportNote("File must be under 4.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImportFileDataUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleExtractTimetable = async () => {
    setImporting(true);
    setImportNote(null);
    try {
      const res = await fetch("/api/ai/timetable-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileDataUrl: importFileDataUrl || undefined,
          rawText: importText.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportNote(data.error || "Could not extract timetable.");
        return;
      }
      if (Array.isArray(data.slots)) {
        setImportedSlots(data.slots);
        setImportNote(data.note || "Review extracted classes below before saving.");
      }
    } catch {
      setImportNote("Network error during timetable extraction.");
    } finally {
      setImporting(false);
    }
  };

  const handleSaveImportedSlots = () => {
    if (importedSlots.length === 0) return;

    const newLectures: TimeBlock[] = [];
    const newPracticals: TimeBlock[] = [];
    const newStudy: TimeBlock[] = [];

    for (const s of importedSlots) {
      const blk: TimeBlock = {
        id: `imp-${crypto.randomUUID()}`,
        label: s.location ? `${s.subject} (${s.location})` : s.subject,
        startTime: s.startTime,
        endTime: s.endTime,
        days: [s.day],
      };
      if (s.type === "practical") newPracticals.push(blk);
      else if (s.type === "study") newStudy.push(blk);
      else newLectures.push(blk);
    }

    updatePreferences({
      lectureBlocks:
        newLectures.length > 0 ? newLectures : preferences.lectureBlocks,
      practicalBlocks:
        newPracticals.length > 0 ? newPracticals : preferences.practicalBlocks,
      studyBlocks: newStudy.length > 0 ? newStudy : preferences.studyBlocks,
    });

    setImportedSlots([]);
    setShowImport(false);
    setImportNote(null);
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

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExamWeekMode(!examWeekMode)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-medium flex items-center gap-1.5 border transition ${
                examWeekMode
                  ? "bg-[#FDF3E7] border-[#D98A3C] text-[#9A5B1A]"
                  : "bg-white border-[#E4E2D8] text-[#5E6B63] hover:bg-[#F3F1EA]"
              }`}
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              Exam Week: {examWeekMode ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => setShowImport((s) => !s)}
              className="px-4 py-2 rounded-2xl border border-[#E4E2D8] hover:bg-[#F3F1EA] text-xs font-medium flex items-center gap-1.5 transition"
            >
              <Upload className="w-3.5 h-3.5 text-[#4E7A5B]" />
              Import Timetable
            </button>
            <button
              type="button"
              onClick={() => setShowAdd((s) => !s)}
              className="px-4 py-2 rounded-2xl border border-[#E4E2D8] hover:bg-[#F3F1EA] text-xs font-medium flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Block
            </button>
            <button
              type="button"
              onClick={regenerateSchedule}
              className="px-4 py-2 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-xs font-medium flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Auto-Sync Free Slots
            </button>
          </div>
        </div>

        {/* Timetable Import Panel */}
        {showImport && (
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold">
                  Import College Timetable (Image, PDF, or Text)
                </h2>
                <p className="text-xs text-[#5E6B63]">
                  Extract subjects, days, and timings—then review before saving.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="text-xs text-[#5E6B63] hover:underline"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="border-2 border-dashed border-[#D3D0C5] hover:border-[#4E7A5B] rounded-2xl p-5 text-center cursor-pointer bg-[#FAF9F5] transition flex flex-col items-center justify-center">
                <Upload className="w-5 h-5 text-[#4E7A5B] mb-1.5" />
                <span className="text-xs font-medium">
                  Upload Timetable Image (PNG/JPG) or PDF
                </span>
                {importFileDataUrl && (
                  <span className="text-[11px] text-[#4E7A5B] mt-1">
                    File selected ✓
                  </span>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <textarea
                rows={4}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={
                  "Or paste lines like:\nMonday 09:00-10:30 Data Structures Lecture\nTuesday 14:00-16:00 DBMS Lab"
                }
                className="p-3 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs"
              />
            </div>

            <button
              type="button"
              onClick={handleExtractTimetable}
              disabled={importing}
              className="px-5 py-2.5 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-xs font-medium flex items-center gap-2 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {importing ? "Extracting..." : "Extract Timetable"}
            </button>

            {importNote && (
              <p className="text-xs text-[#3E6449] bg-[#E7F0EA] p-3 rounded-2xl">
                {importNote}
              </p>
            )}

            {importedSlots.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-[#E4E2D8]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    Review Extracted Classes ({importedSlots.length})
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveImportedSlots}
                    className="px-4 py-2 rounded-2xl bg-[#4E7A5B] text-white text-xs font-medium flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Save to Timetable
                  </button>
                </div>

                <div className="space-y-2">
                  {importedSlots.map((slot, idx) => (
                    <div
                      key={slot.id}
                      className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-2.5 rounded-2xl bg-[#FAF9F5] border border-[#E4E2D8] text-xs items-center"
                    >
                      <select
                        value={slot.day}
                        onChange={(e) => {
                          const next = [...importedSlots];
                          next[idx] = {
                            ...slot,
                            day: e.target.value as Weekday,
                          };
                          setImportedSlots(next);
                        }}
                        className="px-2 py-1.5 rounded-xl border border-[#E4E2D8] bg-white"
                      >
                        {WEEKDAYS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={slot.subject}
                        onChange={(e) => {
                          const next = [...importedSlots];
                          next[idx] = { ...slot, subject: e.target.value };
                          setImportedSlots(next);
                        }}
                        className="sm:col-span-2 px-2 py-1.5 rounded-xl border border-[#E4E2D8] bg-white"
                      />
                      <input
                        type="time"
                        value={slot.startTime}
                        onChange={(e) => {
                          const next = [...importedSlots];
                          next[idx] = { ...slot, startTime: e.target.value };
                          setImportedSlots(next);
                        }}
                        className="px-2 py-1.5 rounded-xl border border-[#E4E2D8] bg-white"
                      />
                      <input
                        type="time"
                        value={slot.endTime}
                        onChange={(e) => {
                          const next = [...importedSlots];
                          next[idx] = { ...slot, endTime: e.target.value };
                          setImportedSlots(next);
                        }}
                        className="px-2 py-1.5 rounded-xl border border-[#E4E2D8] bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImportedSlots(
                            importedSlots.filter((x) => x.id !== slot.id)
                          )
                        }
                        className="text-red-600 hover:underline text-right pr-2"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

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
              {examWeekMode
                ? `Exam-Week Mode active: keeping movement gentle (15 min) while protecting meals, study blocks, and sleep.`
                : isHoliday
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
