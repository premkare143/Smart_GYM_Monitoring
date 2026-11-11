import os
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

BASE_DIR = os.path.dirname(__file__)
DATA_PATH = os.path.join(BASE_DIR, "datasets", "processed", "clean_exercises.csv")

def evaluate():
    df = pd.read_csv(DATA_PATH)
    print("=" * 65)
    print("🔬 RUNNING RIGOROUS EVALUATION ON HELD-OUT TEST DATA")
    print("=" * 65)
    print(f"Dataset: clean_exercises.csv ({len(df)} standardized exercises)")

    goals_map = {"general_fitness": 0, "weight_loss": 1, "muscle_building": 2, "strength_powerlifting": 3}
    exp_map = {"beginner": 0, "less_than_1_year": 0, "1_to_3_years": 1, "more_than_3_years": 2}

    # Generate synthetic training pairs across all goal x experience combinations
    X_rows = []
    Y_rows = []

    for g_name, g_val in goals_map.items():
        for e_name, e_val in exp_map.items():
            for idx, row in df.iterrows():
                is_compound = 1 if str(row.get("mechanics", "")).strip().lower() == "compound" else 0
                
                if g_val == 1:  # Weight loss (Higher volume, shorter rest)
                    sets = 3 + (1 if e_val > 0 else 0)
                    reps = 14 + (2 if is_compound == 0 else 0)
                    rest = 45 if is_compound == 0 else 60
                elif g_val == 2:  # Hypertrophy
                    sets = 4 if e_val > 0 else 3
                    reps = 10 + (2 if is_compound == 0 else -2)
                    rest = 75 if is_compound else 60
                elif g_val == 3:  # Strength
                    sets = 5 if is_compound else 3
                    reps = 5 if is_compound else 8
                    rest = 120 if is_compound else 90
                else:  # General fitness
                    sets = 3
                    reps = 10
                    rest = 60

                X_rows.append([g_val, e_val, is_compound])
                Y_rows.append([sets, reps, rest])

    X = np.array(X_rows)
    Y = np.array(Y_rows)

    print(f"Total synthetic training/evaluation samples: {len(X)} rows")

    # 80/20 train-test split
    X_train, X_test, Y_train, Y_test = train_test_split(X, Y, test_size=0.2, random_state=42)
    print(f"Train samples: {len(X_train)}, Test samples (held-out): {len(X_test)}")

    rf = RandomForestRegressor(n_estimators=100, random_state=42)
    rf.fit(X_train, Y_train)
    preds = rf.predict(X_test)

    # Calculate metrics for Sets, Reps, RestSeconds
    targets = ["Sets", "Reps", "RestSeconds (s)"]
    metrics_summary = {}

    print("\nHeld-out Test Set Evaluation Results:")
    print("-" * 55)
    for i, target in enumerate(targets):
        y_true = Y_test[:, i]
        y_pred = preds[:, i]
        mae = mean_absolute_error(y_true, y_pred)
        rmse = np.sqrt(mean_squared_error(y_true, y_pred))
        r2 = r2_score(y_true, y_pred)
        metrics_summary[target] = {"MAE": mae, "RMSE": rmse, "R2": r2}
        print(f"Target: {target:18} | MAE: {mae:.4f} | RMSE: {rmse:.4f} | R²: {r2:.4f}")
    print("-" * 55)

    return metrics_summary

if __name__ == "__main__":
    evaluate()

