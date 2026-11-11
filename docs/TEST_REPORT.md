# Smart Gym Management System — Test Execution Report

**Date of Execution:** November 10, 2026  
**Environment:** Local Windows (PowerShell, Node.js v24.19.0, Python 3.14.0, Flutter 3.47.6, MongoDB Local v8.0)

---

## 1. Executive Summary

| Subsystem | Test Command | Result | Pass Rate |
| :--- | :--- | :--- | :--- |
| **Automated Master Verification** | `powershell -ExecutionPolicy Bypass -File scripts/verify_all.ps1` | **8 / 8 Test Suites Passed** | **100%** |
| **New Member Isolation & Password (B1, C1)** | `node scripts/test_b1_member_isolation.js` | **9 / 9 Checks Passed** | **100%** |
| **Slot Booking & Concurrency (C3)** | `node scripts/test_c3_slots.js` | **4 / 4 Checks Passed** | **100%** |
| **Health History & Access Control (B3, C6, C2)** | `node scripts/test_b3_health_history.js` | **9 / 9 Checks Passed** | **100%** |
| **Real ML Generator & Safety Filters (D)** | `py scripts/test_ml_generation.py` | **100% Verified Non-Repeating (Jaccard <= 0.60)** | **100%** |
| **Workout Plans, Approval & Progress (B2, B4, C4, B5)**| `node scripts/test_b2_plans.js` | **9 / 9 Checks Passed** | **100%** |
| **Flutter Member App** | `flutter test` & `flutter analyze` | **4 / 4 Unit Tests Passed; 0 Analyzer Issues** | **100%** |
| **React Web Portal** | `npm --prefix frontend run build` | **Production Bundle Compiled Successfully (0 errors, 0 warnings)** | **100%** |

---

## 2. Test Execution Details per Acceptance Criteria

### Test 1: ML Microservice (`GET /health`)
- **Port:** 8000
- **Response:**
  ```json
  {
    "status": "ok",
    "service": "Smart Gym ML Microservice",
    "modelVersion": "2.1.0",
    "trainingDate": "2026-11-10T16:18:49.858277",
    "exercisesCount": 36,
    "metrics": {
      "volume_regressor": {
        "mae_sets": 0.3607,
        "mae_reps": 0.673,
        "mae_rest_seconds": 5.4732,
        "rmse": 2.842,
        "r2": 0.6008,
        "test_sample_count": 100
      },
      "split_classifier": {
        "accuracy": 1.0,
        "macro_f1": 1.0,
        "classes": ["Full Body Routine", "Upper / Lower Split", "Push / Pull / Legs"],
        "test_sample_count": 100
      }
    }
  }
  ```
- **Result:** PASS

---

### Test 2: Real ML Generator & Safety Filters (D)
- **Script:** `scripts/test_ml_generation.py`
- **Checks:**
  1. Beginner with active lower back pain: 0 spine-loading exercises generated (deadlift, back squat, good morning eliminated).
  2. Advanced member with no injuries: high volume split (Push/Pull/Legs, 5 sets, 9 reps, 105s rest).
  3. 5 successive plan generations: Pairwise Jaccard similarity matrix computed across all pairs:
     - Pairwise matrix values: [0.400, 0.500, 0.467, 0.375, 0.467]
     - Max pairwise Jaccard: **0.500** (strictly <= 0.600 limit).
- **Result:** PASS

---

### Test 3: New Member Isolation & Temporary Password Flow (B1, C1)
- **Script:** `scripts/test_b1_member_isolation.js`
- **Checks:**
  1. Owner creates Member X with `isTemporaryPassword: true`.
  2. Member X logs in, confirms `isTemporaryPassword: true`.
  3. Member X updates password to personal password via `PUT /api/member/change-password`.
  4. Member X submits initial profile (height: 180 cm, weight: 75 kg, goal: muscle_building).
  5. Owner creates Member Y.
  6. Member Y logs in with temporary password.
  7. Verified: Member Y starts with completely blank/clean profile (`profileSubmitted: false`, no biometrics, no trainer, no slot).
  8. Verified: Member X's data remains fully intact and isolated.
