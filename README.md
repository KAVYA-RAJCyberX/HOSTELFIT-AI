# HostelFit AI

**HostelFit AI** is an AI-powered healthy-lifestyle planning application designed for college and university students living in hostels. It helps students build balanced eating habits around hostel mess food, discover affordable outside food, schedule gentle movement around lectures and practicals, and track hydration, sleep, energy, and daily habits.

> **Wellness Philosophy**: HostelFit AI is a supportive healthy-lifestyle planner—never an aggressive weight-loss or calorie-restriction app. It does not generate restrictive diets, weight-loss targets for minors, meal-skipping instructions, compulsory exercise goals, or medical diagnoses.

---

## Key Features

- **Authentication & Demo Mode** (`/login`, `/signup`): Email/password login & signup, Google OAuth (via Supabase), password reset, and one-click **Demo Student Account** for immediate local exploration.
- **5-Step Personalized Onboarding** (`/onboarding`, editable anytime in `/profile`): Captures personal profile (with Under-18 safe mode), hostel/cooking setup & budget, fitness space & limitations, college timetable (lectures, practicals, study, sleep), and reminder preferences.
- **Main Wellness Dashboard** (`/dashboard`): Personalized greeting, next meal reminder, movement window, interactive hydration & energy check-in, sleep schedule, daily habit checklist, weekly consistency summary, and interactive daily routine timeline.
- **AI Meal Planner** (`/meals`): 5-meal daily & 7-day plans built from your actual hostel mess menu, dietary preferences (Vegetarian, Non-Vegetarian, Vegan, Eggetarian), allergies, and budget—with one-click meal replacement and affordable swaps.
- **Hostel Mess Menu Scanner** (`/mess-scanner`): Upload a mess menu photograph (OpenAI Vision OCR) or paste weekly menu text, then review and edit every day's breakfast, lunch, snack, and dinner.
- **Eat Smart Outside** (`/outside-food`): Budget-friendly street food, canteen, restaurant, and delivery suggestions with ingredients, allergen warnings, smart substitutions, and transparent general-recommendation labeling.
- **Exercise & Movement Planner** (`/fitness`): Hostel-room, home, outdoor, and gym workouts across walking, beginner strength, yoga, stretching, cardio, and mobility—with rest days and step-by-step instructions.
- **AI Schedule Generator** (`/planner`): Automatically places meals and movement into conflict-free windows around lectures, practicals, study blocks, and sleep, with manual editing per weekday.
- **Progress & Habit Insights** (`/progress`): Recharts visualizations for weekly activity minutes, sleep routine, meal consistency, hydration, and daily energy.
- **AI Wellness Assistant** (`/assistant`): Context-aware chat personalized with your preferences, mess menu, and today's timetable.

---

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Charts**: Recharts
- **Backend & AI**: Next.js Route Handlers (`src/app/api/ai/*`) + OpenAI API (`gpt-4o-mini` with smart deterministic fallback)
- **Database & Auth**: Supabase PostgreSQL with Row-Level Security (`supabase/schema.sql`, `supabase/seed.sql`)

---

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables (Optional for Demo Mode)

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your keys if connecting live Supabase and OpenAI:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`
- `OPENAI_MODEL` (defaults to `gpt-4o-mini`)

> **Note**: If `.env.local` is omitted, HostelFit AI automatically runs in **Demo Mode** with realistic hostel student data and smart deterministic AI fallbacks so every screen works out-of-the-box.

### 3. Set Up Supabase Database (If Using Supabase)

1. Open your Supabase project's **SQL Editor**.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) to create all 11 tables, RLS policies, and the auth user trigger.
3. Run [`supabase/seed.sql`](./supabase/seed.sql) to populate the shared `food_database` and `exercise_library` tables.
4. Enable **Email** and **Google** providers in **Authentication → Providers** (add `http://localhost:3000/dashboard` to Redirect URLs).

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Structure

```text
src/
├── app/
│   ├── api/ai/
│   │   ├── assistant/route.ts    # Personalized AI wellness chat
│   │   ├── meals/route.ts        # AI meal generation & replacement
│   │   └── mess-scan/route.ts    # Mess menu photo OCR & text parser
│   ├── assistant/page.tsx        # AI Wellness Assistant UI
│   ├── dashboard/page.tsx        # Main dashboard & routine timeline
│   ├── fitness/page.tsx          # Weekly activity calendar & library
│   ├── login/page.tsx            # Login + password reset + demo mode
│   ├── meals/page.tsx            # Daily & 7-day AI meal planner
│   ├── mess-scanner/page.tsx     # Mess menu photo/text scanner & editor
│   ├── onboarding/page.tsx       # 5-step onboarding wizard
│   ├── outside-food/page.tsx     # Eat Smart Outside module
│   ├── planner/page.tsx          # AI Schedule Generator & editor
│   ├── profile/page.tsx          # User profile & preference editor
│   ├── progress/page.tsx         # Recharts progress & habit tracking
│   └── signup/page.tsx           # Account registration
├── components/
│   ├── AppShell.tsx              # Desktop sidebar + mobile bottom nav
│   ├── AuthForm.tsx              # Reusable auth form
│   └── OnboardingWizard.tsx      # 5-step onboarding & profile editor
├── context/AppContext.tsx        # Global state + Supabase/Demo sync
├── lib/
│   ├── demo-data.ts              # Student demo profile, mess menu, foods, exercises
│   ├── planner-engine.ts         # Conflict-free schedule, meal & activity engines
│   └── supabase/                 # Browser & server Supabase clients
└── types/index.ts                # TypeScript domain models
```
