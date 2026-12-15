"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  Camera,
  Dumbbell,
  Leaf,
  MessageCircleHeart,
  Sparkles,
  Store,
  Utensils,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

const FEATURES = [
  {
    icon: Utensils,
    title: "AI Hostel Mess Meal Planner",
    desc: "Turns your actual hostel mess menu into balanced 5-meal daily & 7-day plans with affordable swaps.",
  },
  {
    icon: Camera,
    title: "Mess Menu Scanner",
    desc: "Upload a photo or paste your weekly mess chart—edit extracted items and personalize instantly.",
  },
  {
    icon: Store,
    title: "Eat Smart Outside",
    desc: "Budget-friendly street, canteen & delivery picks with allergens, ingredients, and smart substitutions.",
  },
  {
    icon: Dumbbell,
    title: "Hostel-Room & Campus Fitness",
    desc: "Gentle, beginner-friendly workouts, yoga, and walking plans adapted to your room space and energy.",
  },
  {
    icon: CalendarClock,
    title: "AI Schedule Generator",
    desc: "Finds free slots around lectures, practicals, and study hours without disturbing meals or sleep.",
  },
  {
    icon: MessageCircleHeart,
    title: "Personal AI Wellness Assistant",
    desc: "Context-aware guidance for food swaps, budget eats, and daily routines—never restrictive or clinical.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { enterDemoMode, isAuthenticated } = useApp();

  const handleDemo = () => {
    enterDemoMode();
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1F2923]">
      {/* Header */}
      <header className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-[#4E7A5B] text-white flex items-center justify-center shadow-sm">
            <Leaf className="w-5 h-5" />
          </div>
          <span className="font-semibold text-lg tracking-tight">HostelFit AI</span>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="px-4 py-2 rounded-full bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-sm font-medium transition"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="px-4 py-2 rounded-full text-sm font-medium text-[#5E6B63] hover:text-[#1F2923] transition"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 rounded-full bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-sm font-medium transition"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-16 sm:pt-16 sm:pb-24">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E7F0EA] text-[#3E6449] text-xs font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            Built for college &amp; university hostel life
          </span>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.12] mb-5">
            Healthy routines around{" "}
            <span className="text-[#4E7A5B]">mess food, lectures,</span> and real
            student budgets.
          </h1>
          <p className="text-base sm:text-lg text-[#5E6B63] leading-relaxed mb-8 max-w-2xl">
            HostelFit AI helps you plan balanced daily meals from your hostel mess,
            discover nutritious outside options, schedule gentle movement between
            classes, and track sleep &amp; hydration—without restrictive diets or
            pressure.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleDemo}
              className="px-6 py-3.5 rounded-full bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-sm font-medium transition flex items-center gap-2 shadow-sm"
            >
              Try Interactive Demo
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              href="/signup"
              className="px-6 py-3.5 rounded-full bg-white border border-[#E4E2D8] hover:bg-[#F3F1EA] text-sm font-medium transition"
            >
              Create Free Account
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-14">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white rounded-3xl border border-[#E4E2D8] p-6 shadow-[0_2px_12px_rgba(31,41,35,0.03)] hover:shadow-[0_6px_20px_rgba(31,41,35,0.06)] transition"
              >
                <div className="w-10 h-10 rounded-2xl bg-[#E7F0EA] text-[#4E7A5B] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-semibold text-base mb-1.5">{f.title}</h2>
                <p className="text-sm text-[#5E6B63] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
