# TASK Q Specification (FINAL VERIFY AND FIX)
Work order: Q1 -> Q2 -> Q3 -> Q4 -> Q5 -> Q6.
- Q1: Verify which project copy is running, checklist A-F (PRESENT/PARTIAL/MISSING), DB counts.
- Q2: Owner "Workout & Diet Plans" page: 3 tabs (Workout plans, Diet plans, Supplement lists), NO Actions column / NO Approve button, read-only View panel, filters, 403 on all plan-changing routes for Owner.
- Q3: Trainer & Dietitian "My plans" (plans they approved, read-only) + Former members frozen view + `scripts/fix_plan_approvers.js`.
- Q4: Re-verify and fix A (single health request), B (personal info lock), D (HandoverRecord), F (shared duplicate 409 helper).
- Q5: Prove real trainer change & real dietitian change create immutable HandoverRecord with correct RBAC.
- Q6: `scripts/verify_q.ps1` (API E2E tests), `frontend` build, `flutter analyze`, ML `/health`, `docs/TEST_REPORT_Q.md`, `docs/PROJECT_FINAL_STATUS.md`.
