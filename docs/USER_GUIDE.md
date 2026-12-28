# User Guide

## Owner (Web Portal)
- **Dashboard:** Active counts for trainers, dietitians, members, pending change requests, and reassignments.
- **Trainers / Dietitians / Members:** Create accounts (monthly membership auto-created for members) and view details.
- **Change Requests:** Approve or reject health, personal info, and trainer/dietitian change requests (deduplicated view with `Details` column).
- **Workout & Diet Plans:** Strictly read-only 3-tab view (`Workout plans`, `Diet plans`, `Supplement lists`). No Approve/Edit actions.
- **Handovers:** Read-only immutable snapshots of past trainer and dietitian transfers.
- **Payments:** Record payments (Cash/UPI/Card/Bank transfer/Other), view receipts, manage plans, review Due soon / Overdue / Deactivated lists.

## Trainer (Web Portal)
- **Assigned Members / Workout Plans:** Generate single-draft ML workout plan (only with an Open request), edit, and approve.
- **My plans:** Read-only list of approved workout plans.
- **Former members:** Read-only frozen handover copies of transferred members.

## Dietitian (Web Portal)
- **Diet & Supplements:** Generate single-draft ML diet plan and separate rule-based supplement suggestions (only with Open requests), edit, and approve.
- **Member Tabs:** `Plans`, `Health History`, `Progress & Reports`, and `Previous records (read-only copy)`.
- **My plans:** Separate `Diet plans` (with 7-day View) and `Supplement lists` sub-tabs.

## Member (Flutter Mobile App)
- **Dashboard:** Today's workout, active plan summaries, **Diet Plan & Requests**, and **Membership & Payments** cards.
- **Personal & Health Info:** Read-only after first submit; tap the request button to ask the Owner for a one-time edit window.
- **Diet Plan:** Today's meals, 7-day view, **Request diet plan**, **Request supplements** (optional safety form), approved supplements, and history.
- **Membership:** Plan, status, next payment date, last payment method/receipt, **How to pay**, and payment history.
