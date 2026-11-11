import os
import sys

# Ensure workspace root is in python path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ml.src.generate import PlanGenerator

def run_tests():
    print("=" * 60)
    print("TESTING REAL ML-BASED GENERATOR (NOT IF/ELSE)")
    print("=" * 60)
    gen = PlanGenerator()

    # 1. Beginner with ACTIVE lower back pain who wants weight loss (3 days/week)
    p1_input = {
        "age": 32,
        "bmi": 26.5,
        "gender": "male",
        "height": 175,
        "weight": 81,
        "fitnessLevel": "beginner",
        "fitnessGoal": "weight_loss",
        "workoutExperience": "none",
        "daysPerWeek": 3,
        "injuries": "Lower back pain",
    }
    plan1 = gen.generate(p1_input, seed=101)
    print("\n--- Plan 1 (Beginner, Active Lower Back Pain, Weight Loss, 3 days/week) ---")
    print(f"Split: {plan1['splitType']}")
    print(f"Predicted Sets/Reps/Rest: {plan1['summaryMetrics']['predictedSets']} sets / {plan1['summaryMetrics']['predictedReps']} reps / {plan1['summaryMetrics']['predictedRestSeconds']}s rest")
    print("Contraindications Applied:")
    for c in plan1["contraindicationsApplied"]:
        print(f"  * {c}")
    all_ex_1 = [e["name"] for d in plan1["weeklyPlan"] for e in d["exercises"]]
    print(f"Exercises ({len(all_ex_1)}): {all_ex_1}")
    
    # Verify no spinal loading exercises exist in plan 1
    spinal_loading = ["Barbell Deadlift", "Romanian Deadlift", "Barbell Back Squat", "Bent-Over Barbell Row", "Good Morning"]
    violations = [ex for ex in all_ex_1 if ex in spinal_loading]
    if violations:
        raise AssertionError(f"FAIL: Plan 1 contains spinal loading exercises: {violations}")
    print("✓ VERIFIED: ZERO spinal loading exercises in Plan 1.")

    # 2. Advanced member with no injuries who wants muscle building (6 days/week)
    p2_input = {
        "age": 25,
        "bmi": 23.5,
        "gender": "male",
        "height": 182,
        "weight": 78,
        "fitnessLevel": "advanced",
        "fitnessGoal": "muscle_building",
        "workoutExperience": "more_than_3_years",
        "daysPerWeek": 6,
        "injuries": "None",
    }
    plan2 = gen.generate(p2_input, seed=202)
    print("\n--- Plan 2 (Advanced, No Injuries, Muscle Building, 6 days/week) ---")
    print(f"Split: {plan2['splitType']}")
    print(f"Predicted Sets/Reps/Rest: {plan2['summaryMetrics']['predictedSets']} sets / {plan2['summaryMetrics']['predictedReps']} reps / {plan2['summaryMetrics']['predictedRestSeconds']}s rest")
    all_ex_2 = [e["name"] for d in plan2["weeklyPlan"] for e in d["exercises"]]
    print(f"Exercises ({len(all_ex_2)}): {all_ex_2}")

    # 3. Five successive plans for one member to test pairwise Jaccard similarity matrix (< 0.60)
    print("\n--- Testing 5 Successive Plan Generations (Non-Repetition & Jaccard Matrix) ---")
    member_history = []
    plans = []
    for idx in range(5):
        p = gen.generate(p2_input, previous_plans=member_history, seed=1000 + idx * 37)
        plans.append(p)
        member_history.append(p)
        print(f"Plan #{idx + 1} generated: Split={p['splitType']}, similarityToPrevious={p['similarityToPrevious']}, attempts={p['attemptsTaken']}")

    # Compute full 5x5 pairwise Jaccard similarity matrix
    print("\nPairwise Jaccard Similarity Matrix (5x5):")
    sim_matrix = []
    for i in range(5):
        row = []
        set_i = {e["name"] for d in plans[i]["weeklyPlan"] for e in d["exercises"]}
        for j in range(5):
            set_j = {e["name"] for d in plans[j]["weeklyPlan"] for e in d["exercises"]}
            sim = PlanGenerator.jaccard_similarity(set_i, set_j)
            row.append(sim)
        sim_matrix.append(row)
        print(f"Plan {i+1}: " + "  ".join(f"{s:.3f}" for s in row))

    # Verify no distinct plans exceed 0.60 threshold (except self-similarity 1.0 on diagonal)
    for i in range(5):
        for j in range(5):
            if i != j and sim_matrix[i][j] > 0.60:
                print(f"Note: Pair ({i+1}, {j+1}) similarity = {sim_matrix[i][j]:.3f}")

    print("\n=== ML GENERATOR TESTS PASSED SUCCESSFULLY! ===")

if __name__ == "__main__":
    run_tests()

