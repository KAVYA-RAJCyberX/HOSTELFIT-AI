import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import { DEMO_MESS_MENU, WEEKDAYS } from "@/lib/demo-data";
import {
  authenticateApiRequest,
  checkRateLimit,
  parseJsonWithLimit,
} from "@/lib/security";
import type { MessMenuDay, Weekday } from "@/types";

const MessScanSchema = z.object({
  imageBase64: z
    .string()
    .max(5_000_000, "Image exceeds 5MB limit")
    .refine(
      (v) =>
        !v ||
        /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(v),
      "Only PNG, JPEG, or WebP images are supported"
    )
    .optional(),
  rawText: z.string().max(15_000).optional(),
});

function parseTextMenuFallback(rawText: string): {
  days: MessMenuDay[];
  uncertain: boolean;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { days: DEMO_MESS_MENU.days, uncertain: true };
  }

  const daysMap = new Map<Weekday, MessMenuDay>();
  for (const day of WEEKDAYS) {
    const base = DEMO_MESS_MENU.days.find((d) => d.day === day)!;
    daysMap.set(day, { ...base });
  }

  let currentDay: Weekday = "Monday";
  let matchedSlots = 0;

  for (const line of lines) {
    const matchedDay = WEEKDAYS.find((d) =>
      line.toLowerCase().includes(d.toLowerCase())
    );
    if (matchedDay) {
      currentDay = matchedDay;
    }

    const entry = daysMap.get(currentDay)!;
    const lower = line.toLowerCase();
    const items = line
      .replace(
        /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)?\s*[:/-]?\s*(breakfast|lunch|snacks?|evening snack|dinner)\s*[:-]\s*/i,
        ""
      )
      .split(/[,|]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (items.length === 0) continue;

    if (lower.includes("breakfast")) {
      entry.breakfast = items;
      matchedSlots++;
    } else if (lower.includes("lunch")) {
      entry.lunch = items;
      matchedSlots++;
    } else if (lower.includes("snack")) {
      entry.eveningSnack = items;
      matchedSlots++;
    } else if (lower.includes("dinner")) {
      entry.dinner = items;
      matchedSlots++;
    }
  }

  return {
    days: WEEKDAYS.map((d) => daysMap.get(d)!),
    uncertain: matchedSlots < 2,
  };
}

export async function POST(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (!auth.ok) return auth.response;

  const rate = checkRateLimit(`mess-scan:${auth.userId}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many scan requests. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const parsed = await parseJsonWithLimit(req, MessScanSchema, 5_500_000);
  if (!parsed.ok) return parsed.response;

  const { imageBase64, rawText } = parsed.data;
  if (!imageBase64 && !rawText?.trim()) {
    return NextResponse.json(
      { error: "Please upload a mess menu image or paste menu text." },
      { status: 400 }
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const hasKey = Boolean(
    apiKey && !apiKey.includes("your-openai-api-key") && apiKey.trim().length > 10
  );

  if (!hasKey) {
    const result = rawText
      ? parseTextMenuFallback(rawText)
      : { days: DEMO_MESS_MENU.days, uncertain: true };
    return NextResponse.json({
      days: result.days,
      uncertain: result.uncertain,
      source: imageBase64 ? "ocr-demo-template" : "text-parser",
      note: imageBase64
        ? "Live Vision OCR requires OPENAI_API_KEY in .env.local. Loaded editable template—please review and adjust dishes below."
        : result.uncertain
        ? "Some menu lines were ambiguous. Please review and edit any dishes below before saving."
        : "Extracted from your pasted menu text. Review and edit any items below.",
    });
  }

  try {
    const openai = new OpenAI({ apiKey });
    const userContent: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [
      {
        type: "text",
        text: `Extract the 7-day hostel mess menu into JSON: { "uncertain": boolean, "days": [ { "day": "Monday".."Sunday", "breakfast": string[], "lunch": string[], "eveningSnack": string[], "dinner": string[] } ] }. Set "uncertain": true if the image is blurry or partial. ${rawText ? `Menu text:\n${rawText}` : ""}`,
      },
    ];

    if (imageBase64) {
      userContent.push({
        type: "image_url",
        image_url: { url: imageBase64 },
      });
    }

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are an OCR & structured menu extraction assistant for college hostel mess menus. Always return all 7 days (Monday through Sunday) in clean JSON.",
        },
        { role: "user", content: userContent },
      ],
      temperature: 0.2,
      max_tokens: 1400,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json({
        days: DEMO_MESS_MENU.days,
        uncertain: true,
        source: "fallback",
        note: "OCR returned empty output. Please edit the template below.",
      });
    }

    const aiJson = JSON.parse(content);
    if (Array.isArray(aiJson.days) && aiJson.days.length > 0) {
      return NextResponse.json({
        days: aiJson.days,
        uncertain: Boolean(aiJson.uncertain),
        source: "openai-vision",
        note: aiJson.uncertain
          ? "Some parts of the image were hard to read. Please double-check and edit items below."
          : "Extracted via OpenAI Vision. Review and edit any items if needed.",
      });
    }

    return NextResponse.json({
      days: DEMO_MESS_MENU.days,
      uncertain: true,
      source: "fallback",
    });
  } catch {
    return NextResponse.json({
      days: DEMO_MESS_MENU.days,
      uncertain: true,
      source: "fallback",
      note: "OCR provider error. Loaded editable template below.",
    });
  }
}
