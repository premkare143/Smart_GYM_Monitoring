Done: G1, G2, G3, and H implemented (backend models/controllers/routes, migration scripts, injury_map.json, workoutSafety.js, PaymentsPanel.js, MembershipScreen.dart).
Next: Run migration scripts with --apply after DB backup, wire PaymentsPanel tab into OwnerDashboard.js, run flutter analyze, and perform live E2E test.
Restart: MongoDB, backend (cd backend; npm start), ML (uvicorn ml.api.app:app --port 8000), React (cd frontend; npm start).
