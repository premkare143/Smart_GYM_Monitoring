import os
import joblib
import pandas as pd
import numpy as np
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler

BASE_DIR = os.path.dirname(__file__)
FOODS_PATH = os.path.join(BASE_DIR, "datasets", "processed", "clean_indian_foods.csv")
SUPP_PATH = os.path.join(BASE_DIR, "datasets", "processed", "clean_supplements.csv")
MODELS_DIR = os.path.join(BASE_DIR, "models")
os.makedirs(MODELS_DIR, exist_ok=True)

def train_diet_recommender():
    print("=" * 60)
    print("🥗 TRAINING DIET & NUTRITION RECOMMENDATION ML MODEL")
    print("=" * 60)

    if not os.path.exists(FOODS_PATH):
        raise FileNotFoundError(f"Clean foods dataset not found at {FOODS_PATH}")

    df_foods = pd.read_csv(FOODS_PATH)
    print(f"Loaded {len(df_foods)} food items from clean_indian_foods.csv")

    # Feature space: Macronutrient vectors (Energy, Protein, Fat, Carbs, Fiber)
    macro_features = ["energy_kcal", "protein_g", "fat_g", "carbs_g", "fiber_g"]
    
    scaler = StandardScaler()
    scaled_macros = scaler.fit_transform(df_foods[macro_features])

    # Fit k-NN NearestNeighbors vector space model
    knn_diet = NearestNeighbors(n_neighbors=10, metric="euclidean", algorithm="ball_tree")
    knn_diet.fit(scaled_macros)

    # Supplements dataset
    df_supps = pd.DataFrame()
    if os.path.exists(SUPP_PATH):
        df_supps = pd.read_csv(SUPP_PATH)
        print(f"Loaded {len(df_supps)} verified supplements from clean_supplements.csv")

    model_artifact = {
        "model": knn_diet,
        "scaler": scaler,
        "foods_dataset": df_foods,
        "supplements_dataset": df_supps,
        "macro_features": macro_features,
    }

    out_file = os.path.join(MODELS_DIR, "diet_model.pkl")
    joblib.dump(model_artifact, out_file)
    print(f"✓ Trained and serialized diet ML model to: {out_file}")
    print("=" * 60)

if __name__ == "__main__":
    train_diet_recommender()

