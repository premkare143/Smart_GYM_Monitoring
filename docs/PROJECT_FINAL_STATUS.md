# Smart Gym Management System — Final Project Status

- **Backend (`backend/`):** Node.js/Express + MongoDB/Mongoose + GridFS. Includes auth/RBAC, atomic slot booking, versioned `HealthRecord` & `PersonalInfoVersion`, request-driven single-draft workout & diet plans, separate `SupplementRequest`/`SupplementSuggestion` flow, `Membership`/`Payment`/`PaymentClaim`/`PaymentSettings` with 5-day reminder & 5-day grace auto-deactivation, `Notification` + `Announcement` messaging, `WorkoutLog`/`StreakSummary` streaks, and `DietLog`/`SupplementLog`/`WeightLog`/`AdherenceReport`/`JobRun` weekly adherence & CSV export.
- **ML (`ml/`):** FastAPI microservice (`/health`, `/generate-workout`, `/generate-diet`). Workout ML uses TF-IDF/KNN/RF + hard injury day replacement (`ml/data/injury_map.json`). Diet ML uses TF-IDF/KNN/RF category classifier (`clean_indian_foods.csv`, 538 rows after removing 80 `other_meat` rows) + Mifflin-St Jeor targets + hard allergen & Indian meat allowlist (`ml/data/meat_policy.json`). Supplement suggestions are 100% rule-based (`ml/data/supplement_catalog.json`).
- **Web (`frontend/`):** Plain React portal for Owner (with Payments tab, fixed Change Requests Details column & Approve button), Trainer, and Dietitian (with Diet & Supplements draft/edit/approve panels).
- **Mobile (`smart_gym_member_app/`):** Plain Material Flutter app with Dashboard (Diet Plan & Membership links), `DietPlanScreen` (Today's meals, weekly view, Request diet plan, Request supplements), and `MembershipScreen` (plan, status, next payment date, last payment method, How to pay, history).
- **Test Accounts:** See `docs/TEST_ACCOUNTS.md`.
- **How to run:**
  1. Start MongoDB locally.
  2. ML: `python -m uvicorn ml.api.app:app --port <ML_PORT>`
  3. Backend: `cd backend; npm start`
  4. React: `cd frontend; npm start`
  5. Flutter: `cd smart_gym_member_app; flutter run -d emulator-5554`
- **Known limitations:** No cloud push (Firebase); local-only deployment. Background `workmanager` and runtime `flutter_local_notifications` scheduling require native plugin testing on `emulator-5554`.

### Task P Final Fixes Added
- **P1:** Health request dialog now validates >=10 chars with letters; server enforces 409 idempotency + `clientRequestId` across all request types.
- **P2:** Personal fields locked after `profileSubmitted = true` with 403 `PERSONAL_INFO_LOCKED` (`PersonalInfoVersion` history on Owner-approved 7-day unlock).
- **P3:** Owner is strictly read-only on all workout, diet, and supplement write/generate/edit/approve routes (`403 Owner has read-only access to plans.`).
- **P4:** Added immutable `HandoverRecord` snapshots (`/api/handovers`, `/api/handovers/former-members`, `scripts/backfill_handovers.js`).
