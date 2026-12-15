import test from "node:test";
import assert from "node:assert/strict";
import {
  generateDailyMealPlan,
  generateScheduleForDay,
  generateWeeklyActivityPlan,
  generateWeeklySchedule,
  isMinorUser,
} from "./planner-engine.ts";
import { DEMO_MESS_MENU, DEMO_PREFERENCES, DEMO_USER } from "./demo-data.ts";

function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

test("generateScheduleForDay places exercise without overlapping lectures, practicals, meals, or sleep", () => {
  const monday = generateScheduleForDay("Monday", DEMO_PREFERENCES);
  const exercise = monday.find((s) => s.type === "exercise");
  assert.ok(exercise, "Exercise block should be scheduled");

  const exStart = toMin(exercise.startTime);
  const exEnd = toMin(exercise.endTime);

  const otherBlocks = monday.filter((s) => s.id !== exercise.id);
  for (const blk of otherBlocks) {
    const bStart = toMin(blk.startTime);
    const bEnd = toMin(blk.endTime);
    const overlaps = exStart < bEnd && bStart < exEnd;
    assert.equal(
      overlaps,
      false,
      `Exercise (${exercise.startTime}-${exercise.endTime}) overlapped ${blk.title} (${blk.startTime}-${blk.endTime})`
    );
  }
});

test("generateScheduleForDay omits lectures and practicals on weekly holidays", () => {
  const sunday = generateScheduleForDay("Sunday", DEMO_PREFERENCES);
  const academic = sunday.filter(
    (s) => s.type === "lecture" || s.type === "practical"
  );
  assert.equal(academic.length, 0);
});

test("Under-18 users receive age-safe note and balanced non-restrictive meals", () => {
  const minorUser = { ...DEMO_USER, age: 17, ageRange: "under_18" as const };
  assert.equal(isMinorUser(minorUser), true);

  const plan = generateDailyMealPlan(
    "Monday",
    minorUser,
    DEMO_PREFERENCES,
    DEMO_MESS_MENU
  );
  assert.ok(plan.ageSafeNote, "ageSafeNote should be present for minors");
  assert.match(plan.ageSafeNote, /no calorie restriction/i);
  assert.ok(plan.meals.length >= 3, "Core meals must never be skipped");
});

test("Vegan dietary preference filters out dairy and egg items", () => {
  const veganUser = { ...DEMO_USER, dietaryPreference: "vegan" as const };
  const plan = generateDailyMealPlan(
    "Monday",
    veganUser,
    DEMO_PREFERENCES,
    DEMO_MESS_MENU
  );
  for (const meal of plan.meals) {
    assert.doesNotMatch(
      meal.title,
      /boiled eggs|milk|curd|raita|paneer|kheer/i,
      `Unexpected non-vegan item in ${meal.title}`
    );
  }
});

test("generateWeeklyActivityPlan excludes gym workouts when gymAvailable is false and includes rest day", () => {
  const schedule = generateWeeklySchedule(DEMO_PREFERENCES);
  const activityPlan = generateWeeklyActivityPlan(
    DEMO_USER,
    { ...DEMO_PREFERENCES, gymAvailable: false },
    schedule
  );

  assert.equal(activityPlan.length, 7);
  assert.ok(
    activityPlan.some((d) => d.isRestDay),
    "Weekly activity plan should include at least one rest day"
  );
  for (const day of activityPlan) {
    for (const ex of day.exercises) {
      assert.notEqual(ex.location, "gym");
    }
  }
});
