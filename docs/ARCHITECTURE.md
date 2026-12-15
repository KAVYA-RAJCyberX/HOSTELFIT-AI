# HostelFit AI — System Architecture

HostelFit AI is a **modular monolith** full-stack wellness and AI assistant platform designed for college hostel students.

## High-Level Architecture

```text
+---------------------------+        HTTPS / JWT        +-----------------------------------+
|  Next.js 16 + React 19    | ------------------------> |  Java 21 + Spring Boot 3.4.x      |
|  TypeScript + Tailwind 4  |                           |  (Modular Monolith REST API)      |
|  - AppShell / Mobile Nav  |                           |  - Spring Security (Supabase JWKS)|
|  - Supabase Auth Client   |                           |  - RateLimitFilter (/api/v1/ai/*) |
|  - Recharts & PWA         |                           |  - Profile, Mess, Meal, Schedule  |
+---------------------------+                           |  - AssistantService & RagService  |
              |                                         +-----------------------------------+
              |                                                   |               |
              v                                                   v               v
+---------------------------+                           +----------------+ +----------------+
|  Supabase Auth & Storage  |                           | Supabase PG +  | | OpenAI API     |
|  - Email / Google OAuth   |                           | pgvector (HNSW)| | gpt-4o-mini    |
|  - Private OCR uploads    |                           | - RLS policies | | embeddings-3   |
+---------------------------+                           +----------------+ +----------------+
```

## Key Design Decisions

1. **Modular Monolith**: All backend modules (`auth`, `profile`, `mess-menu`, `meals`, `fitness`, `schedule`, `progress`, `ai`, `rag`) live in one Spring Boot application (`backend/`)—avoiding unnecessary microservice overhead.
2. **Identity & Security**: Supabase Auth issues JWTs; Spring Security verifies signatures against `SUPABASE_JWKS_URL`. Controllers never trust client-supplied `userId` values.
3. **General-Purpose AI + Optional RAG**: `AssistantService` answers arbitrary user questions (programming, careers, general knowledge, hostel life) and only injects `pgvector` knowledge chunks when semantic similarity meets `0.62`.
4. **Compatibility & Demo Mode**: When `NEXT_PUBLIC_API_BASE_URL` is unset, Next.js compatibility routes (`/api/ai/*`) and user-isolated `localStorage` keep Demo Mode 100% functional.
