import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from typing import Dict, Any

LEVEL_MAP = {
    "beginner": 1,
    "intermediate": 2,
    "advanced": 3,
}

EXPERIENCE_MAP = {
    "none": 0,
    "less_than_1_year": 1,
    "1_to_3_years": 2,
    "more_than_3_years": 3,
}

GOAL_MAP = {
    "weight_loss": 0,
    "muscle_building": 1,
    "general_fitness": 2,
    "weight_gain": 3,
    "other": 4,
}

def create_exercise_corpus(df: pd.DataFrame) -> list:
    """Combines exercise attributes into a descriptive semantic document for TF-IDF vectorization."""
    corpus = []
    for _, row in df.iterrows():
        doc = f"{row['name']} {row['primary_muscle']} {row.get('secondary_muscles', '')} {row['movement_type']} {row['level']} {row['mechanics']} {row['equipment']}"
        corpus.append(doc)
    return corpus

def build_exercise_vectorizer(df: pd.DataFrame) -> TfidfVectorizer:
    corpus = create_exercise_corpus(df)
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1)
    vectorizer.fit(corpus)
    return vectorizer

def extract_member_features(snapshot: Dict[str, Any]) -> np.ndarray:
    """Extracts numeric feature vector from member health record & history snapshot."""
    age = float(snapshot.get("age", 28))
    height = float(snapshot.get("height", 175))
    weight = float(snapshot.get("weight", 70))
    bmi = float(snapshot.get("bmi", weight / ((height / 100) ** 2) if height > 0 else 22.8))
    
    gender_str = str(snapshot.get("gender", "male")).lower()
    gender_enc = 1.0 if gender_str == "male" else (2.0 if gender_str == "female" else 0.0)
    
    level_str = str(snapshot.get("fitnessLevel", "beginner")).lower()
    level_enc = float(LEVEL_MAP.get(level_str, 1))
    
    exp_str = str(snapshot.get("workoutExperience", "none")).lower()
    exp_enc = float(EXPERIENCE_MAP.get(exp_str, 0))
    
    goal_str = str(snapshot.get("fitnessGoal", "general_fitness")).lower().replace(" ", "_")
    goal_enc = float(GOAL_MAP.get(goal_str, 2))
    
    days_per_week = float(snapshot.get("daysPerWeek", 4))
    
    # Weight trend (slope kg/month) across health record versions
    weight_trend = float(snapshot.get("weightTrendSlope", 0.0))
    
    # Earlier plan completion rate (from B5 progress records, range 0.0 to 1.0)
    completion_rate = float(snapshot.get("completionRate", 0.85))
    
    # Health change count
    health_changes = float(snapshot.get("healthChangeCount", 1))

    return np.array([
        age, bmi, gender_enc, level_enc, exp_enc, goal_enc,
        days_per_week, weight_trend, completion_rate, health_changes
    ], dtype=np.float32)

