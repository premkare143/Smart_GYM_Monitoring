# System Architecture

The Smart Gym Management System uses a four-tier local-first microservice architecture with zero external cloud dependencies.

```mermaid
flowchart LR
  Web["React Web Portal\n(Owner / Trainer / Dietitian)"] -->|REST / JSON + JWT| API["Node.js / Express API"]
  App["Flutter Android App\n(Member)"] -->|REST / JSON + JWT| API
  API -->|Internal HTTP POST| ML["FastAPI ML Service\n(Workout & Diet)"]
  API -->|Mongoose ODM| DB["MongoDB"]
  API -->|Binary Streaming| GFS["GridFS\n(Certificates)"]
```

## Components
1. **Client Tier:**
   - `frontend/` — React SPA for Owner, Trainer, and Dietitian portals.
   - `smart_gym_member_app/` — Flutter mobile client for Members.
2. **Application Tier (`backend/`):**
   - Authentication middleware (`protect`), role authorizer (`authorize`), entity controllers, safety validators (`workoutSafety.js`, `dietSafety.js`), notification helper (`notify.js`), handover snapshot builder (`handover.js`), and hourly membership sync job.
3. **ML Tier (`ml/`):**
   - Stateless FastAPI microservice exposing `/health`, `/generate-workout`, and `/generate-diet`.
4. **Persistence Tier (MongoDB & GridFS):**
   - Structured BSON collections managed via Mongoose schemas plus GridFS buckets for staff certification PDFs.

## Request Lifecycle
Client sends request with `Authorization` header -> Express routing -> `protect` verifies JWT and loads user -> `authorize` enforces allowed roles -> Controller validates business rules, ownership, and safety guardrails -> Mongoose executes DB query/atomic update -> JSON response returned.
