"use client";

import React, { useState } from "react";
import { Send, ShieldCheck, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { getTodayWeekday } from "@/lib/demo-data";

const QUICK_PROMPTS = [
  "How can I balance today's hostel mess meals?",
  "Suggest budget outside food under ₹80",
  "Give me a 20-min hostel room workout around my lectures",
  "How can I wind down for better sleep tonight?",
];

export default function AssistantPage() {
  const {
    user,
    preferences,
    messMenu,
    schedule,
    chatMessages,
    appendChatMessages,
  } = useApp();

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const today = getTodayWeekday();
  const todaySchedule = schedule.filter((s) => s.day === today);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user" as const,
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    appendChatMessages([userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          user,
          preferences,
          messMenu,
          todaySchedule,
          today,
          history: chatMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();
      appendChatMessages([
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content:
            data.reply ||
            "I'm here to help with your mess meals, outside options, and daily routine!",
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch {
      appendChatMessages([
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content:
            "Sorry, I had trouble connecting right now. Please try again in a moment.",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell
      title="AI Wellness Assistant"
      subtitle="Personalized to your mess menu, food budget & college timetable"
    >
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="p-3.5 rounded-2xl bg-[#F3F1EA] border border-[#E4E2D8] text-xs text-[#5E6B63] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#4E7A5B] shrink-0" />
          <span>
            Lifestyle guidance only: HostelFit AI supports healthy hostel routines
            and does not diagnose conditions or prescribe medical treatment.
          </span>
        </div>

        {/* Chat Container */}
        <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 sm:p-6 flex flex-col h-[60vh] min-h-[420px]">
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#4E7A5B] text-white"
                      : "bg-[#FAF9F5] border border-[#E4E2D8] text-[#1F2923]"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4E7A5B] mb-1">
                      <Sparkles className="w-3 h-3" /> HostelFit AI
                    </div>
                  )}
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-[#FAF9F5] border border-[#E4E2D8] text-xs text-[#5E6B63]">
                  Thinking with your timetable &amp; mess menu...
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div className="flex flex-wrap gap-1.5 py-3 border-t border-[#E4E2D8] mt-3">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="px-3 py-1.5 rounded-full bg-[#F3F1EA] hover:bg-[#E7F0EA] text-xs text-[#1F2923] transition"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 pt-1"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about mess meals, budget food, workouts, or study routine..."
              className="flex-1 px-4 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#4E7A5B]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="p-3 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white disabled:opacity-50 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
