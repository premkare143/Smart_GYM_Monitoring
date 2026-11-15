import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

import json
import uuid
import random
import joblib
import numpy as np
from datetime import datetime
from typing import Dict, Any, List, Set, Tuple

from ml.src.config import (
    DEFAULT_GYM_EQUIPMENT,
    RECOVERED_INJURY_CAUTION_WEEKS,
    MAX_SIMILARITY_THRESHOLD,
    MAX_GENERATION_ATTEMPTS
)
from ml.src.features import extract_member_features

class PlanGenerator:
    def __init__(self):
        ml_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        models_dir = os.path.join(ml_dir, "models")
        src_dir = os.path.join(ml_dir, "src")
        
        # Load artifacts
        vec_bundle = joblib.load(os.path.join(models_dir, "exercise_vectorizer.joblib"))
        self.vectorizer = vec_bundle["vectorizer"]
        self.tfidf_matrix = vec_bundle["tfidf_matrix"]
        self.knn = vec_bundle["knn"]
        self.exercises = vec_bundle["exercises"]
        
        self.volume_model = joblib.load(os.path.join(models_dir, "volume_regressor.joblib"))
        self.split_model = joblib.load(os.path.join(models_dir, "split_classifier.joblib"))
        
        with open(os.path.join(models_dir, "metadata.json"), "r", encoding="utf-8") as f:
            self.metadata = json.load(f)
            
        with open(os.path.join(src_dir, "contraindications.json"), "r", encoding="utf-8") as f:
            self.contraindications_map = json.load(f)

    def _filter_candidates(
        self,
        active_injuries: List[str],
        recovered_injuries: List[Dict[str, Any]],
        gym_equipment: List[str]
    ) -> Tuple[List[Dict[str, Any]], List[str]]:
        """Filters exercises strictly by safety contraindications and available gym equipment."""
        prohibited_names = set()
        applied_rules = []
        
        # 1. Active injuries
        for inj in active_injuries:
            area = inj.lower().strip()
            for key, data in self.contraindications_map.items():
                if key in area or any(kw in area for kw in data["keywords"]):
                    for p in data["prohibited_movements"]:
                        prohibited_names.add(p.lower())
                    applied_rules.append(f"Active injury ({key}): {data['rationale']}")
                    
        # 2. Caution window for recently recovered injuries (< 12 weeks)
        now = datetime.now()
        for rec in recovered_injuries:
            rec_date_str = rec.get("recoveredOn")
            if rec_date_str:
                try:
                    rec_date = datetime.fromisoformat(str(rec_date_str).replace("Z", "+00:00"))
                    weeks_passed = (now - rec_date.replace(tzinfo=None)).days / 7.0
                    if weeks_passed < RECOVERED_INJURY_CAUTION_WEEKS:
                        area = rec.get("area", "").lower()
                        for key, data in self.contraindications_map.items():
                            if key in area or any(kw in area for kw in data["keywords"]):
                                for p in data["prohibited_movements"]:
                                    prohibited_names.add(p.lower())
                                applied_rules.append(f"Caution window: recovered {key} ({weeks_passed:.1f} wks ago): {data['rationale']}")
                except Exception:
                    pass
                    
        # 3. Filter candidate exercises
        valid_candidates = []
        gym_eq_set = set(gym_equipment if gym_equipment else DEFAULT_GYM_EQUIPMENT)
        
        for ex in self.exercises:
            name_low = ex["name"].lower()
            if name_low in prohibited_names:
                continue
            # Equipment check
            eq_list = ex.get("equipment_list", ["No equipment"])
            if not any(eq in gym_eq_set for eq in eq_list):
                continue
            valid_candidates.append(ex)
            
        return valid_candidates, list(set(applied_rules))

    def _predict_split_and_volume(self, member_snapshot: Dict[str, Any], temperature: float = 0.8) -> Tuple[str, int, int, int]:
        features = extract_member_features(member_snapshot).reshape(1, -1)
        
        # Predict split
        split_classes = ["Full Body Routine", "Upper / Lower Split", "Push / Pull / Legs"]
        split_probs = self.split_model.predict_proba(features)[0]
        # Temperature sampling over split probabilities
        scaled_logits = np.log(np.clip(split_probs, 1e-6, 1.0)) / max(temperature, 0.1)
        exp_logits = np.exp(scaled_logits - np.max(scaled_logits))
        sampled_probs = exp_logits / np.sum(exp_logits)
        split_idx = np.random.choice(len(split_classes), p=sampled_probs)
        chosen_split = split_classes[split_idx]
        
        # Predict volume [sets, reps, rest]
        vol_preds = self.volume_model.predict(features)[0]
        sets = int(np.clip(np.round(vol_preds[0]), 2, 5))
        reps = int(np.clip(np.round(vol_preds[1]), 6, 18))
        rest = int(np.clip(np.round(vol_preds[2] / 15) * 15, 30, 120))
        
        return chosen_split, sets, reps, rest

    def _generate_candidate_plan(
        self,
        candidate_exercises: List[Dict[str, Any]],
        split_type: str,
        sets: int,
        reps: int,
        rest: int,
        fitness_level: str = "beginner",
        temperature: float = 1.0,
        seed: int = None,
        avoid_exercises: Set[str] = None,
        attempt: int = 1
    ) -> List[Dict[str, Any]]:
        rng = np.random.RandomState(seed if seed is not None else random.randint(1, 1000000))
        
        # All 6 training days Monday through Saturday
        workout_days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        
        # Determine exercise count per day based on fitness level (§4-5 for beginner, 6-8 for advanced)
        lvl = (fitness_level or "beginner").lower()
        if "adv" in lvl:
            day_target_count = 6
        elif "inter" in lvl:
            day_target_count = 5
        else:
            day_target_count = 4
        
        # 6-day training splits ensuring no consecutive day trains the same hard muscle group
        if split_type == "Full Body Routine":
            day_foci = [
                ("Chest, Deltoids & Triceps Focus", ["Chest", "Shoulders", "Arms"]),
                ("Back, Lats & Biceps Focus", ["Back", "Arms"]),
                ("Lower Body (Quads & Calves) & Core", ["Legs", "Core"]),
                ("Deltoids, Upper Back & Posture Focus", ["Shoulders", "Back", "Arms"]),
                ("Lower Body (Hamstrings & Glutes) & Posterior Chain", ["Legs", "Core"]),
                ("Functional Mobility, Arms & Core Conditioning", ["Arms", "Core", "Cardiovascular"]),
            ]
        elif split_type == "Upper / Lower Split":
            day_foci = [
                ("Upper Body Focus A (Chest & Back Emphasis)", ["Chest", "Back", "Arms"]),
                ("Lower Body Focus A (Quads & Core Emphasis)", ["Legs", "Core"]),
                ("Upper Body Focus B (Shoulders & Arms Emphasis)", ["Shoulders", "Back", "Arms"]),
                ("Lower Body Focus B (Posterior Chain & Calves)", ["Legs", "Core"]),
                ("Upper Body Focus C (Chest & Upper Back Power)", ["Chest", "Shoulders", "Arms"]),
                ("Lower Body Focus C (Full Lower & Core Stability)", ["Legs", "Core"]),
            ]
        else:  # Push / Pull / Legs
            day_foci = [
                ("Push A (Chest, Shoulders & Triceps)", ["Chest", "Shoulders", "Arms"]),
                ("Pull A (Back, Biceps & Lats)", ["Back", "Arms"]),
                ("Legs & Core A (Quads & Core)", ["Legs", "Core"]),
                ("Push B (Shoulders, Chest & Triceps)", ["Shoulders", "Chest", "Arms"]),
                ("Pull B (Lats, Upper Back & Biceps)", ["Back", "Arms"]),
                ("Legs & Core B (Posterior Chain & Abs)", ["Legs", "Core"]),
            ]
            
        schedule = []
        for i, day in enumerate(workout_days):
            focus_tuple = day_foci[i % len(day_foci)]
            focus_title, target_muscles = focus_tuple
            
            day_exercises = []
            used_in_day = set()
            
            # Select target count of exercises across target muscles
            muscle_idx = 0
            attempts_count = 0
            max_attempts = day_target_count * 5
            
            while len(day_exercises) < day_target_count and attempts_count < max_attempts:
                attempts_count += 1
                m = target_muscles[muscle_idx % len(target_muscles)]
                muscle_idx += 1
                
                # Find matching candidates for this muscle group
                muscle_cands = [
                    e for e in candidate_exercises 
                    if (m.lower() in e["primary_muscle"].lower() or m.lower() in str(e.get("secondary_muscles", "")).lower())
                    and e["name"] not in used_in_day
                ]
                
                # If no candidates left for this muscle (e.g. injury contraindication or exhausted), fallback to safe alternatives
                if not muscle_cands:
                    alt_cands = [
                        e for e in candidate_exercises 
                        if any(safe_m in e["primary_muscle"].lower() for safe_m in ["core", "cardio", "abs", "waist"])
                        and e["name"] not in used_in_day
                    ]
                    if not alt_cands:
                        alt_cands = [e for e in candidate_exercises if e["name"] not in used_in_day]
                    muscle_cands = alt_cands
                    
                if not muscle_cands:
                    break
                    
                # Score candidates with compound mechanics preference + Gumbel noise - repeat penalty
                scored = []
                for ex in muscle_cands:
                    ex_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, ex["name"]))[:8]
                    base_score = 1.5 if ex.get("mechanics") == "Compound" else 1.0
                    noise = rng.gumbel(0, temperature)
                    penalty = (3.0 + 0.4 * attempt) if (avoid_exercises and (ex_id in avoid_exercises or ex["name"] in avoid_exercises)) else 0.0
                    scored.append((base_score + noise - penalty, ex))
                    
                scored.sort(key=lambda x: x[0], reverse=True)
                chosen_ex = scored[0][1]
                used_in_day.add(chosen_ex["name"])
                
                eq_list = chosen_ex.get("equipment_list")
                if not eq_list or len(eq_list) == 0:
                    eq_list = ["No equipment"]
                    
                day_exercises.append({
                    "exerciseId": str(uuid.uuid5(uuid.NAMESPACE_DNS, chosen_ex["name"]))[:8],
                    "name": chosen_ex["name"],
                    "muscleGroup": chosen_ex["primary_muscle"],
                    "equipment": eq_list,
                    "sets": sets,
                    "reps": reps,
                    "restSeconds": rest,
                    "restSec": rest,
                    "coachingNote": chosen_ex.get("coaching_cue", "Perform with controlled cadence and full range of motion."),
                    "notes": chosen_ex.get("coaching_cue", "")
                })
                    
            schedule.append({
                "day": day,
                "focus": focus_title,
                "exercises": day_exercises
            })
            
        # Sunday: Dedicated Rest Day
        schedule.append({
            "day": "Sunday",
            "focus": "Rest day",
            "exercises": [],
            "notes": "Rest and recovery"
        })
        
        return schedule

    @staticmethod
    def compute_fingerprint(schedule: List[Dict[str, Any]]) -> Tuple[List[str], Set[str]]:
        pairs = []
        exercise_ids = set()
        for day_idx, day_obj in enumerate(schedule):
            for ex in day_obj.get("exercises", []):
                eid = ex.get("exerciseId") or ex.get("name")
                pairs.append(f"{day_idx}|{eid}")
                exercise_ids.add(eid)
        return sorted(pairs), exercise_ids

    @staticmethod
    def jaccard_similarity(set_a: Set[str], set_b: Set[str]) -> float:
        if not set_a or not set_b:
            return 0.0
        intersection = len(set_a.intersection(set_b))
        union = len(set_a.union(set_b))
        return intersection / union if union > 0 else 0.0

    def generate(
        self,
        member_snapshot: Dict[str, Any],
        previous_plans: List[Dict[str, Any]] = None,
        gym_equipment: List[str] = None,
        seed: int = None
    ) -> Dict[str, Any]:
        """
        Generates a non-repeating, ML-driven workout plan.
        Adheres strictly to §B2: similarity threshold <= 0.60, max 20 attempts.
        """
        # Parse health constraints
        active_injuries = []
        raw_inj = member_snapshot.get("injuries", "")
        if isinstance(raw_inj, list):
            for item in raw_inj:
                if isinstance(item, dict) and item.get("status") == "active":
                    active_injuries.append(item.get("area", ""))
                elif isinstance(item, str):
                    active_injuries.append(item)
        elif isinstance(raw_inj, str) and raw_inj and raw_inj.lower() != "none":
            active_injuries = [s.strip() for s in raw_inj.split(",")]
            
        recovered_injuries = []
        if isinstance(raw_inj, list):
            for item in raw_inj:
                if isinstance(item, dict) and item.get("status") == "recovered":
                    recovered_injuries.append(item)
                    
        candidates, applied_guards = self._filter_candidates(
            active_injuries, recovered_injuries, gym_equipment
        )
        
        split_type, sets, reps, rest = self._predict_split_and_volume(member_snapshot)
        days_per_week = int(member_snapshot.get("daysPerWeek", 6))
        fitness_level = str(member_snapshot.get("fitnessLevel", "beginner")).lower()
        
        # Collect exerciseId sets of earlier plans for Jaccard similarity comparison
        earlier_exercise_sets = []
        if previous_plans:
            for p in previous_plans:
                eids = set()
                for day_obj in p.get("weeklyPlan", []):
                    for ex in day_obj.get("exercises", []):
                        eid = ex.get("exerciseId") or ex.get("name")
                        if eid:
                            eids.add(eid)
                if eids:
                    earlier_exercise_sets.append(eids)
                    
        # Non-repeating sampling loop
        best_plan = None
        min_max_sim = 1.0
        current_temp = 1.0
        attempts = 0
        
        avoid_set = set.union(*earlier_exercise_sets) if earlier_exercise_sets else None

        for attempt in range(1, MAX_GENERATION_ATTEMPTS + 1):
            attempts = attempt
            curr_seed = (seed + attempt * 7919) if seed is not None else random.randint(1, 10000000)
            
            # Resample split with model probabilities per attempt when searching for variety
            if attempt > 1:
                curr_split, curr_sets, curr_reps, curr_rest = self._predict_split_and_volume(
                    member_snapshot, temperature=0.8 + 0.15 * (attempt - 1)
                )
            else:
                curr_split, curr_sets, curr_reps, curr_rest = split_type, sets, reps, rest
                
            candidate_schedule = self._generate_candidate_plan(
                candidates, curr_split, curr_sets, curr_reps, curr_rest, fitness_level=fitness_level,
                temperature=current_temp, seed=curr_seed, avoid_exercises=avoid_set, attempt=attempt
            )
            
            fingerprint_pairs, ex_ids = self.compute_fingerprint(candidate_schedule)
            
            # Compute max Jaccard similarity against all earlier plans
            max_sim = 0.0
            for earlier_set in earlier_exercise_sets:
                sim = self.jaccard_similarity(ex_ids, earlier_set)
                if sim > max_sim:
                    max_sim = sim
                    
            if max_sim < min_max_sim:
                min_max_sim = max_sim
                best_plan = (candidate_schedule, fingerprint_pairs, max_sim, curr_split)
                
            if max_sim <= MAX_SIMILARITY_THRESHOLD or not earlier_exercise_sets:
                best_plan = (candidate_schedule, fingerprint_pairs, max_sim, curr_split)
                break
                
            # Raise temperature for higher variety
            current_temp += 0.35
            
        final_schedule, final_fp, final_sim, final_split = best_plan
        variety_note = None
        if earlier_exercise_sets and final_sim > MAX_SIMILARITY_THRESHOLD:
            variety_note = f"Limited exercise variety for this member's constraints (similarity: {final_sim:.2f})"
            
        return {
            "generationId": str(uuid.uuid4()),
            "generatedAt": datetime.now().isoformat(),
            "modelVersion": self.metadata.get("model_version", "2.1.0"),
            "source": "ml",
            "status": "Draft",
            "isActive": False,
            "splitType": final_split,
            "similarityToPrevious": round(float(final_sim), 4),
            "fingerprint": final_fp,
            "contraindicationsApplied": applied_guards,
            "varietyNote": variety_note,
            "attemptsTaken": attempts,
            "weeklyPlan": final_schedule,
            "summaryMetrics": {
                "predictedSets": sets,
                "predictedReps": reps,
                "predictedRestSeconds": rest,
                "daysPerWeek": days_per_week,
                "candidatesPoolSize": len(candidates)
            }
        }
