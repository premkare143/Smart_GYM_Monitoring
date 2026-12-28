# Machine Learning & Rule-Based Pipeline

## 1. Workout Recommendation
- **Learned models (`ml/models/`):** `exercise_vectorizer.joblib`, `split_classifier.joblib`, `volume_regressor.joblib` (metrics recorded in `ml/models/metadata.json`).
- **Rule-based post-processing (`ml/data/injury_map.json`, `backend/helper/workoutSafety.js`):**
  - Hard active-injury exclusions across 16 anatomical areas.
  - Injured body-part days are **replaced** (never removed) with allowed groups so Monday–Saturday stay trained and Sunday is Rest day (`MIN_EXERCISES_BEGINNER = 4`, `MIN_EXERCISES_OTHER = 5`, `MAX_EXERCISES_PER_DAY = 8`).
  - Recently recovered injuries use a 12-week caution window (`RECOVERED_INJURY_CAUTION_WEEKS = 12`).
  - Per-exercise `sets`, `reps`, and `restSeconds` are composed from exercise type (compound/isolation/core) and member profile modifiers (not labeled as ML).

## 2. Diet Recommendation
- **Dataset:** `ml/data/processed/clean_indian_foods.csv` (`538` rows after classifying `protein_source` and removing `80` `other_meat` rows).
- **Learned models (`ml/models/diet_*.joblib`):** TF-IDF + cosine NearestNeighbors (`diet_food_vectorizer.joblib`, `diet_food_nn.joblib`), macro StandardScaler + NearestNeighbors (`diet_macro_scaler.joblib`, `diet_macro_nn.joblib`), and `RandomForestClassifier` on real `category` labels (80/20 stratified split, seed `42`; held-out `accuracy = 0.9907`, `macro_f1 = 0.9685`).
- **Documented formula (not ML):** Daily calorie/macro targets use the **Mifflin-St Jeor** equation.
- **Hard rules (`ml/data/meat_policy.json`, `ml/data/allergen_map.json`, `backend/helper/dietSafety.js`):**
  - Non-veg allowlist: `chicken`, `goat`, `sheep`, `fish`, `seafood`, `egg` (plus `veg`/`dairy`). Beef, veal, pork, rabbit, hare, buffalo, venison, duck, turkey, quail, and organ meats are excluded.
  - Allergens and diet preferences (vegetarian/vegan) are hard filters enforced before sampling and on manual edit/approve.

## 3. Supplement Suggestions (100% Rule-Based)
- No labeled supplement-recommendation dataset exists, so suggestions are ranked deterministically from `ml/data/supplement_catalog.json` with hard allergen, diet-preference, meat-policy, and doctor-caution filters (`consultDoctor = true`, 0 items for risky conditions or age < 18).
