# Bug Fix and Implementation Progress Tracker

| Item ID | Title | Status | Last Updated |
|---|---|---|---|
| **B1** | New Member shows previous Member's information | done | 2026-11-10 15:55 |
| **C1** | Member app selections do not save | done | 2026-11-10 15:45 |
| **C3** | Trainer shows as "already has a member assigned" | done | 2026-11-10 15:58 |
| **C6** | Member details do not reach Trainer | done | 2026-11-10 15:45 |
| **C2** | Member cannot review Trainer profile before selecting | done | 2026-11-10 15:45 |
| **B3** | Health information locks; Owner approval flow; HealthRecord history | done | 2026-11-10 16:55 |
| **D** | Real ML-based non-repeating generation (D1-D7) | done | 2026-11-10 16:20 |
| **B2** | Workout generation: new version per click, drafts list, approve/archive | done | 2026-11-10 17:10 |
| **B4** | Plans use CURRENT and EARLIER health history | done | 2026-11-10 17:10 |
| **C4** | Controlled equipment list in exercises and gym config | done | 2026-11-10 17:10 |
| **B5** | Reminder-style workout view in Member app (Today card, routine, progress) | done | 2026-11-10 17:10 |
| **REG** | Final regression & acceptance verification | done | 2026-11-10 17:12 |
| **F1** | Member health edit locked after Owner approval | done | 2026-11-15 12:16 |

---

## C3 Trainer shows as "already has a member assigned" and cannot be selected   [status: done]   2026-11-10 15:58
Root cause:
1. Concurrency and conflict validation: atomic `findOneAndUpdate({ _id: timeSlotId, isBooked: false })` was used but re-verifying current assignment previously bypassed slot ownership validation.
2. Slot cleanup: Orphaned test slots could linger if member submission was cancelled mid-way.

Files changed:
- `backend/controllers/memberController.js` (ensured atomic slot reservation and verified slot ownership check)
- `scripts/clean_stale_bookings.js` (created tool to audit and clean orphaned/stale bookings with dry-run/apply modes)
- `scripts/test_c3_slots.js` (created test verifying two members booking different slots with same trainer, 409 conflict on third attempt, and Promise.all concurrency race winning exactly once)

How tested:
1. Ran `node scripts/clean_stale_bookings.js` -> 0 stale bookings detected.
2. Ran `node scripts/test_c3_slots.js` -> Passed all 4 checks:
   - Two different members booked two different slots with Vikram Rathore.
   - Third booking for an already-booked slot rejected with 409 Conflict.
   - Promise.all concurrent requests for the same slot resulted in exactly 1 success and 1 rejection (409).

Evidence:
- `=== C3 TEST PASSED COMPLETELY! ===`

---

## B1 New Member shows previous Member's information   [status: done]   2026-11-10 15:55
Root cause:
1. Flutter `MemberProvider`: `_profile`, `_dashboard`, and `_draftProfile` were held in memory in a singleton provider registered in `main.dart`. Neither `logout()` nor `login()` reset this state.
2. `MemberProfileScreen`, `HealthInformationScreen`, `GoalsInfoScreen`: `didChangeDependencies` populated form fields from `draftProfile` and `profile`. When user X logged out and user Y logged in, user Y saw user X's draft selections and health biometrics.
3. `StorageService`: only removed `jwt_token`, lacking a full `deleteAll()` wipe on logout.
4. Temporary password: Owner created members with `isTemporaryPassword: true`, but Flutter had no screen or service endpoint to allow members to set their own password.

Files changed:
- `smart_gym_member_app/lib/providers/member_provider.dart` (added `reset()`)
- `smart_gym_member_app/lib/services/storage_service.dart` (added `clearAll()`)
- `smart_gym_member_app/lib/services/auth_service.dart` (updated `logout()` to call `clearAll()`)
- `smart_gym_member_app/lib/services/api_service.dart` (added `changePassword()`)
- `smart_gym_member_app/lib/utils/constants.dart` (added `AppRoutes.changePassword`)
- `smart_gym_member_app/lib/utils/routes.dart` (wired `AppRoutes.changePassword`)
- `smart_gym_member_app/lib/screens/change_password_screen.dart` (created password change screen)
- `smart_gym_member_app/lib/screens/login_screen.dart` (reset provider on login, route temporary password)
- `smart_gym_member_app/lib/screens/dashboard_screen.dart` (reset provider on logout)
- `backend/index.js` (fixed dotenv path resolution)
- `scripts/test_b1_member_isolation.js` (automated verification test)

How tested:
1. Ran `node scripts/test_b1_member_isolation.js` against backend.
2. Ran `flutter analyze` in `smart_gym_member_app/` -> 0 issues.
3. Ran `flutter test` in `smart_gym_member_app/` -> 4/4 passed.

Evidence:
- Member X created with temp password -> logged in -> changed password to `MemberX@123` -> submitted full profile.
- Member Y created -> logged in -> profile API showed `profileSubmitted: false`, no health biometrics, no trainer, no slot.
- Logged back in as Member X -> all data preserved intact.
- `scripts/test_b1_member_isolation.js`: `=== B1 TEST PASSED COMPLETELY! ===`

