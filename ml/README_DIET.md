# Diet Recommendation ML Notes

- **Learned from real dataset (`ml/data/processed/clean_indian_foods.csv`, 618 food rows):**
  - `diet_food_vectorizer.joblib` & `diet_food_nn.joblib`: TF-IDF + cosine NearestNeighbors over real food names and categories.
  - `diet_macro_scaler.joblib` & `diet_macro_nn.joblib`: StandardScaler + NearestNeighbors over real per-100g macro attributes (`energy_kcal`, `protein_g`, `fat_g`, `carbs_g`, `fiber_g`).
  - `diet_category_clf.joblib`: RandomForestClassifier predicting the real `category` label from numeric nutrition attributes (80/20 stratified split; see `ml/models/diet_metadata.json` for held-out accuracy & macro-F1).
- **Documented formula (not ML):** Daily calorie and macro targets use the **Mifflin-St Jeor** equation adjusted for training days and goal.
- **Rule-based (not ML):** Allergen hard-filtering (`ml/data/allergen_map.json` + dataset `is_dairy`/`is_egg` flags), diet preference filtering, soft condition limits (`ml/data/condition_rules.json`), and Jaccard non-repetition (threshold 0.60, up to 20 attempts).
- **Supplements (rule-based, not ML):** No labeled supplement-recommendation dataset exists, so supplement suggestions are ranked deterministically from `ml/data/supplement_catalog.json` with hard allergen, diet, and doctor-caution filters.
