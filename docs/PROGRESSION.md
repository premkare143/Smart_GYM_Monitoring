# Automatic Progressive Overload (`docs/PROGRESSION.md`)

All constants live in `backend/config/gym.js`. Evaluation runs after every completed workout and is idempotent per `(memberId, date)`.

## 1. Constants & Limits
| Constant | Default | Purpose |
| --- | --- | --- |
| `OVERLOAD_WINDOW` | `3` | Completed sessions before evaluating |
| `MIN_DAYS_BETWEEN_CHANGES` | `14` | Cooldown days per exercise |
| `MAX_VOLUME_GAIN` | `0.5` | +50% lifetime sets × reps cap over base plan |
| `DAILY_CHANGE_CAP` | `2` | Max exercises changed per workout day |
| `WEEKLY_CHANGE_CAP` | `6` | Max exercises changed per 7-day window |
| `RECOVERED_INJURY_CAUTION_WEEKS` | `12` | Caution window for recovered injuries |

| Level | `setsMax` | `repsMax` | `baseReps` |
| --- | --- | --- | --- |
| Beginner | 3 | 12 | 8 |
| Intermediate | 4 | 15 | 10 |
| Advanced | 5 | 20 | 10 |
| Compound (strength/muscle) | ≥5 | 10 | 10 |

Rest ranges (step 15s; weight loss / general fitness decreases by 5s):
- Compound: 60–180 s
- Isolation: 30–90 s
- Core / Mobility: 20–60 s

## 2. Change Order (one change at a time per exercise)
1. **Reps +1** up to `repsMax`.
2. **Sets +1** up to `setsMax` and reset reps to `baseReps`.
3. **Rest adjustment** by goal (weight loss/general fitness: −5 s down to min; compound strength/muscle: +15 s up to max).

## 3. Safety & Controls
- **Skipped/Paused:** Inactive members, active injuries matching exercise, under-18 (base ceiling −1), 7+ days inactive, held exercises, `trainerSetUntil` cooldown, or any `"too_hard"` rating in the window.
- **Auto-hold:** 2 `"too_hard"` ratings automatically hold the exercise and notify the trainer.
- **Trainer controls:** Auto progression toggle (`PUT /api/progression/trainer/members/:id/progression-settings`), Hold/Resume (`POST .../hold`), Revert to previous approved version (`POST .../revert`).
- **Owner:** Read-only overview and member timeline (`GET /api/progression/owner/progression/summary`, `GET /api/progression/owner/members/:id/progression-events`).
- **Immutable history:** Every progression archives the previous plan, creates a new `WorkoutPlan` (`source: "progression"`, `autoApproved: true`, `basedOnPlanId`), and logs an immutable `ProgressionEvent`.
