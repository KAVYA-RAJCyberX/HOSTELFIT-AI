import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { generateDailyMealPlan, isMinorUser } from "@/lib/planner-engine";
import { MessMenu, UserPreferences, UserProfile, Weekday } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      day,
      user,
      preferences,
      messMenu,
      replaceCategory,
    }: {
      day: Weekday;
      user: UserProfile;
      preferences: UserPreferences;
      messMenu: MessMenu;
      replaceCategory?: string;
    } = body;

    const apiKey = process.env.OPENAI_API_KEY;
    const hasKey = apiKey && !apiKey.includes("your-openai-api-key");

    const basePlan = generateDailyMealPlan(day, user, preferences, messMenu);

    if (!hasKey) {
      return NextResponse.json({
        plan: basePlan,
        source: "smart-engine",
      });
    }

    const openai = new OpenAI({ apiKey });
    const minor = isMinorUser(user);
    const messDay = messMenu.days.find((d) => d.day === day);

    const systemPrompt = `You are HostelFit AI, a supportive student nutrition planner.
Rules you MUST follow:
- NEVER suggest restrictive diets, calorie deficits, weight-loss targets, or meal skipping.
${minor ? "- The user is under 18. Provide strictly age-appropriate, balanced growth-supporting meals." : ""}
- Respect dietary preference: ${user.dietaryPreference}.
- Avoid allergens: ${user.allergies.join(", ") || "None"}.
- Daily outside-food budget: ₹${preferences.dailyFoodBudgetInr}.
- Mess available: ${preferences.messAvailable ? "Yes" : "No"}.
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
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json({ plan: basePlan, source: "smart-engine" });
    }

    const parsed = JSON.parse(content);
    if (Array.isArray(parsed.meals) && parsed.meals.length > 0) {
      const mergedMeals = parsed.meals.map((m: Record<string, unknown>, idx: number) => ({
        id: `${day}-${m.category || idx}`,
        category: m.category || "lunch",
        title: String(m.title || "Balanced Hostel Meal"),
        source: (m.source as "mess" | "hostel_quick" | "outside") || "mess",
        dietType:
          user.dietaryPreference === "eggetarian"
            ? "non-vegetarian"
            : user.dietaryPreference,
        ingredients: Array.isArray(m.ingredients) ? m.ingredients.map(String) : [],
        allergens: [],
        estimatedCostInr: Number(m.estimatedCostInr || 0),
        nutritionInfo: String(m.nutritionInfo || "Balanced student meal"),
        verifiedNutritionAvailable: false,
        whySuggested: String(m.whySuggested || "Tailored to your hostel schedule"),
        affordableAlternative: String(
          m.affordableAlternative || "Dal Rice + Salad from campus canteen"
        ),
        completed: false,
      }));

      return NextResponse.json({
        plan: {
          ...basePlan,
          meals: replaceCategory ? mergedMeals : mergedMeals,
          totalEstimatedCostInr: mergedMeals.reduce(
            (s: number, x: { estimatedCostInr: number }) => s + x.estimatedCostInr,
            0
          ),
        },
        source: "openai",
      });
    }

    return NextResponse.json({ plan: basePlan, source: "smart-engine" });
  } catch (err) {
    console.error("Meal AI error:", err);
    return NextResponse.json(
      { error: "Could not generate meal plan" },
      { status: 500 }
    );
  }
}
