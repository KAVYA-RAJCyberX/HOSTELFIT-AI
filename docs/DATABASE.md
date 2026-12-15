# HostelFit AI — Database & pgvector Schema

Database: **Supabase PostgreSQL** with **Row-Level Security (RLS)** and **pgvector**.

## Migrations (Run in Order)

1. `supabase/schema.sql` — Core tables (`users`, `user_preferences`, `schedules`, `mess_menus`, `food_database`, `meal_plans`, `exercise_library`, `activity_plans`, `habit_tracking`, `progress_records`, `notifications`) + RLS + `handle_new_user()` trigger.
2. `supabase/seed.sql` — Shared `food_database` and `exercise_library` records.
3. `supabase/migrations/20261215_chat_and_mess_enhancements.sql` — `chat_conversations`, `chat_messages` (with RLS), and `mess_menus.is_active`.
4. `supabase/migrations/20261215_pgvector_rag_and_timetable.sql` — Enables `vector` extension, creates `knowledge_documents`, `knowledge_chunks` (`vector(1536)` + HNSW cosine index), `timetable_events` (with RLS), and `match_knowledge_chunks(...)` RPC.

## Security & Privacy Rules

- Every private user table enforces `auth.uid() = user_id` (or `auth.uid() = id` on `users`).
- Shared knowledge (`knowledge_documents`, `knowledge_chunks`, `food_database`, `exercise_library`) is strictly separate from private user records.
