# FINAL TEST AND FIX Specification
Strict order: Steps 1 -> 12.
1. Environment & logins
2. Owner creates member & staff
3. Member onboarding (locks, atomic slot booking, dietitian auto-assign)
4. Workout flow (request, ML generate, injury replace, approve, My plans)
5. Diet flow (request, ML generate, meat/allergen filter, approve, My plans)
6. Supplement flow (request, rule-based generate, consult-doctor, approve)
7. Locks & requests (single health/personal request, 10-char reason, 409)
8. Trainer/Dietitian change & immutable HandoverRecord
9. Owner read-only for plans (403 on writes, 3 tabs, no Actions/Approve)
10. Membership & payments (methods, claims, due/overdue/deactivation)
11. Notifications, streak & adherence reports
12. Final regression, cleanup, `docs/TEST_REPORT_FINAL.md`.
