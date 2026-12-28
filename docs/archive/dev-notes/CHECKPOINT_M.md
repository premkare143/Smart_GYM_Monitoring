Done: Completed M1, M2, M3, M4, and M5 (meat policy allowlist + retrained diet ML, separate SupplementRequest flow, payment methods + methodDetail + PaymentClaim + daily reminders, 5-day grace window + auto-deactivation, scripts/verify_m.ps1).
Next: Restart backend & ML service on port 8000, run flutter analyze & verify_m.ps1 on host, and test M2/M8/M9 live on emulator-5554.
Restart: MongoDB, backend (cd backend; npm start), ML (C:\Users\PREM\AppData\Local\Python\bin\python.exe -m uvicorn ml.api.app:app --port 8000), React (cd frontend; npm start).
