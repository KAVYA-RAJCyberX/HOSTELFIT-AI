"use client";

import React from "react";
import { Leaf } from "lucide-react";
import { OnboardingWizard } from "@/components/OnboardingWizard";

export default function OnboardingPage() {
  return (
    <div className="min-h-screen bg-[#FAF9F5] py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-[#4E7A5B] text-white flex items-center justify-center">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Set Up HostelFit AI</h1>
            <p className="text-xs text-[#5E6B63]">
              5 quick steps to personalize your mess meals, timetable, and routines
            </p>
          </div>
        </div>
        <OnboardingWizard />
      </div>
    </div>
  );
}
