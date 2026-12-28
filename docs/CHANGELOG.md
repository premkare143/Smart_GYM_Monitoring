# Changelog

- **Initial Foundation:** Node/Express + MongoDB/Mongoose + GridFS backend, React web portal, Flutter member app, ML workout recommendation microservice.
- **V3 Fixes:** One-time permission-based health unlock flow, request-driven single-draft workout plan lifecycle, 7-day full-week plan generation (Mon–Sat trained, Sunday rest).
- **Diet & Supplements Module:** Processed Indian food dataset with `protein_source` allowlist (`538` rows after dropping `80` `other_meat` rows), retrained diet ML models, separate `SupplementRequest` / `SupplementSuggestion` rule-based flow with `consultDoctor` hard stop.
- **Membership, Payments & Notifications:** `MembershipPlan`, `Membership`, immutable `Payment`, `PaymentClaim`, `PaymentSettings`, 5-day reminder & 5-day grace auto-deactivation, `Notification` with `dedupeKey`, and `Announcement` messaging.
- **Streaks & Adherence:** `WorkoutLog`, `StreakSummary` (1 weekly shield, milestones), `DietLog`, `SupplementLog`, `WeightLog`, `AdherenceReport`, `JobRun`, CSV export.
- **Final Hardening:** Personal info lock (`PERSONAL_INFO_LOCKED`), Owner strictly read-only on all plans (`Workout plans`, `Diet plans`, `Supplement lists`), immutable `HandoverRecord` snapshots on staff transfer, Trainer/Dietitian `My plans` and `Former members` tabs, duplicate health request UI/badge deduplication.
- **v1.0 Cleanup & Documentation:** Archived dev notes and one-off scripts, added `.env.example`, and published complete documentation set.
