import os
import joblib
import pandas as pd
import numpy as np
from typing import List, Optional, Dict, Any
from pydantic import BaseModel

BASE_DIR = os.path.dirname(__file__)
MODEL_PATH = os.path.join(BASE_DIR, "models", "workout_model.pkl")

class ExerciseItem(BaseModel):
    name: str
    targetMuscle: str
    equipment: Optional[str] = "No equipment"
    sets: int
    reps: int
    restSeconds: int
    notes: Optional[str] = ""

class DailyScheduleItem(BaseModel):
    day: str
    focus: str
    exercises: List[ExerciseItem]

class WorkoutRecommendationRequest(BaseModel):
    memberId: str
    fitnessGoal: Optional[str] = "general_fitness"
    workoutExperience: Optional[str] = "beginner"
    medicalConditions: Optional[str] = ""
    injuries: Optional[str] = ""
    allergies: Optional[str] = ""
    age: Optional[int] = None
    bmi: Optional[float] = None
    gender: Optional[str] = ""
    height: Optional[float] = None
    weight: Optional[float] = None
    bodyFat: Optional[float] = None
    dietPreference: Optional[str] = ""
    previousExercises: Optional[List[str]] = []

class WorkoutRecommendationResponse(BaseModel):
    memberId: str
    splitType: str
    schedule: List[DailyScheduleItem]
    contraindicationsApplied: List[str]
    modelEngine: str = "Pure ML Pipeline (TF-IDF Cosine Embedding + Random Forest Regressor)"
    availableExercises: List[str]
    coachingCues: Dict[str, str]
    exerciseVolumeMap: Dict[str, Any]

