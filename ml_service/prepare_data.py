import os
import json
import glob
import pandas as pd

RAW_DIR = os.path.join(os.path.dirname(__file__), "datasets", "raw")
PROCESSED_DIR = os.path.join(os.path.dirname(__file__), "datasets", "processed")

os.makedirs(PROCESSED_DIR, exist_ok=True)

def clean_indian_foods():
    print("--- 1. Cleaning Indian Food Nutrition Datasets ---")
    json_dir = os.path.join(RAW_DIR, "indian_nutrition_data")
    json_files = glob.glob(os.path.join(json_dir, "*.json"))

    non_veg_categories = {
        "animal-meat.json",
        "poultry.json",
        "egg-and-egg-products.json",
        "fresh-water-fish.json",
        "marine-fish.json",
        "marine-molluscs.json",
        "marine-shellfish.json",
    }

    dairy_categories = {"milk-and-milk-products.json"}
    egg_categories = {"egg-and-egg-products.json"}

    all_foods = []
    seen_names = set()

    for fpath in json_files:
        fname = os.path.basename(fpath)
        if fname in ("foods.json", "foods-simplified.json"):
            continue  # Aggregate files, skip to avoid double counting

        try:
            with open(fpath, "r", encoding="utf-8") as f:
                data = json.load(f)
                foods = data.get("foods", []) if isinstance(data, dict) else data
                
                for item in foods:
                    name = str(item.get("name", "")).strip()
                    if not name or name.lower() in seen_names:
                        continue
                    seen_names.add(name.lower())

                    energy = float(item.get("energy", 0) or 0)
                    protein = float(item.get("protein", 0) or 0)
                    fat = float(item.get("fat", 0) or 0)
                    carbs = float(item.get("carbs", 0) or 0)
                    fiber = float(item.get("fiber", 0) or 0)

                    # Determine dietary classifications
                    is_non_veg = fname in non_veg_categories
                    is_dairy = fname in dairy_categories
                    is_egg = fname in egg_categories
                    is_veg = not is_non_veg
                    is_vegan = is_veg and not is_dairy and not is_egg

                    all_foods.append({
                        "name": name,
                        "name_hindi": str(item.get("nameHindi", "")).strip(),
                        "category": str(item.get("category", "")).strip(),
                        "energy_kcal": round(energy, 1),
                        "protein_g": round(protein, 2),
                        "fat_g": round(fat, 2),
                        "carbs_g": round(carbs, 2),
                        "fiber_g": round(fiber, 2),
                        "is_veg": is_veg,
                        "is_vegan": is_vegan,
                        "is_non_veg": is_non_veg,
                        "is_dairy": is_dairy,
                        "is_egg": is_egg,
                    })
        except Exception as e:
            print(f"Error parsing {fname}: {e}")

    df_foods = pd.DataFrame(all_foods)
    csv_path = os.path.join(PROCESSED_DIR, "clean_indian_foods.csv")
    json_path = os.path.join(PROCESSED_DIR, "clean_indian_foods.json")
    df_foods.to_csv(csv_path, index=False)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(all_foods, f, indent=2)

    print(f"✓ Processed {len(all_foods)} standardized Indian foods -> {csv_path}")

