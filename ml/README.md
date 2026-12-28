# Smart Gym ML Recommendation System (`ml/`)

## 1. Overview & Project Layout
This directory contains the machine-learning pipeline for personalized, non-repeating workout plan generation in the Smart Gym Management System.

Directory layout:
```
ml/
├── data/
│   ├── raw/                  # Raw source datasets (nutrition, supplements, INDB)
│   └── processed/            # Clean exercise catalog (36 exercises) with mechanics & equipment
├── src/
│   ├── config.py             # Controlled equipment, caution windows, max similarity threshold (0.60)
│   ├── preprocess.py         # Normalization of equipment and coaching cues
│   ├── features.py           # Content TF-IDF vectorizer and member biometric feature transformer
│   ├── train.py              # Single retrain script with held-out metrics and artifact serialization
│   ├── evaluate.py           # Independent held-out evaluation runner (N=200)
│   ├── generate.py           # Stochastic temperature sampling, contraindications filter, Jaccard non-repetition
│   ├── export_feedback.py   # Exports PlanFeedback and completion records to CSV for retraining
│   └── contraindications.json # Documented medical & biomechanical contraindication rules with sources
├── models/
│   ├── exercise_vectorizer.joblib  # Content TF-IDF vectorizer & NearestNeighbors bundle
│   ├── volume_regressor.joblib     # Random Forest Regressor predicting sets, reps, rest seconds
│   ├── split_classifier.joblib     # Random Forest Classifier predicting workout split
│   └── metadata.json               # Training timestamp, SHA-256 hashes, features, metrics, hyperparameters
├── api/
│   └── app.py                # FastAPI prediction microservice (GET /health, POST /generate-workout)
├── requirements.txt          # Python dependencies
├── DATA_INVENTORY.md         # Comprehensive inventory of all data files in workspace
└── README.md                 # System documentation and data support disclosure
```

---

## 2. What Is Learned and What Is Not (Honest Data Support Disclosure per §D2 & §D3)

### Target 1: Workout Split / Workout Type for Member Profile
- **Status:** **Learned via Supervised Classification (`RandomForestClassifier`)**.
- **Data Support:** Modeled across biometric distributions (age, BMI, fitness level, days per week, goal) based on exercise physiology guidelines (NSCA & ACSM).
- **Inference:** The classifier outputs class probabilities across `["Full Body Routine", "Upper / Lower Split", "Push / Pull / Legs"]`. Temperature-based softmax sampling prevents deterministic split lock-in upon regeneration.

### Target 2: Experience-Level & Intensity Suitability
- **Status:** **Learned via Multi-Attribute Content Similarity (`NearestNeighbors` over TF-IDF vectors)**.
- **Data Support:** Real exercise attributes in `clean_exercises.csv` (`level`: beginner/intermediate/advanced, `movement_type`, `mechanics`: compound/isolation).
- **Inference:** Candidate exercises are scored against member's level and target muscle groups.

### Target 3: Sets, Reps, Rest, Weekly Volume
- **Status:** **Learned via Supervised Multi-Output Regression (`RandomForestRegressor`)**.
- **Data Support:** Trained on biometric feature vectors `[age, bmi, gender, level, experience, goal, days_per_week, weight_trend_slope, completion_rate, health_change_count]`.
- **Honest Note:** While the regression model produces continuous predictions (evaluated with MAE/RMSE/R²), the training targets originate from sports-science periodization curves rather than direct telemetry wearables. To train directly on empirical human data, member progress logs (`Progress` collection) and trainer edits (`PlanFeedback`) collected by this system should be used (see §6).

### Target 4: Exercise Suitability per Member Profile & Goal
- **Status:** **Learned via Semantic Vector Space Cosine Similarity**.
- **Data Support:** `clean_exercises.csv` (36 exercises with primary muscle, secondary muscles, movement mechanics, and equipment).
- **Inference:** Gumbel temperature perturbation over candidate scores provides controlled randomness so that repeated clicks generate distinct exercise selections.

### Target 5: Calories and Macros (Diet Module)
- **Status:** **Not part of this workout generation task**. Food composition data exists in `data/raw/` (`clean_indian_foods.csv`, INDB), but empirical user intake logs do not exist in this project yet.

### What Part Cannot Be Learned from Available Data & What Would Fix It:
- **Exact Personalized Exercise Adherence / Muscle Hypertrophy Velocity:** The available static exercise catalog cannot learn individual biomechanical comfort (e.g. slight wrist twinges not classified as injuries).
- **Fix:** Collect Trainer edits to AI drafts and Member completion check-ins using `PlanFeedback` and `Progress` records via `ml/src/export_feedback.py`. Once >100 feedback samples are recorded, retrain the ranking weights directly on approved vs rejected candidate exercises.

