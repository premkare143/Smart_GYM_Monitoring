# Smart Gym Real API Workflow Notes

1. `POST /api/auth/login` -> Returns JWT token + role (`owner`, `trainer`, `dietitian`, `member`).
2. Owner creates staff: `POST /api/owner/users` with `role: "trainer" | "dietitian"` and `shift` (`morning`, `evening`, `both`).
3. Staff uploads certificate PDF: `POST /api/documents/upload` (GridFS multipart upload, authenticated as staff).
4. Owner creates member: `POST /api/owner/users` with `role: "member"`, `userId` (10-digit mobile), `password`.
5. Owner records payment / assigns membership plan: `GET /api/memberships/plans` -> `POST /api/memberships/payments` (reactives if deactivated, issues sequential `receiptNo`).
6. Member first login (`POST /api/auth/login`), submits profile & health record: `PUT /api/member/me` -> `POST /api/member/me/submit`.
7. Member chooses shift/period, trainer, and free slot: atomic booking prevents double-booking; auto-assigns a shift-matching dietitian and creates initial `DietRequest`.
8. Workout flow: Member creates `PlanRequest` -> Trainer generates single draft (`POST /api/workout-plans/...`) via ML `/generate-workout` -> hard injury filter + day replacement (`workoutSafety.js`) -> Trainer edits/approves -> previous plan archived.
9. Diet flow: Member creates `DietRequest` (`POST /api/diet-plans/requests`) -> Dietitian generates single draft (`POST /api/diet-plans/member/:memberId/generate`) via ML `/generate-diet` -> hard allergen/diet filter (`dietSafety.js`) -> Dietitian edits (`PUT /api/diet-plans/:id`) -> approves (`PUT /api/diet-plans/:id/approve`) -> previous plan archived.
10. Supplements: Rule-based catalog (`ml/data/supplement_catalog.json`) with hard allergen, diet-preference, and doctor-caution filters (`POST /api/diet-plans/supplements/suggest`, 24h rate-limited).
11. Health & Personal info locks: Changes require Owner-approved `ChangeRequest`; approval opens one-time 7-day edit window; saving creates new `HealthRecord` / `PersonalInfoVersion` and locks fields again.
12. Trainer change request: Member requests -> Owner approves/rejects -> one-time re-selection.
13. Membership & Notifications: `GET /api/memberships/my` (member banner & payment history); `GET /api/notifications`, `GET /api/notifications/unread-count`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all`.
14. Hourly backend job (`syncAllMembershipStatuses`) marks memberships `Due soon` (<=5 days), `Overdue` (past due), and `Deactivated` (>5 days past due).
