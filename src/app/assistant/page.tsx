"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Eraser,
  MessageSquarePlus,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { MarkdownMessage } from "@/components/MarkdownMessage";
import { useApp } from "@/context/AppContext";
import { buildAssistantContextFromApp } from "@/lib/ai-assistant";
import { callSpringBackend } from "@/lib/backend-client";
import { getTodayWeekday } from "@/lib/demo-data";

const SUGGESTED_PROMPTS = [
  "I have lectures from 9 AM to 4 PM. How should I organize my meals?",
  "I don't like today's mess food. What else can I eat within my budget?",
  "Explain the difference between carbohydrates and protein.",
  "I have practical exams this week. Can you adjust my routine?",
];

export default function AssistantPage() {
  const {
    user,
    preferences,
    messMenu,
    schedule,
    conversations,
    activeConversationId,
    chatMessages,
    createConversation,
    selectConversation,
    deleteConversation,
    clearActiveConversation,
    appendChatMessages,
    updateChatMessage,
  } = useApp();

  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const today = getTodayWeekday();
  const todaySchedule = schedule.filter((s) => s.day === today);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, streaming]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    setErrorMsg(null);
    const convId = activeConversationId;
    const nowIso = new Date().toISOString();
    const userMsgId = `u-${crypto.randomUUID()}`;
    const assistantMsgId = `a-${crypto.randomUUID()}`;

    const historySnapshot = chatMessages.slice(-12).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    appendChatMessages(
      [
        {
          id: userMsgId,
          role: "user",
          content: trimmed,
          timestamp: nowIso,
        },
        {
          id: assistantMsgId,
          role: "assistant",
          content: "",
          timestamp: nowIso,
        },
      ],
      convId
    );
    setInput("");
    setStreaming(true);

    try {
      // Prefer Spring Boot REST API when NEXT_PUBLIC_API_BASE_URL & Supabase JWT are available
      const springRes = await callSpringBackend<{
        reply: string;
        source: "openai" | "fallback";
        providerUnavailable?: boolean;
      }>("/api/v1/ai/chat", {
        method: "POST",
        body: JSON.stringify({ message: trimmed }),
      });

      if (springRes) {
        if (!springRes.ok) {
          setErrorMsg(springRes.error);
          updateChatMessage(convId, assistantMsgId, {
            content: `Unable to get a response right now: ${springRes.error}`,
            source: "fallback",
          });
        } else {
          if (springRes.data.providerUnavailable) {
            setErrorMsg("Live AI is temporarily unavailable on the Spring Boot backend.");
          }
          updateChatMessage(convId, assistantMsgId, {
            content: springRes.data.reply,
            source: springRes.data.source || "openai",
          });
        }
        return;
      }

      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          stream: true,
          today,
          history: historySnapshot,
          context: buildAssistantContextFromApp({
            user,
            preferences,
            messMenu,
            todaySchedule,
            today,
          }),
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const msg =
          errJson.error || `Request failed (${res.status}). Please try again.`;
        setErrorMsg(msg);
        updateChatMessage(convId, assistantMsgId, {
          content: `Unable to get a response right now: ${msg}`,
          source: "fallback",
        });
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let sseBuffer = "";
        let accumulated = "";
        let lastSource: "openai" | "fallback" = "openai";

        const processLine = (line: string) => {
          if (!line.startsWith("data: ")) return;
          try {
            const evt = JSON.parse(line.slice(6));
            if (evt.error) {
              setErrorMsg(String(evt.error));
            }
            if (evt.delta) {
              accumulated += evt.delta;
              if (evt.source) lastSource = evt.source;
              updateChatMessage(convId, assistantMsgId, {
                content: accumulated,
                source: lastSource,
              });
            }
          } catch {
            // Ignore malformed SSE payload
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          sseBuffer += decoder.decode(value, { stream: true });
          const lines = sseBuffer.split("\n");
          sseBuffer = lines.pop() ?? "";
          for (const line of lines) {
            processLine(line);
          }
        }
        if (sseBuffer.trim()) {
          processLine(sseBuffer);
        }

        if (!accumulated.trim()) {
          updateChatMessage(convId, assistantMsgId, {
            content:
              "I couldn't generate a response for that message. Please click Retry.",
            source: "fallback",
          });
        }
      } else {
        const data = await res.json();
        if (data.error) setErrorMsg(String(data.error));
        updateChatMessage(convId, assistantMsgId, {
          content:
            data.reply ||
            "I couldn't generate a response. Please click Retry.",
          source: data.source || "openai",
        });
      }
    } catch {
      const msg = "Network error while contacting the AI assistant.";
      setErrorMsg(msg);
      updateChatMessage(convId, assistantMsgId, {
        content: `${msg} Please check your connection and click Retry.`,
        source: "fallback",
      });
    } finally {
      setStreaming(false);
    }
  };

  const handleRetryLast = () => {
    const lastUser = [...chatMessages].reverse().find((m) => m.role === "user");
    if (lastUser) {
      void sendMessage(lastUser.content);
    }
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  return (
    <AppShell
      title="HostelFit AI Assistant"
      subtitle="General conversational AI personalized with your hostel context when relevant"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Conversation History Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-3xl border border-[#E4E2D8] p-4 flex flex-col gap-3 h-fit">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5E6B63]">
              Conversations
            </span>
            <button
              type="button"
              onClick={() => createConversation()}
              className="px-2.5 py-1.5 rounded-xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-xs font-medium flex items-center gap-1 transition"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              New
            </button>
          </div>

          <div className="space-y-1.5 max-h-64 lg:max-h-[420px] overflow-y-auto">
            {conversations.map((c) => {
              const active = c.id === activeConversationId;
              return (
                <div
                  key={c.id}
                  className={`group flex items-center justify-between gap-1.5 px-3 py-2 rounded-2xl text-xs transition ${
                    active
                      ? "bg-[#E7F0EA] text-[#3E6449] font-medium"
                      : "bg-[#FAF9F5] text-[#5E6B63] hover:bg-[#F3F1EA]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectConversation(c.id)}
                    className="flex-1 text-left truncate"
                  >
                    {c.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteConversation(c.id)}
                    aria-label={`Delete ${c.title}`}
                    className="p-1 rounded-lg opacity-70 hover:opacity-100 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Main Chat Area */}
        <div className="lg:col-span-9 space-y-3">
          <div className="p-3.5 rounded-2xl bg-[#F3F1EA] border border-[#E4E2D8] text-xs text-[#5E6B63] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#4E7A5B] shrink-0" />
              <span>
                Educational &amp; lifestyle guidance only—not medical diagnosis or
                prescriptions. Ask any question naturally.
              </span>
            </div>
            <button
              type="button"
              onClick={clearActiveConversation}
              className="px-2.5 py-1 rounded-xl bg-white border border-[#E4E2D8] hover:bg-[#FAF9F5] text-[11px] font-medium text-[#1F2923] flex items-center gap-1 shrink-0"
            >
              <Eraser className="w-3 h-3" /> Clear
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-2">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={handleRetryLast}
                className="px-2.5 py-1 rounded-xl bg-white border border-red-200 font-medium flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Retry
              </button>
            </div>
          )}

          <div className="bg-white rounded-3xl border border-[#E4E2D8] p-4 sm:p-6 flex flex-col h-[62vh] min-h-[440px]">
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {chatMessages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center px-4 text-[#5E6B63]">
                  <Sparkles className="w-7 h-7 text-[#4E7A5B] mb-2" />
                  <p className="text-sm font-medium text-[#1F2923]">
                    Start a new conversation
                  </p>
                  <p className="text-xs mt-1 max-w-md">
                    Ask anything about hostel meals, study routines, exam-week
                    schedules, nutrition concepts, or general topics.
                  </p>
                </div>
              )}

              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                      msg.role === "user"
                        ? "bg-[#4E7A5B] text-white text-sm whitespace-pre-wrap"
                        : "bg-[#FAF9F5] border border-[#E4E2D8] text-[#1F2923]"
                    }`}
                  >
                    {msg.role === "assistant" ? (
                      <>
                        <div className="flex items-center justify-between gap-4 mb-1.5">
                          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4E7A5B]">
                            <Sparkles className="w-3 h-3" />
                            HostelFit AI
                            {msg.source === "fallback" && (
                              <span className="px-1.5 py-0.5 rounded bg-[#FDF3E7] text-[#9A5B1A] text-[10px]">
                                Offline Fallback
                              </span>
                            )}
                          </span>
                          {msg.content && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleCopy(msg.id, msg.content)}
                                aria-label="Copy response"
                                className="p-1 rounded-lg text-[#5E6B63] hover:bg-[#E4E2D8]/50 transition"
                              >
                                {copiedId === msg.id ? (
                                  <Check className="w-3.5 h-3.5 text-[#4E7A5B]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={handleRetryLast}
                                aria-label="Retry response"
                                className="p-1 rounded-lg text-[#5E6B63] hover:bg-[#E4E2D8]/50 transition"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        {msg.content ? (
                          <MarkdownMessage content={msg.content} />
                        ) : (
                          <span className="text-xs text-[#5E6B63] animate-pulse">
                            Thinking...
                          </span>
                        )}
                      </>
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            {/* Suggested Prompts */}
            <div className="flex flex-wrap gap-1.5 py-3 border-t border-[#E4E2D8] mt-3">
              {SUGGESTED_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  disabled={streaming}
                  className="px-3 py-1.5 rounded-full bg-[#F3F1EA] hover:bg-[#E7F0EA] text-xs text-[#1F2923] transition text-left disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Multiline Composer (Enter to send, Shift+Enter for newline) */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="flex items-end gap-2 pt-1"
            >
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything... (Enter to send, Shift + Enter for new line)"
                className="flex-1 px-4 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#4E7A5B]"
              />
              <button
                type="submit"
                disabled={streaming || !input.trim()}
                aria-label="Send message"
                className="p-3 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white disabled:opacity-50 transition shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
