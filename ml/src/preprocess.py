import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

import pandas as pd
from typing import List, Dict
from ml.src.config import CONTROLLED_EQUIPMENT

COACHING_CUES = {
    "Flat Dumbbell Bench Press": "Keep shoulder blades retracted and elbows tucked at roughly 45 degrees.",
    "Incline Dumbbell Press": "Set bench to 30-45 degrees; drive weights up in a slight arc without clanking dumbbells.",
    "Machine Chest Press": "Adjust seat height so handles align with mid-chest; maintain firm back contact with pad.",
    "Decline Dumbbell Press": "Anchor shins securely; lower dumbbells smoothly to lower chest with control.",
    "Push-ups": "Maintain rigid plank line from head to heels; lead with chest rather than chin.",
    "Cable Crossover / Chest Fly": "Slight elbow bend throughout; emphasize chest contraction at peak crossover.",
    "Barbell Overhead Press": "Brace core and squeeze glutes; press barbell vertically clearing chin cleanly.",
    "Dumbbell Lateral Raise": "Lead with elbows and avoid shrugging traps; control the 2-second negative.",
    "Dumbbell Arnold Press": "Rotate wrists fluidly from supinated at bottom to pronated at overhead lockout.",
    "Cable Lateral Raise": "Keep steady tension across full range of motion; avoid swinging torso.",
    "Rear Delt Fly Machine": "Keep chest flat against support pad; pull handles back focusing purely on posterior delts.",
    "Face Pulls with Rope": "Set cable to eye level; pull rope toward forehead while externally rotating shoulders.",
    "Barbell Back Squat": "Brace intra-abdominal pressure; break at hips and knees together keeping heels planted.",
    "Bulgarian Split Squat": "Elevate rear foot on bench; drop hips downward until front thigh is parallel to ground.",
    "Leg Press Machine": "Position feet hip-width on platform; lower weight smoothly without letting pelvis tuck.",
    "Romanian Deadlift": "Push hips straight back keeping bar close to shins; maintain neutral lumbar spine.",
    "Leg Extension Machine": "Align machine pivot with knee joint; pause at peak contraction without hyperextending.",
    "Seated Calf Raise": "Lower heels fully for maximum Achilles stretch; hold 1 second pause at top.",
    "Bodyweight Lunges": "Step forward smoothly; ensure front knee stays behind toes and torso remains tall.",
    "Lat Pulldown (Cable)": "Drive elbows straight down to pockets; lean back only slightly with neutral spine.",
    "Single-Arm Dumbbell Row": "Support knee and hand on flat bench; pull dumbbell to hip pocket squeezing lat.",
    "Straight-Arm Cable Pulldown": "Maintain slight torso lean and locked elbows; sweep bar down in arc to thighs.",
    "Cable Seated Row": "Sit tall with chest proud; pull attachment into upper abdomen squeezing shoulder blades.",
    "Dumbbell Shrugs": "Elevate shoulders straight up toward ears; avoid circular rolling motions.",
    "Standing Dumbbell Bicep Curl": "Keep elbows pinned to ribcage; supinate wrists as you curl upward.",
    "Incline Dumbbell Curl": "Lean back on 45-degree bench for full bicep stretch; curl upward without swinging shoulders.",
    "Hammer Curls": "Maintain neutral grip; focus on brachialis and forearm development with controlled cadence.",
    "Tricep Rope Pushdown (Cable)": "Keep elbows fixed at sides; spread rope apart at bottom for peak triceps contraction.",
    "Dumbbell Overhead Tricep Extension": "Keep upper arms vertical and close to ears; lower dumbbell behind head smoothly.",
    "Plank": "Engage abdominal wall, glutes, and quadriceps; hold continuous steady breathing.",
    "Hanging Knee Raises": "Hang with active shoulders; curl pelvis upward as knees approach mid-chest.",
    "Russian Twists": "Elevate feet slightly; rotate torso smoothly side to side engaging obliques.",
    "Bicycle Crunches": "Rotate opposite elbow to opposite knee with control; keep lower back flat against floor.",
    "Treadmill Incline Walk": "Maintain upright posture; pump arms naturally without holding handrails.",
    "Stationary Cycling": "Maintain steady cadence of 75-85 RPM with moderate resistance.",
    "Elliptical Machine Cardio": "Engage dual-action handles with smooth continuous strides."
}

def normalize_equipment(eq_str: str) -> List[str]:
    """Maps free-text or comma-separated equipment to the controlled equipment list."""
    if not eq_str or pd.isna(eq_str) or str(eq_str).strip().lower() in ["body only", "bodyweight", "none"]:
        return ["No equipment"]
    
    parts = [p.strip() for p in str(eq_str).split(",")]
    normalized = []
    
    eq_map = {
        "dumbbell": "Dumbbells",
        "dumbbells": "Dumbbells",
        "barbell": "Barbell",
        "ez bar": "EZ Bar",
        "bench": "Flat Bench",
        "flat bench": "Flat Bench",
        "incline bench": "Incline Bench",
        "cable": "Cable Machine",
        "cable machine": "Cable Machine",
        "lat pulldown": "Lat Pulldown Machine",
        "leg press": "Leg Press Machine",
        "smith machine": "Smith Machine",
        "kettlebell": "Kettlebell",
        "resistance band": "Resistance Band",
        "pull-up bar": "Pull-up Bar",
        "dip bars": "Dip Bars",
        "treadmill": "Treadmill",
        "stationary bike": "Stationary Bike",
        "medicine ball": "Medicine Ball",
        "stability ball": "Stability Ball",
        "foam roller": "Foam Roller",
        "yoga mat": "Yoga Mat",
        "no equipment": "No equipment"
    }
    
    for p in parts:
        low = p.lower()
        matched = False
        for k, v in eq_map.items():
            if k in low:
                if v in CONTROLLED_EQUIPMENT and v not in normalized:
                    normalized.append(v)
                matched = True
                break
        if not matched and p in CONTROLLED_EQUIPMENT:
            normalized.append(p)
            
    return normalized if normalized else ["No equipment"]

def load_processed_exercises(csv_path: str = None) -> pd.DataFrame:
    if csv_path is None:
        src_dir = os.path.dirname(os.path.abspath(__file__))
        csv_path = os.path.join(os.path.dirname(src_dir), "data", "processed", "clean_exercises.csv")
        
    df = pd.read_csv(csv_path)
    # Ensure equipment is parsed as list
    df["equipment_list"] = df["equipment"].apply(normalize_equipment)
    # Attach coaching cues
    df["coaching_cue"] = df["name"].map(lambda n: COACHING_CUES.get(n, "Focus on controlled form, proper breathing, and deliberate muscle contraction."))
    return df
