import os
import sys

# Ensure workspace root is in python path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from ml.src.generate import PlanGenerator
from ml.src.diet_generate import DietPlanGenerator

app = FastAPI(
    title="Smart Gym ML Workout Recommendation Engine",
    version="2.1.0",
    description="Microservice providing real ML-driven, non-repeating workout plan generation."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize model engine
generator: Optional[PlanGenerator] = None
diet_generator: Optional[DietPlanGenerator] = None

@app.on_event("startup")
def startup_event():
    global generator, diet_generator
    try:
        generator = PlanGenerator()
        print("OK: Smart Gym PlanGenerator initialized successfully.")
    except Exception as e:
        print(f"Error initializing PlanGenerator: {e}")
        generator = None
    try:
        diet_generator = DietPlanGenerator()
        print("OK: Smart Gym DietPlanGenerator initialized successfully.")
    except Exception as e:
        print(f"Error initializing DietPlanGenerator: {e}")
        diet_generator = None

class WorkoutGenerateRequest(BaseModel):
    memberSnapshot: Dict[str, Any] = Field(..., description="Full member health record snapshot")
    previousPlans: Optional[List[Dict[str, Any]]] = Field(default=[], description="List of previous workout plans for member")
    gymEquipment: Optional[List[str]] = Field(default=None, description="Available gym equipment list")
    seed: Optional[int] = Field(default=None, description="Optional randomization seed")

@app.get("/health")
def health():
    if generator is None:
        raise HTTPException(status_code=503, detail="ML Model not loaded. Run training pipeline.")
    return {
        "status": "ok",
        "service": "Smart Gym ML Microservice",
        "modelVersion": generator.metadata.get("model_version", "2.1.0"),
        "trainingDate": generator.metadata.get("training_date"),
        "exercisesCount": len(generator.exercises),
        "metrics": generator.metadata.get("metrics")
    }

@app.post("/generate-workout")
def generate_workout(req: WorkoutGenerateRequest):
    if generator is None:
        raise HTTPException(status_code=503, detail="Recommendation service model is not loaded.")
    try:
        plan = generator.generate(
            member_snapshot=req.memberSnapshot,
            previous_plans=req.previousPlans,
            gym_equipment=req.gymEquipment,
            seed=req.seed
        )
        return plan
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(err)}")

class DietGenerateRequest(BaseModel):
    memberSnapshot: Dict[str, Any] = Field(..., description="Full member health record snapshot for diet")
    previousFingerprints: Optional[List[List[str]]] = Field(default=[], description="Food ID lists from approved plans + last 5 fingerprints")
    seed: Optional[int] = Field(default=None, description="Optional randomization seed")

@app.post("/generate-diet")
def generate_diet(req: DietGenerateRequest):
    if diet_generator is None:
        raise HTTPException(status_code=503, detail="Diet recommendation model is not loaded.")
    try:
        plan = diet_generator.generate(
            member_snapshot=req.memberSnapshot,
            previous_fingerprints=req.previousFingerprints,
            seed=req.seed
        )
        return plan
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Diet generation failed: {str(err)}")

# Backward-compatibility routes for existing tests
@app.get("/api/v1/recommend/catalog")
def get_catalog():
    if generator is None:
        raise HTTPException(status_code=503, detail="Model not loaded.")
    return {
        "availableExercises": [e["name"] for e in generator.exercises],
        "total": len(generator.exercises)
    }

@app.post("/api/v1/recommend/workout")
def generate_workout_legacy(payload: Dict[str, Any]):
    if generator is None:
        raise HTTPException(status_code=503, detail="Model not loaded.")
    try:
        plan = generator.generate(
            member_snapshot=payload,
            previous_plans=[],
            gym_equipment=None,
            seed=None
        )
        return {
            "splitType": plan["splitType"],
            "contraindicationsApplied": plan["contraindicationsApplied"],
            "suggestedSchedule": plan["weeklyPlan"],
            "coachingCues": {e["name"]: e["coachingNote"] for d in plan["weeklyPlan"] for e in d["exercises"]}
        }
    except Exception as err:
        raise HTTPException(status_code=500, detail=str(err))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("ml.api.app:app", host="127.0.0.1", port=8000, reload=False)