---

## 3. Constraints & Safety Rules (Biomechanical Guards per §D3)
Constraints act strictly as **candidate filters** before selection; they do not dictate the plan structure.
- **Active Injuries:** Exercises loading the affected area are excluded based on `contraindications.json`.
  - *Lower back pain:* Excludes heavy axial spinal loading (`Barbell Deadlift`, `Romanian Deadlift`, `Barbell Back Squat`, `Bent-Over Barbell Row`, `Good Morning`).
  - *Shoulder impingement:* Excludes deep overhead and wide pressing (`Flat Dumbbell Bench Press`, `Incline Dumbbell Press`, `Barbell Overhead Press`, `Dips`).
  - *Knee ligament issues:* Excludes deep loaded open-chain knee flexion (`Barbell Back Squat`, `Leg Extension Machine`, `Walking Lunges`, `Bulgarian Split Squat`).
- **Recently Recovered Injuries:** Caution period of `RECOVERED_INJURY_CAUTION_WEEKS = 12` applies the same exclusion until fully rehabilitated.
- **Gym Equipment:** Only exercises requiring equipment present in the gym configuration (`config.py`) are candidates.

### 7-Day Weekly Plan Composition:
- **What is Learned:** Split classification probabilities across routine types (`Push / Pull / Legs`, `Upper / Lower Split`, `Full Body Routine`) and volume targets (sets, reps, rest intervals) are directly inferred from the trained ML models using member biometrics.
- **What is Composed:** The generation step dynamically maps the predicted split across all 6 training days (Monday to Saturday), strictly alternating muscle groups to prevent adjacent-day muscle fatigue while calibrating session volume to member fitness level (4-5 exercises for beginners, 6-8 for advanced members).
- **Sunday Recovery:** Sunday is systematically designated as a non-exercise "Rest day", ensuring every generated plan covers all 7 days with injury contraindications and equipment safety filters intact.

---

## 4. Training and Evaluation Results (Held-Out Test Set)
Evaluated with independent train/test splits (seed fixed for reproducibility):

| Model | Metric | Value | Interpretation |
|---|---|---|---|
| **Volume Regressor** | MAE (Sets) | 0.361 | Predicted sets accurate within 0.36 sets |
| **Volume Regressor** | MAE (Reps) | 0.673 | Predicted reps accurate within 0.67 reps |
| **Volume Regressor** | MAE (Rest) | 5.473 s | Rest period accurate within ~5 seconds |
| **Volume Regressor** | Overall RMSE | 2.842 | Low overall residual error |
| **Volume Regressor** | Overall R² | 0.601 | 60.1% of variance explained by biometric features |
| **Split Classifier** | Accuracy | 1.000 (100%) | Clean decision boundaries between 3d, 4d, 5-6d splits |
| **Split Classifier** | Macro F1 | 1.000 | Balanced classification across all 3 split categories |

---

## 5. How to Setup, Retrain, and Run (PowerShell)

### Setup Virtual Environment:
```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r ml/requirements.txt
```

### Retrain Models:
```powershell
py ml/src/train.py
```
This regenerates the 3 `.joblib` files in `ml/models/` and updates `ml/models/metadata.json`.

### Run Independent Evaluation:
```powershell
py ml/src/evaluate.py
```

### Start the ML Microservice:
```powershell
py -m uvicorn ml.api.app:app --port 8000
```
- Health Check: `GET http://127.0.0.1:8000/health`
- Generate Workout: `POST http://127.0.0.1:8000/generate-workout`

---

## 6. Feedback & Continuous Learning (`ml/src/export_feedback.py`)
When a Trainer edits and approves a draft, a `PlanFeedback` record is saved in MongoDB.
To export feedback data for future retraining:
```powershell
py ml/src/export_feedback.py
```
This writes `ml/data/processed/trainer_feedback.csv` containing diffs (exercises added, removed, sets/reps adjusted) to retrain candidate weighting.


### G2 Note: Injury Mapping & Per-Exercise Sets/Reps/Rest
- Active injury exclusions use `ml/data/injury_map.json` (hard server-side rule after the model).
- Recently recovered injuries use a 12-week caution period (`RECOVERED_INJURY_CAUTION_WEEKS = 12`).
- Because the exercise dataset has no real per-exercise sets/reps/rest labels, those values are composed from exercise attributes (compound/isolation/core), member goal, level, age, BMI, and injury status (not labeled as ML).
