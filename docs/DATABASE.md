# Database Schema & Collections

All collections are defined with Mongoose schemas under `backend/models/`.

| Collection / Model | Purpose | Key Fields / Lifecycle |
| :--- | :--- | :--- |
| `User` | All accounts (Owner, Trainer, Dietitian, Member) | `userId`, `role`, `shift`, `assignedTrainer`, `assignedDietitian`, `assignedTimeSlot`, `profileSubmitted`, `isActive` |
| `TimeSlot` | Weekly trainer slots (Mon–Sat) | `trainer`, `day`, `startTime`, `endTime`, `shift`, `isBooked`, `bookedBy` |
| `HealthRecord` | Immutable versioned member health profiles | `memberId`, `version`, `isCurrent`, `heightCm`, `weightKg`, `goal`, `dietPreference`, `allergies`, `injuries`, `conditions` |
| `PersonalInfoVersion` | Audit history of member personal info edits | `member`, `version`, `data`, `changedBy`, `requestId`, `effectiveFrom` |
| `ChangeRequest` | Permission/change requests (`health`, `personal`, `trainer`, `dietitian`) | `member`, `type`, `reason`, `status`, `editUnlocked`, `unlockExpiresAt`, `consumedAt`, `clientRequestId` |
| `PlanRequest` / `DietRequest` / `SupplementRequest` | Request-driven gating queues | `member`, `status` (`Open`, `Completed`, `Cancelled`), `kind`, `note` |
| `WorkoutPlan` | Single draft + permanent approved/archived workout plans | `member`, `trainer`, `version`, `status`, `isActive`, `source`, `weeklyPlan`, `healthRecordVersion` |
| `DietPlan` | Single draft + permanent approved/archived diet plans | `member`, `dietitian`, `version`, `status`, `isActive`, `source`, `targets`, `days`, `allergensApplied` |
| `SupplementSuggestion` | Rule-based supplement drafts & approved history | `member`, `requestId`, `dietitianId`, `status` (`Draft`, `Approved`, `Archived`), `consultDoctor`, `items` |
| `PlanFingerprint` / `DietFingerprint` | Last 5 generation fingerprints for Jaccard non-repetition | `member`/`memberId`, `exerciseIds`/`foodIds` |
| `AssignmentHistory` | Staff assignment history | `member`, `role`, `person`, `fromDate`, `toDate`, `reason` |
| `HandoverRecord` | Immutable snapshot copy on staff transfer | `memberId`, `kind`, `fromStaffId`, `toStaffId`, `asOfDate`, `content` |
| `MembershipPlan` / `Membership` / `Payment` / `PaymentClaim` / `PaymentSettings` | Fees, due/grace tracking, immutable receipts, member claims | `status` (`Active`, `Due soon`, `Overdue`, `Deactivated`), unique `receiptNo`, `method`, `methodDetail` |
| `Notification` / `Announcement` | Inbox items with unique `dedupeKey` & broadcasts | `userId`, `type`, `priority`, `readAt`, `dedupeKey`, `recipientCount` |
| `WorkoutLog` / `StreakSummary` / `DietLog` / `SupplementLog` / `WeightLog` / `AdherenceReport` / `JobRun` | Daily tracking, streaks, shields, weekly reports & risk levels | Unique `(memberId, date)` / `(memberId, weekStart)` |