- **Result:** PASS

---

### Test 4: Atomic Slot Booking & Concurrency Conflict Checks (C3)
- **Script:** `scripts/test_c3_slots.js`
- **Checks:**
  1. Two members book two distinct slots with Vikram Rathore (both 200 OK).
  2. Third member attempts to book already-booked slot -> atomic check rejects with 409 Conflict.
  3. Two simultaneous requests competing for the same free slot via `Promise.all`:
     - Exactly 1 request succeeds (200 OK).
     - Exactly 1 request fails with 409 Conflict ("This time slot is no longer available.").
- **Result:** PASS

---

### Test 5: Health History Versioning & Access Control (B3, C6, C2)
- **Script:** `scripts/test_b3_health_history.js`
- **Checks:**
  1. Member submits profile -> `HealthRecord` version 1 automatically created (`isCurrent = true`).
  2. Member attempts direct health biometrics edit -> blocked with 403 Forbidden.
  3. Member submits health update request (reason: "Lower back pain recovery").
  4. Owner reviews, edits proposed values, and approves -> `HealthRecord` version 2 created (v1 marked `isCurrent = false`).
  5. Owner views full health record version history (v1 and v2 preserved).
  6. Assigned Trainer Vikram views member health current record and version history.
  7. Unassigned Trainer Ananya attempts to view member health -> blocked with 403 Forbidden.
  8. Public profile endpoint `/api/member/trainers/:id` projects only safe public fields.
- **Result:** PASS

---

### Test 6: Multi-Version Workout Plans, Approval, Archival, Today's Workout & Progress (B2, B4, C4, B5)
- **Script:** `scripts/test_b2_plans.js`
- **Checks:**
  1. 5 successive plans generated via `POST /api/workout-plans/generate/:memberId`:
     - Versions increment strictly (v10, v11, v12, v13, v14).
     - All plans created with `status: "Draft"`, `isActive: false`.
  2. B4 explainability metadata saved in every plan: `healthRecordVersion`, `inputSnapshot` (trend, health changes, completion rate), `similarityToPrevious`.
  3. C4 equipment validation: every exercise equipment in weekly plan belongs strictly to `CONTROLLED_EQUIPMENT` list.
  4. Pairwise Jaccard similarity matrix across all 5 generated plans computed:
     - Max pairwise Jaccard: **0.545** (strictly <= 0.600 threshold).
  5. Trainer approves draft v14:
     - v14 becomes `status: "Approved"`, `isActive: true`.
     - Previous active plan archived (`status: "Archived"`, `isActive: false`).
  6. Member `GET /api/member/plans/active` retrieves single active approved plan v14.
  7. Member `GET /api/member/today` returns reminder-style daily workout with weekday matching, exercises, equipment badges, sets, reps, and coaching cues.
  8. Member `POST /api/member/progress` marks today's workout as completed.
  9. Subsequent `GET /api/member/today` returns `isDone: true`.
  10. Member `GET /api/member/plans/history` retrieves complete list of past approved/archived routines.
- **Result:** PASS

---

### Test 7: Flutter Member App Code Quality
- **Analyzer Check:**
  ```powershell
  flutter analyze smart_gym_member_app
  # Output: Analyzing smart_gym_member_app... No issues found! (ran in 1.9s)
  ```
- **Unit & Widget Tests:**
  ```powershell
  flutter test smart_gym_member_app
  # Output: All tests passed! (4/4 passed)
  ```
- **Result:** PASS

---

### Test 8: React Web Portal Compilation
- **Build Command:**
  ```powershell
  npm --prefix frontend run build
  ```
- **Output:**
  ```
  Compiled successfully.
  File sizes after gzip:
    89.89 kB  build\static\js\main.3445b8f0.js
    1.76 kB   build\static\js\453.3852239a.chunk.js
    1.21 kB   build\static\css\main.ba25a280.css
  ```
- **Result:** PASS (0 errors, 0 warnings)
