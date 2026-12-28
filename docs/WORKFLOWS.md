# Key Workflows

## 1. Member Onboarding & Locks
Owner creates member (default Monthly membership auto-created) -> Member logs in -> Submits personal & health info (`profileSubmitted = true`) -> Personal & health fields lock immediately -> Member books a free trainer slot atomically -> System auto-assigns a shift-matching dietitian and creates initial requests.

## 2. Permission-Based Editing (Health & Personal Info)
Member submits request (reason 10–500 chars, HTTP `409` on duplicate) -> Owner only Approves or Rejects -> Approval sets `editUnlocked = true` for 7 days -> Member edits once -> Server saves new `HealthRecord` or `PersonalInfoVersion`, marks request `Completed`, and locks fields again.

## 3. Request-Driven Plan Generation (Workout & Diet)
Member sends Open request -> Assigned Trainer/Dietitian generates a single draft via ML service (previous draft replaced after keeping last 5 fingerprints) -> Server applies hard safety filters (injury day replacement / allergen & Indian meat allowlist) -> Staff edits & approves -> Old active plan moves to `Archived`, request marked `Completed`. Owner has read-only access only.

## 4. Separate Supplement Request Flow
Member sends `SupplementRequest` (medication & pregnancy flags) -> Assigned Dietitian generates rule-based draft -> Risky conditions (`kidney`, `liver`, `heart`, `diabetes` on meds, `pregnancy`, `under 18`) return `consultDoctor = true` with zero items -> Dietitian approves -> Member sees approved result only.

## 5. Staff Transfer & Immutable Handover
Member requests trainer/dietitian change -> Owner approves -> `AssignmentHistory` and immutable `HandoverRecord` snapshot created together -> New staff sees `"Previous records (read-only copy)"`, old staff keeps frozen copy under `"Former members"`, Owner sees it under `"Handovers"`.

## 6. Membership, Payments & Adherence
Reminder window starts 5 days before due date; 5-day grace window follows -> Unpaid accounts deactivate automatically (`403 MEMBERSHIP_INACTIVE` for member APIs) -> Owner payment or verified claim reactivates immediately. Daily workout/diet/weight logs feed `StreakSummary` (with 1 weekly shield) and weekly `AdherenceReport` risk alerts.
