# MASTER TASK: Fix live bugs, add health-history versioning, and build real ML-based, non-repeating workout plan generation for the Smart Gym project

You are working in my project workspace (`Smart_Gym_Management_System`). You have access to my disk, terminal, the running apps and web search. Do the entire job in one go and finish it. **Do not ask me questions.** Resolve every doubt by reading the code, running real requests, and inspecting the real data. Do not guess root causes: reproduce each problem, find the cause, fix it, and prove the fix with a test.

## 0. FIRST ACTIONS (before anything else)
1. Save this entire task text into the workspace as `docs/TASK_SPEC.md` (exactly as given, so another model can resume from it if you stop).
2. Create `docs/FIX_PROGRESS.md` with the template in section 12 and keep it updated after EVERY item.
3. Take a backup export of the whole MongoDB database (for example `mongodump --out backups/<timestamp>` or an equivalent JSON export; if `mongodump` is missing, write a small Node script that exports every collection to JSON). Keep it outside `node_modules`. Do not change or delete any real data before this backup exists.

## 1. GLOBAL RULES
- Do not rewrite the project, do not redesign the UI. Flutter: plain default Material widgets only. React: the same plain style as the existing pages. No new UI libraries, no custom themes.
- Extend existing models, controllers, routes, screens and pages. Do not create duplicates of them. New files are allowed only where the feature truly needs them (for example `HealthRecord`, `ml/` code, a few screens).
- Never print or commit `.env` secrets. Never change passwords. Never delete real data (clean only clearly stale TEST data, with a printed preview and the backup in place).
- I use Windows PowerShell. Give and run PowerShell syntax only. Run Flutter commands inside `smart_gym_member_app\`. Test the Member app on the Android emulator `emulator-5554`; the backend is reached from the emulator at `http://10.0.2.2:<PORT>` (keep the base URL in `lib/utils/constants.dart`).
- Keep all user-facing text in simple English.
- Do not claim anything works unless you ran a test that shows it. Do not invent metrics, counts or results.
- Do not modify unrelated files. Do not add cloud services, push-notification servers, camera features or anything outside this task.

## 2. PROJECT CONTEXT AND RULES THAT MUST STAY TRUE
- Stack: Owner, Trainer and Dietitian use a React web app (`frontend/`); backend is Node/Express (`backend/`) with local MongoDB and GridFS; Member uses a Flutter Android app (`smart_gym_member_app/`); ML is Python (`ml/`, create it if missing). Everything runs locally.
- Roles: **Owner** (one predefined account, no self-registration, creates Member accounts, does NOT approve plans on behalf of others), **Trainer** (writes workout plans), **Dietitian** (writes diet plans), **Member**.
- Member selects a Trainer and a free time slot while creating the profile. One trainer can have many members; only the same trainer + same slot is a conflict, and the server must reject it.
- Member does NOT select a Dietitian. The system assigns one by shift (Morning / Evening / Both), fewest active members first; if none is available the status stays Pending and the Owner assigns manually.
- Trainer or Dietitian changes later need an Owner-approved Change Request. History is kept; nothing is deleted.
- Members see only Approved plans.
- Test accounts (verify they exist; do not modify them): Trainer `9876543210` / `Trainer@123`; Member `9876543230` / `Member@123`; trainers "Vikram Rathore" (morning shift 06:00–12:00) and "Ananya Deshmukh" (evening shift 16:00–22:00). If an account is missing, create it through a clearly named seed script `scripts/seed_test_accounts.js` and mention it in the report. Do not touch real accounts.

## 3. WORK ORDER
B1 → C1 → C3 → C6 → C2 → B3 → D (data inventory, training, service, wiring) → B2 → B4 → C4 → B5 → final regression + report.
For every item: reproduce → root-cause note → smallest safe fix → test → update `docs/FIX_PROGRESS.md`.

---

## 4. NEW ISSUES