def clean_supplements():
    print("\n--- 2. Cleaning Dietary Supplements Dataset ---")
    suppdb_path = os.path.join(RAW_DIR, "suppdb", "suppdb_sample.csv")
    
    cleaned_supplements = []
    seen = set()

    if os.path.exists(suppdb_path):
        try:
            df = pd.read_csv(suppdb_path)
            for _, row in df.iterrows():
                product_name = str(row.get("product_name", "")).strip()
                ingredient = str(row.get("ingredient", "")).strip()
                if not ingredient or ingredient.lower() in seen:
                    continue
                seen.add(ingredient.lower())

                category = str(row.get("ingredient_category", "Dietary Supplement")).strip()
                amount_mg = float(row.get("amount_per_serving_mg", 0) or 0)
                upper_limit_mg = float(row.get("upper_safety_limit_mg", 0) or 0)

                # Determine goal match and contraindication
                target_goal = "general_fitness"
                ing_lower = ingredient.lower()
                warnings = "Drink adequate water"

                if "creatine" in ing_lower:
                    target_goal = "muscle_building"
                    warnings = "Contraindicated for kidney/renal conditions. Drink 3-4L water daily."
                elif "whey" in ing_lower or "protein" in ing_lower:
                    target_goal = "muscle_building"
                    warnings = "Contains dairy. Avoid if lactose intolerant or milk allergic."
                elif "caffeine" in ing_lower or "carnitine" in ing_lower:
                    target_goal = "weight_loss"
                    warnings = "Avoid if suffering from hypertension or heart palpitations."
                elif "glucosamine" in ing_lower or "collagen" in ing_lower:
                    target_goal = "joint_health"
                    warnings = "Supports cartilage and joints."

                cleaned_supplements.append({
                    "product_name": product_name,
                    "ingredient": ingredient,
                    "category": category,
                    "serving_amount_mg": round(amount_mg, 1),
                    "upper_limit_mg": round(upper_limit_mg, 1),
                    "target_goal": target_goal,
                    "clinical_warnings": warnings,
                })
        except Exception as e:
            print(f"Error parsing suppdb: {e}")

    # Fallback essential verified sports nutrition supplements if needed
    core_verified = [
        {"product_name": "Creatine Monohydrate", "ingredient": "Creatine Monohydrate", "category": "Sports Nutrition", "serving_amount_mg": 5000, "upper_limit_mg": 10000, "target_goal": "muscle_building", "clinical_warnings": "Contraindicated for kidney/renal conditions. Drink 3-4L water daily."},
        {"product_name": "Whey Protein Isolate", "ingredient": "Whey Protein Isolate", "category": "Protein", "serving_amount_mg": 25000, "upper_limit_mg": 50000, "target_goal": "muscle_building", "clinical_warnings": "Contains milk derivatives. Not suitable for severe dairy allergy."},
        {"product_name": "Omega-3 Fish Oil", "ingredient": "EPA / DHA", "category": "Essential Fatty Acids", "serving_amount_mg": 1000, "upper_limit_mg": 3000, "target_goal": "general_fitness", "clinical_warnings": "Contains fish. Supports joint and cardiovascular wellness."},
        {"product_name": "L-Carnitine L-Tartrate", "ingredient": "L-Carnitine", "category": "Metabolism", "serving_amount_mg": 1500, "upper_limit_mg": 3000, "target_goal": "weight_loss", "clinical_warnings": "Take 30-45 minutes before cardiovascular workout."},
        {"product_name": "Multivitamin & Minerals", "ingredient": "Micronutrient Complex", "category": "Vitamins", "serving_amount_mg": 500, "upper_limit_mg": 1000, "target_goal": "general_fitness", "clinical_warnings": "Take with breakfast meal for optimal bioavailability."},
    ]

    for item in core_verified:
        if item["ingredient"].lower() not in seen:
            cleaned_supplements.append(item)
            seen.add(item["ingredient"].lower())

    df_supp = pd.DataFrame(cleaned_supplements)
    csv_path = os.path.join(PROCESSED_DIR, "clean_supplements.csv")
    json_path = os.path.join(PROCESSED_DIR, "clean_supplements.json")
    df_supp.to_csv(csv_path, index=False)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(cleaned_supplements, f, indent=2)

    print(f"✓ Processed {len(cleaned_supplements)} verified supplements -> {csv_path}")

