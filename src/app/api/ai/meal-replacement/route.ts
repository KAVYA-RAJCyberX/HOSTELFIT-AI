import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import {
  authenticateApiRequest,
  checkRateLimit,
  parseJsonWithLimit,
} from "@/lib/security";
import type { MealCategory, PlannedMeal, UserProfile } from "@/types";

const MealReplacementSchema = z.object({
  day: z.enum([
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ]),
  currentMeal: z.object({
    id: z.string(),
    category: z.enum([
      "breakfast",
      "mid_morning_snack",
      "lunch",
      "evening_snack",
      "dinner",
    ]),
    title: z.string(),
    affordableAlternative: z.string(),
  }),
  dietaryPreference: z.enum([
    "vegetarian",
    "non-vegetarian",
    "vegan",
    "eggetarian",
  ]),
  allergies: z.array(z.string()).default([]),
  budgetInr: z.number().min(0).max(5000).default(150),
  ageRange: z.string().default("18_21"),
  reason: z.string().max(300).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (!auth.ok) return auth.response;

  const rate = checkRateLimit(`meal-replace:${auth.userId}`, 25, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many replacement requests. Please wait." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const parsed = await parseJsonWithLimit(req, MealReplacementSchema, 32 * 1024);
  if (!parsed.ok) return parsed.response;

  const { day, currentMeal, dietaryPreference, allergies, budgetInr, ageRange, reason } =
    parsed.data;

  const fallbackReplacement: PlannedMeal = {
    id: currentMeal.id,
    category: currentMeal.category as MealCategory,
    title: currentMeal.affordableAlternative.split("(")[0].trim(),
    source: "outside",
    dietType:
      dietaryPreference === "eggetarian"
        ? "non-vegetarian"
        : (dietaryPreference as UserProfile["dietaryPreference"] &
            ("vegetarian" | "non-vegetarian" | "vegan")),
    ingredients: ["Fresh local ingredients", "Balanced carbs & protein"],
    allergens: [],
    estimatedCostInr: Math.min(budgetInr, 70),
    nutritionInfo: "Balanced student-friendly swap",
    verifiedNutritionAvailable: false,
    whySuggested: `Swapped for ${currentMeal.title} within your ₹${budgetInr}/day budget.`,
    affordableAlternative: currentMeal.title,
    completed: false,
  };

  const apiKey = process.env.OPENAI_API_KEY;
  const hasKey = Boolean(
    apiKey && !apiKey.includes("your-openai-api-key") && apiKey.trim().length > 10
  );

  if (!hasKey) {
    return NextResponse.json({
      meal: fallbackReplacement,
      source: "smart-engine",
    });
  }

  try {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Suggest one practical, affordable Indian student meal replacement in JSON: { "title": string, "source": "mess"|"hostel_quick"|"outside", "ingredients": string[], "estimatedCostInr": number, "nutritionInfo": string, "whySuggested": string, "affordableAlternative": string }. Respect diet (${dietaryPreference}), allergies (${allergies.join(", ") || "none"}), budget (₹${budgetInr}/day), and ageRange (${ageRange}). Never suggest skipping meals or calorie deficits.`,
        },
        {
          role: "user",
          content: `Replace ${currentMeal.category} ("${currentMeal.title}") on ${day}.${reason ? ` Reason: ${reason}` : ""}`,
        },
      ],
      temperature: 0.7,
      max_tokens: 450,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json({
        meal: fallbackReplacement,
        source: "smart-engine",
      });
    }

    const aiJson = JSON.parse(content);
    return NextResponse.json({
      meal: {
        ...fallbackReplacement,
        title: String(aiJson.title || fallbackReplacement.title),
        source: aiJson.source || "outside",
        ingredients: Array.isArray(aiJson.ingredients)
          ? aiJson.ingredients.map(String)
          : fallbackReplacement.ingredients,
        estimatedCostInr: Math.max(0, Number(aiJson.estimatedCostInr ?? 50)),
        nutritionInfo: String(
          aiJson.nutritionInfo || fallbackReplacement.nutritionInfo
        ),
        whySuggested: String(
          aiJson.whySuggested || fallbackReplacement.whySuggested
        ),
        affordableAlternative: String(
          aiJson.affordableAlternative || currentMeal.title
        ),
      },
      source: "openai",
    });
  } catch {
    return NextResponse.json({
      meal: fallbackReplacement,
      source: "smart-engine",
    });
  }
}
