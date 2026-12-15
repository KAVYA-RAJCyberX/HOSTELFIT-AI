-- HostelFit AI - Complete Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. USERS
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null default '',
  age integer,
  age_range text not null default '18_21',
  height_cm numeric,
  weight_kg numeric,
  dietary_preference text not null default 'vegetarian',
  allergies text[] not null default '{}',
  health_considerations text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. USER PREFERENCES
create table if not exists public.user_preferences (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid unique not null references public.users(id) on delete cascade,
  living_situation text not null default 'hostel',
  mess_available boolean not null default true,
  kitchen_available boolean not null default false,
  food_delivery_frequency text not null default 'weekly',
  daily_food_budget_inr integer not null default 150,
  budget_tier text not null default 'moderate',
  available_food_options text[] not null default '{}',
  preferred_cuisine text[] not null default '{}',
  fitness_experience text not null default 'beginner',
  gym_available boolean not null default false,
  home_workout_preference boolean not null default true,
  walking_preference boolean not null default true,
  available_exercise_space text not null default 'hostel_room',
  comfortable_activity_duration_min integer not null default 25,
  physical_limitations text,
  wake_up_time text not null default '07:00',
  sleep_time text not null default '23:15',
  lunch_time text not null default '13:00',
  dinner_time text not null default '20:00',
  lecture_blocks jsonb not null default '[]',
  practical_blocks jsonb not null default '[]',
  study_blocks jsonb not null default '[]',
  free_time_notes text,
  weekly_holidays text[] not null default '{"Sunday"}',
  preferred_reminders jsonb not null default '{"hydration":true,"meals":true,"movement":true,"sleepWindDown":true}',
  preferred_meals text[] not null default '{"breakfast","mid_morning_snack","lunch","evening_snack","dinner"}',
  exercise_preferences text[] not null default '{"walking","yoga","beginner_strength"}',
  weekly_planning_day text not null default 'Sunday',
  updated_at timestamptz not null default now()
);

-- 3. SCHEDULES
create table if not exists public.schedules (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  day_of_week text not null,
  title text not null,
  slot_type text not null,
  start_time text not null,
  end_time text not null,
  completed boolean not null default false,
  is_fixed boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

-- 4. MESS MENUS
create table if not exists public.mess_menus (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null default 'Hostel Mess Weekly Menu',
  source text not null default 'manual',
  menu_days jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. FOOD DATABASE (Shared + User-added)
create table if not exists public.food_database (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  category text not null,
  diet_type text not null,
  estimated_price_inr integer not null default 50,
  ingredients text[] not null default '{}',
  allergens text[] not null default '{}',
  nutrition_summary text,
  verified_nutrition jsonb,
  outside_channel text,
  substitutions text[] not null default '{}',
  is_general_recommendation boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. MEAL PLANS
create table if not exists public.meal_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  plan_date date not null default current_date,
  day_of_week text not null,
  meals jsonb not null default '[]',
  total_estimated_cost_inr integer not null default 0,
  age_safe_note text,
  created_at timestamptz not null default now()
);

-- 7. EXERCISE LIBRARY
create table if not exists public.exercise_library (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  category text not null,
  location text not null,
  duration_min integer not null default 15,
  difficulty text not null default 'beginner',
  equipment_needed text not null default 'None',
  instructions text[] not null default '{}',
  benefits text not null default '',
  low_impact_alternative text,
  created_at timestamptz not null default now()
);

-- 8. ACTIVITY PLANS
create table if not exists public.activity_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  day_of_week text not null,
  is_rest_day boolean not null default false,
  focus_title text not null,
  exercises jsonb not null default '[]',
  total_minutes integer not null default 0,
  recommended_slot text,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9. HABIT TRACKING
create table if not exists public.habit_tracking (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  log_date date not null default current_date,
  habit_key text not null,
  label text not null,
  category text not null,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  unique(user_id, log_date, habit_key)
);

-- 10. PROGRESS RECORDS
create table if not exists public.progress_records (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  record_date date not null,
  activity_minutes integer not null default 0,
  meals_consistent_count integer not null default 0,
  water_glasses integer not null default 0,
  sleep_hours numeric not null default 7.0,
  energy_rating integer not null default 3 check (energy_rating between 1 and 5),
  habits_completed integer not null default 0,
  habits_total integer not null default 6,
  created_at timestamptz not null default now(),
  unique(user_id, record_date)
);

-- 11. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  message text not null,
  notification_type text not null,
  scheduled_time text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ROW LEVEL SECURITY (RLS)
alter table public.users enable row level security;
alter table public.user_preferences enable row level security;
alter table public.schedules enable row level security;
alter table public.mess_menus enable row level security;
alter table public.food_database enable row level security;
alter table public.meal_plans enable row level security;
alter table public.exercise_library enable row level security;
alter table public.activity_plans enable row level security;
alter table public.habit_tracking enable row level security;
alter table public.progress_records enable row level security;
alter table public.notifications enable row level security;

-- User-specific policies
create policy "Users can view own profile" on public.users for select using (auth.uid() = id);
create policy "Users can update own profile" on public.users for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.users for insert with check (auth.uid() = id);

create policy "Users manage own preferences" on public.user_preferences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own schedules" on public.schedules for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own mess menus" on public.mess_menus for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own meal plans" on public.meal_plans for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own activity plans" on public.activity_plans for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own habit tracking" on public.habit_tracking for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own progress records" on public.progress_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own notifications" on public.notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Shared read-only libraries
create policy "Anyone authenticated can read food database" on public.food_database for select using (true);
create policy "Anyone authenticated can read exercise library" on public.exercise_library for select using (true);

-- Auto-create user row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
