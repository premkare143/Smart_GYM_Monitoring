import sys
sys.path.insert(0, '.')
from ml.src.generate import PlanGenerator

gen = PlanGenerator()

# 1. Beginner with active lower back pain
snap_injured = {
    'age': 28, 'bmi': 24.5, 'gender': 'male', 'fitnessLevel': 'beginner',
    'workoutExperience': 'none', 'fitnessGoal': 'general_fitness',
    'daysPerWeek': 3, 'injuries': [{'area': 'lower back', 'status': 'active'}]
}
p1 = gen.generate(snap_injured)
print('--- INJURED BEGINNER ---')
print('Split:', p1['splitType'])
print('Days count:', len(p1['weeklyPlan']))
spine_loading = {'barbell deadlift', 'barbell back squat', 'romanian deadlift', 'bent-over barbell row', 'good morning'}
has_spine = False
for d in p1['weeklyPlan']:
    ex_names = [e['name'] for e in d['exercises']]
    print(f"  {d['day']}: {d['focus']} ({len(d['exercises'])} exercises) -> {ex_names[:2]}")
    for en in ex_names:
        if en.lower() in spine_loading:
            has_spine = True
print('Has spine loading?:', has_spine)
assert len(p1['weeklyPlan']) == 7, "Must have exactly 7 days"
assert p1['weeklyPlan'][-1]['day'] == 'Sunday' and len(p1['weeklyPlan'][-1]['exercises']) == 0
assert not has_spine, "Injured member must not have spine loading exercises"

# 2. Advanced member
snap_adv = {
    'age': 25, 'bmi': 22.0, 'gender': 'female', 'fitnessLevel': 'advanced',
    'workoutExperience': 'more_than_3_years', 'fitnessGoal': 'muscle_building',
    'daysPerWeek': 5, 'injuries': []
}
p2 = gen.generate(snap_adv)
print('\n--- ADVANCED MEMBER ---')
print('Split:', p2['splitType'])
print('Days count:', len(p2['weeklyPlan']))
for d in p2['weeklyPlan']:
    print(f"  {d['day']}: {d['focus']} ({len(d['exercises'])} exercises)")
assert len(p2['weeklyPlan']) == 7, "Must have exactly 7 days"

# 3. Non-repetition test (3 generations)
print('\n--- NON-REPETITION (3 clicks) ---')
p_prev = []
for i in range(3):
    p = gen.generate(snap_adv, previous_plans=p_prev)
    print(f"Gen {i+1}: split={p['splitType']}, similarity={p['similarityToPrevious']}, attempts={p['attemptsTaken']}")
    p_prev.append(p)
