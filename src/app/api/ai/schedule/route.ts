import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateWeeklySchedule } from "@/lib/planner-engine";
import {
  authenticateApiRequest,
  checkRateLimit,
  parseJsonWithLimit,
} from "@/lib/security";
import type { UserPreferences } from "@/types";

const ScheduleRequestSchema = z.object({
  preferences: z.custom<UserPreferences>(),
  examWeekMode: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (!auth.ok) return auth.response;

  const rate = checkRateLimit(`schedule:${auth.userId}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many schedule requests." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const parsed = await parseJsonWithLimit(req, ScheduleRequestSchema, 64 * 1024);
  if (!parsed.ok) return parsed.response;

  const { preferences, examWeekMode } = parsed.data;
  const adjustedPrefs: UserPreferences = examWeekMode
    ? {
        ...preferences,
        comfortableActivityDurationMin: Math.min(
          15,
          preferences.comfortableActivityDurationMin || 15
        ),
      }
    : preferences;

  const schedule = generateWeeklySchedule(adjustedPrefs);
  return NextResponse.json({
    schedule,
    examWeekMode,
    note: examWeekMode
      ? "Exam-week mode: kept movement gentle (15 min) and preserved study, meal, and sleep blocks."
      : "Generated conflict-free weekly schedule.",
  });
}
