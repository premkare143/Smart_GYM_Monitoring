const fs = require("fs");
const path = require("path");

const INJURY_MAP_PATH = path.join(__dirname, "..", "..", "ml", "data", "injury_map.json");
const RECOVERED_INJURY_CAUTION_WEEKS = 12;
const MIN_EXERCISES_BEGINNER = 4;
const MIN_EXERCISES_OTHER = 5;
const MAX_EXERCISES_PER_DAY = 8;

let injuryConfig = { RECOVERED_INJURY_CAUTION_WEEKS: 12, areas: {} };
try {
  injuryConfig = JSON.parse(fs.readFileSync(INJURY_MAP_PATH, "utf8"));
} catch (_e) {
  injuryConfig = { RECOVERED_INJURY_CAUTION_WEEKS: 12, areas: {} };
}

// Safe fallback exercise bank grouped by muscle focus (used only to replace excluded days)
const SAFE_REPLACEMENT_BANK = [
  { name: "Dumbbell Bench Press", muscleGroup: "Chest", equipment: ["Dumbbell", "Bench"] },
  { name: "Cable Chest Fly", muscleGroup: "Chest", equipment: ["Cable Machine"] },
  { name: "Seated Cable Row", muscleGroup: "Back", equipment: ["Cable Machine"] },
  { name: "Lat Pulldown", muscleGroup: "Back", equipment: ["Lat Pulldown Machine"] },
  { name: "Seated Dumbbell Shoulder Press", muscleGroup: "Shoulders", equipment: ["Dumbbell", "Bench"] },
  { name: "Cable Lateral Raise", muscleGroup: "Shoulders", equipment: ["Cable Machine"] },
  { name: "Dumbbell Bicep Curl", muscleGroup: "Biceps", equipment: ["Dumbbell"] },
  { name: "Cable Tricep Pushdown", muscleGroup: "Triceps", equipment: ["Cable Machine"] },
  { name: "Seated Hammer Curl", muscleGroup: "Biceps", equipment: ["Dumbbell"] },
  { name: "Rope Face Pull", muscleGroup: "Shoulders", equipment: ["Cable Machine"] },
  { name: "Dead Bug", muscleGroup: "Core", equipment: ["No equipment"] },
  { name: "Bird Dog", muscleGroup: "Core", equipment: ["No equipment"] },
  { name: "Plank Hold", muscleGroup: "Core", equipment: ["No equipment"] },
  { name: "Side Plank", muscleGroup: "Core", equipment: ["No equipment"] },
  { name: "Seated Torso Twist", muscleGroup: "Core", equipment: ["No equipment"] },
  { name: "Cat-Cow Mobility Flow", muscleGroup: "Mobility", equipment: ["No equipment"] },
  { name: "Wall Angel Stretch", muscleGroup: "Mobility", equipment: ["No equipment"] },
  { name: "Band Pull-Apart", muscleGroup: "Upper Back", equipment: ["Resistance Band"] },
];

const REPLACEMENT_FOCUSES = [
  "Upper Body (Chest & Triceps)",
  "Back & Biceps",
  "Shoulders & Core",
  "Arms & Core Variation",
  "Upper Back & Mobility",
  "Core & Low-Impact Mobility",
];

function normalizeArea(area) {
  const s = String(area || "").trim().toLowerCase().replace(/[_-]+/g, " ");
  if (injuryConfig.areas[s]) return s;
  if (s.includes("knee")) return "knee";
  if (s.includes("lower back") || s.includes("lumbar")) return "lower back";
  if (s.includes("upper back") || s.includes("thoracic")) return "upper back";
  if (s.includes("thigh") || s.includes("quad")) return "thigh";
  if (s.includes("hamstring")) return "hamstring";
  if (s.includes("calf") || s.includes("calves")) return "calf";
  if (s.includes("ankle")) return "ankle";
  if (s.includes("foot") || s.includes("feet")) return "foot";
  if (s.includes("leg")) return "leg";
  if (s.includes("hip")) return "hip";
  if (s.includes("neck")) return "neck";
  if (s.includes("shoulder") || s.includes("rotator")) return "shoulder";
  if (s.includes("elbow")) return "elbow";
  if (s.includes("wrist")) return "wrist";
  if (s.includes("chest") || s.includes("pec")) return "chest";
  return "other";
}

