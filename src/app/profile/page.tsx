"use client";

import React, { useState } from "react";
import {
  Bell,
  CheckCircle2,
  LogOut,
  RotateCcw,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { OnboardingWizard } from "@/components/OnboardingWizard";
import { useApp } from "@/context/AppContext";
import { isMinorUser } from "@/lib/planner-engine";

function isWithinQuietHours(start: string, end: string): boolean {
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
  if (start <= end) {
    return hhmm >= start && hhmm <= end;
  }
  return hhmm >= start || hhmm <= end;
}

export default function ProfilePage() {
  const {
    user,
    preferences,
    isDemoMode,
    browserNotifications,
    updateBrowserNotifications,
    signOut,
    resetDemoData,
  } = useApp();
  const [editing, setEditing] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  const handleToggleBrowserNotifs = async () => {
    setNotifStatus(null);
    if (!browserNotifications.enabled) {
      if (typeof window === "undefined" || !("Notification" in window)) {
        setNotifStatus("Browser notifications are not supported on this device.");
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        updateBrowserNotifications({ enabled: true });
        setNotifStatus("Browser reminders enabled! Quiet hours will be respected.");
      } else {
        setNotifStatus("Notification permission was not granted.");
      }
    } else {
      updateBrowserNotifications({ enabled: false });
      setNotifStatus("Browser reminders paused.");
    }
  };

  const handleTestNotification = () => {
    if (
      isWithinQuietHours(
        browserNotifications.quietStart,
        browserNotifications.quietEnd
      )
    ) {
      setNotifStatus(
        `Currently inside quiet hours (${browserNotifications.quietStart}–${browserNotifications.quietEnd}). Reminder suppressed.`
      );
      return;
    }
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("HostelFit AI · Gentle Check-In", {
        body: "Time for a glass of water and a quick stretch between study blocks!",
        icon: "/icon.svg",
      });
      setNotifStatus("Test notification sent!");
    } else {
      setNotifStatus("Enable browser reminders first to send a test notification.");
    }
  };

  return (
    <AppShell
      title="Your Profile & Preferences"
      subtitle="Update your hostel facilities, dietary needs, reminders & college timetable anytime"
    >
      <div className="space-y-6">
        {savedToast && (
          <div className="p-3.5 rounded-2xl bg-[#E7F0EA] border border-[#DCE8DF] text-sm text-[#3E6449] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Preferences saved! Your meal plan, schedule, and activity calendar
            have been updated.
          </div>
        )}

        {/* Summary Card */}
        <div className="bg-white rounded-3xl border border-[#E4E2D8] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-semibold">{user.fullName}</h2>
              {isMinorUser(user) && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E7F0EA] text-[#3E6449] text-xs font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" /> Under-18 Safe Mode
                </span>
              )}
            </div>
            <p className="text-sm text-[#5E6B63]">{user.email}</p>
            <div className="flex flex-wrap gap-2 pt-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-[#F3F1EA] capitalize">
                {user.dietaryPreference}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#F3F1EA] capitalize">
                {preferences.livingSituation.replace("_", " ")}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#F3F1EA]">
                Budget: ₹{preferences.dailyFoodBudgetInr}/day
              </span>
              <span className="px-3 py-1 rounded-full bg-[#F3F1EA]">
                Sleep: {preferences.sleepTime} · Wake: {preferences.wakeUpTime}
              </span>
              {user.allergies.length > 0 && (
                <span className="px-3 py-1 rounded-full bg-[#FDF3E7] text-[#9A5B1A]">
                  Allergies: {user.allergies.join(", ")}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setEditing((e) => !e)}
              className="px-4 py-2.5 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-sm font-medium flex items-center gap-2 transition"
            >
              <Settings2 className="w-4 h-4" />
              {editing ? "Close Editor" : "Edit Onboarding & Timetable"}
            </button>
            {isDemoMode && (
              <button
                onClick={resetDemoData}
                className="px-4 py-2.5 rounded-2xl border border-[#E4E2D8] hover:bg-[#F3F1EA] text-sm font-medium flex items-center gap-2 transition"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Demo
              </button>
            )}
            <button
              onClick={() => signOut()}
              className="px-4 py-2.5 rounded-2xl border border-[#E4E2D8] hover:bg-red-50 hover:text-red-700 text-sm font-medium flex items-center gap-2 transition"
            >
              <LogOut className="w-4 h-4" />
              Log Out
            </button>
          </div>
        </div>

        {/* Browser Notifications & Quiet Hours */}
        <div className="bg-white rounded-3xl border border-[#E4E2D8] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#E7F0EA] text-[#4E7A5B] flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold">
                  Browser Reminders &amp; Quiet Hours
                </h2>
                <p className="text-xs text-[#5E6B63]">
                  Gentle meal, hydration &amp; optional movement nudges—silenced
                  during quiet hours.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleBrowserNotifs}
                className={`px-4 py-2 rounded-2xl text-xs font-medium transition ${
                  browserNotifications.enabled
                    ? "bg-[#E7F0EA] text-[#3E6449]"
                    : "bg-[#4E7A5B] text-white"
                }`}
              >
                {browserNotifications.enabled
                  ? "Reminders Enabled"
                  : "Enable Browser Reminders"}
              </button>
              <button
                type="button"
                onClick={handleTestNotification}
                className="px-3.5 py-2 rounded-2xl border border-[#E4E2D8] hover:bg-[#F3F1EA] text-xs font-medium"
              >
                Test Reminder
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:w-80 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1">
                Quiet Hours Start
              </label>
              <input
                type="time"
                value={browserNotifications.quietStart}
                onChange={(e) =>
                  updateBrowserNotifications({ quietStart: e.target.value })
                }
                className="w-full px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1">
                Quiet Hours End
              </label>
              <input
                type="time"
                value={browserNotifications.quietEnd}
                onChange={(e) =>
                  updateBrowserNotifications({ quietEnd: e.target.value })
                }
                className="w-full px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-xs"
              />
            </div>
          </div>

          {notifStatus && (
            <p className="text-xs text-[#3E6449] bg-[#E7F0EA] p-3 rounded-2xl">
              {notifStatus}
            </p>
          )}
        </div>

        {editing && (
          <OnboardingWizard
            isEditingFromProfile
            onSaved={() => {
              setEditing(false);
              setSavedToast(true);
              setTimeout(() => setSavedToast(false), 4500);
            }}
          />
        )}
      </div>
    </AppShell>
  );
}
