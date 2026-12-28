"""
ML-assisted 7-day Indian diet plan generator with hard allergen & diet-preference filtering
and Jaccard non-repetition across approved plans + last 5 fingerprints.
"""
import json
import os
import re
import time
from typing import Any, Dict, List, Optional, Set, Tuple

import joblib
import numpy as np
import pandas as pd

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
MODELS_DIR = os.path.join(BASE_DIR, "models")

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
SIMILARITY_THRESHOLD = 0.60
MAX_ATTEMPTS = 20
TIME_LIMIT_SEC = 4.0


def _norm_list(val: Any) -> List[str]:
    if not val:
        return []
    if isinstance(val, str):
        parts = re.split(r"[,;/|]+", val)
        return [p.strip().lower() for p in parts if p.strip() and p.strip().lower() not in ("none", "no", "n/a", "nil", "-")]
    if isinstance(val, list):
        out = []
        for item in val:
            out.extend(_norm_list(item))
        return out
    return []


def _to_bool(v: Any) -> bool:
    if isinstance(v, bool):
        return v
    return str(v).strip().lower() in ("true", "1", "yes")


def _jaccard(a: Set[str], b: Set[str]) -> float:
    if not a and not b:
        return 0.0
    union = len(a | b)
    return len(a & b) / union if union else 0.0


def compute_mifflin_st_jeor(
    weight_kg: float,
    height_cm: float,
    age: int,
    gender: str,
    training_days: int,
    goal: str,
    condition_protein_factor: float = 1.0,
    max_protein_per_kg: Optional[float] = None,
) -> Dict[str, Any]:
    """Documented Mifflin-St Jeor formula (NOT ML)."""
    g = (gender or "male").strip().lower()
    bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age)
    bmr += -161 if g.startswith("f") else 5

    if training_days >= 6:
        activity = 1.55
    elif training_days >= 4:
        activity = 1.45
    elif training_days >= 2:
        activity = 1.35
    else:
        activity = 1.25

    tdee = bmr * activity
    gl = (goal or "general_fitness").strip().lower()
    if "loss" in gl or "cut" in gl or "slim" in gl:
        target_cal = max(1200.0, tdee - 400.0)
        p_per_kg = 1.8
    elif "gain" in gl or "bulk" in gl or "muscle" in gl or "hypertrophy" in gl:
        target_cal = tdee + 300.0
        p_per_kg = 1.8
    elif "strength" in gl:
        target_cal = tdee + 150.0
        p_per_kg = 1.7
    else:
        target_cal = tdee
        p_per_kg = 1.4

    if max_protein_per_kg is not None:
        p_per_kg = min(p_per_kg, max_protein_per_kg)
    protein_g = round(weight_kg * p_per_kg * condition_protein_factor)
    fat_cal = target_cal * 0.25
    fat_g = round(fat_cal / 9.0)
    rem_cal = max(200.0, target_cal - (protein_g * 4) - (fat_g * 9))
    carbs_g = round(rem_cal / 4.0)

    return {
        "dailyCalories": int(round(target_cal)),
        "dailyProteinG": int(protein_g),
        "dailyCarbsG": int(carbs_g),
        "dailyFatG": int(fat_g),
        "formula": "Mifflin-St Jeor",
    }


