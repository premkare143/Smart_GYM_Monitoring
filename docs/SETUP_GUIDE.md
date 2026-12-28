# Setup Guide (Fresh Windows PC)

## Prerequisites
- **Node.js** (LTS or current)
- **MongoDB Community Server** (running locally)
- **Python 3.10+** with `pip`
- **Flutter SDK** and **Android Studio** (with an Android Virtual Device emulator)

## Environment Variables
Copy `backend/.env.example` to `backend/.env` and fill in your local values:
- `PORT` — HTTP port for the Express API
- `MONGO_URI` — MongoDB connection URI
- `JWT_SECRET` — Long random string for signing JWTs
- `ML_SERVICE_URL` — Base URL of the FastAPI ML service
- `OWNER_ID`, `OWNER_PASSWORD`, `OWNER_NAME` — Predefined Owner account defaults
- `GYM_TIMEZONE` — Timezone for streak/adherence day boundaries (default `Asia/Kolkata`)
- `ALLOW_TEST_DATE` — Set `false` in production

## Install & Run
1. **Install Python ML dependencies:**
   ```powershell
   pip install -r ml/requirements.txt
   ```
2. **Train diet models (if artifacts are missing):**
   ```powershell
   python ml/src/train_diet.py
   ```
3. **Start ML microservice:**
   ```powershell
   python -m uvicorn ml.api.app:app --port <ML_PORT>
   ```
4. **Install & start backend:**
   ```powershell
   cd backend
   npm install
   npm start
   ```
5. **Install & build/start React web portal:**
   ```powershell
   cd frontend
   npm install
   npm run build
   npm start
   ```
6. **Run Flutter member app:**
   ```powershell
   cd smart_gym_member_app
   flutter pub get
   flutter analyze
   flutter run -d emulator-5554
   ```
