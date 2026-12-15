import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import {
  authenticateApiRequest,
  checkRateLimit,
  parseJsonWithLimit,
} from "@/lib/security";
import type { ImportedTimetableSlot, Weekday } from "@/types";

const TimetableImportSchema = z.object({
  fileDataUrl: z
    .string()
    .max(5_500_000, "File exceeds 5MB limit")
    .refine(
      (v) =>
        !v ||
        /^data:(image\/(png|jpeg|jpg|webp)|application\/pdf);base64,/i.test(v),
      "Only PNG, JPEG, WebP images or PDFs are supported"
    )
    .optional(),
  rawText: z.string().max(15_000).optional(),
});

const DEMO_IMPORTED_SLOTS: ImportedTimetableSlot[] = [
  {
    id: "imp-1",
    day: "Monday",
    subject: "Data Structures Lecture",
    type: "lecture",
    startTime: "09:00",
    endTime: "10:30",
    location: "Room LH-201",
  },
  {
    id: "imp-2",
    day: "Tuesday",
    subject: "DBMS Lab Practical",
    type: "practical",
    startTime: "14:00",
    endTime: "16:00",
    location: "CS Lab 3",
  },
  {
    id: "imp-3",
    day: "Wednesday",
    subject: "Linear Algebra Lecture",
    type: "lecture",
    startTime: "10:00",
    endTime: "11:30",
    location: "Room LH-104",
  },
];

function parseTextTimetable(rawText: string): ImportedTimetableSlot[] {
  const days: Weekday[] = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const slots: ImportedTimetableSlot[] = [];
  let currentDay: Weekday = "Monday";

  for (const line of lines) {
    const dayMatch = days.find((d) =>
      line.toLowerCase().includes(d.toLowerCase())
    );
    if (dayMatch) currentDay = dayMatch;

    const timeMatch = line.match(/(\d{1,2}:\d{2})\s*[-–to]+\s*(\d{1,2}:\d{2})/i);
    if (timeMatch) {
      const start = timeMatch[1].padStart(5, "0");
      const end = timeMatch[2].padStart(5, "0");
      const cleaned = line
        .replace(timeMatch[0], "")
        .replace(
          /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s*[:-]?\s*/i,
          ""
        )
        .trim();

      slots.push({
        id: `imp-${slots.length + 1}`,
        day: currentDay,
        subject: cleaned || "College Class",
        type: /lab|practical/i.test(cleaned) ? "practical" : "lecture",
        startTime: start,
        endTime: end,
      });
    }
  }

  return slots.length > 0 ? slots : DEMO_IMPORTED_SLOTS;
}

export async function POST(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (!auth.ok) return auth.response;

  const rate = checkRateLimit(`timetable-import:${auth.userId}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many import requests. Please wait." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const parsed = await parseJsonWithLimit(req, TimetableImportSchema, 5_500_000);
  if (!parsed.ok) return parsed.response;

  const { fileDataUrl, rawText } = parsed.data;
  if (!fileDataUrl && !rawText?.trim()) {
    return NextResponse.json(
      { error: "Please upload a timetable image/PDF or paste timetable text." },
      { status: 400 }
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const hasKey = Boolean(
    apiKey && !apiKey.includes("your-openai-api-key") && apiKey.trim().length > 10
  );

  const isImage = Boolean(
    fileDataUrl && /^data:image\//i.test(fileDataUrl)
  );

  if (!hasKey || (!isImage && !rawText?.trim())) {
    const slots = rawText?.trim()
      ? parseTextTimetable(rawText)
      : DEMO_IMPORTED_SLOTS;
    return NextResponse.json({
      slots,
      source: rawText?.trim() ? "text-parser" : "template",
      note: !hasKey
        ? "Live OCR requires OPENAI_API_KEY in .env.local. Review and edit the extracted classes below before saving."
        : "PDF binary text extraction is not enabled on the server; loaded sample slots—please paste text or upload a PNG/JPG screenshot for Vision OCR.",
    });
  }

  try {
    const openai = new OpenAI({ apiKey });
    const contentParts: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [
      {
        type: "text",
        text: `Extract college timetable classes into JSON: { "slots": [ { "day": "Monday"|"Tuesday"|"Wednesday"|"Thursday"|"Friday"|"Saturday"|"Sunday", "subject": string, "type": "lecture"|"practical"|"study", "startTime": "HH:mm", "endTime": "HH:mm", "location": string } ] }. Use 24-hour HH:mm format. ${rawText ? `Text:\n${rawText}` : ""}`,
      },
    ];
    if (isImage && fileDataUrl) {
      contentParts.push({
        type: "image_url",
        image_url: { url: fileDataUrl },
      });
    }

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Extract college lecture and lab timetables accurately into structured JSON.",
        },
        { role: "user", content: contentParts },
      ],
      temperature: 0.1,
      max_tokens: 1200,
    });

    const content = completion.choices[0]?.message?.content;
    if (content) {
      const json = JSON.parse(content);
      if (Array.isArray(json.slots) && json.slots.length > 0) {
        return NextResponse.json({
          slots: json.slots.map(
            (s: Record<string, unknown>, idx: number): ImportedTimetableSlot => ({
              id: `imp-${idx + 1}`,
              day: (s.day as Weekday) || "Monday",
              subject: String(s.subject || "Class"),
              type:
                s.type === "practical" || s.type === "study"
                  ? s.type
                  : "lecture",
              startTime: String(s.startTime || "09:00"),
              endTime: String(s.endTime || "10:00"),
              location: s.location ? String(s.location) : undefined,
            })
          ),
          source: "openai-vision",
          note: "Extracted via OpenAI Vision. Review and edit any class before saving.",
        });
      }
    }

    return NextResponse.json({
      slots: DEMO_IMPORTED_SLOTS,
      source: "fallback",
      note: "Could not detect timetable rows automatically. Edit the template below.",
    });
  } catch {
    return NextResponse.json({
      slots: DEMO_IMPORTED_SLOTS,
      source: "fallback",
      note: "OCR provider error. Loaded editable template below.",
    });
  }
}