function getActiveInjuries(injuries) {
  const out = [];
  for (const inj of injuries || []) {
    if (typeof inj === "string") {
      if (inj.trim() && inj.trim().toLowerCase() !== "none") {
        out.push({ area: normalizeArea(inj), raw: inj });
      }
      continue;
    }
    const status = String(inj?.status || "active").toLowerCase();
    if (status === "active" || status === "current" || inj?.active === true) {
      out.push({ area: normalizeArea(inj.area || inj.name || inj.bodyPart), raw: inj.area || inj.name || "" });
    }
  }
  return out;
}

function getRecentlyRecoveredInjuries(injuries) {
  const cutoff = Date.now() - RECOVERED_INJURY_CAUTION_WEEKS * 7 * 24 * 3600 * 1000;
  const out = [];
  for (const inj of injuries || []) {
    if (!inj || typeof inj !== "object") continue;
    const status = String(inj.status || "").toLowerCase();
    if (status === "recovered" || status === "healed") {
      const recoveredAt = inj.recoveredDate ? new Date(inj.recoveredDate).getTime() : Date.now();
      if (recoveredAt >= cutoff) {
        out.push({ area: normalizeArea(inj.area || inj.name || inj.bodyPart) });
      }
    }
  }
  return out;
}

function checkExerciseInjuryConflict(exercise, activeInjuries) {
  const nameL = String(exercise?.name || "").toLowerCase();
  const mgL = String(exercise?.muscleGroup || exercise?.primaryMuscle || "").toLowerCase();

  for (const inj of activeInjuries) {
    const rule = injuryConfig.areas[inj.area];
    if (!rule) continue;
    for (const grp of rule.excludedMuscleGroups || []) {
      if (mgL.includes(grp.toLowerCase())) return inj.area;
    }
    for (const kw of rule.excludedKeywords || []) {
      const escaped = kw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${escaped}\\b`, "i").test(nameL)) return inj.area;
    }
  }
  return null;
}

function validateWorkoutAgainstInjuries(days, injuries) {
  const active = getActiveInjuries(injuries);
  if (!active.length) return null;
  for (const day of days || []) {
    for (const ex of day.exercises || []) {
      const conflictArea = checkExerciseInjuryConflict(ex, active);
      if (conflictArea) return `Conflicts with active injury: ${conflictArea} (${ex.name})`;
    }
  }
  return null;
}

function computeExerciseVolume(ex, idx, profile) {
  const nameL = String(ex?.name || "").toLowerCase();
  const mgL = String(ex?.muscleGroup || "").toLowerCase();
  const goal = String(profile?.goal || "general_fitness").toLowerCase();
  const level = String(profile?.fitnessLevel || profile?.experience || "beginner").toLowerCase();
  const age = Number(profile?.age || 25);
  const hasRecovered = Boolean(profile?.hasRecoveredInjury);

  const isCore = /abs|core|oblique|plank|crunch|mobility|stretch|dead bug|bird dog/.test(`${nameL} ${mgL}`);
  const isCompound = /press|row|pull-up|pullup|pulldown|squat|deadlift|lunge|dip|bench|thrust/.test(nameL);

  let sets, reps, restSeconds;
  if (isCore) {
    sets = 2 + (idx % 2);
    reps = 12 + (idx % 3) * 4;
    restSeconds = 30 + (idx % 2) * 15;
  } else if (isCompound) {
    if (goal.includes("strength")) {
      sets = level.includes("adv") ? 5 : 4;
      reps = 5 + (idx % 3);
      restSeconds = 120 + (idx % 3) * 30;
    } else if (goal.includes("muscle") || goal.includes("hypertrophy") || goal.includes("gain")) {
      sets = level.includes("beg") ? 3 : 4;
      reps = 8 + (idx % 3) * 2;
      restSeconds = 90 + (idx % 3) * 15;
    } else {
      sets = 3;
      reps = 10 + (idx % 3) * 2;
      restSeconds = 60 + (idx % 3) * 15;
    }
  } else {
    if (goal.includes("strength")) {
      sets = 3;
      reps = 8 + (idx % 3) * 2;
      restSeconds = 60 + (idx % 2) * 15;
    } else {
      sets = level.includes("beg") ? 2 : 3 + (idx % 2);
      reps = 10 + (idx % 3) * 2;
      restSeconds = 45 + (idx % 3) * 15;
    }
  }

  if (level.includes("beg") && sets > 3) sets -= 1;
  if (age >= 50 || hasRecovered) {
    sets = Math.max(2, sets - 1);
    restSeconds += 15;
  }
  return { sets, reps, restSeconds };
}

function applyVolumeVariety(days, profile) {
  return (days || []).map((day) => {
    if (!day.exercises || day.exercises.length === 0) return day;
    const exercises = day.exercises.map((ex, idx) => ({
      ...ex,
      ...computeExerciseVolume(ex, idx, profile),
    }));
    return { ...day, exercises };
  });
}

function replaceInjuredDays(days, injuries, profile) {
  const active = getActiveInjuries(injuries);
  const level = String(profile?.fitnessLevel || profile?.experience || "beginner").toLowerCase();
  const minCount = level.includes("beg") ? MIN_EXERCISES_BEGINNER : MIN_EXERCISES_OTHER;

  const excludedGroups = Array.from(
    new Set(active.flatMap((a) => injuryConfig.areas[a.area]?.excludedMuscleGroups || []))
  );
  const safePool = SAFE_REPLACEMENT_BANK.filter((ex) => !checkExerciseInjuryConflict(ex, active));
  const replacedDays = [];

  const updatedDays = (days || []).map((day, dIdx) => {
    const isSunday = String(day.day || "").toLowerCase() === "sunday";
    if (isSunday) {
      return { ...day, focus: "Rest day", exercises: [] };
    }

    const kept = (day.exercises || []).filter((ex) => !checkExerciseInjuryConflict(ex, active));
    let focus = day.focus || "Training";
    let wasReplaced = kept.length < (day.exercises || []).length && kept.length < minCount;

    if (kept.length < minCount) {
      wasReplaced = true;
      const used = new Set(kept.map((e) => String(e.name || "").toLowerCase()));
      for (let i = 0; i < safePool.length && kept.length < Math.min(minCount, MAX_EXERCISES_PER_DAY); i++) {
        const cand = safePool[(dIdx * 3 + i) % safePool.length];
        if (!used.has(cand.name.toLowerCase())) {
          used.add(cand.name.toLowerCase());
          kept.push({ ...cand });
        }
      }
      focus = REPLACEMENT_FOCUSES[dIdx % REPLACEMENT_FOCUSES.length];
      replacedDays.push(`${day.day} → ${focus}`);
    }

    return {
      ...day,
      focus,
      exercises: kept.slice(0, MAX_EXERCISES_PER_DAY).map((ex, idx) => ({
        ...ex,
        ...computeExerciseVolume(ex, idx, profile),
      })),
    };
  });

  const injuryNote = active.length
    ? `Active injury: ${active.map((a) => a.area).join(", ")}. Excluded: ${excludedGroups.join(", ") || "none"}.` +
      (replacedDays.length ? ` Replaced days: ${replacedDays.join("; ")}.` : "")
    : null;

  return { days: updatedDays, injuryNote, excludedGroups, replacedDays };
}

module.exports = {
  RECOVERED_INJURY_CAUTION_WEEKS,
  MIN_EXERCISES_BEGINNER,
  MIN_EXERCISES_OTHER,
  MAX_EXERCISES_PER_DAY,
  normalizeArea,
  getActiveInjuries,
  getRecentlyRecoveredInjuries,
  checkExerciseInjuryConflict,
  validateWorkoutAgainstInjuries,
  computeExerciseVolume,
  applyVolumeVariety,
  replaceInjuredDays,
};