### B1. A newly created Member shows the previous Member's information
**Symptom:** when I create a new member (Owner on the web) and log in as that member in the app, screens show data of an earlier member.
**Investigate all of these, with evidence:**
- Flutter: providers/singletons (`auth_provider.dart`, `member_provider.dart`, services) keeping the last user in memory; state not reset on logout; `flutter_secure_storage` keys (token, cached profile, draft) not deleted on logout; form controllers or defaults reused; `main.dart` creating providers once at app start and never recreating them after login/logout.
- Backend: `findOne()` or `find()` without filtering by the authenticated user; mixing `userId` and `memberId`; the JWT payload carrying a wrong or stale id; a `req.user` taken from a cache; default values in Mongoose schemas that look like real data; a create-member endpoint that copies or reuses an existing document or template.
- React (Owner create-member form): state or `localStorage` values left from the last submission; form not reset after success.
- Test or seed data that pre-fills fields.
**Required fix:** logout clears ALL user state, token, drafts and cached profile in the app (and in React `localStorage`/state); login always loads data only for the logged-in user's id; a new member starts with a truly empty profile (`profileSubmitted = false`, no health record, no trainer, no slot, no plans).
**Acceptance test (automate it in `scripts/verify_all.ps1` and also do it on the emulator):** create member X, log in, fill and submit a profile; log out; create member Y; log in as Y; the Y profile API response and the Y app screens contain nothing from X; then log back in as X and X's data is intact.

### B2. Workout generation shows only one plan or merges two plans, and plans repeat
**Investigate:** `findOne` instead of `find`; `findOneAndUpdate` with `upsert` or overwrite on the same member; the same plan `_id` reused; the UI taking `plans[0]` only; a stale or cached response; deterministic generation or a fixed random seed.
**Required behaviour:**
- Every click on **Generate New Plan** creates a NEW `WorkoutPlan` document (a new version) with: `memberId`, `trainerId`, `version` (incrementing per member), `generationId` (uuid), `generatedAt`, `status = "Draft"`, `source = "ml"`, `modelVersion`, `inputSnapshot`, `healthRecordVersion`, `fingerprint`, `similarityToPrevious` (max similarity to any earlier plan of this member), `isActive = false`.
- The Trainer screen lists all drafts for the selected member (newest first) with version, time, model version and the health version used. The Trainer can open any draft, edit it (exercises, sets, reps, rest, equipment, notes), and **Approve** exactly one.
- **Approve** makes that plan `status = "Approved"`, `isActive = true`, sets `approvedAt` and `approvedBy`, and archives the previous active plan (`status = "Archived"`, `isActive = false`, `archivedAt`). Nothing is overwritten or deleted. Unapproved drafts stay as drafts (they remain visible to the Trainer, never to the member).
- **Remove the Reject button and the reject route usage from the Trainer's workout plan screen.** Keep one button labelled "Generate New Plan". (If a reject endpoint exists, leave the old data intact; just remove it from the UI and make the endpoint unused.)
- Members see only the single active Approved plan, plus a "Past plans" list of their earlier Approved/Archived plans (read-only).
- **No repetition:** compute for every plan a fingerprint = the set of `"<dayIndex>|<exerciseId>"` pairs plus the set of exerciseIds. Similarity = Jaccard similarity of the exerciseId sets, computed against EVERY earlier plan of the same member (drafts and approved). If any similarity is above 0.60 (make it a named constant), regenerate with a fresh seed and a higher sampling temperature, up to 20 attempts. If it still cannot be met (small exercise pool), return the least similar plan and show the Trainer a clear note: "Limited exercise variety for this member's constraints" together with the similarity value. Never silently return a repeat.
**Acceptance test:** for one member click Generate five times; show five distinct plans in the list, the pairwise similarity matrix (all below the threshold, or an explained exception), approve one, and show that only that plan is active for the member and the previous active one is archived.

