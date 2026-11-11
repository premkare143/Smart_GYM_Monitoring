# Smart Gym Management System — Complete Engineering Handoff

## 1. System Architecture (All LOCAL — No Cloud)
- **Backend:** Node.js + Express + Mongoose + local MongoDB + GridFS document bucket (`documents`).
- **Owner & Staff Portal:** React web client (`frontend/`) communicating with `/api`.
- **Member Mobile App:** Flutter Android application (`smart_gym_member_app/`).
  - Android emulator connects to backend via `http://10.0.2.2:5000/api`.
  - Web/desktop connects via `http://localhost:5000/api`.
  - Cleartext HTTP traffic is explicitly enabled in `AndroidManifest.xml`.
- **Predefined Owner:** Owner account is pre-seeded from `.env` on backend boot; self-registration is disabled.

---

## 2. Directory Structure

```
Smart_Gym_Management_System/
├── backend/                        # Node.js + Express + Mongoose REST API
│   ├── controllers/                # 7 domain controllers (auth, owner, staff, member, workoutPlan, dietPlan, assignment, document, recommendation)
│   ├── models/                     # 7 Mongoose schemas (User, TimeSlot, WorkoutPlan, DietPlan, ChangeRequest, AssignmentHistory, Progress)
│   ├── routes/                     # 9 Express route modules
│   ├── helper/                     # Auth middleware, seedOwner, utils, error handlers
│   ├── database.js                 # MongoDB connection logic
│   ├── gridfs.js                   # MongoDB GridFS bucket initialisation
│   ├── index.js                    # Server startup and route mounting
│   ├── package.json                # Dependencies: bcryptjs, jsonwebtoken, cors, dotenv, multer, etc.
│   └── test.js                     # 62-point automated end-to-end integration test suite
│
├── frontend/                       # React Web Application
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.js            # Login with mobile/owner ID and password + recovery
│   │   │   ├── OwnerDashboard.js   # Owner portal: Trainers, Dietitians, Members, Plans, Change Requests, Reassignments, Time Slots
│   │   │   └── StaffDashboard.js   # Trainer & Dietitian portal: Profile, GridFS Document Upload/View, Plan Management
│   │   ├── api.js                  # Authenticated fetch client, uploadFile, and viewFileBlob
│   │   └── App.css                 # Clean, responsive styles with modals, badges, and grids
│   └── package.json
│
├── smart_gym_member_app/           # Flutter Android Mobile App
│   ├── lib/
│   │   ├── providers/              # AuthProvider, MemberProvider
│   │   ├── services/               # ApiService, AuthService, StorageService
│   │   ├── screens/                # Multi-step onboarding, Dashboard, Plans, Change Requests, Recommendations
│   │   ├── utils/                  # Constants, Routes, Validators
│   │   └── main.dart               # MultiProvider setup and route bootstrapping
│   ├── test/
│   │   └── widget_test.dart        # Unit & widget validator test suite
│   └── pubspec.yaml
│
└── docs/                           # Project Documentation
    ├── API_ENDPOINTS.md            # Complete API dictionary
    ├── HANDOFF.md                  # System architecture, developer guide, and operational instructions
    ├── PROJECT_STATUS.md           # Detailed phase-by-phase implementation status
    └── TEST_REPORT.md              # Test execution report across all test suites
```

---

## 3. How to Run the Applications Locally

### Prerequisites
- Node.js (v18+)
- MongoDB running locally on `mongodb://127.0.0.1:27017`
- Flutter SDK (v3.29+)
- Android Studio with an Android Emulator (API 34+)

### A. Run Backend
```powershell
cd backend
npm install
npm test            # Run the 62-point integration test suite
npm run dev         # Starts server on http://localhost:5000 (with node --watch)
```

### B. Run React Portal
```powershell
cd frontend
npm install
npm start           # Starts React portal on http://localhost:3000
```

### C. Run Flutter Member App
```powershell
cd smart_gym_member_app
flutter pub get
flutter analyze     # Verify zero issues
flutter test        # Run validator test suite
flutter run         # Run on connected emulator or device
```

---

## 4. Key Workflows & Enforced Business Rules

1. **Member Onboarding:**
   - Account is created by Owner (login ID = 10-digit mobile, 8-character auto-generated password).
   - Member logs in on Flutter app.
   - Initial check on `profileSubmitted`:
     - If `false`, navigates through Step 1 (Personal) → Step 2 (Health) → Step 3 (Goals) → Step 4 (Trainer Selection) → Step 5 (Time Slot Selection) → Step 6 (Review & Submit).
     - Submitting locks profile (`profileSubmitted: true`), reserves the chosen time slot, and automatically assigns a Dietitian matching the slot's shift (`morning`/`evening`/`both`) with the fewest active members.
     - If `true`, navigates directly to the Member Dashboard.
2. **Double-Booking Prevention:**
   - Trainer time slots are locked atomically via MongoDB query conditions (`isBooked: false`). Any concurrent selection of an occupied slot fails with HTTP 409.
3. **Change Requests & Reassignments:**
   - Members cannot directly switch Trainers or Dietitians; they submit a Change Request with justification.
   - Owner reviews the request, chooses an active replacement staff member, and confirms. The old assignment is archived into `AssignmentHistory` with timestamps and reasons.
   - If a Trainer or Dietitian is deactivated by the Owner, their members are flagged `reassignment_pending` and historical pointers are cleared without deleting any data. Owner confirms new assignments with one click in the Reassignments tab.
4. **Plan Lifecycle:**
   - Trainers create Workout Plans; Dietitians create Diet Plans.
   - Plans are created with status `pending`. Members only see approved plans as final plans.
   - Trainers/Dietitians or the Owner can approve/finalize plans.
5. **Document Verification (GridFS):**
   - Professional staff upload certificates and experience letters in PDF, PNG, or JPEG format (<= 5 MB).
   - Stored in MongoDB GridFS bucket `documents`. Streamed securely with mime validation and RBAC.

---

## 5. Security & Credentials
- All JWT secrets and owner credentials reside in `backend/.env`.
- Default pre-seeded Owner credentials:
  - User ID: `owner`
  - Password: `Owner@123` (or as configured in `.env`)
- Passwords and security answers are hashed using `bcryptjs` with salt rounds = 10.
- Five consecutive failed security question answers lock the staff account until the Owner generates a new password.
