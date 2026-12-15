import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import { generateDailyMealPlan, isMinorUser } from "@/lib/planner-engine";
import {
  authenticateApiRequest,
  checkRateLimit,
  parseJsonWithLimit,
} from "@/lib/security";
import type { MessMenu, UserPreferences, UserProfile, Weekday } from "@/types";

const MealsRequestSchema = z.object({
  day: z.enum([
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ]),
  user: z.custom<UserProfile>(),
  preferences: z.custom<UserPreferences>(),
  messMenu: z.custom<MessMenu>(),
  replaceCategory: z.string().max(40).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (!auth.ok) return auth.response;

  const rate = checkRateLimit(`meals:${auth.userId}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before generating again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const parsed = await parseJsonWithLimit(req, MealsRequestSchema, 64 * 1024);
  if (!parsed.ok) return parsed.response;

  const { day, user, preferences, messMenu, replaceCategory } = parsed.data;
  const basePlan = generateDailyMealPlan(
    day as Weekday,
    user,
    preferences,
    messMenu
  );

  const apiKey = process.env.OPENAI_API_KEY;
  const hasKey = Boolean(
    apiKey && !apiKey.includes("your-openai-api-key") && apiKey.trim().length > 10
  );

  if (!hasKey) {
    return NextResponse.json({
      plan: basePlan,
      source: "smart-engine",
    });
  }

  try {
    const openai = new OpenAI({ apiKey });
    const minor = isMinorUser(user);
    const messDay = messMenu.days.find((d) => d.day === day);

    const systemPrompt = `You are HostelFit AI, a supportive student nutrition planner.
Rules you MUST follow:
- NEVER suggest restrictive diets, calorie deficits, weight-loss targets, or meal skipping.
${minor ? "- The user is under 18. Provide strictly age-appropriate, balanced growth-supporting meals." : ""}
- Respect dietary preference: ${user.dietaryPreference}.
- Strictly avoid allergens: ${user.allergies.join(", ") || "None"}.
- Daily extra food budget: ₹${preferences.dailyFoodBudgetInr}.
- Do NOT fabricate exact laboratory calorie or macro numbers; describe qualitative nutrition (e.g., "Lentil protein + complex carbs").
- Return valid JSON matching: { "meals": [ { "category": "breakfast"|"mid_morning_snack"|"lunch"|"evening_snack"|"dinner", "title": string, "source": "mess"|"hostel_quick"|"outside", "ingredients": string[], "estimatedCostInr": number, "nutritionInfo": string, "whySuggested": string, "affordableAlternative": string } ] }`;

    const userPrompt = replaceCategory
      ? `Suggest a fresh replacement for ${replaceCategory} on ${day}. Mess menu for ${day}: ${JSON.stringify(messDay)}. Return JSON with a single item in "meals".`
      : `Generate a balanced 5-meal plan for ${day} using this hostel mess menu: ${JSON.stringify(messDay)}.`;

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.6,
      max_tokens: 900,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json({ plan: basePlan, source: "smart-engine" });
    }

    const aiJson = JSON.parse(content);
    if (Array.isArray(aiJson.meals) && aiJson.meals.length > 0) {
      const mergedMeals = aiJson.meals.map(
        (m: Record<string, unknown>, idx: number) => ({
          id: `${day}-${m.category || idx}`,
          category: m.category || "lunch",
          title: String(m.title || "Balanced Hostel Meal"),
          source: (m.source as "mess" | "hostel_quick" | "outside") || "mess",
          dietType:
            user.dietaryPreference === "eggetarian"
              ? "non-vegetarian"
              : user.dietaryPreference,
          ingredients: Array.isArray(m.ingredients)
            ? m.ingredients.map(String)
            : [],
          allergens: [],
          estimatedCostInr: Math.max(0, Number(m.estimatedCostInr || 0)),
          nutritionInfo: String(m.nutritionInfo || "Balanced student meal"),
          verifiedNutritionAvailable: false,
          whySuggested: String(
            m.whySuggested || "Tailored to your hostel schedule"
          ),
          affordableAlternative: String(
            m.affordableAlternative || "Dal Rice + Salad from campus canteen"
          ),
          completed: false,
        })
      );

      return NextResponse.json({
        plan: {
          ...basePlan,
          meals: mergedMeals,
          totalEstimatedCostInr: mergedMeals.reduce(
            (s: number, x: { estimatedCostInr: number }) => s + x.estimatedCostInr,
            0
          ),
        },
        source: "openai",
      });
    }

    return NextResponse.json({ plan: basePlan, source: "smart-engine" });
  } catch {
    return NextResponse.json({ plan: basePlan, source: "smart-engine" });
  }
}
