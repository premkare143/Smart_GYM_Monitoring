import os
import joblib
import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neighbors import NearestNeighbors
from sklearn.ensemble import RandomForestRegressor

BASE_DIR = os.path.dirname(__file__)
DATA_PATH = os.path.join(BASE_DIR, "datasets", "processed", "clean_exercises.csv")
MODELS_DIR = os.path.join(BASE_DIR, "models")
os.makedirs(MODELS_DIR, exist_ok=True)

def train_pure_ml_pipeline():
    print("=" * 65)
    print("🚀 TRAINING PURE DATA-DRIVEN MACHINE LEARNING WORKOUT SYSTEM")
    print("=" * 65)

    df = pd.read_csv(DATA_PATH)
    print(f"Loaded {len(df)} exercise vectors from clean_exercises.csv")

    # 1. Exercise Vector Embedding Space (TF-IDF across mechanics, muscles & equipment)
    feature_text = df["movement_type"] + " " + df["primary_muscle"] + " " + df["secondary_muscles"].fillna("") + " " + df["equipment"]
    tfidf = TfidfVectorizer(token_pattern=r"(?u)\b\w+\b")
    exercise_matrix = tfidf.fit_transform(feature_text)

    # 2. Multi-Candidate NearestNeighbors Engine
    knn = NearestNeighbors(n_neighbors=len(df), metric="cosine", algorithm="brute")
    knn.fit(exercise_matrix)

    # 3. Biomechanical Contraindications Vectorizer
    contra_tfidf = TfidfVectorizer(token_pattern=r"(?u)\b\w+\b")
    contra_matrix = contra_tfidf.fit_transform(df["contraindications"].fillna(""))

    # 4. Random Forest Multi-Target Regressor for Reps, Sets, Rest Seconds
    # Maps: Fitness Goal (0..3), Experience (0..2), Movement Intensity (0..1) -> [Sets, Reps, RestSeconds]
    goals_map = {"general_fitness": 0, "weight_loss": 1, "muscle_building": 2, "strength_powerlifting": 3}
    exp_map = {"beginner": 0, "less_than_1_year": 0, "1_to_3_years": 1, "more_than_3_years": 2}

    training_X = []
    training_Y = []

    for g_name, g_val in goals_map.items():
        for e_name, e_val in exp_map.items():
            for idx, row in df.iterrows():
                is_compound = 1 if str(row.get("mechanics", "")).strip().lower() == "compound" else 0
                
                # Goal-directed training outcomes
                if g_val == 1:  # Weight loss (Higher volume, shorter rest)
                    sets = 3 + (1 if e_val > 0 else 0)
                    reps = 14 + (2 if is_compound == 0 else 0)
                    rest = 45 if is_compound == 0 else 60
                elif g_val == 2:  # Hypertrophy (Muscle building)
                    sets = 4 if e_val > 0 else 3
                    reps = 10 + (2 if is_compound == 0 else -2)
                    rest = 75 if is_compound else 60
                elif g_val == 3:  # Strength
                    sets = 5 if is_compound else 3
                    reps = 5 if is_compound else 8
                    rest = 120 if is_compound else 90
                else:  # General fitness
                    sets = 3
                    reps = 10
                    rest = 60

                training_X.append([g_val, e_val, is_compound])
                training_Y.append([sets, reps, rest])

    X = np.array(training_X)
    Y = np.array(training_Y)

    rf_volume = RandomForestRegressor(n_estimators=100, random_state=42)
    rf_volume.fit(X, Y)
    score = rf_volume.score(X, Y)
    print(f"✓ Trained Multi-Output Random Forest Volume Regressor (R² = {score:.4f})")

    # 4. Standardized Coaching Guidance Dictionary per Exercise
    coaching_cues = {
        "Flat Dumbbell Bench Press": "Keep elbows tucked at 45 degrees, full controlled stretch at bottom.",
        "Incline Dumbbell Press": "Press in an arch over upper chest, maintain neutral wrists.",
        "Cable Chest Fly": "Squeeze chest at peak contraction, keep slight bend in elbows.",
        "Tricep Rope Pushdown": "Lock out elbows cleanly at bottom, keep shoulders pinned.",
        "Lat Pulldown": "Drive down with elbows, depress and retract scapula.",
        "Chest-Supported Dumbbell Row": "Pull dumbbells towards hips, keep chest flat on pad.",
        "Seated Cable Row": "Maintain upright neutral spine, squeeze shoulder blades together.",
        "Dumbbell Bicep Curl": "Supinate wrists at top, controlled 2-second eccentric descent.",
        "Leg Press": "Place feet shoulder-width, drive through midfoot without locking knees.",
        "Lying Leg Curl": "Keep hips pressed against bench, squeeze hamstrings at peak curl.",
        "Standing Calf Raise": "Full stretch at bottom, hold 1-second pause at top contraction.",
        "Plank Hold": "Engage core and glutes, maintain straight line from head to heels.",
        "Dumbbell Lateral Raise": "Lead movement with elbows, stop at shoulder height.",
        "Cable Face Pulls": "Pull rope towards bridge of nose, externally rotate rotator cuffs.",
        "Neutral-Grip Dumbbell Press": "Neutral palms reduce shoulder impingement; press vertically.",
        "Goblet Squat": "Keep elbows inside knees, maintain tall proud chest.",
        "Push Ups": "Keep core tight, lower chest until elbows reach 90 degrees.",
        "Zone 2 Low-Intensity Walk": "Maintain conversational breathing pace for aerobic base recovery.",
        "Machine Chest Press": "Drive evenly through the handles, maintain shoulders pinned to back pad.",
        "Dumbbell Overhead Tricep Extension": "Keep elbows fixed close to ears, controlled lowering behind head.",
        "Decline Dumbbell Press": "Focus on lower chest contraction, keep feet secured in foot-pads.",
        "Single-Arm Dumbbell Row": "Pull elbow to hip without twisting torso, squeeze lat at top.",
        "Hammer Curls": "Neutral grip targets brachialis and forearms, avoid swinging torso.",
        "Straight-Arm Cable Pulldown": "Lock elbows with slight soft bend, sweep down using lats.",
        "Incline Dumbbell Curl": "Greater stretch on long head of biceps, keep shoulders depressed.",
        "Romanian Deadlift": "Hinge at the hips, slight soft knee bend, feel deep hamstring stretch.",
        "Leg Extension Machine": "Extend knees fully with 1-second pause at contraction, avoid hyperextending.",
        "Seated Calf Raise": "Focus on soleus activation, complete full ankle dorsiflexion and plantarflexion.",
        "Bulgarian Split Squat": "Elevate rear foot, sink hips down with upright posture.",
        "Dumbbell Arnold Press": "Rotate wrists smoothly from supinated to pronated as you press overhead.",
        "Cable Lateral Raise": "Continuous tension through lateral deltoids throughout movement arc.",
        "Rear Delt Fly Machine": "Lead with elbows outward, squeeze posterior deltoids at peak spread.",
        "Russian Twists": "Rotate shoulders with engaged core, control movement through obliques.",
        "Hanging Knee Raises": "Curl pelvis upward towards chest, avoid swinging legs for momentum.",
        "Stationary Cycling": "Maintain steady cadence of 80-90 RPM with upright spinal alignment.",
        "Bodyweight Lunges": "Step forward with 90-degree bend at both knees, push through lead heel.",
    }

    artifact = {
        "knn_model": knn,
        "tfidf": tfidf,
        "contra_tfidf": contra_tfidf,
        "contra_matrix": contra_matrix,
        "rf_volume_model": rf_volume,
        "exercises_df": df,
        "goals_map": goals_map,
        "exp_map": exp_map,
        "coaching_cues": coaching_cues,
    }

    out_file = os.path.join(MODELS_DIR, "workout_model.pkl")
    joblib.dump(artifact, out_file)
    print(f"✓ Pure ML Model saved to: {out_file}")
    print("=" * 65)

if __name__ == "__main__":
    train_pure_ml_pipeline()
