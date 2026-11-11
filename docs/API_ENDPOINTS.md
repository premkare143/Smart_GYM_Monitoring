# Smart Gym Management System — API Endpoints Reference

All endpoints are hosted locally under the base prefix `/api`.
Authentication uses JSON Web Tokens (JWT) passed in the `Authorization: Bearer <token>` header.

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticate with `userId` (10-digit mobile or `owner`) and `password`. Returns JWT and sanitized user profile. |
| `POST` | `/api/auth/logout` | Protected | Logout session and invalidate current client context. |
| `POST` | `/api/auth/forgot/question` | Public | Retrieve security question for staff password recovery by `userId`. |
| `POST` | `/api/auth/forgot/reset` | Public | Verify security answer and reset password. Account locks after 5 failed attempts. |

---

## 2. Owner Management (`/api/owner`)
*Role: `owner` only*

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/owner/dashboard` | Aggregated counts of trainers, dietitians, members, and inactive accounts. |
| `GET` | `/api/owner/users` | List users with optional `?role=` (`trainer`, `dietitian`, `member`) and `?status=`. |
| `POST` | `/api/owner/users` | Create user (mobile becomes login ID, 8-character password auto-generated). Supports professional fields and shift. |
| `GET` | `/api/owner/users/:id` | Get single user details by ID. |
| `PUT` | `/api/owner/users/:id` | Update user personal details, contact info, professional metadata, or status. |
| `DELETE` | `/api/owner/users/:id` | Soft-delete: Marks account `inactive` and flags members for reassignment (`reassignment_pending`). Historical data preserved. |
| `PUT` | `/api/owner/users/:id/password` | Generate new randomized 8-char password for user and clear any lockouts. |
| `PUT` | `/api/owner/members/:id/assign` | Directly set/update member's assigned `trainer` and/or `dietitian`. |
| `GET` | `/api/owner/members/:id/detail` | Full member profile including personal/health data, active workout/diet plans, change requests, and assignment history. |
| `GET` | `/api/owner/pending-reassignments` | List all members requiring owner reassignment (`reassignment_pending`). |
| `GET` | `/api/owner/time-slots` | List trainer time slots with booking status and booked member details. |
| `POST` | `/api/owner/time-slots` | Create new schedule slot (`trainerId`, `day`, `startTime`, `endTime`, `shift`). |
| `DELETE` | `/api/owner/time-slots/:id` | Deactivate time slot. |

---

## 3. Staff Portal (`/api/staff`)
*Role: `trainer`, `dietitian`*

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/staff/me` | Fetch own professional profile. |
| `PUT` | `/api/staff/me` | Update qualification, specialization, experience, availability, address. Protected fields ignored. |
| `PUT` | `/api/staff/me/password` | Change own password with verification of `currentPassword`. |
| `GET` | `/api/staff/members` | List members currently assigned to the logged-in staff member. |

---

## 4. Member Portal (`/api/member`)
*Role: `member`*

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/member/me` | Get own profile, assigned trainer/dietitian details, and time slot. |
| `PUT` | `/api/member/me` | Update own personal and health information. |
| `POST` | `/api/member/me/submit` | First-time profile submission (`profileSubmitted = true`). Re-submission is rejected. |
| `GET` | `/api/member/dashboard` | Member dashboard data: assigned trainer, dietitian, time slot, and active plans. |
| `GET` | `/api/member/trainers` | List active, available trainers. |
| `GET` | `/api/member/trainers/:trainerId/slots` | List available (unbooked) time slots for chosen trainer. |
| `POST` | `/api/member/select-trainer` | Select trainer + time slot atomically. Prevents double-booking (HTTP 409). Triggers automated dietitian assignment based on shift & workload. |
| `GET` | `/api/member/change-requests` | List member's own submitted change requests. |
| `POST` | `/api/member/change-requests` | Submit change request for trainer or dietitian (`type`, `reason`). |

---

## 5. Workout Plans (`/api/workout-plans`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/workout-plans` | Owner, Trainer | List workout plans across the gym. |
| `GET` | `/api/workout-plans/member/:memberId` | Owner, Trainer | List workout plans for specific member. |
| `POST` | `/api/workout-plans` | Trainer, Owner | Create new structured workout plan (status: `pending`). |
| `PUT` | `/api/workout-plans/:id` | Trainer, Owner | Edit plan or update status (`under_review`, `approved`). |
| `PUT` | `/api/workout-plans/:id/finalize` | Trainer, Owner | Finalize plan (`status: approved`, sets `finalizedAt`). |
| `GET` | `/api/workout-plans/my` | Member | View own active workout plan (shows current status). |
| `GET` | `/api/workout-plans/my/approved` | Member | View own finalized, approved workout plan only. |

---

## 6. Diet Plans (`/api/diet-plans`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/diet-plans` | Owner, Dietitian | List diet plans across the gym. |
| `GET` | `/api/diet-plans/member/:memberId` | Owner, Dietitian | List diet plans for specific member. |
| `POST` | `/api/diet-plans` | Dietitian, Owner | Create new structured meal plan (status: `pending`). |
| `PUT` | `/api/diet-plans/:id` | Dietitian, Owner | Edit plan or update status (`under_review`, `approved`). |
| `PUT` | `/api/diet-plans/:id/finalize` | Dietitian, Owner | Finalize plan (`status: approved`, sets `finalizedAt`). |
| `GET` | `/api/diet-plans/my` | Member | View own active diet plan (shows current status). |
| `GET` | `/api/diet-plans/my/approved` | Member | View own finalized, approved diet plan only. |

---

## 7. Assignments & Historical Records (`/api/assignments`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/assignments/change-requests` | Owner | List all change requests with optional `?status=` and `?member=`. |
| `PUT` | `/api/assignments/change-requests/:id/approve` | Owner | Approve request with `{ newAssigneeId }`. Archives past assignment to history, releases slot, updates member status. |
| `PUT` | `/api/assignments/change-requests/:id/reject` | Owner | Reject request with optional `{ ownerNote }`. |
| `GET` | `/api/assignments/suggest-reassignment/:userId` | Owner | Suggest replacement for departing trainer/dietitian based on shift compatibility and lowest workload. |
| `POST` | `/api/assignments/confirm-reassignment` | Owner | Confirm reassignment of member to new staff member + time slot. Archives past assignment. |
| `GET` | `/api/assignments/history/:memberId` | Owner, Member | Fetch complete immutable chronological assignment history for member. |

---

## 8. Documents & GridFS (`/api/documents`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/documents/upload` | Trainer, Dietitian | Upload certificate/experience file (`multipart/form-data`, max 5 MB, PDF/JPEG/PNG). Streams directly into MongoDB GridFS bucket `documents`. |
| `GET` | `/api/documents` | Owner, Trainer, Dietitian | List documents for self (or for specific user if owner passes `?userId=`). |
| `GET` | `/api/documents/:fileId/view` | Owner, Trainer, Dietitian | Stream file binary from GridFS with proper `Content-Type` and `Content-Disposition`. Access restricted to file owner or gym owner. |
| `DELETE` | `/api/documents/:docId` | Trainer, Dietitian | Delete document record and purge file from GridFS. |

---

## 9. Recommendations (`/api/recommendations`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/recommendations` | Protected | General recommendations placeholder status. |
| `GET` | `/api/recommendations/workout/:memberId` | Protected | Workout recommendations placeholder (returns status and semester roadmap note). |
| `GET` | `/api/recommendations/diet/:memberId` | Protected | Diet recommendations placeholder (returns status and semester roadmap note). |

---

## 10. System Health (`/api/health`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | System and database liveness check (`{ status: "ok" }`). |
