"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  AgeRange,
  DietaryPreference,
  FitnessExperience,
  LivingSituation,
  MealCategory,
  TimeBlock,
  Weekday,
} from "@/types";
import { WEEKDAYS } from "@/lib/demo-data";
import { MEAL_CATEGORY_LABELS } from "@/lib/planner-engine";

const STEPS = [
  "Personal Profile",
  "Hostel & Food",
  "Fitness & Space",
  "College Schedule",
  "Preferences",
];

const FOOD_OPTIONS = [
  "Hostel Mess",
  "Electric Kettle",
  "Induction / Kitchen",
  "Campus Canteen",
  "Fruit Vendor",
  "Local Tiffin",
];

const CUISINES = [
  "North Indian",
  "South Indian",
  "Simple Bowls",
  "Home-style Dal/Rice",
  "Sandwiches & Wraps",
];

const EXERCISE_PREFS = [
  "walking",
  "yoga",
  "beginner_strength",
  "stretching",
  "cardio",
  "mobility",
];

export function OnboardingWizard({
  isEditingFromProfile = false,
  onSaved,
}: {
  isEditingFromProfile?: boolean;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const { user, preferences, completeOnboarding } = useApp();

  const [step, setStep] = useState(0);

  // Step 1
  const [fullName, setFullName] = useState(user.fullName);
  const [ageRange, setAgeRange] = useState<AgeRange>(user.ageRange);
  const [age, setAge] = useState<string>(user.age ? String(user.age) : "");
  const [heightCm, setHeightCm] = useState<string>(
    user.heightCm ? String(user.heightCm) : ""
  );
  const [weightKg, setWeightKg] = useState<string>(
    user.weightKg ? String(user.weightKg) : ""
  );
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>(
    user.dietaryPreference
  );
  const [allergiesText, setAllergiesText] = useState(user.allergies.join(", "));
  const [healthConsiderations, setHealthConsiderations] = useState(
    user.healthConsiderations || ""
  );

  // Step 2
  const [livingSituation, setLivingSituation] = useState<LivingSituation>(
    preferences.livingSituation
  );
  const [messAvailable, setMessAvailable] = useState(preferences.messAvailable);
  const [kitchenAvailable, setKitchenAvailable] = useState(
    preferences.kitchenAvailable
  );
  const [foodDeliveryFrequency, setFoodDeliveryFrequency] = useState(
    preferences.foodDeliveryFrequency
  );
  const [dailyFoodBudgetInr, setDailyFoodBudgetInr] = useState(
    preferences.dailyFoodBudgetInr
  );
  const [availableFoodOptions, setAvailableFoodOptions] = useState<string[]>(
    preferences.availableFoodOptions
  );
  const [preferredCuisine, setPreferredCuisine] = useState<string[]>(
    preferences.preferredCuisine
  );

  // Step 3
  const [fitnessExperience, setFitnessExperience] =
    useState<FitnessExperience>(preferences.fitnessExperience);
  const [gymAvailable, setGymAvailable] = useState(preferences.gymAvailable);
  const [homeWorkoutPreference, setHomeWorkoutPreference] = useState(
    preferences.homeWorkoutPreference
  );
  const [walkingPreference, setWalkingPreference] = useState(
    preferences.walkingPreference
  );
  const [availableExerciseSpace, setAvailableExerciseSpace] = useState(
    preferences.availableExerciseSpace
  );
  const [comfortableActivityDurationMin, setComfortableActivityDurationMin] =
    useState(preferences.comfortableActivityDurationMin);
  const [physicalLimitations, setPhysicalLimitations] = useState(
    preferences.physicalLimitations || ""
  );

  // Step 4
  const [wakeUpTime, setWakeUpTime] = useState(preferences.wakeUpTime);
  const [sleepTime, setSleepTime] = useState(preferences.sleepTime);
  const [lunchTime, setLunchTime] = useState(preferences.lunchTime);
  const [dinnerTime, setDinnerTime] = useState(preferences.dinnerTime);
  const [lectureBlocks, setLectureBlocks] = useState<TimeBlock[]>(
    preferences.lectureBlocks
  );
  const [practicalBlocks, setPracticalBlocks] = useState<TimeBlock[]>(
    preferences.practicalBlocks
  );
  const [studyBlocks, setStudyBlocks] = useState<TimeBlock[]>(
    preferences.studyBlocks
  );
  const [freeTimeNotes, setFreeTimeNotes] = useState(
    preferences.freeTimeNotes || ""
  );
  const [weeklyHolidays, setWeeklyHolidays] = useState<Weekday[]>(
    preferences.weeklyHolidays
  );

  // Step 5
  const [preferredReminders, setPreferredReminders] = useState(
    preferences.preferredReminders
  );
  const [preferredMeals, setPreferredMeals] = useState<MealCategory[]>(
    preferences.preferredMeals
  );
  const [exercisePreferences, setExercisePreferences] = useState<string[]>(
    preferences.exercisePreferences
  );
  const [weeklyPlanningDay, setWeeklyPlanningDay] = useState<Weekday>(
    preferences.weeklyPlanningDay
  );

  const isMinor =
    ageRange === "under_18" || (age !== "" && Number(age) > 0 && Number(age) < 18);

  const toggleArrayItem = <T,>(arr: T[], item: T, setter: (v: T[]) => void) => {
    setter(arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item]);
  };

  const addBlock = (
    setter: React.Dispatch<React.SetStateAction<TimeBlock[]>>,
    defaultLabel: string
  ) => {
    setter((prev) => [
      ...prev,
      {
        id: `blk-${Date.now()}`,
        label: defaultLabel,
        startTime: "10:00",
        endTime: "12:00",
        days: ["Monday", "Wednesday", "Friday"],
      },
    ]);
  };

  const handleSave = () => {
    const allergies = allergiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    completeOnboarding(
      {
        fullName: fullName.trim() || "Student",
        age: age ? Number(age) : undefined,
        ageRange,
        heightCm: heightCm ? Number(heightCm) : undefined,
        weightKg: weightKg ? Number(weightKg) : undefined,
        dietaryPreference,
        allergies,
        healthConsiderations: healthConsiderations.trim() || undefined,
      },
      {
        livingSituation,
        messAvailable,
        kitchenAvailable,
        foodDeliveryFrequency,
        dailyFoodBudgetInr,
        budgetTier:
          dailyFoodBudgetInr <= 100
            ? "tight"
            : dailyFoodBudgetInr <= 200
            ? "moderate"
            : "flexible",
        availableFoodOptions,
        preferredCuisine,
        fitnessExperience,
        gymAvailable,
        homeWorkoutPreference,
        walkingPreference,
        availableExerciseSpace,
        comfortableActivityDurationMin,
        physicalLimitations: physicalLimitations.trim() || undefined,
        wakeUpTime,
        sleepTime,
        lunchTime,
        dinnerTime,
        lectureBlocks,
        practicalBlocks,
        studyBlocks,
        freeTimeNotes: freeTimeNotes.trim() || undefined,
        weeklyHolidays,
        preferredReminders,
        preferredMeals,
        exercisePreferences,
        weeklyPlanningDay,
      }
    );

    if (onSaved) onSaved();
    else router.push("/dashboard");
  };

  return (
    <div className="bg-white rounded-3xl border border-[#E4E2D8] shadow-[0_4px_24px_rgba(31,41,35,0.04)] p-5 sm:p-8">
      {/* Stepper */}
      <div className="mb-7">
        <div className="flex items-center justify-between gap-2 mb-3">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`flex-1 text-left group ${
                idx <= step ? "text-[#1F2923]" : "text-[#5E6B63]"
              }`}
            >
              <div
                className={`h-1.5 rounded-full mb-2 transition-all ${
                  idx < step
                    ? "bg-[#4E7A5B]"
                    : idx === step
                    ? "bg-[#4E7A5B]/70"
                    : "bg-[#E4E2D8]"
                }`}
              />
              <span className="hidden sm:block text-[11px] font-medium truncate">
                {idx + 1}. {label}
              </span>
            </button>
          ))}
        </div>
        <p className="text-xs font-medium text-[#4E7A5B] sm:hidden">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </p>
      </div>

      {/* Step 1: Personal Profile */}
      {step === 0 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold">Personal Profile</h2>
            <p className="text-sm text-[#5E6B63]">
              Helps us tailor safe, realistic meals and routines.
            </p>
          </div>

          {isMinor && (
            <div className="p-3.5 rounded-2xl bg-[#E7F0EA] border border-[#DCE8DF] flex items-start gap-2.5 text-xs text-[#3E6449]">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Under-18 wellness mode active: HostelFit AI provides age-appropriate
                balanced nutrition and enjoyable activity—no calorie-deficit or
                weight-loss targets.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Age Range
              </label>
              <select
                value={ageRange}
                onChange={(e) => setAgeRange(e.target.value as AgeRange)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              >
                <option value="under_18">Under 18</option>
                <option value="18_21">18 – 21</option>
                <option value="22_25">22 – 25</option>
                <option value="26_plus">26+</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Exact Age (optional)
              </label>
              <input
                type="number"
                min={13}
                max={70}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 20"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Dietary Preference
              </label>
              <select
                value={dietaryPreference}
                onChange={(e) =>
                  setDietaryPreference(e.target.value as DietaryPreference)
                }
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              >
                <option value="vegetarian">Vegetarian</option>
                <option value="non-vegetarian">Non-Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="eggetarian">Eggetarian</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Height in cm (optional)
              </label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="e.g. 173"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Weight in kg (optional)
              </label>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="e.g. 66"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
              Allergies (comma-separated, e.g. Peanuts, Dairy, Gluten)
            </label>
            <input
              type="text"
              value={allergiesText}
              onChange={(e) => setAllergiesText(e.target.value)}
              placeholder="None"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
              Relevant Health Considerations (optional)
            </label>
            <input
              type="text"
              value={healthConsiderations}
              onChange={(e) => setHealthConsiderations(e.target.value)}
              placeholder="e.g. Lactose sensitive, exam-season fatigue"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
            />
          </div>
        </div>
      )}

      {/* Step 2: Lifestyle */}
      {step === 1 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">Hostel &amp; Food Lifestyle</h2>
            <p className="text-sm text-[#5E6B63]">
              Tell us what cooking or mess facilities you actually have.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Living Situation
              </label>
              <select
                value={livingSituation}
                onChange={(e) =>
                  setLivingSituation(e.target.value as LivingSituation)
                }
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              >
                <option value="hostel">College Hostel</option>
                <option value="pg_flat">PG / Shared Flat</option>
                <option value="home">Living at Home</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Food Delivery Frequency
              </label>
              <select
                value={foodDeliveryFrequency}
                onChange={(e) =>
                  setFoodDeliveryFrequency(
                    e.target.value as typeof foodDeliveryFrequency
                  )
                }
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              >
                <option value="rarely">Rarely</option>
                <option value="weekly">1–2 times a week</option>
                <option value="few_times_week">3–4 times a week</option>
                <option value="daily">Almost daily</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={messAvailable}
                onChange={(e) => setMessAvailable(e.target.checked)}
                className="accent-[#4E7A5B]"
              />
              Hostel Mess Available
            </label>
            <label className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={kitchenAvailable}
                onChange={(e) => setKitchenAvailable(e.target.checked)}
                className="accent-[#4E7A5B]"
              />
              Kitchen / Cooking Access
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
              Daily Extra Food Budget (₹{dailyFoodBudgetInr}/day outside mess)
            </label>
            <input
              type="range"
              min={40}
              max={400}
              step={10}
              value={dailyFoodBudgetInr}
              onChange={(e) => setDailyFoodBudgetInr(Number(e.target.value))}
              className="w-full accent-[#4E7A5B]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-2">
              Available Food Options
            </label>
            <div className="flex flex-wrap gap-2">
              {FOOD_OPTIONS.map((opt) => {
                const selected = availableFoodOptions.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      toggleArrayItem(
                        availableFoodOptions,
                        opt,
                        setAvailableFoodOptions
                      )
                    }
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                      selected
                        ? "bg-[#4E7A5B] text-white border-[#4E7A5B]"
                        : "bg-[#FAF9F5] text-[#5E6B63] border-[#E4E2D8]"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-2">
              Preferred Cuisines
            </label>
            <div className="flex flex-wrap gap-2">
              {CUISINES.map((c) => {
                const selected = preferredCuisine.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() =>
                      toggleArrayItem(preferredCuisine, c, setPreferredCuisine)
                    }
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                      selected
                        ? "bg-[#E7F0EA] text-[#3E6449] border-[#4E7A5B]"
                        : "bg-[#FAF9F5] text-[#5E6B63] border-[#E4E2D8]"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Fitness */}
      {step === 2 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">Fitness &amp; Movement Space</h2>
            <p className="text-sm text-[#5E6B63]">
              Movement should feel doable around hostel rooms and busy weeks.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Activity Experience
              </label>
              <select
                value={fitnessExperience}
                onChange={(e) =>
                  setFitnessExperience(e.target.value as FitnessExperience)
                }
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              >
                <option value="beginner">Beginner / Restarting</option>
                <option value="intermediate">Intermediate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
                Primary Exercise Space
              </label>
              <select
                value={availableExerciseSpace}
                onChange={(e) =>
                  setAvailableExerciseSpace(
                    e.target.value as typeof availableExerciseSpace
                  )
                }
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              >
                <option value="hostel_room">Hostel Room (small floor space)</option>
                <option value="corridor_terrace">Corridor / Terrace</option>
                <option value="campus_ground">Campus Ground / Walking Track</option>
                <option value="gym">College / Local Gym</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={gymAvailable}
                onChange={(e) => setGymAvailable(e.target.checked)}
                className="accent-[#4E7A5B]"
              />
              Gym Access Available
            </label>
            <label className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={homeWorkoutPreference}
                onChange={(e) => setHomeWorkoutPreference(e.target.checked)}
                className="accent-[#4E7A5B]"
              />
              Room / Home Workouts
            </label>
            <label className="flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={walkingPreference}
                onChange={(e) => setWalkingPreference(e.target.checked)}
                className="accent-[#4E7A5B]"
              />
              Campus Walking
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
              Comfortable Activity Duration ({comfortableActivityDurationMin} min)
            </label>
            <input
              type="range"
              min={10}
              max={60}
              step={5}
              value={comfortableActivityDurationMin}
              onChange={(e) =>
                setComfortableActivityDurationMin(Number(e.target.value))
              }
              className="w-full accent-[#4E7A5B]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
              Physical Limitations or Joint Sensitivities (optional)
            </label>
            <input
              type="text"
              value={physicalLimitations}
              onChange={(e) => setPhysicalLimitations(e.target.value)}
              placeholder="e.g. Knee sensitivity, avoid jumping"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
            />
          </div>
        </div>
      )}

      {/* Step 4: College Schedule */}
      {step === 3 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">College Timetable &amp; Sleep</h2>
            <p className="text-sm text-[#5E6B63]">
              We never schedule exercise over your lectures, practicals, meals, or sleep.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1">
                Wake-up
              </label>
              <input
                type="time"
                value={wakeUpTime}
                onChange={(e) => setWakeUpTime(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1">
                Lunch
              </label>
              <input
                type="time"
                value={lunchTime}
                onChange={(e) => setLunchTime(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1">
                Dinner
              </label>
              <input
                type="time"
                value={dinnerTime}
                onChange={(e) => setDinnerTime(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E6B63] mb-1">
                Sleep Time
              </label>
              <input
                type="time"
                value={sleepTime}
                onChange={(e) => setSleepTime(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
              />
            </div>
          </div>

          {/* Lecture Blocks */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1F2923]">
                Lecture Timings
              </span>
              <button
                type="button"
                onClick={() => addBlock(setLectureBlocks, "Lecture Block")}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4E7A5B] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Lecture
              </button>
            </div>
            {lectureBlocks.map((blk, i) => (
              <div
                key={blk.id}
                className="p-3 rounded-2xl bg-[#FAF9F5] border border-[#E4E2D8] flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  value={blk.label}
                  onChange={(e) => {
                    const next = [...lectureBlocks];
                    next[i] = { ...blk, label: e.target.value };
                    setLectureBlocks(next);
                  }}
                  className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-xl border border-[#E4E2D8] bg-white text-xs"
                />
                <input
                  type="time"
                  value={blk.startTime}
                  onChange={(e) => {
                    const next = [...lectureBlocks];
                    next[i] = { ...blk, startTime: e.target.value };
                    setLectureBlocks(next);
                  }}
                  className="px-2 py-1.5 rounded-xl border border-[#E4E2D8] bg-white text-xs"
                />
                <span className="text-xs text-[#5E6B63]">to</span>
                <input
                  type="time"
                  value={blk.endTime}
                  onChange={(e) => {
                    const next = [...lectureBlocks];
                    next[i] = { ...blk, endTime: e.target.value };
                    setLectureBlocks(next);
                  }}
                  className="px-2 py-1.5 rounded-xl border border-[#E4E2D8] bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setLectureBlocks(lectureBlocks.filter((x) => x.id !== blk.id))
                  }
                  className="p-1.5 text-[#5E6B63] hover:text-red-600"
                  aria-label="Remove lecture block"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Practical & Study quick summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-[#E4E2D8]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold">Practical / Lab Blocks</span>
                <button
                  type="button"
                  onClick={() => addBlock(setPracticalBlocks, "Lab / Practical")}
                  className="text-xs text-[#4E7A5B] hover:underline"
                >
                  + Add
                </button>
              </div>
              {practicalBlocks.map((p, i) => (
                <div key={p.id} className="flex items-center gap-1.5 mb-1.5 text-xs">
                  <input
                    type="text"
                    value={p.label}
                    onChange={(e) => {
                      const next = [...practicalBlocks];
                      next[i] = { ...p, label: e.target.value };
                      setPracticalBlocks(next);
                    }}
                    className="flex-1 px-2 py-1 rounded-lg border border-[#E4E2D8] bg-white"
                  />
                  <input
                    type="time"
                    value={p.startTime}
                    onChange={(e) => {
                      const next = [...practicalBlocks];
                      next[i] = { ...p, startTime: e.target.value };
                      setPracticalBlocks(next);
                    }}
                    className="px-1.5 py-1 rounded-lg border border-[#E4E2D8] bg-white"
                  />
                  <input
                    type="time"
                    value={p.endTime}
                    onChange={(e) => {
                      const next = [...practicalBlocks];
                      next[i] = { ...p, endTime: e.target.value };
                      setPracticalBlocks(next);
                    }}
                    className="px-1.5 py-1 rounded-lg border border-[#E4E2D8] bg-white"
                  />
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-[#E4E2D8]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold">Study Blocks</span>
                <button
                  type="button"
                  onClick={() => addBlock(setStudyBlocks, "Self-Study")}
                  className="text-xs text-[#4E7A5B] hover:underline"
                >
                  + Add
                </button>
              </div>
              {studyBlocks.map((s, i) => (
                <div key={s.id} className="flex items-center gap-1.5 mb-1.5 text-xs">
                  <input
                    type="text"
                    value={s.label}
                    onChange={(e) => {
                      const next = [...studyBlocks];
                      next[i] = { ...s, label: e.target.value };
                      setStudyBlocks(next);
                    }}
                    className="flex-1 px-2 py-1 rounded-lg border border-[#E4E2D8] bg-white"
                  />
                  <input
                    type="time"
                    value={s.startTime}
                    onChange={(e) => {
                      const next = [...studyBlocks];
                      next[i] = { ...s, startTime: e.target.value };
                      setStudyBlocks(next);
                    }}
                    className="px-1.5 py-1 rounded-lg border border-[#E4E2D8] bg-white"
                  />
                  <input
                    type="time"
                    value={s.endTime}
                    onChange={(e) => {
                      const next = [...studyBlocks];
                      next[i] = { ...s, endTime: e.target.value };
                      setStudyBlocks(next);
                    }}
                    className="px-1.5 py-1 rounded-lg border border-[#E4E2D8] bg-white"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-2">
              Weekly Holidays
            </label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const selected = weeklyHolidays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      toggleArrayItem(weeklyHolidays, day, setWeeklyHolidays)
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                      selected
                        ? "bg-[#4E7A5B] text-white border-[#4E7A5B]"
                        : "bg-[#FAF9F5] text-[#5E6B63] border-[#E4E2D8]"
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-1">
              Free-Time Availability Notes
            </label>
            <input
              type="text"
              value={freeTimeNotes}
              onChange={(e) => setFreeTimeNotes(e.target.value)}
              placeholder="e.g. Free 5:00–6:00 PM on weekdays"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
            />
          </div>
        </div>
      )}

      {/* Step 5: Personal Preferences */}
      {step === 4 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">Personal Preferences</h2>
            <p className="text-sm text-[#5E6B63]">
              Choose gentle reminders and meal/movement styles you enjoy.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-2">
              Preferred Gentle Reminders
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  ["hydration", "Hydration Check-ins"],
                  ["meals", "Meal & Mess Timings"],
                  ["movement", "Movement Window"],
                  ["sleepWindDown", "Sleep Wind-Down"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 p-3 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={preferredReminders[key]}
                    onChange={(e) =>
                      setPreferredReminders((prev) => ({
                        ...prev,
                        [key]: e.target.checked,
                      }))
                    }
                    className="accent-[#4E7A5B]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-2">
              Preferred Daily Meal Slots
            </label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(MEAL_CATEGORY_LABELS) as MealCategory[]).map(
                (cat) => {
                  const selected = preferredMeals.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        toggleArrayItem(preferredMeals, cat, setPreferredMeals)
                      }
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                        selected
                          ? "bg-[#4E7A5B] text-white border-[#4E7A5B]"
                          : "bg-[#FAF9F5] text-[#5E6B63] border-[#E4E2D8]"
                      }`}
                    >
                      {MEAL_CATEGORY_LABELS[cat]}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-2">
              Exercise Preferences
            </label>
            <div className="flex flex-wrap gap-2">
              {EXERCISE_PREFS.map((ep) => {
                const selected = exercisePreferences.includes(ep);
                return (
                  <button
                    key={ep}
                    type="button"
                    onClick={() =>
                      toggleArrayItem(
                        exercisePreferences,
                        ep,
                        setExercisePreferences
                      )
                    }
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border capitalize transition ${
                      selected
                        ? "bg-[#E7F0EA] text-[#3E6449] border-[#4E7A5B]"
                        : "bg-[#FAF9F5] text-[#5E6B63] border-[#E4E2D8]"
                    }`}
                  >
                    {ep.replace("_", " ")}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E6B63] mb-1.5">
              Weekly Planning Reset Day
            </label>
            <select
              value={weeklyPlanningDay}
              onChange={(e) => setWeeklyPlanningDay(e.target.value as Weekday)}
              className="w-full sm:w-64 px-3.5 py-2.5 rounded-2xl border border-[#E4E2D8] bg-[#FAF9F5] text-sm"
            >
              {WEEKDAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="mt-8 pt-5 border-t border-[#E4E2D8] flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="px-4 py-2.5 rounded-2xl border border-[#E4E2D8] text-sm font-medium text-[#5E6B63] hover:bg-[#F3F1EA] disabled:opacity-40 flex items-center gap-1.5"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="px-5 py-2.5 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-sm font-medium flex items-center gap-1.5"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 rounded-2xl bg-[#4E7A5B] hover:bg-[#3E6449] text-white text-sm font-medium flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            {isEditingFromProfile ? "Save & Regenerate Plans" : "Finish & Build My Plan"}
            <Sparkles className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
