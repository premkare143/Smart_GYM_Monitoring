# Smart Gym Management System

A local-first, privacy-preserving gym management platform with **expert-in-the-loop machine-learning workout and diet recommendations**. Built for a single gym with four roles: **Owner**, **Trainer**, **Dietitian**, and **Member**.

## Features by Role
- **Owner (Web):** Creates member and staff accounts, manages time slots, approves/rejects change requests (health, personal info, trainer change), manages membership plans, records payments, verifies payment claims, views **read-only** workout/diet/supplement plans, inspects handover snapshots, sends announcements, and views adherence reports.
- **Trainer (Web):** Manages own Morning/Evening/Both shift members, generates single-draft ML workout plans (only when an Open request exists), edits and approves plans (hard injury day replacement + per-exercise volume variety), views **My plans**, **Former members** (frozen handover copies), and adherence progress.
- **Dietitian (Web):** Auto-assigned to members by shift, generates single-draft ML diet plans (hard allergen, diet preference, and Indian non-veg meat allowlist filters), manages separate rule-based **Supplement requests**, edits and approves plans, views **My plans**, **Health History**, **Progress & Reports**, and **Previous records (read-only copy)**.
- **Member (Flutter Android App):** Submits personal and health info (locked after first submit; changes require Owner permission), books a trainer time slot atomically, sends workout/diet/supplement requests, views approved **Today's workout**, **Weekly routine**, **Today's meals**, **Membership & Payments**, **How to pay**, **Notifications**, and **Workout streak**.

## Technology Stack
- **Backend:** Node.js, Express, MongoDB (Mongoose ODM), GridFS (certificate storage), JWT, bcryptjs
- **Web Frontend:** React (Create React App), plain CSS (removable design layer via `scripts/apply_design.ps1` / `scripts/remove_design.ps1`)
- **Mobile App:** Flutter (Dart), Provider, HTTP, Flutter Secure Storage
- **ML Microservice:** Python, FastAPI, Uvicorn, scikit-learn, pandas, NumPy, Joblib

## Folder Structure
```text
backend/                 # Express REST API, models, controllers, routes, helpers, config
frontend/                # React web portal (Owner, Trainer, Dietitian)
smart_gym_member_app/    # Flutter Android mobile app (Member)
ml/                      # Datasets, safety maps, training scripts, FastAPI service, models
scripts/                 # Reusable verification and design-toggle scripts
scripts/archive/         # One-time migration, fix, dedupe, and backfill scripts
docs/                    # Final project documentation (private logins in docs/private/)
```

## Quick Start (PowerShell)
1. **MongoDB:** Ensure the local MongoDB service is running.
2. **ML Service:**
   ```powershell
   python -m uvicorn ml.api.app:app --port <ML_PORT>
   ```
3. **Backend:** Copy `backend/.env.example` to `backend/.env`, configure your values, then:
   ```powershell
   cd backend
   npm install
   npm start
   ```
4. **Web Frontend:**
   ```powershell
   cd frontend
   npm install
   npm start
   ```
5. **Flutter Member App (Android Emulator):**
   ```powershell
   cd smart_gym_member_app
   flutter pub get
   flutter run -d emulator-5554
   ```

## Owner Account & Test Accounts
- The single predefined Owner account is seeded automatically on backend startup from environment configuration.
- Local test logins are stored in your private git-ignored file `docs/private/TEST_ACCOUNTS.md`.

## Retraining ML Models
```powershell
python ml/src/train_diet.py
```
Workout models are stored in `ml/models/` with metadata in `ml/models/metadata.json` and `ml/models/diet_metadata.json`.

## Troubleshooting
- **Android emulator API access:** Use the Android emulator host alias configured in `smart_gym_member_app/lib/utils/constants.dart`.
- **Stale routes in backend:** Restart the backend process after pulling or editing route files, and hard-refresh the browser.
- **Design layer toggle:** Run `scripts/remove_design.ps1` (plain mode) or `scripts/apply_design.ps1` (presentation theme).
