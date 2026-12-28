Done: K1..K7 models/helpers/scripts created (workoutSafety.js day replacement, PersonalInfoVersion, PaymentSettings, PaymentClaim, Notification + notify.js, notificationController/Routes, reset_and_seed.js).
Next: Mount /api/notifications in backend/index.js, run syntax checks, and run K1/K2/K3/K4/K5 tests.
Restart: MongoDB, backend (cd backend; npm start), ML (uvicorn ml.api.app:app --port 8000), React (cd frontend; npm start).
