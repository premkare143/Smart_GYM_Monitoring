# Security & Privacy Controls

- **Authentication:** Stateless JWT signed with server-side secret; stored securely on mobile via `flutter_secure_storage` and cleared on logout.
- **Password Hashing:** `bcryptjs` salted adaptive hashing.
- **Role-Based Access Control (RBAC):** Every protected route runs `protect` and `authorize(...)`. Ownership checks ensure trainers/dietitians access only their assigned members (or frozen `HandoverRecord` copies for former members).
- **Owner Read-Only Plan Guard:** All workout, diet, and supplement write/generate/edit/approve routes return `403` (`"Owner has read-only access to plans."`) for the Owner role.
- **Immutable Data & Locks:**
  - `HealthRecord` and `PersonalInfoVersion` preserve immutable versions; changed writes without an Owner-approved 7-day unlock return `403` (`PERSONAL_INFO_LOCKED` for personal info).
  - `Payment` and `HandoverRecord` cannot be edited or deleted (`PUT`/`DELETE` return `403`).
- **Validation & Idempotency:** Reasons require 10–500 characters containing letters; reject notes require at least 5 characters; duplicate open requests return HTTP `409`; `clientRequestId` prevents double-tap duplicates; `Notification` enforces unique `(userId, dedupeKey)`.
- **Privacy:** Local-only execution with zero external cloud dependencies; secrets excluded via `.gitignore` and private logins kept in `docs/private/`.
