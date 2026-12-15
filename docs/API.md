# HostelFit AI — REST API Reference

Base URL (local): `http://localhost:8080`  
Swagger UI: `/swagger-ui.html` · OpenAPI Spec: `/v3/api-docs`  
Postman Collection: [`docs/HostelFit_AI.postman_collection.json`](./HostelFit_AI.postman_collection.json)

All `/api/v1/**` endpoints require `Authorization: Bearer <supabase_access_token>`.

## Endpoints

| Group | Method | Path | Description |
| :--- | :--- | :--- | :--- |
| Health | `GET` | `/actuator/health` | Public liveness/readiness check |
| Auth | `GET` | `/api/v1/auth/me` | Verified user identity from JWT |
| Profile | `GET` / `PUT` | `/api/v1/profile` | Read/update user profile |
| Preferences | `GET` / `PUT` | `/api/v1/preferences` | Read/update onboarding & timetable prefs |
| Mess Menu | `GET` / `POST` | `/api/v1/mess-menu` | List or create hostel mess menu |
| Mess Menu | `PUT` / `DELETE` | `/api/v1/mess-menu/{id}` | Update or delete owned mess menu |
| Meals | `GET` | `/api/v1/meals` | List saved meal plans |
| Meals | `POST` | `/api/v1/meals/generate` | Generate 5-meal plan for a weekday |
| Meals | `POST` | `/api/v1/meals/{id}/replace` | Replace a meal category |
| Fitness | `GET` | `/api/v1/activities` | Get weekly movement plan |
| Fitness | `POST` | `/api/v1/activities/generate` | Generate adaptive movement plan |
| Schedule | `GET` / `PUT` | `/api/v1/schedule` | List or add/update schedule slot |
| Schedule | `POST` | `/api/v1/schedule/generate` | Generate conflict-free schedule (`examWeekMode`) |
| Progress | `GET` | `/api/v1/progress` | Get recent progress records |
| Habits | `POST` | `/api/v1/habits/log` | Log habit, hydration & energy |
| AI Chat | `POST` | `/api/v1/ai/chat` | General-purpose LLM + optional RAG chat |
| AI Chat | `GET` | `/api/v1/ai/conversations` | List user's conversations |
| AI Chat | `GET` / `DELETE` | `/api/v1/ai/conversations/{id}` | Read or delete owned conversation |
| AI OCR | `POST` | `/api/v1/ai/mess-scan` | Multimodal mess menu image/text extraction |
| RAG | `POST` | `/api/v1/ai/rag/ingest` | Chunk & embed shared knowledge into pgvector |
