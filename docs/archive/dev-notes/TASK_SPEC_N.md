# TASK N Specification (Saved Checkpoint)
Work order: N1 -> N2 -> N3 -> N4 -> N5.
- N1: Dietitian supplement generation panel + API + edit/approve + safety rules (consultDoctor editable & approvable).
- N2: Payments tab visible in OwnerDashboard.js & Membership screen/card visible on Flutter DashboardScreen + auto-create Membership on member creation + scripts/fix_memberships.js.
- N3: Deduplicate staff & member personal-info / all requests (single submit lock, server 409 idempotency, single Owner notification, scripts/dedupe_requests.js).
- N4: Block new request of same kind until earlier request reaches end state (409 with existing request status & date + Owner cancel + scripts/fix_stuck_requests.js).
- N5: scripts/verify_n.ps1 (API tests using TEST_ACCOUNTS.md), flutter analyze, npm run build, ML /health.