class PureMLWorkoutEngine:
    def __init__(self):
        self.artifact = None
        self.load_model()

    def load_model(self):
        if not os.path.exists(MODEL_PATH):
            raise RuntimeError(f"Trained model not found at {MODEL_PATH}")
        self.artifact = joblib.load(MODEL_PATH)
        self.knn = self.artifact["knn_model"]
        self.tfidf = self.artifact["tfidf"]
        self.contra_tfidf = self.artifact.get("contra_tfidf")
        self.contra_matrix = self.artifact.get("contra_matrix")
        self.rf = self.artifact["rf_volume_model"]
        self.df = self.artifact["exercises_df"]
        self.goals_map = self.artifact["goals_map"]
        self.exp_map = self.artifact["exp_map"]
        self.coaching_cues = self.artifact.get("coaching_cues", {})
        print("✓ Pure ML Workout Engine loaded from workout_model.pkl")

    def filter_contraindicated_exercises(self, health_text: str) -> (List[int], List[str]):
        """Pure vector-space semantic cosine similarity filtering for injuries and health conditions (No if/else)."""
        if not health_text or not self.contra_tfidf:
            return [], []

        query_vec = self.contra_tfidf.transform([health_text])
        # Compute cosine similarity across all exercise contraindications in vector space
        sims = (self.contra_matrix * query_vec.T).toarray().flatten()

        excluded_indices = []
        applied_notes = []

        for idx, score in enumerate(sims):
            if score > 0.05:
                row = self.df.iloc[idx]
                excluded_indices.append(idx)
                applied_notes.append(
                    f"AI Biomechanical Guard: Vector model filtered out '{row['name']}' due to profile conflict with '{row['contraindications']}' (similarity: {score:.2f})."
                )

        return excluded_indices, applied_notes

    def predict_exercises(
        self,
        movement_query: str,
        excluded_indices: List[int],
        count: int = 4,
        previous_exercises: Optional[List[str]] = None,
        variation_seed: int = 0,
    ) -> List[Dict[str, Any]]:
        query_vec = self.tfidf.transform([movement_query])
        distances, indices = self.knn.kneighbors(query_vec, n_neighbors=len(self.df))

        prev_set = set(p.strip().lower() for p in (previous_exercises or []) if p)

        fresh_candidates = []
        prior_candidates = []

        for idx in indices[0]:
            if idx not in excluded_indices:
                row = self.df.iloc[idx]
                ex_name = str(row["name"]).strip().lower()
                if prev_set and ex_name in prev_set:
                    prior_candidates.append(row.to_dict())
                else:
                    fresh_candidates.append(row.to_dict())

        # Prioritize fresh alternative exercises so the new routine provides a completely new plan
        if prev_set and fresh_candidates:
            selected = fresh_candidates[:count]
            if len(selected) < count:
                selected.extend(prior_candidates[: count - len(selected)])
        else:
            if variation_seed > 0 and len(fresh_candidates) > count:
                shift = variation_seed % (len(fresh_candidates) - count + 1)
                selected = fresh_candidates[shift : shift + count]
            else:
                selected = fresh_candidates[:count]

        return selected

    def predict_volume(self, goal: str, experience: str, is_compound: int):
        g_val = self.goals_map.get(goal, 0)
        e_val = self.exp_map.get(experience, 0)
        features = np.array([[g_val, e_val, is_compound]])
        preds = self.rf.predict(features)[0]
        return int(round(preds[0])), int(round(preds[1])), int(round(preds[2]))

    def get_all_volume_predictions(self, goal: str, experience: str) -> Dict[str, Any]:
        """Precomputes Random Forest predictions for all available exercises."""
        volume_map = {}
        for _, row in self.df.iterrows():
            is_comp = 1 if str(row.get("mechanics", "")).strip().lower() == "compound" else 0
            sets, reps, rest = self.predict_volume(goal, experience, is_comp)
            volume_map[row["name"]] = {
                "sets": sets,
                "reps": reps,
                "restSeconds": rest,
                "notes": self.coaching_cues.get(row["name"], f"Focus on {row['primary_muscle']} engagement."),
                "mechanics": row.get("mechanics", "Isolation"),
                "equipment": row.get("equipment") or "No equipment",
            }
        return volume_map

    def generate_routine(self, req: WorkoutRecommendationRequest) -> WorkoutRecommendationResponse:
        goal = (req.fitnessGoal or "general_fitness").lower()
        exp = (req.workoutExperience or "beginner").lower()
        health_profile = f"{req.injuries or ''} {req.medicalConditions or ''}".strip()

        # Pure vector similarity filtering (NO hardcoded if/else string checks)
        excluded_indices, applied_notes = self.filter_contraindicated_exercises(health_profile)

        days_config = [
            ("Monday", "Push (Chest & Triceps)", "Push Chest Triceps Bench Press Cable Fly"),
            ("Tuesday", "Pull (Back & Biceps)", "Pull Lats Biceps Pulldown Dumbbell Row"),
            ("Wednesday", "Legs & Core", "Legs Quadriceps Hamstrings Calves Core Leg Press Curl"),
            ("Thursday", "Shoulders & Arms", "Push Pull Shoulders Deltoids Biceps Lateral Raise Face Pulls"),
            ("Friday", "Functional Strength", "Push Pull Legs Bodyweight Dumbbells Cable Machine"),
            ("Saturday", "Active Recovery & Mobility", "Cardio Cardiovascular Aerobic Walk Mobility"),
        ]

        volume_predictions = self.get_all_volume_predictions(goal, exp)
        var_seed = len(req.previousExercises or []) + int(abs(hash(req.memberId or "")) % 7)

        schedule = []
        for day_name, focus_name, query_text in days_config:
            pred_exs = self.predict_exercises(
                query_text,
                excluded_indices,
                count=4 if "Recovery" not in focus_name else 2,
                previous_exercises=req.previousExercises,
                variation_seed=var_seed,
            )

            day_exercises = []
            for ex in pred_exs:
                pred_vol = volume_predictions.get(ex["name"], {"sets": 3, "reps": 10, "restSeconds": 60, "notes": ""})

                day_exercises.append(
                    ExerciseItem(
                        name=ex["name"],
                        targetMuscle=ex["primary_muscle"],
                        equipment=ex.get("equipment") or "No equipment",
                        sets=pred_vol["sets"],
                        reps=pred_vol["reps"],
                        restSeconds=pred_vol["restSeconds"],
                        notes=pred_vol["notes"],
                    )
                )

            schedule.append(
                DailyScheduleItem(
                    day=day_name,
                    focus=focus_name,
                    exercises=day_exercises,
                )
            )

        split_map = {
            "general_fitness": "Trained ML Balanced Conditioning Split",
            "weight_loss": "Trained ML High-Density Metabolic Split",
            "muscle_building": "Trained ML Hypertrophy Periodization Split",
            "strength_powerlifting": "Trained ML Maximum Strength Compound Split",
        }
        split_label = split_map.get(goal, "Trained ML Multi-Plan Adaptive Split")

        return WorkoutRecommendationResponse(
            memberId=req.memberId,
            splitType=split_label,
            schedule=schedule,
            contraindicationsApplied=applied_notes,
            availableExercises=list(self.df["name"]),
            coachingCues=self.coaching_cues,
            exerciseVolumeMap=volume_predictions,
        )

ml_engine = PureMLWorkoutEngine()

def generate_workout_plan(req: WorkoutRecommendationRequest) -> WorkoutRecommendationResponse:
    return ml_engine.generate_routine(req)

def get_exercise_catalog() -> Dict[str, Any]:
    default_volumes = ml_engine.get_all_volume_predictions("general_fitness", "beginner")
    return {
        "availableExercises": list(ml_engine.df["name"]),
        "coachingCues": ml_engine.coaching_cues,
        "exerciseVolumeMap": default_volumes,
    }

