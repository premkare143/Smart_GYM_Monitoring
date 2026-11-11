import os
import json
import csv
import pandas as pd
from datetime import datetime

try:
    from pymongo import MongoClient
    HAS_PYMONGO = True
except ImportError:
    HAS_PYMONGO = False

def export_feedback():
    ml_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_dir = os.path.join(ml_dir, "data", "processed")
    os.makedirs(out_dir, exist_ok=True)
    out_csv = os.path.join(out_dir, "trainer_feedback.csv")
    
    records = []
    
    if HAS_PYMONGO:
        try:
            client = MongoClient("mongodb://127.0.0.1:27017/", serverSelectionTimeoutMS=2000)
            db = client["smart_gym"]
            cursor = db["planfeedbacks"].find({})
            for doc in cursor:
                diff = doc.get("diffSummary", {})
                records.append({
                    "plan_id": str(doc.get("planId")),
                    "member_id": str(doc.get("memberId")),
                    "trainer_id": str(doc.get("trainerId")),
                    "added_exercises": ";".join(diff.get("addedExercises", [])),
                    "removed_exercises": ";".join(diff.get("removedExercises", [])),
                    "modified_sets_reps": ";".join(diff.get("modifiedSetsReps", [])),
                    "notes": doc.get("trainerNotes", ""),
                    "created_at": str(doc.get("createdAt"))
                })
        except Exception as e:
            print(f"MongoDB connection notice: {e}")
            
    if not records:
        # Sample placeholder to define columns if database is empty
        records.append({
            "plan_id": "sample_id",
            "member_id": "sample_member",
            "trainer_id": "sample_trainer",
            "added_exercises": "Incline Dumbbell Curl",
            "removed_exercises": "Push-ups",
            "modified_sets_reps": "Flat Dumbbell Bench Press sets:3->4",
            "notes": "Added arm volume per member request",
            "created_at": datetime.now().isoformat()
        })
        
    df = pd.DataFrame(records)
    df.to_csv(out_csv, index=False)
    print(f"Exported {len(records)} feedback records to {out_csv}")

if __name__ == "__main__":
    export_feedback()

