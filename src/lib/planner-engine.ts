import type {
  ActivityPlanDay,
  DailyMealPlan,
  ExerciseItem,
  MealCategory,
  MessMenu,
  PlannedMeal,
  ScheduleItem,
  UserPreferences,
  UserProfile,
  Weekday,
} from "../types/index.ts";
import { EXERCISE_LIBRARY, WEEKDAYS } from "./demo-data.ts";

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function toHHMM(mins: number): string {
  const clamped = ((mins % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function isMinorUser(user: UserProfile): boolean {
  return user.ageRange === "under_18" || (typeof user.age === "number" && user.age < 18);
}

export function generateScheduleForDay(
  day: Weekday,
  prefs: UserPreferences
): ScheduleItem[] {
  const items: ScheduleItem[] = [];
  const isHoliday = prefs.weeklyHolidays.includes(day);

  const wakeMin = toMinutes(prefs.wakeUpTime || "07:00");
  const sleepMin = toMinutes(prefs.sleepTime || "23:15");
  const lunchMin = toMinutes(prefs.lunchTime || "13:00");
  const dinnerMin = toMinutes(prefs.dinnerTime || "20:00");

  // Fixed blocks: lectures, practicals, study
  const fixedBusy: Array<{ start: number; end: number }> = [];

  if (!isHoliday) {
    for (const lec of prefs.lectureBlocks) {
      if (lec.days.includes(day)) {
        const s = toMinutes(lec.startTime);
        const e = toMinutes(lec.endTime);
        fixedBusy.push({ start: s, end: e });
        items.push({
          id: `${day}-lec-${lec.id}`,
          day,
          title: lec.label,
          type: "lecture",
          startTime: lec.startTime,
          endTime: lec.endTime,
          completed: false,
          isFixed: true,
          notes: "College lecture",
        });
      }
    }

    for (const prac of prefs.practicalBlocks) {
      if (prac.days.includes(day)) {
        const s = toMinutes(prac.startTime);
        const e = toMinutes(prac.endTime);
        fixedBusy.push({ start: s, end: e });
        items.push({
          id: `${day}-prac-${prac.id}`,
          day,
          title: prac.label,
          type: "practical",
          startTime: prac.startTime,
          endTime: prac.endTime,
          completed: false,
          isFixed: true,
          notes: "Lab / practical session",
        });
      }
    }
  }

  for (const st of prefs.studyBlocks) {
    if (st.days.includes(day)) {
      const s = toMinutes(st.startTime);
      const e = toMinutes(st.endTime);
      fixedBusy.push({ start: s, end: e });
      items.push({
        id: `${day}-study-${st.id}`,
        day,
        title: st.label,
        type: "study",
        startTime: st.startTime,
        endTime: st.endTime,
        completed: false,
        isFixed: false,
        notes: "Focused study block",
      });
    }
  }

  // Meals (never skip meals)
  const breakfastStart = Math.min(wakeMin + 45, 9 * 60);
  const breakfastEnd = breakfastStart + 30;
  fixedBusy.push({ start: breakfastStart, end: breakfastEnd });
  items.push({
    id: `${day}-meal-bf`,
    day,
    title: "Breakfast & Morning Hydration",
    type: "meal",
    startTime: toHHMM(breakfastStart),
    endTime: toHHMM(breakfastEnd),
    completed: false,
    notes: prefs.messAvailable ? "Hostel mess / quick breakfast" : "Balanced breakfast",
  });

  const lunchEnd = lunchMin + 40;
  fixedBusy.push({ start: lunchMin, end: lunchEnd });
  items.push({
    id: `${day}-meal-lunch`,
    day,
    title: "Lunch Break",
    type: "meal",
    startTime: toHHMM(lunchMin),
    endTime: toHHMM(lunchEnd),
    completed: false,
    notes: "Balanced midday meal + water",
  });

  const dinnerEnd = dinnerMin + 45;
  fixedBusy.push({ start: dinnerMin, end: dinnerEnd });
  items.push({
    id: `${day}-meal-dinner`,
    day,
    title: "Dinner",
    type: "meal",
    startTime: toHHMM(dinnerMin),
    endTime: toHHMM(dinnerEnd),
    completed: false,
    notes: "Evening meal — eat mindfully",
  });

  // Evening snack slot around 17:00 or right after afternoon classes
  const snackStart = 17 * 60;
  const snackEnd = snackStart + 20;
  if (!fixedBusy.some((b) => overlaps(snackStart, snackEnd, b.start, b.end))) {
    fixedBusy.push({ start: snackStart, end: snackEnd });
    items.push({
      id: `${day}-meal-snack`,
      day,
      title: "Evening Snack & Tea/Fruit",
      type: "meal",
      startTime: toHHMM(snackStart),
      endTime: toHHMM(snackEnd),
      completed: false,
      notes: "Light energy boost before study",
    });
  }

  // Find best free slot for exercise (duration = prefs.comfortableActivityDurationMin)
  const exDuration = Math.max(15, Math.min(45, prefs.comfortableActivityDurationMin || 25));
  const candidateStarts = isHoliday
    ? [wakeMin + 90, 17 * 60 + 30, 10 * 60]
    : [17 * 60 + 25, wakeMin + 15, 16 * 60 + 35, 18 * 60, 21 * 60];

  let placedExercise = false;
  for (const cand of candidateStarts) {
    const end = cand + exDuration;
    if (cand >= wakeMin + 10 && end <= sleepMin - 45) {
      if (!fixedBusy.some((b) => overlaps(cand, end, b.start, b.end))) {
        fixedBusy.push({ start: cand, end });
        items.push({
          id: `${day}-exercise`,
          day,
          title: isHoliday
            ? "Relaxed Campus Walk & Mobility"
            : `${prefs.availableExerciseSpace === "gym" ? "Gym" : "Hostel"} Movement Session (${exDuration}m)`,
          type: "exercise",
          startTime: toHHMM(cand),
          endTime: toHHMM(end),
          completed: false,
          notes: "Scheduled in a lecture-free window",
        });
        placedExercise = true;
        break;
      }
    }
  }

  if (!placedExercise) {
    // Fallback gentle 15-min stretch before dinner or wind-down
    const fallbackStart = Math.max(wakeMin + 15, dinnerMin - 25);
    items.push({
      id: `${day}-exercise`,
      day,
      title: "15-Min Hostel Stretch & Walk",
      type: "exercise",
      startTime: toHHMM(fallbackStart),
      endTime: toHHMM(fallbackStart + 15),
      completed: false,
      notes: "Compact movement slot fitted around a busy timetable",
    });
  }

  // Sleep wind-down
  const windDownStart = sleepMin - 20;
  items.push({
    id: `${day}-sleep`,
    day,
    title: "Sleep Wind-Down & Lights Out",
    type: "sleep",
    startTime: toHHMM(windDownStart),
    endTime: toHHMM(sleepMin),
    completed: false,
    isFixed: true,
    notes: "Aim for 7.5–8.5 hours of restful sleep",
  });

  return items.sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
}

export function generateWeeklySchedule(prefs: UserPreferences): ScheduleItem[] {
  return WEEKDAYS.flatMap((day) => generateScheduleForDay(day, prefs));
}

function hasAllergen(text: string, allergies: string[]): boolean {
  const lower = text.toLowerCase();
  return allergies.some((a) => a.trim() && lower.includes(a.trim().toLowerCase()));
}

function adaptDishForUser(
  items: string[],
  user: UserProfile
): { chosen: string; note?: string } {
  const filtered = items.filter((item) => {
    if (user.dietaryPreference === "vegetarian" || user.dietaryPreference === "vegan") {
      if (/egg|chicken|fish|mutton|omelette/i.test(item)) {
        // Keep if there is a veg alternative separated by /
        if (item.includes("/")) return true;
        return false;
      }
    }
    if (user.dietaryPreference === "vegan") {
      if (/milk|curd|paneer|raita|kheer|butter|ghee/i.test(item)) {
        return false;
      }
    }
    return true;
  });

  const safe = filtered.map((item) => {
    if (item.includes("/") && (user.dietaryPreference === "vegetarian" || user.dietaryPreference === "vegan")) {
      const parts = item.split("/").map((p) => p.trim());
      const vegPart = parts.find((p) => !/egg|chicken|fish|omelette/i.test(p));
      if (vegPart) return vegPart;
    }
    if (hasAllergen(item, user.allergies)) {
      return `${item} (ask to omit ${user.allergies.join(", ")})`;
    }
    return item;
  });

  if (safe.length === 0) {
    return {
      chosen:
        user.dietaryPreference === "vegan"
          ? "Dal, Steamed Rice & Fresh Salad"
          : "Simple Dal, Roti & Seasonal Vegetable",
      note: "Adapted to match your dietary preferences & allergies",
    };
  }
  return { chosen: safe.join(" + ") };
}

export function generateDailyMealPlan(
  day: Weekday,
  user: UserProfile,
  prefs: UserPreferences,
  messMenu: MessMenu
): DailyMealPlan {
  const messDay = messMenu.days.find((d) => d.day === day) || messMenu.days[0];
  const minor = isMinorUser(user);
  const diet =
    user.dietaryPreference === "eggetarian" ? "non-vegetarian" : user.dietaryPreference;

  const bfAdapted = adaptDishForUser(messDay.breakfast, user);
  const lunchAdapted = adaptDishForUser(messDay.lunch, user);
  const snackAdapted = adaptDishForUser(messDay.eveningSnack, user);
  const dinnerAdapted = adaptDishForUser(messDay.dinner, user);

  const midMorningTitle =
    user.dietaryPreference === "vegan"
      ? "Seasonal Fruit (Banana or Apple) + Soaked Chia/Seeds"
      : "Seasonal Fruit + Buttermilk or Curd";

  const meals: PlannedMeal[] = [
    {
      id: `${day}-breakfast`,
      category: "breakfast",
      title: prefs.messAvailable ? bfAdapted.chosen : "Vegetable Poha or Oats with Fruit",
      source: prefs.messAvailable ? "mess" : "hostel_quick",
      dietType: diet,
      ingredients: messDay.breakfast,
      allergens: user.allergies.filter((a) =>
        bfAdapted.chosen.toLowerCase().includes(a.toLowerCase())
      ),
      estimatedCostInr: prefs.messAvailable ? 0 : 35,
      nutritionInfo: "Complex carbs + morning protein for steady lecture focus",
      verifiedNutritionAvailable: false,
      whySuggested:
        "Matches your hostel mess breakfast and fuels your morning lectures without feeling heavy.",
      affordableAlternative: "2 bananas + roasted chana or whole-wheat toast (₹25–₹35)",
      completed: false,
    },
    {
      id: `${day}-mid_morning_snack`,
      category: "mid_morning_snack",
      title: midMorningTitle,
      source: "hostel_quick",
      dietType: diet,
      ingredients:
        user.dietaryPreference === "vegan"
          ? ["Banana or seasonal fruit", "Roasted seeds"]
          : ["Seasonal fruit", "Fresh curd or buttermilk"],
      allergens: user.dietaryPreference === "vegan" ? [] : ["Dairy"],
      estimatedCostInr: 25,
      nutritionInfo: "Approx. 150–200 kcal · Hydration, potassium & gut-friendly fiber",
      verifiedNutritionAvailable: true,
      whySuggested:
        "Bridges the gap between morning lectures and lunch so you don't arrive overly hungry.",
      affordableAlternative: "1 seasonal fruit + a handful of roasted chana (₹20)",
      completed: false,
    },
    {
      id: `${day}-lunch`,
      category: "lunch",
      title: prefs.messAvailable ? lunchAdapted.chosen : "Dal Rice Bowl + Cucumber Salad",
      source: prefs.messAvailable ? "mess" : "outside",
      dietType: diet,
      ingredients: messDay.lunch,
      allergens: [],
      estimatedCostInr: prefs.messAvailable ? 0 : 70,
      nutritionInfo: "Balanced lentils, grains & fiber for afternoon energy",
      verifiedNutritionAvailable: false,
      whySuggested:
        "Built directly from today's hostel mess lunch menu with balanced carbs and protein.",
      affordableAlternative: "Campus canteen Dal-Chawal + Onion-Cucumber Salad (₹60)",
      completed: false,
    },
    {
      id: `${day}-evening_snack`,
      category: "evening_snack",
      title: prefs.messAvailable ? snackAdapted.chosen : "Sprouts & Lemon Chaat",
      source: prefs.messAvailable ? "mess" : "outside",
      dietType: diet,
      ingredients: messDay.eveningSnack,
      allergens: [],
      estimatedCostInr: prefs.messAvailable ? 0 : 30,
      nutritionInfo: "Light pre-study / pre-walk energy",
      verifiedNutritionAvailable: false,
      whySuggested:
        "Keeps evening energy steady around practicals and your movement window.",
      affordableAlternative: "Boiled corn cup or moong sprouts chaat (₹30)",
      completed: false,
    },
    {
      id: `${day}-dinner`,
      category: "dinner",
      title: prefs.messAvailable ? dinnerAdapted.chosen : "Moong Khichdi & Seasonal Veg",
      source: prefs.messAvailable ? "mess" : "outside",
      dietType: diet,
      ingredients: messDay.dinner,
      allergens: [],
      estimatedCostInr: prefs.messAvailable ? 0 : 75,
      nutritionInfo: "Warm, nourishing evening meal supporting overnight recovery",
      verifiedNutritionAvailable: false,
      whySuggested:
        "Uses today's mess dinner options while keeping digestion comfortable before sleep.",
      affordableAlternative: "2 Rotis + Dal Tadka + Salad from nearby tiffin/canteen (₹65)",
      completed: false,
    },
  ];

  // Respect preferredMeals if user unchecked any optional snack, but keep core meals
  const activeMeals = meals.filter(
    (m) =>
      m.category === "breakfast" ||
      m.category === "lunch" ||
      m.category === "dinner" ||
      prefs.preferredMeals.includes(m.category)
  );

  const totalEstimatedCostInr = activeMeals.reduce(
    (sum, m) => sum + m.estimatedCostInr,
    0
  );

  return {
    day,
    meals: activeMeals,
    totalEstimatedCostInr,
    ageSafeNote: minor
      ? "Age-appropriate wellness plan: focuses on balanced nourishment, steady energy for school/college, and healthy growth—no calorie restriction."
      : undefined,
  };
}

export function generateWeeklyActivityPlan(
  user: UserProfile,
  prefs: UserPreferences,
  schedule: ScheduleItem[]
): ActivityPlanDay[] {
  const minor = isMinorUser(user);
  const maxDiff = prefs.fitnessExperience === "beginner" || minor ? "beginner" : "moderate";

  const eligibleExercises = EXERCISE_LIBRARY.filter((ex) => {
    if (maxDiff === "beginner" && ex.difficulty === "moderate") return false;
    if (!prefs.gymAvailable && ex.location === "gym") return false;
    if (
      prefs.physicalLimitations &&
      /knee|ankle|back/i.test(prefs.physicalLimitations) &&
      ex.category === "cardio" &&
      ex.difficulty === "moderate"
    ) {
      return false;
    }
    return true;
  });

  const pool = eligibleExercises.length > 0 ? eligibleExercises : EXERCISE_LIBRARY.slice(0, 4);

  return WEEKDAYS.map((day, idx) => {
    const isRest = prefs.weeklyHolidays.includes(day) || idx === 3; // Sunday/holiday or Thursday gentle recovery
    const dayExSlot = schedule.find((s) => s.day === day && s.type === "exercise");
    const recommendedSlot = dayExSlot
      ? `${dayExSlot.startTime} – ${dayExSlot.endTime}`
      : "17:30 – 17:55";

    if (isRest) {
      const gentle = pool.find((e) => e.difficulty === "gentle") || pool[0];
      return {
        day,
        isRestDay: true,
        focusTitle: "Active Rest & Recovery",
        exercises: [gentle],
        totalMinutes: gentle.durationMin,
        completed: false,
        recommendedSlot,
      };
    }

    const primary = pool[idx % pool.length];
    const secondary =
      prefs.comfortableActivityDurationMin >= 25
        ? pool[(idx + 2) % pool.length]
        : null;

    const chosen: ExerciseItem[] =
      secondary && secondary.id !== primary.id ? [primary, secondary] : [primary];

    return {
      day,
      isRestDay: false,
      focusTitle:
        primary.category === "beginner_strength"
          ? "Hostel Strength & Core"
          : primary.category === "walking"
          ? "Campus Walk & Stamina"
          : primary.category === "yoga"
          ? "Yoga & Desk Recovery"
          : "Mobility & Light Cardio",
      exercises: chosen,
      totalMinutes: chosen.reduce((s, e) => s + e.durationMin, 0),
      completed: false,
      recommendedSlot,
    };
  });
}

export const MEAL_CATEGORY_LABELS: Record<MealCategory, string> = {
  breakfast: "Breakfast",
  mid_morning_snack: "Mid-Morning Snack",
  lunch: "Lunch",
  evening_snack: "Evening Snack",
  dinner: "Dinner",
};
