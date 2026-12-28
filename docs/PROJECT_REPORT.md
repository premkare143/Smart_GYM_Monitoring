# Smart Gym Management System — Project Report

## Table of Contents
1. Introduction & Objectives
2. Technology Stack & Architecture
3. Database Design
4. Core Workflows & Business Rules
5. Machine Learning & Safety Pipeline
6. Security & Privacy
7. Testing & Verification Results
8. Limitations & Future Work

## 1. Introduction & Objectives
The Smart Gym Management System is a local-first, privacy-preserving fitness administration and recommendation platform built for a single gym. It coordinates four roles — **Owner**, **Trainer**, **Dietitian**, and **Member** — while enforcing expert-in-the-loop review so no AI-generated workout, diet, or supplement plan reaches a member without human staff approval.

## 2. Technology Stack & Architecture
See `docs/ARCHITECTURE.md` for the complete block diagram.
- **Web Portal:** React (Owner, Trainer, Dietitian) with plain CSS and a removable presentation theme layer.
- **Mobile Client:** Flutter (Member) using Provider, HTTP, and Flutter Secure Storage.
- **Backend API:** Node.js, Express, MongoDB (Mongoose ODM), GridFS, JWT, bcryptjs.
- **ML Microservice:** Python, FastAPI, Uvicorn, scikit-learn, pandas, NumPy, Joblib.

## 3. Database Design
All domain entities live in MongoDB with Mongoose schemas enforcing types, enums, and unique compound indexes. Key collections include `User`, `TimeSlot`, `HealthRecord`, `PersonalInfoVersion`, `ChangeRequest`, `PlanRequest`, `DietRequest`, `SupplementRequest`, `WorkoutPlan`, `DietPlan`, `SupplementSuggestion`, `HandoverRecord`, `MembershipPlan`, `Membership`, `Payment`, `PaymentClaim`, `Notification`, `Announcement`, `WorkoutLog`, `StreakSummary`, `DietLog`, `SupplementLog`, `WeightLog`, `AdherenceReport`, and `JobRun`.

## 4. Core Workflows & Business Rules
- **Atomic Slot Booking:** Unique slot reservation with automatic shift-based dietitian assignment.
- **Locked Records:** Both health and personal information lock after first submission (`403 PERSONAL_INFO_LOCKED`) and unlock only once for 7 days via Owner-approved requests.
- **Request-Driven Plans:** Staff generate a single draft only while an Open request exists; approval archives the prior plan and completes the request. Owner is strictly read-only on all plans.
- **Immutable Handovers:** Staff transfers create frozen `HandoverRecord` snapshots readable by the new staff, old staff (`Former members`), and Owner (`Handovers`).
- **Membership & Adherence:** 5-day reminder and 5-day grace window with automatic deactivation (`403 MEMBERSHIP_INACTIVE`), workout streaks with 1 weekly shield, and weekly adherence reports with risk alerts.

## 5. Machine Learning & Safety Pipeline
- **Workout ML:** TF-IDF + NearestNeighbors + Random Forest models combined with hard active-injury exclusions (`ml/data/injury_map.json`, 16 areas), safe day replacement (Mon–Sat trained, Sunday rest), and per-exercise sets/reps/rest variety.
- **Diet ML:** Trained on `538` cleaned Indian food rows (`ml/data/processed/clean_indian_foods.csv`; `80` disallowed `other_meat` rows dropped). `RandomForestClassifier` achieved held-out `accuracy = 0.9907`, `macro_f1 = 0.9685` on real food categories. Daily targets use the **Mifflin-St Jeor** formula. Hard allergen, diet preference, and Indian non-veg meat allowlist filters run server-side.
- **Supplements:** 100% rule-based catalog (`ml/data/supplement_catalog.json`) with hard allergen, diet, meat-policy, and doctor-caution stops.

## 6. Security & Privacy
JWT authentication, salted `bcryptjs` hashing, strict RBAC, ownership enforcement, reason length validation (10–500 chars), HTTP `409` duplicate protection, immutable payments and handover records, and zero cloud dependencies.

## 7. Testing & Verification Results
Live API end-to-end verification passed `31/32` checks (only one pre-existing member login returned `401` due to a manually changed password). React production build (`frontend/npm run build`) and all backend `node -c` checks passed. Static guard scripts `verify_p.ps1` and `verify_q.ps1` passed.

## 8. Limitations & Future Work
- Local-only deployment excludes cloud push (Firebase); offline reminders rely on on-device local notification scheduling.
- Future work includes Electron desktop packaging, physical Android device testing of scheduled notifications, real-telemetry ML retraining, internationalization, and visual analytics dashboards.
