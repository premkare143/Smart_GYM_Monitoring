# TASK SPEC: Workout Streak with Attendance (Feature 1) & Automatic Progressive Overload (Feature 2)

Strict order: Steps 0 to 10.
- Feature 1: Snapchat-style workout streak (`MIN_COMPLETION_RATIO = 0.5`, `STREAK_SHIELDS_PER_WEEK = 1`, `GYM_TIMEZONE`, milestones 3/7/14/30/60/100) with Member Streak screen, Trainer attendance columns & Progress tab calendar, Owner Attendance page & CSV export.
- Feature 2: Automatic progressive overload (`OVERLOAD_WINDOW = 3`, `MIN_DAYS_BETWEEN_CHANGES = 14`, `MAX_VOLUME_GAIN = 0.5`, weekly cap 2/day & 6/week), immutable base plans, `source = "progression"` new approved plan versions, `ProgressionEvent`, `ExerciseRating`, Trainer controls (Auto progression switch, Hold, Revert), Owner read-only panel & overview.
- Safety: Never change Owner password, never wipe data, never delete plans/logs/payments/requests, enforce all rules server-side, never print `.env` secrets.
