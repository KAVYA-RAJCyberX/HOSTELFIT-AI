export type DietaryPreference = "vegetarian" | "non-vegetarian" | "vegan" | "eggetarian";
export type AgeRange = "under_18" | "18_21" | "22_25" | "26_plus";
export type LivingSituation = "hostel" | "home" | "pg_flat";
export type FitnessExperience = "beginner" | "intermediate";
export type BudgetTier = "tight" | "moderate" | "flexible";
export type Weekday =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

export type MealCategory =
  | "breakfast"
  | "mid_morning_snack"
  | "lunch"
  | "evening_snack"
  | "dinner";

export interface TimeBlock {
  id: string;
  label: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  days: Weekday[];
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  age?: number;
  ageRange: AgeRange;
  heightCm?: number;
  weightKg?: number;
  dietaryPreference: DietaryPreference;
  allergies: string[];
  healthConsiderations?: string;
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface UserPreferences {
  userId: string;
  // Step 2: Lifestyle
  livingSituation: LivingSituation;
  messAvailable: boolean;
  kitchenAvailable: boolean;
  foodDeliveryFrequency: "rarely" | "weekly" | "few_times_week" | "daily";
  dailyFoodBudgetInr: number;
  budgetTier: BudgetTier;
  availableFoodOptions: string[]; // e.g., ["Hostel Mess", "Kettle", "Induction", "Campus Canteen", "Fruit Vendor"]
  preferredCuisine: string[];

  // Step 3: Fitness
  fitnessExperience: FitnessExperience;
  gymAvailable: boolean;
  homeWorkoutPreference: boolean;
  walkingPreference: boolean;
  availableExerciseSpace: "hostel_room" | "corridor_terrace" | "campus_ground" | "gym";
  comfortableActivityDurationMin: number;
  physicalLimitations?: string;

  // Step 4: College schedule
  wakeUpTime: string; // HH:mm
  sleepTime: string; // HH:mm
  lunchTime: string;
  dinnerTime: string;
  lectureBlocks: TimeBlock[];
  practicalBlocks: TimeBlock[];
  studyBlocks: TimeBlock[];
  freeTimeNotes?: string;
  weeklyHolidays: Weekday[];

  // Step 5: Personal preferences
  preferredReminders: {
    hydration: boolean;
    meals: boolean;
    movement: boolean;
    sleepWindDown: boolean;
  };
  preferredMeals: MealCategory[];
  exercisePreferences: string[];
  weeklyPlanningDay: Weekday;
}

export type ScheduleItemType =
  | "lecture"
  | "practical"
  | "study"
  | "meal"
  | "exercise"
  | "break"
  | "sleep"
  | "hydration";

export interface ScheduleItem {
  id: string;
  day: Weekday;
  title: string;
  type: ScheduleItemType;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  completed: boolean;
  notes?: string;
  isFixed?: boolean; // lectures, practicals, sleep
}

export interface MessMenuDay {
  day: Weekday;
  breakfast: string[];
  lunch: string[];
  eveningSnack: string[];
  dinner: string[];
}

export interface MessMenu {
  id: string;
  name: string;
  updatedAt: string;
  source: "manual" | "ocr_scan" | "demo";
  days: MessMenuDay[];
}

export interface FoodItem {
  id: string;
  name: string;
  category: "mess" | "outside" | "hostel_quick" | "fruit_dairy";
  dietType: "vegetarian" | "non-vegetarian" | "vegan";
  estimatedPriceInr: number;
  ingredients: string[];
  allergens: string[];
  nutritionSummary?: string;
  verifiedNutrition?: {
    caloriesApprox?: number;
    proteinG?: number;
    carbsG?: number;
    fiberG?: number;
    sourceLabel: string;
  };
  outsideChannel?: "restaurant" | "street_food" | "delivery" | "campus_canteen";
  substitutions: string[];
  isGeneralRecommendation?: boolean;
}

export interface PlannedMeal {
  id: string;
  category: MealCategory;
  title: string;
  source: "mess" | "hostel_quick" | "outside";
  dietType: "vegetarian" | "non-vegetarian" | "vegan";
  ingredients: string[];
  allergens: string[];
  estimatedCostInr: number;
  nutritionInfo?: string;
  verifiedNutritionAvailable: boolean;
  whySuggested: string;
  affordableAlternative: string;
  completed?: boolean;
}

export interface DailyMealPlan {
  day: Weekday;
  meals: PlannedMeal[];
  totalEstimatedCostInr: number;
  ageSafeNote?: string;
}

export type ExerciseLocation = "hostel_room" | "home" | "outdoor" | "gym";
export type ExerciseCategory =
  | "walking"
  | "beginner_strength"
  | "yoga"
  | "stretching"
  | "cardio"
  | "mobility";

export interface ExerciseItem {
  id: string;
  name: string;
  category: ExerciseCategory;
  location: ExerciseLocation;
  durationMin: number;
  difficulty: "gentle" | "beginner" | "moderate";
  equipmentNeeded: string;
  instructions: string[];
  benefits: string;
  lowImpactAlternative?: string;
}

export interface ActivityPlanDay {
  day: Weekday;
  isRestDay: boolean;
  focusTitle: string;
  exercises: ExerciseItem[];
  totalMinutes: number;
  completed: boolean;
  recommendedSlot?: string;
}

export interface HabitCheckItem {
  id: string;
  label: string;
  category: "hydration" | "meal" | "movement" | "sleep" | "mindfulness";
  completed: boolean;
}

export interface ProgressRecord {
  date: string; // YYYY-MM-DD
  dayLabel: string; // Mon, Tue...
  activityMinutes: number;
  mealsConsistentCount: number; // out of 5
  waterGlasses: number; // out of 8
  sleepHours: number;
  energyRating: number; // 1 to 5
  habitsCompleted: number;
  habitsTotal: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: "meal" | "hydration" | "activity" | "sleep" | "schedule";
  time: string;
  read: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  source?: "openai" | "fallback";
}

export interface ChatConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ImportedTimetableSlot {
  id: string;
  day: Weekday;
  subject: string;
  type: "lecture" | "practical" | "study";
  startTime: string;
  endTime: string;
  location?: string;
}

export interface BrowserNotificationSettings {
  enabled: boolean;
  quietStart: string; // HH:mm e.g. "22:30"
  quietEnd: string;   // HH:mm e.g. "07:00"
}
