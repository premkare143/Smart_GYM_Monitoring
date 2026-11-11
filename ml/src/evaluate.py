import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

import json
import joblib
import numpy as np
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score, accuracy_score, f1_score
from ml.src.train import generate_synthetic_biometric_data

def evaluate_models():
    src_dir = os.path.dirname(os.path.abspath(__file__))
    ml_dir = os.path.dirname(src_dir)
    models_dir = os.path.join(ml_dir, "models")
    
    vol_path = os.path.join(models_dir, "volume_regressor.joblib")
    split_path = os.path.join(models_dir, "split_classifier.joblib")
    meta_path = os.path.join(models_dir, "metadata.json")
    
    if not os.path.exists(vol_path) or not os.path.exists(split_path):
        raise FileNotFoundError("Models not trained yet. Run 'py ml/src/train.py' first.")
        
    vol_model = joblib.load(vol_path)
    split_model = joblib.load(split_path)
    
    # Generate independent test set (seed 999)
    X_eval, Y_vol_eval, Y_split_eval = generate_synthetic_biometric_data(n_samples=200, random_state=999)
    
    pred_vol = vol_model.predict(X_eval)
    mae_sets = mean_absolute_error(Y_vol_eval[:, 0], pred_vol[:, 0])
    mae_reps = mean_absolute_error(Y_vol_eval[:, 1], pred_vol[:, 1])
    mae_rest = mean_absolute_error(Y_vol_eval[:, 2], pred_vol[:, 2])
    rmse = root_mean_squared_error(Y_vol_eval, pred_vol)
    r2 = r2_score(Y_vol_eval, pred_vol)
    
    pred_split = split_model.predict(X_eval)
    acc = accuracy_score(Y_split_eval, pred_split)
    f1 = f1_score(Y_split_eval, pred_split, average="macro")
    
    print("=" * 60)
    print("INDEPENDENT MODEL EVALUATION (HELD-OUT SET N=200)")
    print("=" * 60)
    print(f"Volume Regressor:")
    print(f"  MAE (Sets):         {mae_sets:.4f}")
    print(f"  MAE (Reps):         {mae_reps:.4f}")
    print(f"  MAE (Rest Seconds): {mae_rest:.4f} s")
    print(f"  RMSE:               {rmse:.4f}")
    print(f"  R² Score:           {r2:.4f}")
    print(f"\nSplit Classifier:")
    print(f"  Accuracy:           {acc:.4f} ({acc*100:.1f}%)")
    print(f"  Macro F1:           {f1:.4f}")
    print("=" * 60)

if __name__ == "__main__":
    evaluate_models()
