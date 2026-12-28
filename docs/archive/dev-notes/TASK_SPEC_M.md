# TASK M Specification (Saved Checkpoint)
Work order: M1 -> M2 -> M3 -> M4 -> M5.
- M1: Indian non-veg meat ALLOWLIST (`chicken`, `goat`, `sheep`, `fish`, `seafood`, plus `egg`, `dairy`, `veg`). Exclude `other_meat` (beef, veal, pork, rabbit, hare, turkey, duck, organ/ambiguous meats) across data, ML generator, server validation, and supplements.
- M2: Separate `SupplementRequest` flow (like diet flow): member requests (medicationFlag, pregnantOrBreastfeeding, otherHealthNote), dietitian generates/edits/approves, member sees only approved. Remove member self-generate.
- M3: Payment methods (`cash`, `upi`, `card`, `bank_transfer`, `other`), `methodDetail`, `PaymentClaim` ("I have paid", Owner Verify/Reject), reminders with next payment date & last method.
- M4: 5-day reminder window + 5-day grace window -> auto deactivation (job + lazy check on login/auth member APIs -> 403 `MEMBERSHIP_INACTIVE`).
- M5: `scripts/verify_m.ps1` + Node helper, `flutter analyze`, `npm run build`, ML `/health`.