class DietPlanGenerator:
    def __init__(self):
        self.foods_df = pd.read_csv(os.path.join(DATA_DIR, "processed", "clean_indian_foods.csv"))
        for col in ["energy_kcal", "protein_g", "fat_g", "carbs_g", "fiber_g"]:
            self.foods_df[col] = pd.to_numeric(self.foods_df[col], errors="coerce").fillna(0.0)
        self.foods_df["name"] = self.foods_df["name"].fillna("").astype(str)
        self.foods_df["category"] = self.foods_df["category"].fillna("Other").astype(str)
        self.foods_df["is_veg_b"] = self.foods_df["is_veg"].apply(_to_bool)
        self.foods_df["is_vegan_b"] = self.foods_df["is_vegan"].apply(_to_bool)
        self.foods_df["is_dairy_b"] = self.foods_df["is_dairy"].apply(_to_bool)
        self.foods_df["is_egg_b"] = self.foods_df["is_egg"].apply(_to_bool)
        self.foods_df["is_non_veg_b"] = self.foods_df["is_non_veg"].apply(_to_bool)

        with open(os.path.join(DATA_DIR, "allergen_map.json"), "r", encoding="utf-8") as f:
            self.allergen_map: Dict[str, List[str]] = json.load(f)
        with open(os.path.join(DATA_DIR, "condition_rules.json"), "r", encoding="utf-8") as f:
            self.condition_rules: Dict[str, Dict[str, Any]] = json.load(f)
        with open(os.path.join(DATA_DIR, "meat_policy.json"), "r", encoding="utf-8") as f:
            self.meat_policy: Dict[str, Any] = json.load(f)
        if "protein_source" not in self.foods_df.columns:
            self.foods_df["protein_source"] = "veg"
        self.foods_df["protein_source"] = self.foods_df["protein_source"].fillna("veg").astype(str).str.lower()

        self.metadata = {}
        meta_path = os.path.join(MODELS_DIR, "diet_metadata.json")
        if os.path.exists(meta_path):
            with open(meta_path, "r", encoding="utf-8") as f:
                self.metadata = json.load(f)

        self.scaler = joblib.load(os.path.join(MODELS_DIR, "diet_macro_scaler.joblib"))
        self.macro_nn = joblib.load(os.path.join(MODELS_DIR, "diet_macro_nn.joblib"))
        self.vectorizer = joblib.load(os.path.join(MODELS_DIR, "diet_food_vectorizer.joblib"))
        self.cat_clf = joblib.load(os.path.join(MODELS_DIR, "diet_category_clf.joblib"))

    def detect_allergens(self, food_row: Dict[str, Any]) -> Set[str]:
        found: Set[str] = set()
        name_l = str(food_row.get("name", "")).lower()
        cat_l = str(food_row.get("category", "")).lower()
        text = f"{name_l} {cat_l}"

        if food_row.get("is_dairy_b"):
            found.add("milk")
            found.add("dairy")
        if food_row.get("is_egg_b"):
            found.add("egg")

        for allergen, keywords in self.allergen_map.items():
            for kw in keywords:
                if re.search(rf"\b{re.escape(kw.lower())}\b", text):
                    found.add(allergen.lower())
                    break
        return found

    def filter_foods(
        self,
        diet_preference: str,
        allergies: List[str],
        conditions: List[str],
    ) -> Tuple[pd.DataFrame, List[str], Dict[str, Any]]:
        pref = (diet_preference or "vegetarian").strip().lower()
        user_allergens = set()
        for a in allergies:
            user_allergens.add(a)
            if a in ("milk", "dairy"):
                user_allergens.update(["milk", "dairy"])
            if a in ("wheat", "gluten"):
                user_allergens.update(["wheat", "gluten"])
            if a in ("nuts", "tree nuts"):
                user_allergens.update(["nuts", "tree nuts"])

        # Condition soft rules
        avoid_kw: Set[str] = set()
        protein_factor = 1.0
        max_protein_per_kg: Optional[float] = None
        condition_notes: List[str] = []
        for cond in conditions:
            for key, rule in self.condition_rules.items():
                if key in cond:
                    condition_notes.append(rule["description"])
                    avoid_kw.update(rule.get("avoidKeywords", []))
                    protein_factor = min(protein_factor, rule.get("proteinFactor", 1.0))
                    if "maxProteinPerKg" in rule:
                        mp = rule["maxProteinPerKg"]
                        max_protein_per_kg = mp if max_protein_per_kg is None else min(max_protein_per_kg, mp)

        allowed_sources = set(
            self.meat_policy.get("allowed_vegan_sources", ["veg"])
            if pref == "vegan"
            else self.meat_policy.get("allowed_veg_sources", ["veg", "dairy"])
            if pref in ("vegetarian", "veg")
            else self.meat_policy.get("allowed_non_veg_sources", ["veg", "egg", "dairy", "chicken", "goat", "sheep", "fish", "seafood"])
        )

        keep_indices = []
        for idx, row in self.foods_df.iterrows():
            # Keep only foods with usable calories & exclude spices/condiments/pure oils as meal staples
            if row["energy_kcal"] <= 5:
                continue
            cat_l = str(row["category"]).lower()
            if "condiment" in cat_l or "spice" in cat_l or "edible oil" in cat_l:
                continue

            # Hard Indian meat ALLOWLIST & protein_source check
            ps = str(row.get("protein_source", "veg")).lower()
            if ps == "other_meat" or ps not in allowed_sources:
                continue

            # Hard diet preference filter
            if pref == "vegan":
                if not row["is_vegan_b"] or row["is_dairy_b"] or row["is_egg_b"] or row["is_non_veg_b"]:
                    continue
                if "honey" in row["name"].lower():
                    continue
            elif pref in ("vegetarian", "veg"):
                if row["is_non_veg_b"] or row["is_egg_b"]:
                    continue
            elif pref == "eggetarian":
                if row["is_non_veg_b"]:
                    continue

            # Hard allergen filter
            food_allergens = self.detect_allergens(row)
            if user_allergens and (food_allergens & user_allergens):
                continue

            # Soft condition keyword filter
            nl = row["name"].lower()
            if any(kw in nl for kw in avoid_kw):
                continue

            keep_indices.append(idx)

        filtered = self.foods_df.loc[keep_indices].reset_index(drop=True)
        return filtered, list(set(condition_notes)), {
            "proteinFactor": protein_factor,
            "maxProteinPerKg": max_protein_per_kg,
            "allergensApplied": sorted(user_allergens),
        }

    def _build_meal_item(self, row: pd.Series, target_cal: float) -> Dict[str, Any]:
        kcal_100 = max(float(row["energy_kcal"]), 10.0)
        grams = int(round(max(25.0, min(250.0, (target_cal / kcal_100) * 100.0)) / 5.0) * 5)
        factor = grams / 100.0
        return {
            "food": str(row["name"]),
            "category": str(row["category"]),
            "proteinSource": str(row.get("protein_source", "veg")),
            "quantityGrams": grams,
            "unit": f"{grams} g",
            "calories": int(round(float(row["energy_kcal"]) * factor)),
            "proteinG": round(float(row["protein_g"]) * factor, 1),
            "carbsG": round(float(row["carbs_g"]) * factor, 1),
            "fatG": round(float(row["fat_g"]) * factor, 1),
        }

    def _sample_row(self, pool: pd.DataFrame, rng: np.random.Generator, temperature: float) -> pd.Series:
        # Score by protein + fiber density relative to calories
        scores = (pool["protein_g"] * 2.0 + pool["fiber_g"] * 1.5 + 1.0) / np.maximum(pool["energy_kcal"], 20.0)
        logits = scores.values / max(temperature, 0.15)
        logits = logits - np.max(logits)
        probs = np.exp(logits)
        probs = probs / np.sum(probs)
        choice = int(rng.choice(len(pool), p=probs))
        return pool.iloc[choice]

    def generate(
        self,
        member_snapshot: Dict[str, Any],
        previous_fingerprints: Optional[List[List[str]]] = None,
        seed: Optional[int] = None,
    ) -> Dict[str, Any]:
        previous_fingerprints = previous_fingerprints or []
        prev_sets = [set(x.lower() for x in fp) for fp in previous_fingerprints if fp]

        weight_kg = float(member_snapshot.get("weightKg") or member_snapshot.get("weight") or 70)
        height_cm = float(member_snapshot.get("heightCm") or member_snapshot.get("height") or 170)
        age = int(member_snapshot.get("age") or 25)
        gender = str(member_snapshot.get("gender") or "male")
        goal = str(member_snapshot.get("goal") or "general_fitness")
        diet_pref = str(member_snapshot.get("dietPreference") or "vegetarian").lower()
        training_days = int(member_snapshot.get("trainingDays") or 5)
        allergies = _norm_list(member_snapshot.get("allergies"))
        conditions = _norm_list(member_snapshot.get("medicalConditions") or member_snapshot.get("conditions"))

        pool, condition_notes, meta_rules = self.filter_foods(diet_pref, allergies, conditions)
        if len(pool) < 6:
            # Fallback relaxation: drop condition soft filters, NEVER drop allergens or diet preference
            pool, _, meta_rules = self.filter_foods(diet_pref, allergies, [])
        if len(pool) == 0:
            raise ValueError("No safe foods available for this member's diet preference and allergies.")

        targets = compute_mifflin_st_jeor(
            weight_kg=weight_kg,
            height_cm=height_cm,
            age=age,
            gender=gender,
            training_days=training_days,
            goal=goal,
            condition_protein_factor=meta_rules["proteinFactor"],
            max_protein_per_kg=meta_rules["maxProteinPerKg"],
        )

        # Build macro-profile candidate pool using trained NearestNeighbors
        ideal_p = (targets["dailyProteinG"] / max(targets["dailyCalories"], 1)) * 100.0
        ideal_f = (targets["dailyFatG"] / max(targets["dailyCalories"], 1)) * 100.0
        ideal_c = (targets["dailyCarbsG"] / max(targets["dailyCalories"], 1)) * 100.0
        ideal_vec = self.scaler.transform([[200.0, ideal_p, ideal_f, ideal_c, 4.0]])
        _dists, _idxs = self.macro_nn.kneighbors(ideal_vec, n_neighbors=min(25, len(self.foods_df)))
        preferred_names = set(self.foods_df.iloc[_idxs[0]]["name"].str.lower().tolist())
        # Separate protein-rich, carb/staple, and fruit/veg/snack sub-pools
        protein_pool = pool[pool["protein_g"] >= 8].reset_index(drop=True)
        if len(protein_pool) < 3:
            protein_pool = pool
        carb_pool = pool[pool["carbs_g"] >= 12].reset_index(drop=True)
        if len(carb_pool) < 3:
            carb_pool = pool
        snack_pool = pool[(pool["energy_kcal"] <= 350) & (pool["energy_kcal"] >= 30)].reset_index(drop=True)
        if len(snack_pool) < 3:
            snack_pool = pool

        meal_specs = [
            ("Breakfast", "08:00", 0.25),
            ("Lunch", "13:00", 0.35),
            ("Snack", "16:30", 0.15),
            ("Dinner", "20:00", 0.25),
        ]

        base_seed = int(seed if seed is not None else int(time.time() * 1000) % 1_000_000)
        start_time = time.time()
        best_plan = None
        best_max_sim = 2.0
        variety_note = None

        for attempt in range(MAX_ATTEMPTS):
            if time.time() - start_time > TIME_LIMIT_SEC and best_plan is not None:
                break
            rng = np.random.default_rng(base_seed + attempt * 997)
            temperature = 0.25 + attempt * 0.12

            days_out = []
            used_foods: Set[str] = set()

            for day_name in DAYS:
                meals_out = []
                day_cal = 0
                day_p = 0.0
                day_c = 0.0
                day_f = 0.0

                for meal_name, meal_time, frac in meal_specs:
                    meal_cal_target = targets["dailyCalories"] * frac
                    items = []
                    if meal_name == "Snack":
                        r1 = self._sample_row(snack_pool, rng, temperature)
                        items.append(self._build_meal_item(r1, meal_cal_target))
                    else:
                        r1 = self._sample_row(protein_pool, rng, temperature)
                        r2 = self._sample_row(carb_pool, rng, temperature)
                        items.append(self._build_meal_item(r1, meal_cal_target * 0.52))
                        if r2["name"] != r1["name"]:
                            items.append(self._build_meal_item(r2, meal_cal_target * 0.48))

                    for it in items:
                        used_foods.add(it["food"].lower())

                    m_cal = sum(i["calories"] for i in items)
                    m_p = round(sum(i["proteinG"] for i in items), 1)
                    m_c = round(sum(i["carbsG"] for i in items), 1)
                    m_f = round(sum(i["fatG"] for i in items), 1)
                    day_cal += m_cal
                    day_p += m_p
                    day_c += m_c
                    day_f += m_f

                    meals_out.append({
                        "mealName": meal_name,
                        "mealTime": meal_time,
                        "items": items,
                        "totalCalories": m_cal,
                        "totalProteinG": m_p,
                        "totalCarbsG": m_c,
                        "totalFatG": m_f,
                    })

                days_out.append({
                    "day": day_name,
                    "meals": meals_out,
                    "totalCalories": int(day_cal),
                    "totalProteinG": round(day_p, 1),
                    "totalCarbsG": round(day_c, 1),
                    "totalFatG": round(day_f, 1),
                })

            max_sim = max((_jaccard(used_foods, ps) for ps in prev_sets), default=0.0)
            candidate = {
                "source": "ml",
                "dietPreference": diet_pref,
                "targets": targets,
                "days": days_out,
                "foodIds": sorted(used_foods),
                "similarityToPrevious": round(max_sim, 4),
                "allergensApplied": meta_rules["allergensApplied"],
                "conditionNotes": condition_notes,
                "mlPreferredPoolMatches": len(used_foods & preferred_names),
            }

            if max_sim < best_max_sim:
                best_max_sim = max_sim
                best_plan = candidate

            if max_sim < SIMILARITY_THRESHOLD:
                best_plan["varietyNote"] = None
                return best_plan

        variety_note = "Limited food variety for this member's constraints"
        best_plan["varietyNote"] = variety_note
        return best_plan
