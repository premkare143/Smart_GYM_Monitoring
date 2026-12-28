# Smart Gym Notification Triggers (`docs/NOTIFICATIONS.md`)

All notifications are created via `backend/helper/notify.js` with `dedupeKey` uniqueness (`userId + dedupeKey`) so duplicate events never produce duplicate inbox records.

| Recipient | Trigger / Type | Title / Body Summary | Dedupe Key |
| :--- | :--- | :--- | :--- |
| Member | `payment_received` | Receipt, amount, method, next payment date | per payment |
| Member | `payment_due_soon` | 5 days before due date with last payment method | `daily` |
| Member | `payment_overdue` | Overdue warning + exact deactivation date | `daily` |
| Member | `membership_deactivated` | Membership expired, pay at gym to reactivate | `daily` |
| Member | `payment_claim_rejected` | Rejection with Owner note | per claim |
| Member | `supplement_approved` | Ready or consult-doctor message | per approval |
| Member | `streak_milestone` | 3, 7, 14, 30, 60, 100-day milestones | `streak_milestone:<N>` |
| Member | `announcement` | Owner/Trainer/Dietitian broadcast | `announcement:<id>` |
| Owner | `payment_claim` | New member "I have paid" claim | per claim |
| Trainer | `adherence_alert_workout` | Member workout adherence < 40% | `adherence_w:<memberId>:<weekStart>` |
| Dietitian | `supplement_request` | Supplements requested by member | per request |
| Dietitian | `adherence_alert_diet` | Member diet adherence < 40% | `adherence_d:<memberId>:<weekStart>` |

**Offline/closed-app note:** Server-side notifications are persisted in MongoDB and polled via `GET /api/notifications/since?cursor=`. On-device background push (Firebase) is intentionally excluded for local-only deployment; `flutter_local_notifications` scheduled reminders handle offline firing once configured on a device build.
