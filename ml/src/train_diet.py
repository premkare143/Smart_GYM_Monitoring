"""
Train diet recommendation models on real labels/attributes in clean_indian_foods.csv.
Usage:
    python ml/src/train_diet.py
"""
import json
import os
from datetime import datetime, timezone

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(BASE_DIR, "data", "processed", "clean_indian_foods.csv")
MODELS_DIR = os.path.join(BASE_DIR, "models")
SEED = 42


def main():
    os.makedirs(MODELS_DIR, exist_ok=True)
    df = pd.read_csv(DATA_PATH)

    # Clean numeric columns
    num_cols = ["energy_kcal", "protein_g", "fat_g", "carbs_g", "fiber_g"]
    for col in num_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0.0)
    df["name"] = df["name"].fillna("").astype(str)
    df["category"] = df["category"].fillna("Unknown").astype(str)

    # 1. Text + category TF-IDF vectorizer & NearestNeighbors for food similarity/variety
    text_corpus = (df["name"] + " " + df["category"]).str.lower()
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1, stop_words="english")
    tfidf_matrix = vectorizer.fit_transform(text_corpus)
    text_nn = NearestNeighbors(n_neighbors=min(25, len(df)), metric="cosine")
    text_nn.fit(tfidf_matrix)

    # 2. Macro-profile scaler & NearestNeighbors over real per-100g nutrition attributes
    macro_X = df[num_cols].values.astype(float)
    scaler = StandardScaler()
    macro_scaled = scaler.fit_transform(macro_X)
    macro_nn = NearestNeighbors(n_neighbors=min(30, len(df)), metric="euclidean")
    macro_nn.fit(macro_scaled)

    # 3. Supervised food-category classifier on REAL category labels in the dataset
    cat_counts = df["category"].value_counts()
    valid_cats = cat_counts[cat_counts >= 5].index
    clf_df = df[df["category"].isin(valid_cats)].copy()
    X_clf = clf_df[num_cols].values.astype(float)
    y_clf = clf_df["category"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X_clf, y_clf, test_size=0.2, random_state=SEED, stratify=y_clf
    )
    cat_clf = RandomForestClassifier(
        n_estimators=200, random_state=SEED, class_weight="balanced"
    )
    cat_clf.fit(X_train, y_train)
    y_pred = cat_clf.predict(X_test)
    acc = float(accuracy_score(y_test, y_pred))
    macro_f1 = float(f1_score(y_test, y_pred, average="macro", zero_division=0))

    # Save artifacts
    joblib.dump(vectorizer, os.path.join(MODELS_DIR, "diet_food_vectorizer.joblib"))
    joblib.dump(text_nn, os.path.join(MODELS_DIR, "diet_food_nn.joblib"))
    joblib.dump(scaler, os.path.join(MODELS_DIR, "diet_macro_scaler.joblib"))
    joblib.dump(macro_nn, os.path.join(MODELS_DIR, "diet_macro_nn.joblib"))
    joblib.dump(cat_clf, os.path.join(MODELS_DIR, "diet_category_clf.joblib"))

    metadata = {
        "model_version": "1.0.0",
        "training_date": datetime.now(timezone.utc).isoformat(),
        "data_files": ["ml/data/processed/clean_indian_foods.csv"],
        "rows_total": int(len(df)),
        "rows_classifier": int(len(clf_df)),
        "categories_classifier": int(len(valid_cats)),
        "features_numeric": num_cols,
        "seed": SEED,
        "split": "80/20 stratified",
        "sklearn_version": sklearn.__version__,
        "numpy_version": np.__version__,
        "pandas_version": pd.__version__,
        "metrics": {
            "category_classifier_accuracy": round(acc, 4),
            "category_classifier_macro_f1": round(macro_f1, 4),
        },
        "notes": "Calorie/macro targets use the Mifflin-St Jeor formula (not ML). Allergen and diet-preference filtering are hard server-side rules.",
    }
    with open(os.path.join(MODELS_DIR, "diet_metadata.json"), "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print("Diet models trained and saved.")
    print(json.dumps(metadata["metrics"], indent=2))


if __name__ == "__main__":
    main()
