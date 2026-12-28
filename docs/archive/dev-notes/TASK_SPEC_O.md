# TASK O (FINAL) Specification
Work order: O1 -> O2 -> O3 -> O4 -> O5 -> O6.
- O1: Fix duplicate & blank-reason requests (server-side 409 idempotency across ALL request types, reason min 10 / max 500 chars with letters, reject note min 5 chars, type-specific Owner table columns, distinct pending badge, scripts/dedupe_requests.js).
- O2: Make payment & membership visible inside Member app (dashboard card, menu item, Membership screen, null-safe models, auto-create membership on fetch, Owner web tabs verified, scripts/fix_memberships.js).
- O3: Complete notification & messaging system (extend Notification model with dedupeKey/priority/relatedType/deliveredLocally, Announcement model, Owner/staff messaging, polling endpoint /since, settings, docs/NOTIFICATIONS.md).
- O4: Workout streak system (WorkoutLog, StreakSummary, MIN_COMPLETION_RATIO=0.5, STREAK_SHIELDS_PER_WEEK=1, GYM_TIMEZONE="Asia/Kolkata", endpoints, Flutter flame card/week strip/checkboxes, web views).
- O5: Adherence automation & weekly reports (DietLog, SupplementLog, WeightLog, JobRun, AdherenceReport, risk rules, staff/owner alerts, Member/Trainer/Dietitian/Owner views, CSV export).
- O6: Self-test (scripts/verify_o.ps1, docs/TEST_REPORT_O.md, docs/PROJECT_FINAL_STATUS.md, flutter analyze, npm run build, ML /health).
