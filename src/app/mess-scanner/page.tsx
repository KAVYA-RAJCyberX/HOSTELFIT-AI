"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  FileText,
  Sparkles,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { MessMenuDay, Weekday } from "@/types";

export default function MessScannerPage() {
  const router = useRouter();
  const { messMenu, updateMessMenu } = useApp();

  const [days, setDays] = useState<MessMenuDay[]>(messMenu.days);
  const [selectedDay, setSelectedDay] = useState<Weekday>("Monday");
  const [rawText, setRawText] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleScan = async () => {
    setScanning(true);
    setScanMessage(null);
    try {
      const res = await fetch("/api/ai/mess-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: imagePreview || undefined,
          rawText: rawText.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (Array.isArray(data.days)) {
        setDays(data.days);
        setScanMessage(
          data.note || "Menu extracted! Review and edit any dish below."
        );
      }
    } catch {
      setScanMessage("Could not scan right now—you can edit items manually below.");
    } finally {
      setScanning(false);
    }
  };

  const currentDayObj = days.find((d) => d.day === selectedDay) || days[0];

  const updateSlot = (
    slot: "breakfast" | "lunch" | "eveningSnack" | "dinner",
    value: string
  ) => {
    const items = value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setDays((prev) =>
      prev.map((d) => (d.day === selectedDay ? { ...d, [slot]: items } : d))
    );
  };

  const handleSaveMenu = () => {
    updateMessMenu({
      ...messMenu,
      days,
      updatedAt: new Date().toISOString(),
      source: imagePreview ? "ocr_scan" : "manual",
    });
    setSaved(true);
    setTimeout(() => {
      router.push("/meals");
    }, 900);
  };

  return (
    <AppShell
      title="Hostel Mess Menu Scanner"
      subtitle="Upload a mess chart photo or paste text—then edit any dish by day"
    >
      <div className="space-y-6">
        {/* Upload & Text Paste */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#E7F0EA] text-[#4E7A5B] flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold">Upload Mess Menu Photo</h2>
                <p className="text-xs text-[#5E6B63]">
                  Works with notice-board photos or screenshots
                </p>
              </div>
            </div>

            <label className="block border-2 border-dashed border-[#D3D0C5] hover:border-[#4E7A5B] rounded-2xl p-6 text-center cursor-pointer bg-[#FAF9F5] transition">
              <Upload className="w-6 h-6 mx-auto text-[#4E7A5B] mb-2" />
              <span className="text-xs font-medium text-[#1F2923] block">
                Click to choose an image (PNG, JPG)
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>

            {imagePreview && (
              <img
                src={imagePreview}
                alt="Uploaded mess menu preview"
                className="w-full max-h-48 object-contain rounded-2xl border border-[#E4E2D8]"
              />
            )}
          </div>

          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#FDF3E7] text-[#D98A3C] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold">Or Paste Mess Menu Text</h2>
                <p className="text-xs text-[#5E6B63]">
                  Example: &quot;Monday / Breakfast: Poha, Milk / Lunch: Rajma, Rice&quot;
                </p>
              </div>
            </div>

            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={"Monday\nBreakfast: Poha, Boiled Egg, Tea\nLunch: Rajma, Rice, Roti, Raita\nDinner: Moong Dal, Aloo Gobhi, Roti"}
              className="w-full p-3.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs focus:outline-none focus:ring-2 focus:ring-[#4E7A5B]"
            />

            <button
              onClick={handleScan}
              disabled={scanning}
              className="w-full py-2.5 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-sm font-medium flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {scanning ? "Extracting Menu..." : "Extract & Organize by Day"}
            </button>
          </div>
        </div>

        {scanMessage && (
          <div className="p-3.5 rounded-2xl bg-[#E7F0EA] border border-[#DCE8DF] text-xs text-[#3E6449]">
            {scanMessage}
          </div>
        )}

        {/* Day-by-Day Editor */}
        <div className="bg-white rounded-3xl border border-[#E4E2D8] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">
                Review &amp; Edit Weekly Mess Menu
              </h2>
              <p className="text-xs text-[#5E6B63]">
                Separate multiple dishes with commas. AI meal plans update automatically when saved.
              </p>
            </div>
            <button
              onClick={handleSaveMenu}
              className="px-5 py-2.5 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-sm font-medium flex items-center gap-2 transition"
            >
              <Check className="w-4 h-4" />
              {saved ? "Saved! Updating Meals..." : "Save Mess Menu"}
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {days.map((d) => (
              <button
                key={d.day}
                onClick={() => setSelectedDay(d.day)}
                className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  selectedDay === d.day
                    ? "bg-[#1F2923] text-white"
                    : "bg-[#F3F1EA] text-[#5E6B63]"
                }`}
              >
                {d.day}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(
              [
                ["breakfast", "Breakfast"],
                ["lunch", "Lunch"],
                ["eveningSnack", "Evening Snack"],
                ["dinner", "Dinner"],
              ] as const
            ).map(([slotKey, label]) => (
              <div key={slotKey}>
                <label className="block text-xs font-semibold text-[#5E6B63] mb-1.5">
                  {label}
                </label>
                <input
                  type="text"
                  value={currentDayObj[slotKey].join(", ")}
                  onChange={(e) => updateSlot(slotKey, e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
