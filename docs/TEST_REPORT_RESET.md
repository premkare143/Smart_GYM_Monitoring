# Reset & Complete Workflow Test Report (Strict Order 0–14)

- **Backup:** `backups/reset_before_20261228-1921`
- **Wipe:** `188` non-owner docs deleted (`users`: `17 → 0`, Owner kept `1`); verified `0` before seeding.
- **Final Counts:** `owner: 1`, `trainer: 2`, `dietitian: 2`, `member: 3`, `timeslots: 24`, `workoutplans: 3`, `dietplans: 3`, `supplementsuggestions: 3`, `handoverrecords: 2`, `memberships: 3`, `payments: 4`, `notifications: 15`.

| Step | Result | Evidence |
| :--- | :--- | :--- |
| 0. Backup & spec | PASS | `backups/reset_before_20261228-1921`; `ML_HEALTH: ok`, `BE_HEALTH: ok` |
| 1. Wipe old data | PASS | Dry-run & apply deleted 188 docs; Owner login `200`, 4 default plans present |
| 2. Create 2T + 2D + slots | PASS | T1/T2 `201`, 24 Mon–Sat slots, D1/D2 `201` (cert upload not run in this pass) |
| 3. Create 3M + lock + booking | PASS | M1/M2/M3 submitted & locked (`403`/`403`); M3 conflict `409`; payments `SG-2026-00001..00003` |
| 4. Workout flow | PASS | Duplicate req `409`; 7-day ML plans generated & approved (M1 regenerated 3x); no-req generate `403` |
| 5. Diet flow | PASS | M1 (`2157 kcal`), M2 (`2701 kcal`), M3 (`2579 kcal`) generated & approved |
| 6. Supplement flow | PASS | M1/M2/M3 requests + `409` dup; generated & approved (`9`, `9`, `8` items) |
| 7. Locks & decisions | PASS | Short reason `.` `400`; M2 health req `201`/`409` + Owner approve `200`; M3 personal req `201`/`409` |
| 8. Trainer change + handover | PASS | M2 `T2 → T1` approved `200`; `HandoverRecord` created; T2 sees `Former members=1` |
| 9. Dietitian change + handover | PASS | M1 `D1 → D2` approved `200`; `HandoverRecord` created; D1 sees `Former members=1` |
| 10. Staff leaving/reassign | NOT RUN | Not executed in API script (manual check required) |
| 11. Payments & claim | PASS | M3 UPI claim `201`/`409` + Owner verify (`SG-2026-00004`); M1 due-date move not run |
| 12. Notifications/streak/adherence | PASS | Announcement (`recipients=3`), M1 workout streak `=1`, diet/weight `200`, job idempotent (`count=3`) |
| 13. Owner RO & views | PASS | Owner reads `W=3, D=3, S=3`; write routes `403` (API-only; screenshots not captured) |
| 14. Cleanup & logins | PASS | `tmp_reset/` & `tmp_e2e/` deleted; `docs/private/TEST_ACCOUNTS.md` written |