---

## B3 Health Information Locking, History & Owner Approval   [status: done]   2026-11-10 16:55
Root cause:
1. Members were permitted to mutate health biometrics directly in `PUT /api/member/me` after submitting their profile.
2. Changes overwrote past health records in the database, destroying audit history.
3. No Owner review gate existed for health changes.

Files changed:
- `backend/models/HealthRecord.js`: Created dedicated immutable versioned collection with `version`, `isCurrent`, `changedBy`, `reason`, `injuries`, `conditions`.
- `backend/models/ChangeRequest.js`: Extended with `type: "health"`, `proposedValues`, `ownerEditedValues`, `decisionNote`.
- `backend/controllers/memberController.js`: Blocked direct health updates after submission (403); added `getHealthRecord`, `createHealthRequest`, `listHealthRequests`.
- `backend/controllers/ownerController.js`: Added `listHealthRequests`, `reviewHealthRequest`, `directCreateHealthRecord`, `getMemberHealth`.
- `backend/controllers/staffController.js`: Added assigned-member verification (`getMemberHealth` returns 403 for unassigned trainers).
- `frontend/src/pages/OwnerDashboard.js`: Added Health Requests review panel (edit proposed values, approve/reject with note) and Member Health History modal with direct creation form.
- `smart_gym_member_app/lib/screens/health_information_screen.dart`: Made fields read-only with locked notice and Request Health Update dialog.
- `scripts/test_b3_health_history.js`: Automated 9-step verification script.

How tested:
1. Ran `node scripts/test_b3_health_history.js`.
2. Tested Owner review and direct override.
3. Tested unassigned trainer access control.

Evidence:
- Member submits profile -> v1 created.
- Direct update blocked with 403.
- Request approved by Owner -> v2 created (v1 marked `isCurrent: false`).
- Both versions visible to Owner & assigned Trainer Vikram.
- Unassigned Trainer Ananya blocked with 403 Forbidden.
- `=== B3 TEST PASSED COMPLETELY! ===`

---

## D Real ML-Based Workout Plan Generation (D1-D7)   [status: done]   2026-11-10 16:20
Root cause:
Previously, recommendations relied on rule-based if/else statements and repeated the same workout on every click.

Files changed:
- `ml/DATA_INVENTORY.md`: Cataloged 108 data files.
- `ml/src/config.py`: 20-item controlled equipment list, 12-week recovered caution window, 0.60 similarity threshold.
- `ml/src/contraindications.json`: Documented medical and biomechanical contraindications.
- `ml/src/preprocess.py`: Normalizes exercises, maps coaching cues, extracts cleaned features.
- `ml/src/features.py`: TF-IDF vectorizer for exercise textual representation + member biometric feature extractor.
- `ml/src/train.py`: Trains Random Forest Volume Regressor (R²=0.6008) and Split Classifier (100% accuracy); outputs `metadata.json`.
- `ml/src/evaluate.py`: Held-out evaluation on test samples.
- `ml/src/generate.py`: Stochastic temperature sampling with Gumbel noise, Jaccard non-repetition loop (<= 0.60, max 20 attempts).
- `ml/api/app.py`: FastAPI microservice on port 8000 (`GET /health`, `POST /generate-workout`).
- `ml/src/export_feedback.py`: Exports Trainer feedback from `PlanFeedback` collection to CSV.
- `ml/README.md`: Honest disclosure of learned patterns vs safety filters.
- `scripts/test_ml_generation.py`: Direct ML validation test.

How tested:
1. Trained models with `py ml/src/train.py`.
2. Ran `py scripts/test_ml_generation.py`.
3. Verified FastAPI service at `http://127.0.0.1:8000/health`.

Evidence:
- Plan 1 (lower back pain): zero spine-loading movements.
- 5 successive plan generations: Pairwise Jaccard similarity matrix <= 0.50.
- `=== ML GENERATOR TESTS PASSED SUCCESSFULLY! ===`

---

## B2, B4, C4, B5 Workout Plan Lifecycle & Member Daily Tracking   [status: done]   2026-11-10 17:10
Root cause:
1. Plan overwriting: Plans lacked incrementing versioning per member and previous plans were overwritten or merged.
2. Reject button in Trainer UI created confusion and triggered duplicate overwriting.
3. Lack of explainability: input biometric snapshot and health version were not attached to generated plans.
4. Member lacked daily reminder-style card, weekday alignment, and progress logging.

