# HostelFit AI

**HostelFit AI** is an AI-powered healthy-lifestyle planning platform and general-purpose student assistant designed for college and university students living in hostels.

> **Wellness Philosophy**: Supportive, balanced student wellness—never restrictive diets, calorie-deficit prescriptions, meal-skipping, weight-loss targets for minors, or medical diagnoses.

---

## Architecture Overview

```text
Next.js 16 (React 19, TypeScript, Tailwind 4, Recharts, PWA)
   │
   ├── Supabase Auth (Email, Google OAuth, JWT)
   └── REST + Bearer JWT ──▶ Java 21 + Spring Boot 3.4.x (Modular Monolith)
                                ├── Spring Security (Supabase JWKS JWT verification)
                                ├── RateLimitFilter & Bean Validation
                                ├── Profile, Mess, Meal, Fitness, Schedule, Progress
                                ├── General-Purpose LLM Assistant + Multimodal OCR
                                └── pgvector RAG (Supabase PostgreSQL)
```

For full details, see:
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
- [`docs/API.md`](./docs/API.md)
- [`docs/DATABASE.md`](./docs/DATABASE.md)
- [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md)

---

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Lucide React, Recharts, PWA
- **Backend**: Java 21, Spring Boot 3.4.1, Spring Web, Spring Security (OAuth2 Resource Server JWT), Spring Data JPA, Bean Validation, Springdoc OpenAPI/Swagger
- **Database & Auth**: Supabase PostgreSQL, Supabase Auth, Supabase Storage, `pgvector`
- **AI & RAG**: OpenAI API (`gpt-4o-mini` + `text-embedding-3-small` + Vision OCR)
- **Testing & DevOps**: Node Test Runner, JUnit 5, Mockito, Spring Boot Test, Playwright E2E, Postman, Docker, Docker Compose, GitHub Actions

---

## Quick Start

### 1. Frontend (Demo Mode works immediately without API keys)

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click **Try Interactive Demo**.

### 2. Java 21 Spring Boot Backend (Local or Docker Compose)

```bash
cd backend
cp .env.example .env
# With Maven installed:
mvn spring-boot:run
```

Or run PostgreSQL (`pgvector`) + Spring Boot together via Docker Compose:

```bash
docker compose up --build
```

Swagger UI is available at `http://localhost:8080/swagger-ui.html`.

---

## Testing & CI

```bash
# Frontend lint, TypeScript, unit tests, and build
npm run lint
npx tsc --noEmit
npm test
npm run build

# Playwright E2E (with app running on localhost:3000)
npx playwright test

# Backend JUnit 5 & Mockito tests
cd backend && mvn test -B
```

Automated CI runs on every push/PR via [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).
