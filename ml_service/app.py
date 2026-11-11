from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from workout_engine import (
    WorkoutRecommendationRequest,
    WorkoutRecommendationResponse,
    generate_workout_plan,
    get_exercise_catalog,
)

app = FastAPI(
    title="Smart Gym Management System — ML Microservice",
    version="1.0.0",
    description="Microservice providing machine learning & rule-gated recommendation generation for SGMS.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "SGMS Python ML Microservice",
        "port": 8000,
    }

@app.get("/api/v1/recommend/catalog")
def recommend_catalog():
    try:
        return get_exercise_catalog()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/recommend/workout", response_model=WorkoutRecommendationResponse)
def recommend_workout(payload: WorkoutRecommendationRequest):
    try:
        return generate_workout_plan(payload)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=False)

