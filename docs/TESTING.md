# Testing Guide

## Automated Verification Scripts
Run from the project root in PowerShell:
- `powershell -ExecutionPolicy Bypass -File scripts/verify_m.ps1` — Verifies Indian meat policy allowlist, supplement safety/consult-doctor rules, and 5-day reminder/grace window date math.
- `powershell -ExecutionPolicy Bypass -File scripts/verify_p.ps1` — Syntax checks and code guards for `PERSONAL_INFO_LOCKED` and Owner read-only plan guards.
- `powershell -ExecutionPolicy Bypass -File scripts/verify_q.ps1` — Static guards for Owner 3-tab read-only plans, removal of `Approve Plan`, Staff `My plans` / `Former members`, and `HandoverRecord` hooks.

## Last Recorded Results
- **Live API E2E (31/32 assertions PASS):** Verified Owner/Trainer/Dietitian logins, member creation + auto-membership, onboarding locks (`403`), atomic slot booking + dietitian auto-assign, duplicate `409` guards, ML 7-day workout & diet generation + approval, member self-generate supplements blocked (`403`), dietitian supplement draft & approve, short reason `"."` rejected (`400`), Owner read-only `403` on all plan write routes, immutable payment (`DELETE 403`), announcement delivery, workout streak increment, and weekly adherence job.
- **React Production Build (`frontend/npm run build`):** PASS.
- **Backend Syntax Checks (`node -c`):** PASS across all active controllers, routes, models, and helpers.
- **Historical Notes:** Detailed per-phase test reports are archived in `docs/archive/dev-notes/`.

## Manual Test Checklist
1. Visual check of Owner **Workout & Diet Plans** (3 read-only tabs, no Actions column), **Change Requests** (1 row per health request, badge matches count), **Payments**, and **Handovers**.
2. Visual check of Dietitian **My plans** (Diet + Supplements sub-tabs, 7-day View) and member **Previous records** tab.
3. Live Flutter UI test on Android emulator (Personal Info locked screen, Health unlock flow, Diet/Supplements, Membership screen).
