"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Camera,
  Check,
  FileText,
  Plus,
  Sparkles,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { MessMenuDay, Weekday } from "@/types";

export default function MessScannerPage() {
  const router = useRouter();
  const { messMenu, messMenus, updateMessMenu, addMessMenu, selectMessMenu } =
    useApp();

  const [days, setDays] = useState<MessMenuDay[]>(messMenu.days);
  const [menuName, setMenuName] = useState(messMenu.name);
  const [selectedDay, setSelectedDay] = useState<Weekday>("Monday");
  const [rawText, setRawText] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [uncertainOcr, setUncertainOcr] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Mess Intelligence: detect repeated dishes and suggest smart pairings
  const messInsights = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of days) {
      for (const dish of [
        ...d.breakfast,
        ...d.lunch,
        ...d.eveningSnack,
        ...d.dinner,
      ]) {
        const clean = dish.trim();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) || 0) + 1);
      }
    }
    const repeated = [...counts.entries()]
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return {
      repeated,
      tip:
        repeated.length > 0
          ? `Repeated staples (${repeated
              .slice(0, 3)
              .map(([n]) => n)
              .join(", ")}) appear often—rotate sides like curd, sprouts, or fresh fruit to keep variety high.`
          : "Great variety across your weekly menu! Pair dal/lentil meals with a fresh salad or fruit.",
    };
  }, [days]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setFileError("Please upload a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 4.5 * 1024 * 1024) {
      setFileError("Image must be under 4.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleScan = async () => {
    setScanning(true);
    setScanMessage(null);
    setUncertainOcr(false);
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
      if (!res.ok) {
        setScanMessage(data.error || "Scan failed. Please check your input.");
        return;
      }
      if (Array.isArray(data.days)) {
        setDays(data.days);
        setUncertainOcr(Boolean(data.uncertain));
        setScanMessage(
          data.note || "Menu extracted! Review and edit any dish below."
        );
      }
    } catch {
      setScanMessage(
        "Could not scan right now—you can edit items manually below."
      );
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
      name: menuName.trim() || "Hostel Mess Weekly Menu",
      days,
      updatedAt: new Date().toISOString(),
      source: imagePreview ? "ocr_scan" : "manual",
    });
    setSaved(true);
    setTimeout(() => {
      router.push("/meals");
    }, 900);
  };

  const handleCreateNewMess = () => {
    const newId = `mess-${crypto.randomUUID()}`;
    const newMenu = {
      id: newId,
      name: `Hostel Mess #${messMenus.length + 1}`,
      updatedAt: new Date().toISOString(),
      source: "manual" as const,
      days,
    };
    addMessMenu(newMenu);
    setMenuName(newMenu.name);
  };

  return (
    <AppShell
      title="Hostel Mess Menu Scanner"
      subtitle="Upload a mess chart photo, paste text, manage multiple messes & inspect dish variety"
    >
      <div className="space-y-6">
        {/* Multi-Mess Selector + Mess Intelligence */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Active Hostel Mess</h2>
              <button
                type="button"
                onClick={handleCreateNewMess}
                className="text-xs font-medium text-[#4E7A5B] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Another Mess
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={messMenu.id}
                onChange={(e) => {
                  selectMessMenu(e.target.value);
                  const found = messMenus.find((m) => m.id === e.target.value);
                  if (found) {
                    setDays(found.days);
                    setMenuName(found.name);
                  }
                }}
                aria-label="Select active hostel mess"
                className="px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs font-medium"
              >
                {messMenus.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={menuName}
                onChange={(e) => setMenuName(e.target.value)}
                aria-label="Mess menu name"
                className="px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs"
              />
            </div>
          </div>

          <div className="bg-[#F3F1EA] rounded-3xl border border-[#E4E2D8] p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#3E6449]">
              <Sparkles className="w-4 h-4" />
              Weekly Mess Intelligence
            </div>
            <p className="text-xs text-[#5E6B63]">{messInsights.tip}</p>
            {messInsights.repeated.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {messInsights.repeated.map(([dish, count]) => (
                  <span
                    key={dish}
                    className="px-2.5 py-0.5 rounded-full bg-white border border-[#E4E2D8] text-[11px] text-[#1F2923]"
                  >
                    {dish} ({count}×)
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Upload & Text Paste */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#E7F0EA] text-[#4E7A5B] flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold">
                  Upload Mess Menu Photo
                </h2>
                <p className="text-xs text-[#5E6B63]">
                  PNG, JPG or WebP (max 4.5 MB)
                </p>
              </div>
            </div>

            <label className="block border-2 border-dashed border-[#D3D0C5] hover:border-[#4E7A5B] rounded-2xl p-6 text-center cursor-pointer bg-[#FAF9F5] transition">
              <Upload className="w-6 h-6 mx-auto text-[#4E7A5B] mb-2" />
              <span className="text-xs font-medium text-[#1F2923] block">
                Click to choose an image (PNG, JPG, WebP)
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>

            {fileError && (
              <p className="text-xs text-red-600">{fileError}</p>
            )}

            {imagePreview && (
              <div className="relative w-full h-48 rounded-2xl border border-[#E4E2D8] overflow-hidden bg-[#FAF9F5]">
                <Image
                  src={imagePreview}
                  alt="Uploaded mess menu preview"
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#FDF3E7] text-[#D98A3C] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold">
                  Or Paste Mess Menu Text
                </h2>
                <p className="text-xs text-[#5E6B63]">
                  Example: &quot;Monday / Breakfast: Poha, Milk / Lunch: Rajma,
                  Rice&quot;
                </p>
              </div>
            </div>

            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                "Monday\nBreakfast: Poha, Boiled Egg, Tea\nLunch: Rajma, Rice, Roti, Raita\nDinner: Moong Dal, Aloo Gobhi, Roti"
              }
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
          <div
            className={`p-3.5 rounded-2xl border text-xs flex items-center gap-2 ${
              uncertainOcr
                ? "bg-[#FDF3E7] border-[#F0D7B8] text-[#9A5B1A]"
                : "bg-[#E7F0EA] border-[#DCE8DF] text-[#3E6449]"
            }`}
          >
            {uncertainOcr && <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{scanMessage}</span>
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
                Separate multiple dishes with commas. AI meal plans update
                automatically when saved.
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
