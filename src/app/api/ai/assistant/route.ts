import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { isMinorUser } from "@/lib/planner-engine";
import { MessMenu, ScheduleItem, UserPreferences, UserProfile, Weekday } from "@/types";

function buildDeterministicReply(
  message: string,
  user: UserProfile,
  prefs: UserPreferences,
  messMenu: MessMenu,
  todaySchedule: ScheduleItem[],
  today: Weekday
): string {
  const lower = message.toLowerCase();
  const messToday = messMenu.days.find((d) => d.day === today);
  const freeEx = todaySchedule.find((s) => s.type === "exercise");
  const minorNote = isMinorUser(user)
    ? "\n\nNote: Since you're under 18, all suggestions focus on balanced nourishment, steady study energy, and enjoyable movement—never calorie restriction."
    : "";

  if (lower.includes("mess") || lower.includes("meal") || lower.includes("eat") || lower.includes("lunch") || lower.includes("dinner")) {
    return `Based on your ${user.dietaryPreference} preference${user.allergies.length ? ` (avoiding ${user.allergies.join(", ")})` : ""} and today's (${today}) hostel mess menu:
• Breakfast: ${messToday?.breakfast.join(", ") || "Poha / Upma + Fruit"}
• Lunch: ${messToday?.lunch.join(", ") || "Dal, Rice, Roti & Salad"}
• Dinner: ${messToday?.dinner.join(", ") || "Light Dal, Veg & Roti"}

Tip: If a mess meal feels light on protein, pair it with roasted chana, curd/buttermilk, or sprouts within your ₹${prefs.dailyFoodBudgetInr}/day budget.${minorNote}`;
  }

  if (lower.includes("outside") || lower.includes("budget") || lower.includes("cheap") || lower.includes("street") || lower.includes("canteen")) {
    return `For affordable outside food (under ₹${prefs.dailyFoodBudgetInr}/day, general recommendations):
• Sprouts & Lemon Chaat (~₹35) — high plant protein & vitamin C
• Idli Sambar 3 pcs (~₹45) — light, fermented, easy before lectures
• Dal Rice Bowl + Salad (~₹70) — balanced comfort meal
• Fresh Fruit & Curd Bowl (~₹50) — great between afternoon practicals

Always check ingredients if you're avoiding ${user.allergies.join(", ") || "allergens"}.${minorNote}`;
  }

  if (lower.includes("workout") || lower.includes("exercise") || lower.includes("walk") || lower.includes("fitness") || lower.includes("room")) {
    return `Looking at your ${today} timetable, your best movement window is ${freeEx ? `${freeEx.startTime}–${freeEx.endTime}` : "around 5:00 PM"} (between lectures and dinner).
Since you prefer ${prefs.availableExerciseSpace.replace("_", " ")} sessions around ${prefs.comfortableActivityDurationMin} min:
1. 12-min Hostel Room Mobility Flow (gentle joint warm-up)
2. 15-min Silent Low-Impact Hostel Cardio or 20-min Brisk Campus Walk

No jumping or heavy equipment needed, and rest days are always encouraged when exams or labs run late.${minorNote}`;
  }

  if (lower.includes("sleep") || lower.includes("schedule") || lower.includes("routine") || lower.includes("timetable")) {
    return `Your current routine targets waking at ${prefs.wakeUpTime} and winding down by ${prefs.sleepTime}.
Today (${today}) has ${todaySchedule.filter((s) => s.type === "lecture" || s.type === "practical").length} academic blocks, with meals at ${prefs.lunchTime} and ${prefs.dinnerTime}.
Try keeping a 20-minute screen-free wind-down before ${prefs.sleepTime} and a glass of water right after waking up.${minorNote}`;
  }

  return `I'm here to help with your hostel lifestyle! Here's a quick snapshot for ${today}:
• Diet: ${user.dietaryPreference} · Budget ₹${prefs.dailyFoodBudgetInr}/day
• Next movement window: ${freeEx ? `${freeEx.startTime}–${freeEx.endTime}` : "Evening free slot"}
• Sleep target: ${prefs.sleepTime}

You can ask me for mess meal tweaks, budget outside-food swaps, a quick ${prefs.comfortableActivityDurationMin}-minute ${prefs.availableExerciseSpace.replace("_", " ")} workout, or how to fit exercise around your lectures.${minorNote}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      message,
      user,
      preferences,
      messMenu,
      todaySchedule,
      today,
      history,
    }: {
      message: string;
      user: UserProfile;
      preferences: UserPreferences;
      messMenu: MessMenu;
      todaySchedule: ScheduleItem[];
      today: Weekday;
      history?: Array<{ role: "user" | "assistant"; content: string }>;
    } = body;

    const apiKey = process.env.OPENAI_API_KEY;
    const hasKey = apiKey && !apiKey.includes("your-openai-api-key");

    if (!hasKey) {
      return NextResponse.json({
        reply: buildDeterministicReply(
          message,
          user,
          preferences,
          messMenu,
          todaySchedule,
          today
        ),
        source: "smart-assistant",
      });
    }

    const openai = new OpenAI({ apiKey });
    const minor = isMinorUser(user);
    const messToday = messMenu.days.find((d) => d.day === today);

    const systemPrompt = `You are HostelFit AI, a warm, practical wellness assistant for college/university students living in hostels.
Strict safety & product rules:
- NEVER diagnose diseases, prescribe medical treatments, or give clinical advice.
- NEVER recommend restrictive diets, calorie deficits, weight-loss targets, meal skipping, or compulsory exercise.
${minor ? "- User is under 18: strictly age-appropriate, balanced nutrition and gentle/moderate activity only." : ""}
- Personalize using the student's context:
  Name: ${user.fullName}, Diet: ${user.dietaryPreference}, Allergies: ${user.allergies.join(", ") || "None"}
  Budget: ₹${preferences.dailyFoodBudgetInr}/day, Living: ${preferences.livingSituation}, Mess: ${preferences.messAvailable}
  Space: ${preferences.availableExerciseSpace}, Duration: ${preferences.comfortableActivityDurationMin} min
  Wake: ${preferences.wakeUpTime}, Sleep: ${preferences.sleepTime}
  Today (${today}) Mess Menu: ${JSON.stringify(messToday)}
  Today Schedule: ${JSON.stringify(todaySchedule.map((s) => `${s.startTime}-${s.endTime} ${s.title} (${s.type})`))}`;

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        ...(history || []).slice(-6),
        { role: "user", content: message },
      ],
      temperature: 0.65,
      max_tokens: 450,
    });

    const reply =
      completion.choices[0]?.message?.content ||
      buildDeterministicReply(
        message,
        user,
        preferences,
        messMenu,
        todaySchedule,
        today
      );

    return NextResponse.json({ reply, source: "openai" });
  } catch (err) {
    console.error("Assistant error:", err);
    return NextResponse.json(
      { error: "Assistant could not respond right now" },
      { status: 500 }
    );
  }
}