### B3. Health information locks after the member submits it; changes go through the Owner; full health history is kept
**Locked fields (read-only for the member after the health section is submitted):** height, weight, body fat %, fitness level, fitness goal, workout experience, diet preference, dietary restrictions, allergies, injuries, medical conditions. Show them as read-only with the line: "To change your health information, send a request to the Owner." Personal details (name, mobile, address) may stay editable.
**Data model (extend existing files; add only what is missing):**
- `HealthRecord` (collection or an embedded versioned array, whichever fits the existing Member model better; justify the choice in the progress log): `memberId`, `version` (1, 2, 3...), `isCurrent`, `heightCm`, `weightKg`, `bodyFatPct` (optional), `fitnessLevel` (Beginner/Intermediate/Advanced), `goal` (Weight Loss / Weight Gain / Muscle Building / General Fitness / Other + `goalOther`), `experienceLevel`, `daysPerWeek`, `dietPreference`, `dietaryRestrictions[]`, `allergies[]`, `conditions[{name, status: "active"|"recovered", since, resolvedOn, notes}]`, `injuries[{area, severity, status: "active"|"recovered", since, recoveredOn, notes}]` (area from a controlled list: lower back, upper back, neck, shoulder, elbow, wrist, hip, knee, ankle, other), `effectiveFrom`, `changedBy {role, userId}`, `reason`, `requestId`, `createdAt`.
- `ChangeRequest` extended with `type = "health"`, `proposedValues` (the full proposed health values or a diff), `ownerEditedValues`, `reason`, `status` (Pending / Approved / Rejected), `decidedBy`, `decidedAt`, `decisionNote`.
**Flows:**
1. Member submits the profile: create `HealthRecord` version 1.
2. Member opens "Request health update", writes a reason and the new values (for example a new knee injury, a new weight, a recovered condition), submits. Status is visible in the app.
3. Owner sees pending health requests on the web, can edit the proposed values, and approves or rejects with a note. On approval a NEW `HealthRecord` version is created (previous `isCurrent = false`), never an overwrite.
4. The Owner can also directly create a new version for a member (for example after a doctor's note) with a mandatory reason.
**Visibility (enforce on the server, not only in the UI):**
- Owner: current record and the full history of every member.
- Assigned Trainer and Dietitian: current record and full history of THEIR OWN members, read-only. After a trainer change, the old trainer keeps read-only access to the history up to the change date; the new trainer sees the full history.
- Member: own current record and a simple history list.
- Any other user: nothing (403).
**Acceptance test:** submit a profile (v1); try to edit a health field in the app (blocked); send a health request (add "Lower back pain, active"); approve it as Owner (v2 created); show two versions in the database, the API, the Owner web, the Trainer web and the Member app; show that another trainer gets 403.

### B4. Plans must use the member's CURRENT and EARLIER health history
**Model input is built from the current record plus the history:** age (from date of birth), gender, height, weight, BMI, body fat %, goal, fitness level, experience, days per week, equipment available in the gym, **active** injuries and conditions, **recently recovered** injuries (treated with caution for a configurable period, default 12 weeks, constant `RECOVERED_INJURY_CAUTION_WEEKS`), weight trend across versions (slope per month), number of health changes, number of previous plans, completion rate of earlier plans (from the progress records of B5), and the goal history (previous goals).
**Store and show:** each plan stores `healthRecordVersion` and the full `inputSnapshot`. The Trainer screen shows a readable line such as "Based on health record v3 · Goal: Muscle Building · Injury: Lower back pain (active) · Recovered: Knee (since 2026-08-02) · Weight trend: −0.8 kg/month".
**Acceptance test:** for one member change the goal and add an injury through the B3 flow, regenerate, and show the new plan uses the new health version and differs sensibly from the old plan (for example no spine-loading exercises after the lower back injury).

### B5. Reminder-style workout view in the Member app
- Dashboard card "Today's workout": reads the active Approved plan, finds today's day by the device's local weekday (Monday–Saturday; Sunday = rest unless the plan says otherwise), and shows each exercise with sets, reps, rest, a short coaching note and **equipment** (or "No equipment"), or "Rest day". Text must be large and clear.
- "Weekly routine" screen: Monday–Saturday list; tap a day to see exercises.
- "Mark today's workout done" button: saves a `Progress` record (`memberId`, `planId`, `date` (local date), `done`, optional `note`, optional `weightKg`). Prevent duplicates for the same date (update instead).
- Optional, only if it works without any server: a local on-device daily reminder at a time the member chooses, using `flutter_local_notifications` with a runtime permission request. If it causes emulator or build problems, skip it, keep the on-screen card, and say so in the report. No push notifications through any server.
**Acceptance test on the emulator:** approve a plan as Trainer; open the app as the member; the dashboard shows today's exercises for the current weekday; mark it done; the progress record exists in MongoDB.

---

## 5. EARLIER BUGS

### C1. Member app selections do not save
Trace the full path: widget state → provider → `api_service.dart` → backend route/controller → Mongoose model → MongoDB → response → provider → screen. Check: values kept only in local widget state; controllers never read; `notifyListeners` missing; form keys not saved; JSON field names different from schema names (Mongoose silently drops unknown fields, so enable `strict: "throw"` temporarily in a test to catch them); enum mismatches ("Muscle Building" vs "muscle_building"); wrong HTTP method or route; missing auth header; response not parsed back into the model; draft lost between steps.
**Fix:** one in-memory draft object holds every field across all steps; it is sent on submit, stored, and reloaded when the profile is reopened.
**Acceptance test:** submit through the app, then show the stored document (API or DB query) with every selected value equal to what was chosen; restart the app and confirm values reload.

### C2. Member cannot review a Trainer's profile before selecting
Why it is empty: endpoint limited to Trainer/Owner roles; missing `populate`; field name mismatch; a locked/published flag filtering the trainer out; screen not wired.
**Fix:** a member-safe endpoint returning ONLY: name, qualification/certification, specialization, years of experience, shift and availability hours, short experience summary. No mobile, email, documents, certificate numbers, or members. Plain "Review profile" screen with the data and a "Select this trainer" action; show the trainer's shift so the member sees which slots apply. If "Save Profile & Lock" exists for trainers, keep it; a locked profile stays editable by the Owner.
**Acceptance test:** open a trainer profile in the emulator with real data; call the same endpoint as a different role and show private fields are absent; call it without a token (401).

### C3. Trainer shows as "already has a member assigned" and cannot be selected
**Investigate:** availability logic that treats a trainer as fully booked after ONE member; a trainer-level `isBooked`/`assignedMember` flag; stale test bookings; slots not released after a failed or cancelled submit or a slot change; a conflict check comparing wrong ids or time zones.
**Required behaviour:** only same trainer + same slot conflicts; the server re-checks at write time using an atomic operation (a unique compound index on `trainerId + slotId` or an atomic `findOneAndUpdate` with a condition) so two simultaneous requests cannot both win; a failed or cancelled submission leaves no booked slot; changing a slot releases the old one and writes an assignment-history record; the slot list for a member shows only free slots.
**Data cleaning:** list current bookings for the test trainers, identify stale/orphan/duplicate ones (for example bookings whose member does not exist or whose profile was never submitted), print a preview, keep the backup, and clean only clearly stale TEST data with `scripts/clean_stale_bookings.js` (default dry-run; `--apply` to execute).
**Acceptance test:** two different members book two different slots with the same trainer (both succeed); a third request for an already booked slot is rejected with a clear message; two simultaneous requests for the same slot (script with `Promise.all`) result in exactly one success.

### C4. Equipment is missing in suggested exercises
Every exercise has `equipment` (array of strings) from a controlled list kept in one place (`backend/config/equipment.js` and the same list in `ml/src/config.py`): Dumbbells, Barbell, EZ Bar, Flat Bench, Incline Bench, Cable Machine, Lat Pulldown Machine, Leg Press Machine, Smith Machine, Kettlebell, Resistance Band, Pull-up Bar, Dip Bars, Treadmill, Stationary Bike, Medicine Ball, Stability Ball, Foam Roller, Yoga Mat, **No equipment**. An exercise may list several items. Use and normalise the dataset's equipment column if it exists (for example "body only" → "No equipment"); otherwise map carefully. The field must never be empty: bodyweight moves get exactly `["No equipment"]`.
Add a gym equipment configuration (which items this gym actually has; default: all except those the Owner removes) and make the generator use only available equipment.
Show and allow editing equipment in the Trainer web plan editor (multi-select from the controlled list), and show it in the Member routine screens.
**Acceptance test:** generate a plan; every exercise has equipment or "No equipment"; edit one as Trainer; approve; see it in the Member app.

### C6. Member details do not reach the Trainer, so suggestions ignore the member
**Investigate:** profile saved but `trainerId` missing or stored as a string vs ObjectId; the assigned-members query filtering by a field that is never set (for example `isActive`, `profileSubmitted`, `status`); field-name mismatch between the member schema and what the React page reads; missing `populate`; role middleware blocking the trainer; the suggestion call sending an empty or default payload.
**Fix:** the Trainer's "Assigned Members" shows exactly the members who selected that trainer (active assignments), with a details page showing the health information needed (personal basics, current health record, history tab, goal, injuries, conditions, allergies, slot); never the password hash or unrelated fields. A trainer sees only their OWN members (server-enforced, 403 otherwise). The suggestion payload is built server-side from the stored member data (never from client-supplied health values) and the Trainer screen shows which data was used.
**Acceptance test:** two members with clearly different profiles both appear for the right trainer with correct details; the other trainer sees neither; changing one member's goal and injury changes that member's suggestion.

---

## 6. D. REAL ML-BASED GENERATION (NOT IF/ELSE)

I do not want a rule-based (if/else) plan generator. Plans must be produced by **trained machine-learning models** using the data I already added to the project, and each click on Generate must give a **different** plan.

### D1. Find and inventory my data
Search the whole workspace (`ml/data/`, `data/`, `docs/`, project root, Downloads-style folders inside the project, any `.csv`, `.json`, `.xlsx`, `.parquet`). For every file print: path, size, rows, columns with dtypes, missing-value counts, sample rows, duplicates, and licence if stated. Typical files: free-exercise-db (JSON), Kaggle gym exercises dataset, Kaggle gym member datasets, Indian food nutrition / IFCT 2017 / diet recommendation datasets. **Look at the real columns before deciding anything.** Write the inventory to `ml/DATA_INVENTORY.md`.

### D2. Decide what the data really supports, then say it plainly
For each prediction target below, state whether the data contains real labels for it:
- workout split / workout type for a member profile;
- experience-level or intensity suitability;
- sets, reps, rest, weekly volume;
- exercise suitability per member profile or per goal;
- calories and macros (for a later diet module; not part of this task unless labels exist).
Write the conclusion in `ml/README.md` under "What is learned and what is not".

### D3. Honest modelling rules
- Train only on labels that exist in the data. **Do not create training labels by writing if/else rules and then call the result "ML".** That would be a hidden rule-based system and is not acceptable.
- Legitimate options (use what the data allows, combine them): (a) a supervised classifier linking member traits to workout type/intensity/level if a member dataset has such columns; (b) a model that scores exercise suitability trained on exercise attributes and any real rating/label column (for example a rating field in the exercise dataset); (c) a learned content-based representation (TF-IDF or embeddings of exercise text, target muscle, level, equipment, mechanic) used for similarity between a member's needs and exercises; (d) a regressor for sets/reps/volume if the data has such columns; (e) a model that learns from the Trainer's approved and edited plans collected by this system (see D6) once enough exist.
- The generator's choices (which split, which muscle groups on which day, which exercises, how many sets/reps) must come from model outputs and sampling over them.
- If some part cannot be learned from the available data, say **exactly which part** and **what data would fix it** (for example "member profile → approved plan pairs from our own gym") in `ml/README.md` and the final report. Do not hide it and do not fake it.
- **Constraints are allowed only as a filter on the model's candidate list:** excluding exercises that load the body area of an ACTIVE injury (lower back → no heavy spinal loading such as barbell deadlift, back squat, good morning, bent-over row with heavy load; knee → limit deep loaded knee flexion and jumping; shoulder → limit overhead pressing; and so on, from a documented table `ml/src/contraindications.json` with a source or rationale), exercises needing equipment the gym lacks, and recently recovered injuries (caution period). Constraints must not decide the plan structure. Document every constraint.

### D4. Training and evaluation
- scikit-learn (Random Forest or gradient boosting; choose by validation, not by guess). Proper train/validation/test split (stratified where applicable), fixed seeds, cross-validation where the data is small.
- Report honest held-out metrics: accuracy and macro-F1 for classifiers; MAE, RMSE and R² for regressors; for the exercise-ranking part report a ranking or hit-rate measure (for example precision@k on held-out labels, or rank correlation with the rating column). State next to the numbers if the data is small, synthetic, or from a single source.
- Save artifacts to `ml/models/*.joblib` plus `ml/models/metadata.json` (training date, data files used and their hashes, row counts, feature list, hyperparameters, metrics, library versions, git commit if any).
- One retrain command: `python ml/src/train.py`; write the exact PowerShell setup in `ml/README.md` (create a venv, `pip install -r ml/requirements.txt`, train, start the service).
- Project layout: `ml/data/{raw,processed}/`, `ml/src/{config.py,preprocess.py,features.py,train.py,evaluate.py,generate.py,contraindications.json}`, `ml/models/`, `ml/api/app.py`, `ml/requirements.txt`, `ml/README.md`, `ml/DATA_INVENTORY.md`.

### D5. Service and wiring
- A prediction service in `ml/api/app.py` (FastAPI or Flask): `GET /health` (model loaded, version, training date), `POST /generate-workout` (input = the member snapshot from B4, number of variants, seed optional; output = plan JSON as in B2). Start it, and make the Node backend (`recommendationController.js` or the existing equivalent) call it with a timeout and clear errors. The Trainer page calls the backend for real.
- If the ML service is down or the model is missing, the UI shows a clear error ("Recommendation service is not running") and does NOT show mock or hard-coded plans. No silent empty results (check for empty `catch` blocks).
- Check CORS, ports and the browser's network calls; fix any 404/timeout.

### D6. Different plan on every click (and learning from the trainers)
- **Controlled randomness:** sample exercises from the models' probability/score outputs (top-k or temperature sampling, fresh seed on every request) inside the model-predicted day/muscle structure, instead of always taking the arg-max. Vary split, exercise choice and order where the model allows. Raise the temperature with each retry in B2.
- Plan content per exercise: `exerciseId`, `name`, `muscleGroup`, `sets`, `reps`, `restSec`, `coachingNote` (taken from the dataset's instructions where available), `equipment[]`. Plans cover Monday–Saturday with Sunday rest, or fewer days if the member's `daysPerWeek` is lower; no muscle group trained hard on consecutive days; sensible weekly volume for the member's level (these checks are validations of the output, not the generator).
- **Collect training signals for later:** when a Trainer edits a draft and approves it, store a `PlanFeedback` record (draft content, final content, diff summary: exercises removed/added/changed, sets/reps changed). Also store the plan-completion data from B5. Provide `ml/src/export_feedback.py` that exports these to CSV, and describe in `ml/README.md` how to retrain with them. Do not retrain automatically.

### D7. Prove the models are real
- Show the training log and metrics, the saved model files with timestamps, and the `/health` response.
- A live call to the prediction endpoint with a real member payload; show the raw response.
- Plans for two clearly different members: (1) a beginner with ACTIVE lower back pain who wants weight loss and trains 3 days a week; (2) an advanced member with no injuries who wants muscle building and trains 6 days a week. Show that the plans differ sensibly in split, volume and exercise choice, and that member (1) has no spine-loading exercises.
- Five plans for one member with the pairwise Jaccard matrix.
- If any metric is weak, report it plainly; do not tune the evaluation to look good.

---

## 7. API SURFACE (reuse existing routes and names wherever they already exist; add only what is missing)
- Auth: login, me, logout (client-side token removal; ensure no cached user).
- Member: `GET/PUT /members/me` (non-health fields), `POST /members/me/submit`, `GET /members/me/health` (current + history), `POST /members/me/health-requests`, `GET /members/me/health-requests`, `GET /trainers/available`, `GET /trainers/:id/public-profile`, `GET /trainers/:id/slots?free=true`, `POST /members/me/select-trainer`, `GET /members/me/dashboard`, `GET /members/me/plans/active`, `GET /members/me/plans/history`, `GET /members/me/today`, `POST /members/me/progress`.
- Trainer: `GET /trainer/members`, `GET /trainer/members/:id` (own members only), `GET /trainer/members/:id/health`, `POST /trainer/members/:id/plans/generate`, `GET /trainer/members/:id/plans`, `PUT /trainer/plans/:planId` (edit draft), `POST /trainer/plans/:planId/approve`.
- Owner: `POST /owner/members` (create member), `GET /owner/members`, `GET /owner/members/:id` (full details + health history + plans), `GET /owner/health-requests`, `PUT /owner/health-requests/:id` (edit values, approve, reject), `POST /owner/members/:id/health` (direct new version with reason), change-request endpoints as already present.
- Recommendation (backend → ML): `POST /api/recommendations/workout/:memberId` (Trainer or Owner only).
Every route enforces authentication and role checks; list them in `docs/API_ENDPOINTS.md`.

## 8. WEB (React) CHANGES, plain style
- Trainer: "Assigned Members" list; member details page with tabs (Profile, Health current, Health history, Plans); Plans tab with the drafts list, "Generate New Plan" button, plan editor (exercise, sets, reps, rest, equipment multi-select, notes), "Approve" button, no Reject button, a line showing the model version and the health version used.
- Owner: "Health Requests" page (pending list, edit proposed values, approve/reject with note), member details page with health history and plan history, direct "Add health record version" form with a mandatory reason, create-member form that clears after success.
## 9. FLUTTER CHANGES, plain style
- Read-only health screen with the request message, "Request health update" screen and a requests list with status, trainer "Review profile" screen, empty initial state for new members, "Today's workout" card, weekly routine, mark-done button, past plans list. Logout clears everything.

## 10. TEST AUTOMATION
Create `scripts/verify_all.ps1` (and Node helper scripts if needed) that runs against the running backend and prints PASS/FAIL for each acceptance test of B1–B5, C1–C6 and D7 (login for each role, new-member isolation, slot conflict and concurrency, trainer isolation 403, health versioning, plan generation five times with similarity, approve/archive, member sees only the active approved plan, ML `/health`). Keep it re-runnable (use clearly named test members with a prefix, and clean up only those). Put the last run's output in `docs/TEST_REPORT.md`.
Also run: `flutter analyze` (fix errors you introduced), the backend start with no errors, `npm run build` (or the project's build) for `frontend/`, and the ML retrain and service start commands from `ml/README.md`.

## 11. REGRESSION CHECKLIST (before finishing)
Owner login and member creation; Trainer and Dietitian login; Member login and profile submission; trainer + slot booking and conflict rejection; Dietitian auto-assignment by shift and the Pending fallback; change request create/approve/reject for trainer and dietitian; history after a change; plan approval and member visibility (only Approved); certificate upload/view through GridFS; RBAC checks (member cannot read other members, trainer sees only own members). Existing features must not break.

## 12. `docs/FIX_PROGRESS.md` TEMPLATE (append after every item)
```
## <item id> <short title>   [status: done | partial | blocked]   <date-time>
Root cause: ...
Files changed: ...
How tested: (commands, requests, queries, emulator steps) ...
Evidence: (response snippets, counts, metrics) ...
Next step if partial: ...
```
Keep a top table with one row per item and its status, always current.

## 13. FINAL REPORT (short, plain language)
For every item (B1–B5, C1–C4, C6, D): root cause, what you changed, how you tested it, and whether it is fully fixed. Then: the ML status (data files used, what each model predicts, real held-out metrics, which parts are learned and which are constraints/sampling, anything the data could not support and what data would fix it), the list of files created or changed, anything still broken, and a short list of steps I must test by hand on the emulator and the web app. No invented numbers and no claims without a test.