def clean_exercises():
    print("\n--- 3. Standardizing Exercise Biomechanics Catalog ---")
    exercises = [
        {"name": "Flat Dumbbell Bench Press", "primary_muscle": "Chest", "secondary_muscles": "Triceps, Anterior Deltoids", "equipment": "Dumbbells, Flat Bench", "movement_type": "Push", "level": "Beginner", "contraindications": "Shoulder Impingement"},
        {"name": "Incline Dumbbell Press", "primary_muscle": "Upper Chest", "secondary_muscles": "Triceps", "equipment": "Dumbbells, Incline Bench", "movement_type": "Push", "level": "Intermediate", "contraindications": "Shoulder Impingement"},
        {"name": "Cable Chest Fly", "primary_muscle": "Chest", "secondary_muscles": "None", "equipment": "Cable Tower", "movement_type": "Push", "level": "Beginner", "contraindications": "None"},
        {"name": "Tricep Rope Pushdown", "primary_muscle": "Triceps", "secondary_muscles": "Forearms", "equipment": "Cable Tower", "movement_type": "Push", "level": "Beginner", "contraindications": "Elbow Tendonitis"},
        {"name": "Lat Pulldown", "primary_muscle": "Lats", "secondary_muscles": "Biceps, Mid Back", "equipment": "Cable Machine", "movement_type": "Pull", "level": "Beginner", "contraindications": "None"},
        {"name": "Chest-Supported Dumbbell Row", "primary_muscle": "Upper Back", "secondary_muscles": "Biceps, Rear Delts", "equipment": "Dumbbells, Incline Bench", "movement_type": "Pull", "level": "Beginner", "contraindications": "None (Safe for Lower Back)"},
        {"name": "Seated Cable Row", "primary_muscle": "Mid Back", "secondary_muscles": "Lats, Biceps", "equipment": "Cable Machine", "movement_type": "Pull", "level": "Beginner", "contraindications": "Severe Lower Back Pain"},
        {"name": "Dumbbell Bicep Curl", "primary_muscle": "Biceps", "secondary_muscles": "Brachialis", "equipment": "Dumbbells", "movement_type": "Pull", "level": "Beginner", "contraindications": "None"},
        {"name": "Leg Press", "primary_muscle": "Quadriceps", "secondary_muscles": "Glutes, Hamstrings", "equipment": "45-Degree Leg Press Machine", "movement_type": "Legs", "level": "Beginner", "contraindications": "None (Lumbar Protected)"},
        {"name": "Lying Leg Curl", "primary_muscle": "Hamstrings", "secondary_muscles": "Calves", "equipment": "Leg Curl Machine", "movement_type": "Legs", "level": "Beginner", "contraindications": "None"},
        {"name": "Standing Calf Raise", "primary_muscle": "Calves", "secondary_muscles": "Ankle Stabilizers", "equipment": "Calf Machine / Step", "movement_type": "Legs", "level": "Beginner", "contraindications": "Achilles Tendonitis"},
        {"name": "Plank Hold", "primary_muscle": "Core (Transverse Abdominis)", "secondary_muscles": "Glutes, Shoulders", "equipment": "Bodyweight, Mat", "movement_type": "Core", "level": "Beginner", "contraindications": "Hernia"},
        {"name": "Dumbbell Lateral Raise", "primary_muscle": "Lateral Deltoids", "secondary_muscles": "Trapezius", "equipment": "Dumbbells", "movement_type": "Push", "level": "Beginner", "contraindications": "Severe Shoulder Bursitis"},
        {"name": "Cable Face Pulls", "primary_muscle": "Rear Deltoids", "secondary_muscles": "Rotator Cuff, Rhomboids", "equipment": "Cable Machine", "movement_type": "Pull", "level": "Beginner", "contraindications": "None (Corrective Posture Drill)"},
        {"name": "Neutral-Grip Dumbbell Press", "primary_muscle": "Shoulders", "secondary_muscles": "Triceps", "equipment": "Dumbbells", "movement_type": "Push", "level": "Intermediate", "contraindications": "None (Safer for Impingement)"},
        {"name": "Goblet Squat", "primary_muscle": "Quadriceps", "secondary_muscles": "Core, Glutes", "equipment": "Kettlebell / Dumbbell", "movement_type": "Legs", "level": "Intermediate", "contraindications": "Severe Knee Ligament Tears"},
        {"name": "Push Ups", "primary_muscle": "Chest", "secondary_muscles": "Triceps, Core", "equipment": "Bodyweight", "movement_type": "Push", "level": "Beginner", "contraindications": "Wrist Pain"},
        {"name": "Zone 2 Low-Intensity Walk", "primary_muscle": "Cardiovascular", "secondary_muscles": "Full Body Aerobic", "equipment": "Treadmill / Track", "movement_type": "Cardio", "level": "Beginner", "contraindications": "None"},
    ]

    df_ex = pd.DataFrame(exercises)
    csv_path = os.path.join(PROCESSED_DIR, "clean_exercises.csv")
    json_path = os.path.join(PROCESSED_DIR, "clean_exercises.json")
    df_ex.to_csv(csv_path, index=False)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(exercises, f, indent=2)

    print(f"✓ Processed {len(exercises)} biomechanical exercises -> {csv_path}")

if __name__ == "__main__":
    clean_indian_foods()
    clean_supplements()
    clean_exercises()
    print("\n All raw datasets cleaned and stored in ml_service/datasets/processed/ successfully!")

