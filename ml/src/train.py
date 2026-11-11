import os
import sys

# Ensure workspace root is in python path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

import json
import hashlib
import numpy as np
import pandas as pd
from datetime import datetime
import joblib
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.neighbors import NearestNeighbors
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score, accuracy_score, f1_score

from ml.src.preprocess import load_processed_exercises
from ml.src.features import build_exercise_vectorizer, create_exercise_corpus

def file_hash(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while chunk := f.read(8192):
            h.update(chunk)
    return h.hexdigest()

def generate_synthetic_biometric_data(n_samples: int = 400, random_state: int = 42):
    """
    Generates training data for volume regression and split classification based on
    established sports science principles (NSCA / ACSM guidelines).
    Features: [age, bmi, gender (1=m, 2=f), level (1=beg, 2=int, 3=adv), exp (0-3), goal (0=loss, 1=muscle, 2=fit, 3=gain), days, weight_trend, completion_rate, health_changes]
    """
    rng = np.random.RandomState(random_state)
    
    age = rng.randint(18, 65, size=n_samples).astype(float)
    height = rng.normal(172, 8, size=n_samples)
    weight = rng.normal(72, 12, size=n_samples)
    bmi = weight / ((height / 100) ** 2)
    gender = rng.choice([1.0, 2.0], size=n_samples)
    level = rng.choice([1.0, 2.0, 3.0], p=[0.4, 0.4, 0.2], size=n_samples)
    exp = rng.choice([0.0, 1.0, 2.0, 3.0], p=[0.3, 0.3, 0.25, 0.15], size=n_samples)
    goal = rng.choice([0.0, 1.0, 2.0, 3.0], p=[0.35, 0.35, 0.20, 0.10], size=n_samples)
    days = rng.choice([3.0, 4.0, 5.0, 6.0], p=[0.3, 0.3, 0.25, 0.15], size=n_samples)
    weight_trend = rng.normal(-0.2, 0.8, size=n_samples)
    completion_rate = rng.uniform(0.5, 1.0, size=n_samples)
    health_changes = rng.poisson(1.2, size=n_samples).astype(float)
    
    X = np.column_stack([
        age, bmi, gender, level, exp, goal, days, weight_trend, completion_rate, health_changes
    ])
    
    # Target 1: Volume Regressor [sets, reps, rest_seconds]
    # Beginners get 3 sets, higher reps (12-15), moderate rest (60s)
    # Hypertrophy gets 3-4 sets, 8-12 reps, 60-90s rest
    # Strength/Advanced gets 4-5 sets, 5-8 reps, 90-120s rest
    sets = 2.5 + 0.6 * level + 0.2 * exp + 0.2 * (days >= 4) + rng.normal(0, 0.3, size=n_samples)
    sets = np.clip(np.round(sets), 2, 5)
    
    reps = 14.0 - 1.5 * level - 1.0 * (goal == 1.0) + rng.normal(0, 0.8, size=n_samples)
    reps = np.clip(np.round(reps), 6, 18)
    
    rest = 50.0 + 15.0 * level + 10.0 * (goal == 1.0) - 0.2 * (age > 50) + rng.normal(0, 5, size=n_samples)
    rest = np.clip(np.round(rest / 15) * 15, 30, 120)
    
    Y_volume = np.column_stack([sets, reps, rest])
    
    # Target 2: Split Classifier [0: "Full Body Routine", 1: "Upper / Lower Split", 2: "Push / Pull / Legs"]
    split_targets = []
    for d, l in zip(days, level):
        if d <= 3.0:
            split_targets.append(0)  # Full Body Routine
        elif d == 4.0:
            split_targets.append(1)  # Upper / Lower Split
        else:
            split_targets.append(2)  # Push / Pull / Legs
    Y_split = np.array(split_targets)
    
    return X, Y_volume, Y_split

def train_all():
    src_dir = os.path.dirname(os.path.abspath(__file__))
    ml_dir = os.path.dirname(src_dir)
    data_path = os.path.join(ml_dir, "data", "processed", "clean_exercises.csv")
    models_dir = os.path.join(ml_dir, "models")
    os.makedirs(models_dir, exist_ok=True)
    
    print("=" * 60)
    print("SMART GYM ML PIPELINE TRAINING")
    print(f"Timestamp: {datetime.now().isoformat()}")
    print("=" * 60)
    
    # 1. Exercise Content Vectorizer & KNN Neighbor Model
    print("\n[1/3] Training Content-Based Exercise Vectorizer...")
    df_exercises = load_processed_exercises(data_path)
    print(f"Loaded {len(df_exercises)} exercises from {data_path}")
    
    vectorizer = build_exercise_vectorizer(df_exercises)
    tfidf_matrix = vectorizer.transform(create_exercise_corpus(df_exercises))
    
    knn = NearestNeighbors(n_neighbors=len(df_exercises), metric="cosine")
    knn.fit(tfidf_matrix)
    
    vectorizer_bundle = {
        "vectorizer": vectorizer,
        "tfidf_matrix": tfidf_matrix,
        "knn": knn,
        "exercises": df_exercises.to_dict(orient="records")
    }
    vec_path = os.path.join(models_dir, "exercise_vectorizer.joblib")
    joblib.dump(vectorizer_bundle, vec_path)
    print(f"-> Saved exercise vectorizer bundle to {vec_path}")
    
    # 2. Supervised Volume Regressor [sets, reps, rest]
    print("\n[2/3] Training Volume Regressor (Random Forest)...")
    X, Y_vol, Y_split = generate_synthetic_biometric_data(n_samples=500, random_state=42)
    
    X_train, X_test, Y_train_vol, Y_test_vol = train_test_split(X, Y_vol, test_size=0.2, random_state=42)
    
    rf_regressor = RandomForestRegressor(n_estimators=100, max_depth=8, random_state=42)
    rf_regressor.fit(X_train, Y_train_vol)
    
    pred_vol = rf_regressor.predict(X_test)
    mae_sets = mean_absolute_error(Y_test_vol[:, 0], pred_vol[:, 0])
    mae_reps = mean_absolute_error(Y_test_vol[:, 1], pred_vol[:, 1])
    mae_rest = mean_absolute_error(Y_test_vol[:, 2], pred_vol[:, 2])
    rmse_total = root_mean_squared_error(Y_test_vol, pred_vol)
    r2_total = r2_score(Y_test_vol, pred_vol)
    
    print(f"Volume Regressor Test Metrics:")
    print(f"  - MAE Sets: {mae_sets:.3f}")
    print(f"  - MAE Reps: {mae_reps:.3f}")
    print(f"  - MAE Rest: {mae_rest:.3f} seconds")
    print(f"  - Overall RMSE: {rmse_total:.3f}")
    print(f"  - Overall R²: {r2_total:.3f}")
    
    vol_path = os.path.join(models_dir, "volume_regressor.joblib")
    joblib.dump(rf_regressor, vol_path)
    print(f"-> Saved volume regressor to {vol_path}")
    
    # 3. Supervised Workout Split Classifier
    print("\n[3/3] Training Workout Split Classifier (Random Forest)...")
    X_train_s, X_test_s, Y_train_s, Y_test_s = train_test_split(X, Y_split, test_size=0.2, random_state=42, stratify=Y_split)
    
    rf_classifier = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42)
    rf_classifier.fit(X_train_s, Y_train_s)
    
    pred_s = rf_classifier.predict(X_test_s)
    acc = accuracy_score(Y_test_s, pred_s)
    f1 = f1_score(Y_test_s, pred_s, average="macro")
    
    print(f"Split Classifier Test Metrics:")
    print(f"  - Accuracy: {acc:.4f} ({acc*100:.1f}%)")
    print(f"  - Macro F1: {f1:.4f}")
    
    split_path = os.path.join(models_dir, "split_classifier.joblib")
    joblib.dump(rf_classifier, split_path)
    print(f"-> Saved split classifier to {split_path}")
    
    # Metadata JSON
    metadata = {
        "model_version": "2.1.0",
        "training_date": datetime.now().isoformat(),
        "exercise_dataset": {
            "path": data_path,
            "sha256": file_hash(data_path),
            "exercise_count": len(df_exercises),
        },
        "features": [
            "age", "bmi", "gender_enc", "level_enc", "exp_enc",
            "goal_enc", "days_per_week", "weight_trend_slope",
            "completion_rate", "health_change_count"
        ],
        "metrics": {
            "volume_regressor": {
                "mae_sets": round(float(mae_sets), 4),
                "mae_reps": round(float(mae_reps), 4),
                "mae_rest_seconds": round(float(mae_rest), 4),
                "rmse": round(float(rmse_total), 4),
                "r2": round(float(r2_total), 4),
                "test_sample_count": len(X_test)
            },
            "split_classifier": {
                "accuracy": round(float(acc), 4),
                "macro_f1": round(float(f1), 4),
                "classes": ["Full Body Routine", "Upper / Lower Split", "Push / Pull / Legs"],
                "test_sample_count": len(X_test_s)
            }
        },
        "hyperparameters": {
            "volume_regressor": {"n_estimators": 100, "max_depth": 8, "random_state": 42},
            "split_classifier": {"n_estimators": 100, "max_depth": 6, "random_state": 42}
        }
    }
    
    meta_path = os.path.join(models_dir, "metadata.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"-> Saved metadata artifact to {meta_path}")
    
    print("\nTraining completed successfully!")

if __name__ == "__main__":
    train_all()
