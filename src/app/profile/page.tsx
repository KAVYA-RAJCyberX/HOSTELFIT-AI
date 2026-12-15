"use client";

import React, { useState } from "react";
import { CheckCircle2, LogOut, RotateCcw, Settings2, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { OnboardingWizard } from "@/components/OnboardingWizard";
import { useApp } from "@/context/AppContext";
import { isMinorUser } from "@/lib/planner-engine";

export default function ProfilePage() {
  const { user, preferences, isDemoMode, signOut, resetDemoData } = useApp();
  const [editing, setEditing] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  return (
    <AppShell
      title="Your Profile & Preferences"
      subtitle="Update your hostel facilities, dietary needs, and college timetable anytime"
    >
      <div className="space-y-6">
        {savedToast && (
          <div className="p-3.5 rounded-2xl bg-[#E7F0EA] border border-[#DCE8DF] text-sm text-[#3E6449] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Preferences saved! Your meal plan, schedule, and activity calendar have been updated.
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
