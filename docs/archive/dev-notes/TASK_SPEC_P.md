# TASK P (FINAL FIXES) Specification
Work order: P1 -> P2 -> P3 -> P4 -> P5.
- P1: Health request creates ONE document like trainer/dietitian change (shared duplicate-protection helper, 409 on unfinished, clientRequestId, single Owner notification).
- P2: Lock member personal info (name, dob, gender, mobile, email, address) after first submit with 403 `PERSONAL_INFO_LOCKED` on every write endpoint until Owner-approved `personal` request (7-day window, PersonalInfoVersion).
- P3: Owner becomes READ-ONLY for workout, diet, and supplement plans (403 "Owner has read-only access to plans." on all write/generate/edit/approve/reject routes).
- P4: Immutable `HandoverRecord` snapshot on trainer/dietitian change, readable by new staff, old staff (Former members), and Owner (Handovers tab); 403 for everyone else and all writes.
- P5: `scripts/verify_p.ps1`, `docs/TEST_REPORT_P.md`, `flutter analyze`, `npm run build`, update `docs/PROJECT_FINAL_STATUS.md`.