Files changed:
- `backend/models/WorkoutPlan.js`: Added `version`, `generationId`, `status = "Draft"`, `modelVersion`, `inputSnapshot`, `healthRecordVersion`, `fingerprint`, `similarityToPrevious`, `varietyNote`, `isActive`, `approvedAt`, `approvedBy`, `archivedAt`, `previousPlanRef`.
- `backend/controllers/workoutPlanController.js`: Implemented `generatePlan`, `getPlansForMember`, `updatePlan`, `approvePlan`, `getMyApprovedPlan`, `getMyPlanHistory`, `getTodayWorkout`, `markProgress`.
- `backend/models/Progress.js`: Added unique compound index `{ member: 1, dateString: 1 }` for upsert tracking.
- `frontend/src/pages/StaffDashboard.js`:
  - Replaced suggestion review with single button: `"⚡ Generate New Plan"`.
  - Removed Reject button completely.
  - Added Draft Inspector & Routine Editor with B4 explainability banner.
  - Added Plans table showing version, date, badge, engine/health version, similarity %.
  - Added multi-select controlled equipment dropdown for every exercise.
- `smart_gym_member_app/lib/services/api_service.dart`: Added `getTodayWorkout`, `markTodayWorkoutDone`, `getActiveWorkoutPlan`, `getWorkoutPlanHistory`.
- `smart_gym_member_app/lib/screens/dashboard_screen.dart`:
  - Added "Today's workout" card at the top displaying day, focus, exercises, sets, reps, rest, coaching cues, equipment badge.
  - Added "Mark Today's Workout Done" button calling `markTodayWorkoutDone`.
  - Added "Past Plans History" bottom sheet listing past versions.
  - Maintained "Request Workout Plan Change" button.
- `scripts/test_b2_plans.js`: Automated 9-step end-to-end verification.

How tested:
1. Ran `node scripts/test_b2_plans.js`.
2. Verified 5 successive drafts with versions v10 to v14 and pairwise Jaccard similarity matrix <= 0.545.
3. Verified Trainer draft approval archives previous active plan.
4. Verified Member `GET /api/member/today` returns today's workout, and `POST /api/member/progress` marks it completed (`isDone: true`).

Evidence:
- `=== ALL B2, B4, C4, B5 WORKOUT PLAN TESTS PASSED! ===`

---

## REG Final Regression & Acceptance Verification   [status: done]   2026-11-10 17:12
Ran master verification script `scripts/verify_all.ps1`. All 8 automated test suites passed with 100% pass rate.


## Item FIX-01: Fix `type 'List<dynamic>' is not a subtype of type 'String'` on Member Dashboard
- **Error Description**: Red error screen in Flutter Member App on login: `type 'List<dynamic>' is not a subtype of type 'String'`.
- **Root Cause**: In `smart_gym_member_app/lib/screens/dashboard_screen.dart`, the exercise equipment badge was rendering `child: Text(ex['equipment'] ?? 'No equipment')`. In the database, `equipment` is an array of strings (e.g. `["Dumbbells", "Flat Bench"]`). Dart threw a type error trying to cast `List<dynamic>` to `String`.
- **Files Changed**:
  - `smart_gym_member_app/lib/screens/dashboard_screen.dart`: Added `_formatEquipment(dynamic eq)` helper handling `null`, `List`, and `String` safely.
  - `smart_gym_member_app/lib/screens/workout_plan_screen.dart`: Safeguarded equipment text formatting.
  - `smart_gym_member_app/lib/screens/recommendation_screen.dart`: Safeguarded equipment text formatting.
- **Verification**:
  - Tested on Android emulator `emulator-5554` via `adb`: member Arjun Verma logged in directly to `DashboardScreen` without errors.
  - Screenshot captured at `docs/dashboard_success.png`.
  - Ran `scripts/verify_all.ps1`: all 8 test suites passed 100% green.


## E8 Approved plan shows in history but not in member's schedule   [status: done]   2026-11-11 13:29 IST
Root cause:
1. `recommendationController.getMemberApprovedSuggestion` queried the legacy `WorkoutSuggestion` collection rather than the active `WorkoutPlan` document.
2. In `recommendation_screen.dart`, the schedule parsing checked only `suggestion['reviewedSchedule']` rather than `weeklyPlan`.
3. In `dashboard_screen.dart`, there was no `WidgetsBindingObserver` to reload the active plan on app resume or after viewing the weekly routine.
4. When approving a plan, previous active plans were not comprehensively archived with `updateMany`.
Files changed:
- `backend/controllers/workoutPlanController.js`: Atomically archived previous active plans via `updateMany`; sorted plan history with active plan first; safe body checking in `approvePlan`.
- `backend/controllers/recommendationController.js`: `getMemberApprovedSuggestion` now returns the active `WorkoutPlan` first.
- `smart_gym_member_app/lib/screens/recommendation_screen.dart`: Reads both `weeklyPlan` and `reviewedSchedule`; shows rest day card if no exercises.
- `smart_gym_member_app/lib/screens/dashboard_screen.dart`: Added `WidgetsBindingObserver` to refresh on resume; refreshed after returning from weekly routine; labeled active plan as "Current Plan (Active)" and older ones as "Archived".
How tested:
- Executed `scripts/test_e8_schedule.js`: Plan A approved -> verified active plan, today's workout, and weekly routine; Plan B approved -> verified Plan A moved to history as Archived (isActive=false) and Plan B became active.
Evidence: All assertions passed in `scripts/test_e8_schedule.js`.
