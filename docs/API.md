# REST API Reference

All protected routes require an `Authorization` header carrying a signed JWT.

## Auth (`/api/auth`)
- `POST /login` — Authenticate and receive JWT + user profile.

## Owner (`/api/owner`, role: `owner`)
- `GET /dashboard` — Counts summary.
- `GET|POST /users` — List or create Trainer/Dietitian/Member (auto-creates Monthly `Membership` for members).
- `GET|PUT|DELETE /users/:id` — Manage user account.
- `GET /health-requests`, `PUT /health-requests/:id` — Review health permission requests.
- `GET|POST /time-slots`, `DELETE /time-slots/:id` — Manage trainer slots.

## Member (`/api/member`, role: `member`)
- `GET|PUT /me` — Read or update profile (`403 PERSONAL_INFO_LOCKED` on changed locked fields after submit).
- `POST /me/submit` — First-time profile & health submission (locks personal & health info).
- `GET /trainers`, `GET /trainers/:trainerId/slots`, `POST /select-trainer` — Atomic slot booking + auto-assign dietitian.
- `GET|POST /health-requests`, `GET|POST /change-requests` — Request edit permission or staff change (`400` if reason <10 chars; `409` on duplicate).
- `GET /health`, `PUT /health` — Read versioned health records or save once unlocked.
- `POST /plan-requests`, `GET /plan-requests`, `GET /plans/active`, `GET /plans/history`, `GET /today`.

## Workout Plans (`/api/workout-plans`)
- `GET /` — Owner (read-only, hides draft content) or Trainer (own approved/archived).
- `POST /generate/:memberId`, `POST /`, `PUT /:id`, `POST /:id/approve` — Assigned Trainer only while an Open `PlanRequest` exists (`403` for Owner).

## Diet Plans & Supplements (`/api/diet-plans`)
- Member: `GET /my`, `GET /my/history`, `GET /my/requests`, `POST /requests`, `POST /supplement-requests`, `GET /my/supplement-requests`, `GET /my/supplements` (`POST /supplements/suggest` disabled `403`).
- Dietitian/Owner: `GET /my-members`, `GET /member/:memberId/overview`, `GET /`, `GET /supplements/all`.
- Assigned Dietitian only (`403` for Owner): `POST /member/:memberId/generate`, `PUT /:id`, `PUT /:id/approve`, `POST /member/:memberId/supplements/generate`, `PUT /supplements/:id`, `PUT /supplements/:id/approve`.

## Handovers (`/api/handovers`, roles: `owner`, `trainer`, `dietitian`)
- `GET /` — All for Owner; own participant records for staff.
- `GET /former-members` — Frozen read-only records where caller is `fromStaffId`.
- `GET /:id` — Immutable snapshot (`PUT`/`DELETE` return `403`).

## Memberships & Payments (`/api/memberships`)
- Member: `GET /my`, `GET /payment-methods`, `POST /claims`.
- Owner: `GET|PUT /settings`, `GET /claims`, `PUT /claims/:id/verify`, `PUT /claims/:id/reject`, `GET|POST /plans`, `PUT /plans/:id`, `GET /overview`, `GET|POST /payments` (`PUT`/`DELETE` return `403`).

## Notifications (`/api/notifications`) & Adherence (`/api/adherence`)
- `GET /`, `GET /since?cursor=`, `GET /unread-count`, `PUT /:id/read`, `PUT /read-all`, `DELETE /:id`, `GET|POST /announcements`.
- Member: `POST /members/me/workout-logs/today`, `GET /members/me/streak`, `POST /members/me/diet-logs/today`, `POST /members/me/supplement-logs/today`, `POST /members/me/weight-logs`, `GET /members/me/progress`.
- Staff/Owner: `GET /overview`, `GET /export.csv`, `POST /run-weekly-job` (Owner).
