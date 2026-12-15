import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { DEMO_MESS_MENU, WEEKDAYS } from "@/lib/demo-data";
import { MessMenuDay, Weekday } from "@/types";

function parseTextMenuFallback(rawText: string): MessMenuDay[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return DEMO_MESS_MENU.days;

  const daysMap = new Map<Weekday, MessMenuDay>();
  for (const day of WEEKDAYS) {
    const base = DEMO_MESS_MENU.days.find((d) => d.day === day)!;
    daysMap.set(day, { ...base });
  }

  let currentDay: Weekday = "Monday";
  for (const line of lines) {
    const matchedDay = WEEKDAYS.find((d) =>
      line.toLowerCase().startsWith(d.toLowerCase())
    );
    if (matchedDay) {
      currentDay = matchedDay;
      continue;
    }

    const entry = daysMap.get(currentDay)!;
    const lower = line.toLowerCase();
    const items = line
      .replace(/^(breakfast|lunch|snacks?|evening snack|dinner)\s*[:-]\s*/i, "")
      .split(/[,|]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (items.length === 0) continue;

    if (lower.includes("breakfast")) entry.breakfast = items;
    else if (lower.includes("lunch")) entry.lunch = items;
    else if (lower.includes("snack")) entry.eveningSnack = items;
    else if (lower.includes("dinner")) entry.dinner = items;
  }

  return WEEKDAYS.map((d) => daysMap.get(d)!);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      imageBase64,
      rawText,
    }: { imageBase64?: string; rawText?: string } = body;

    const apiKey = process.env.OPENAI_API_KEY;
    const hasKey = apiKey && !apiKey.includes("your-openai-api-key");

    if (!hasKey) {
      const days = rawText
        ? parseTextMenuFallback(rawText)
        : DEMO_MESS_MENU.days;
      return NextResponse.json({
        days,
        source: imageBase64 ? "ocr-demo-template" : "text-parser",
        note: imageBase64
          ? "Parsed with local template (add OPENAI_API_KEY in .env.local for live Vision OCR on uploaded photos). You can edit any item below."
          : "Extracted from your pasted menu text. You can edit any item below.",
      });
    }

    const openai = new OpenAI({ apiKey });
    const userContent: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [
      {
        type: "text",
        text: `Extract the 7-day hostel mess menu into JSON: { "days": [ { "day": "Monday".."Sunday", "breakfast": string[], "lunch": string[], "eveningSnack": string[], "dinner": string[] } ] }. ${rawText ? `Menu text:\n${rawText}` : ""}`,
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
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json({
        days: DEMO_MESS_MENU.days,
        source: "fallback",
      });
    }

    const parsed = JSON.parse(content);
    if (Array.isArray(parsed.days) && parsed.days.length > 0) {
      return NextResponse.json({
        days: parsed.days,
        source: "openai-vision",
        note: "Extracted via OpenAI Vision. Review and edit any items if needed.",
      });
    }

    return NextResponse.json({
      days: DEMO_MESS_MENU.days,
      source: "fallback",
    });
  } catch (err) {
    console.error("Mess scan error:", err);
    return NextResponse.json(
      { error: "Failed to scan mess menu" },
      { status: 500 }
    );
  }
}
