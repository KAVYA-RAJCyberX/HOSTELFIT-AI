"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  CalendarClock,
  Camera,
  Dumbbell,
  Home,
  Leaf,
  LogOut,
  MessageCircleHeart,
  Sparkles,
  Store,
  User,
  Utensils,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

const MOBILE_NAV = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/meals", label: "Meals", icon: Utensils },
  { href: "/fitness", label: "Fitness", icon: Dumbbell },
  { href: "/planner", label: "Planner", icon: CalendarClock },
  { href: "/profile", label: "Profile", icon: User },
];

const DESKTOP_SECONDARY = [
  { href: "/mess-scanner", label: "Mess Scanner", icon: Camera },
  { href: "/outside-food", label: "Eat Smart Outside", icon: Store },
  { href: "/progress", label: "Progress & Habits", icon: BarChart3 },
  { href: "/assistant", label: "AI Wellness Chat", icon: MessageCircleHeart },
];

export function AppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isAuthenticated,
    isLoading,
    isDemoMode,
    user,
    notifications,
    markNotificationRead,
    signOut,
  } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E7F0EA] flex items-center justify-center text-[#4E7A5B] animate-pulse">
            <Leaf className="w-6 h-6" />
          </div>
          <p className="text-sm text-[#5E6B63]">Loading your HostelFit space...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1F2923] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-[#FFFFFF] border-r border-[#E4E2D8] px-4 py-6 justify-between z-30">
        <div className="space-y-6">
          <Link href="/dashboard" className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-2xl bg-[#4E7A5B] text-white flex items-center justify-center shadow-sm">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <span className="font-semibold text-lg tracking-tight block leading-none">
                HostelFit AI
              </span>
              <span className="text-xs text-[#5E6B63]">Student Wellness</span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="space-y-1">
            <p className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#5E6B63] mb-2">
              Core
            </p>
            {MOBILE_NAV.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all ${
                    active
                      ? "bg-[#E7F0EA] text-[#3E6449]"
                      : "text-[#5E6B63] hover:bg-[#F3F1EA] hover:text-[#1F2923]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <nav aria-label="Tools navigation" className="space-y-1">
            <p className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#5E6B63] mb-2">
              Modules & AI
            </p>
            {DESKTOP_SECONDARY.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all ${
                    active
                      ? "bg-[#E7F0EA] text-[#3E6449]"
                      : "text-[#5E6B63] hover:bg-[#F3F1EA] hover:text-[#1F2923]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-[#E4E2D8]">
          {isDemoMode && (
            <div className="px-3 py-2 rounded-2xl bg-[#F3F1EA] text-xs text-[#5E6B63] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#4E7A5B] shrink-0" />
              <span>Demo Mode active</span>
            </div>
          )}
          <div className="flex items-center justify-between px-2">
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{user.fullName}</p>
              <p className="text-xs text-[#5E6B63] truncate">{user.email}</p>
            </div>
            <button
              onClick={() => signOut()}
              title="Log out"
              aria-label="Log out"
              className="p-2 rounded-xl text-[#5E6B63] hover:bg-[#F3F1EA] hover:text-[#1F2923] transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-68 flex flex-col min-h-screen pb-24 lg:pb-10">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-[#FAF9F5]/90 backdrop-blur-md border-b border-[#E4E2D8]/70 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="lg:hidden w-9 h-9 rounded-xl bg-[#4E7A5B] text-white flex items-center justify-center shrink-0"
              aria-label="HostelFit AI Home"
            >
              <Leaf className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              {title ? (
                <h1 className="text-lg sm:text-xl font-semibold tracking-tight truncate">
                  {title}
                </h1>
              ) : (
                <span className="text-lg font-semibold tracking-tight">
                  HostelFit AI
                </span>
              )}
              {subtitle && (
                <p className="text-xs sm:text-sm text-[#5E6B63] truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/outside-food"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3F1EA] hover:bg-[#E7F0EA] text-xs font-medium text-[#1F2923] transition"
            >
              <Store className="w-3.5 h-3.5 text-[#4E7A5B]" />
              Eat Smart Outside
            </Link>
            <Link
              href="/assistant"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E7F0EA] hover:bg-[#DCE8DF] text-xs font-medium text-[#3E6449] transition"
            >
              <MessageCircleHeart className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Assistant</span>
              <span className="sm:hidden">AI</span>
            </Link>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-full bg-white border border-[#E4E2D8] hover:bg-[#F3F1EA] transition"
              >
                <Bell className="w-4 h-4 text-[#1F2923]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#4E7A5B] text-white text-[10px] font-semibold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-3xl border border-[#E4E2D8] shadow-lg p-4 z-40">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold">Reminders</span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="p-1 rounded-lg hover:bg-[#F3F1EA]"
                      aria-label="Close notifications"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => markNotificationRead(n.id)}
                        className={`w-full text-left p-3 rounded-2xl border transition ${
                          n.read
                            ? "bg-[#FAF9F5] border-transparent opacity-75"
                            : "bg-[#E7F0EA]/60 border-[#DCE8DF]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#1F2923]">
                            {n.title}
                          </span>
                          <span className="text-[11px] text-[#5E6B63]">
                            {n.time}
                          </span>
                        </div>
                        <p className="text-xs text-[#5E6B63] mt-1">{n.message}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 sections) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#E4E2D8] px-2 py-2 flex items-center justify-around z-30"
      >
        {MOBILE_NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl text-[11px] font-medium transition ${
                active
                  ? "text-[#4E7A5B] bg-[#E7F0EA]"
                  : "text-[#5E6B63] hover:text-[#1F2923]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
