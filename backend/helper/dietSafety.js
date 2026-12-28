const fs = require("fs");
const path = require("path");

const ALLERGEN_MAP_PATH = path.join(__dirname, "..", "..", "ml", "data", "allergen_map.json");
const SUPPLEMENT_CATALOG_PATH = path.join(__dirname, "..", "..", "ml", "data", "supplement_catalog.json");
const MEAT_POLICY_PATH = path.join(__dirname, "..", "..", "ml", "data", "meat_policy.json");

let allergenMap = {};
let supplementCatalog = [];
let meatPolicy = { banned_keywords: [], organ_keywords: [], ambiguous_meat_keywords: [] };

try {
  allergenMap = JSON.parse(fs.readFileSync(ALLERGEN_MAP_PATH, "utf8"));
} catch (_e) {
  allergenMap = {};
}

try {
  supplementCatalog = JSON.parse(fs.readFileSync(SUPPLEMENT_CATALOG_PATH, "utf8"));
} catch (_e) {
  supplementCatalog = [];
}

try {
  meatPolicy = JSON.parse(fs.readFileSync(MEAT_POLICY_PATH, "utf8"));
} catch (_e) {
  meatPolicy = { banned_keywords: [], organ_keywords: [], ambiguous_meat_keywords: [] };
}

function normList(val) {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val.flatMap((v) => normList(v));
  }
  return String(val)
    .split(/[,;/|]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s && !["none", "no", "n/a", "nil", "-"].includes(s));
}

function expandAllergens(allergies) {
  const set = new Set();
  for (const a of normList(allergies)) {
    set.add(a);
    if (a === "milk" || a === "dairy") {
      set.add("milk");
      set.add("dairy");
    }
    if (a === "wheat" || a === "gluten") {
      set.add("wheat");
      set.add("gluten");
    }
    if (a === "nuts" || a === "tree nuts") {
      set.add("nuts");
      set.add("tree nuts");
    }
  }
  return set;
}

function findMatchingAllergen(foodName, userAllergies) {
  const lower = String(foodName || "").toLowerCase();
  const userSet = expandAllergens(userAllergies);
  for (const allergen of userSet) {
    const keywords = allergenMap[allergen] || [allergen];
    for (const kw of keywords) {
      const escaped = kw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\\b${escaped}\\b`, "i");
      if (re.test(lower)) {
        return allergen;
      }
    }
  }
  return null;
}

function checkDietPreferenceViolation(foodName, dietPreference) {
  const pref = String(dietPreference || "vegetarian").toLowerCase();
  const lower = String(foodName || "").toLowerCase();
  const meatFish = ["chicken", "mutton", "goat", "beef", "pork", "fish", "prawn", "shrimp", "crab", "lobster", "turkey", "duck", "lamb", "bacon", "sausage", "tuna", "salmon", "rohu", "katla"];
  const eggKw = ["egg", "anda", "omelette", "omelet"];
  const dairyKw = ["milk", "paneer", "curd", "dahi", "yogurt", "ghee", "butter", "cheese", "cream", "khoa", "khoya", "lassi", "whey", "casein", "honey"];

  if (pref === "vegan") {
    if ([...meatFish, ...eggKw, ...dairyKw].some((k) => new RegExp(`\\b${k}\\b`, "i").test(lower))) {
      return `Food "${foodName}" is not allowed on a vegan diet.`;
    }
  } else if (pref === "vegetarian" || pref === "veg") {
    if ([...meatFish, ...eggKw].some((k) => new RegExp(`\\b${k}\\b`, "i").test(lower))) {
      return `Food "${foodName}" is not allowed on a vegetarian diet.`;
    }
  } else if (pref === "eggetarian") {
    if (meatFish.some((k) => new RegExp(`\\b${k}\\b`, "i").test(lower))) {
      return `Food "${foodName}" is not allowed on an eggetarian diet.`;
    }
  }
  return null;
}

function checkMeatPolicyViolation(foodName, proteinSource) {
  const lower = String(foodName || "").toLowerCase();
  if (lower.includes("horse gram") || lower.includes("bombay duck") || lower.includes("ghee buffalo") || lower.includes("milk, whole, buffalo") || lower.includes("mushroom")) {
    return null;
  }
  if (String(proteinSource || "").toLowerCase() === "other_meat") {
    return `This food is not allowed in this gym's diet policy: ${foodName}.`;
  }
  const banned = [
    ...(meatPolicy.banned_keywords || []),
    ...(meatPolicy.organ_keywords || []),
    ...(meatPolicy.ambiguous_meat_keywords || []),
    "pigeon", "guinea fowl",
  ];
  for (const kw of banned) {
    const escaped = String(kw).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(lower)) {
      return `This food is not allowed in this gym's diet policy: ${foodName}.`;
    }
  }
  return null;
}

function validateMealsAgainstSafety(days, healthSnapshot) {
  const allergies = healthSnapshot?.allergies || [];
  const dietPreference = healthSnapshot?.dietPreference || "vegetarian";
  for (const day of days || []) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        const meatErr = checkMeatPolicyViolation(item.food, item.proteinSource);
        if (meatErr) return meatErr;
        const hit = findMatchingAllergen(item.food, allergies);
        if (hit) {
          return `Contains allergen: ${hit} (${item.food})`;
        }
        const prefErr = checkDietPreferenceViolation(item.food, dietPreference);
        if (prefErr) {
          return prefErr;
        }
      }
    }
  }
  return null;
}

function recomputePlanTotals(days) {
  return (days || []).map((day) => {
    let dayCal = 0;
    let dayP = 0;
    let dayC = 0;
    let dayF = 0;
    const meals = (day.meals || []).map((meal) => {
      let mCal = 0;
      let mP = 0;
      let mC = 0;
      let mF = 0;
      for (const it of meal.items || []) {
        mCal += Number(it.calories || 0);
        mP += Number(it.proteinG || 0);
        mC += Number(it.carbsG || 0);
        mF += Number(it.fatG || 0);
      }
      dayCal += mCal;
      dayP += mP;
      dayC += mC;
      dayF += mF;
      return {
        ...meal,
        totalCalories: Math.round(mCal),
        totalProteinG: Number(mP.toFixed(1)),
        totalCarbsG: Number(mC.toFixed(1)),
        totalFatG: Number(mF.toFixed(1)),
      };
    });
    return {
      ...day,
      meals,
      totalCalories: Math.round(dayCal),
      totalProteinG: Number(dayP.toFixed(1)),
      totalCarbsG: Number(dayC.toFixed(1)),
      totalFatG: Number(dayF.toFixed(1)),
    };
  });
}

function validateSupplementsAgainstSafety(items, snapshot) {
  const userAllergens = expandAllergens(snapshot?.allergies);
  const dietPref = String(snapshot?.dietPreference || "vegetarian").toLowerCase().replace(/_/g, "-");
  for (const it of items || []) {
    const nameL = String(it.name || "").toLowerCase();
    // Meat policy: block bovine/porcine/beef/pork/gelatin for non-permitted sources
    if (/\b(bovine|porcine|beef|pork)\b/i.test(nameL)) {
      return `Supplement "${it.name}" is not allowed in this gym's diet policy.`;
    }
    if (dietPref === "vegan" && /\b(whey|casein|milk|dairy|gelatin|fish|honey|marine collagen)\b/i.test(nameL)) {
      return `Supplement "${it.name}" is not allowed on a vegan diet.`;
    }
    if ((dietPref === "vegetarian" || dietPref === "veg") && /\b(fish oil|gelatin|marine collagen|meat|chicken)\b/i.test(nameL)) {
      return `Supplement "${it.name}" is not allowed on a vegetarian diet.`;
    }
    // Check catalog allergens + keyword allergens
    const catEntry = supplementCatalog.find((s) => s.id === it.id || s.name.toLowerCase() === nameL);
    if (catEntry) {
      const hit = (catEntry.allergens || []).find((a) => userAllergens.has(a.toLowerCase()));
      if (hit) return `Contains allergen: ${hit} (${it.name})`;
    }
    const nameHit = findMatchingAllergen(it.name, snapshot?.allergies);
    if (nameHit) return `Contains allergen: ${nameHit} (${it.name})`;
  }
  return null;
}

function generateSupplementSuggestions(snapshot, approvedDietPlan, reqSafety = {}) {
  const userAllergens = expandAllergens(snapshot.allergies);
  const conditions = normList(snapshot.medicalConditions || snapshot.conditions);
  const dietPref = String(snapshot.dietPreference || "vegetarian").toLowerCase().replace(/_/g, "-");
  const goal = String(snapshot.goal || "general_fitness").toLowerCase();
  const age = Number(snapshot.age || 25);
  const trainingDays = Number(snapshot.trainingDays || 5);
  const onMedication =
    Boolean(snapshot.onMedication) ||
    Boolean(reqSafety.medicationFlag) ||
    conditions.some((c) => c.includes("medication"));
  const pregnant =
    String(reqSafety.pregnantOrBreastfeeding || "").toLowerCase() === "yes" ||
    conditions.some((c) => c.includes("pregnan") || c.includes("breastfeed"));

  // Compute global consult-doctor triggers (M2: return NO items if any applies)
  const consultReasons = [];
  if (pregnant) consultReasons.push("pregnancy/breastfeeding");
  if (conditions.some((c) => c.includes("kidney") || c.includes("renal"))) consultReasons.push("kidney condition");
  if (conditions.some((c) => c.includes("liver") || c.includes("hepatic"))) consultReasons.push("liver condition");
  if (conditions.some((c) => c.includes("heart") || c.includes("cardiac"))) consultReasons.push("heart condition");
  if (conditions.some((c) => c.includes("diabetes")) && onMedication) consultReasons.push("diabetes on medication");
  if (onMedication) consultReasons.push("on medication");
  if (age < 18) consultReasons.push("age under 18");

  if (consultReasons.length > 0) {
    return {
      items: [],
      excludedForSafety: consultReasons.map((r) => `All supplements withheld: ${r}`),
      consultDoctor: true,
      doctorConsultRequired: true,
      doctorMessage: "Please consult your doctor or dietitian before taking supplements.",
      disclaimer: "Not medical advice. Check with your dietitian or doctor.",
    };
  }

  const cautionFlags = new Set();
  if (age > 60) cautionFlags.add("over_60");

  // Protein gap from approved diet plan if present
  let proteinGap = 25;
  if (approvedDietPlan && approvedDietPlan.targets?.dailyProteinG && approvedDietPlan.days?.length) {
    const avgP =
      approvedDietPlan.days.reduce((sum, d) => sum + Number(d.totalProteinG || 0), 0) /
      approvedDietPlan.days.length;
    proteinGap = Math.max(0, Math.round(approvedDietPlan.targets.dailyProteinG - avgP));
  }

  const items = [];
  const excludedForSafety = [];

  for (const sup of supplementCatalog) {
    if (Array.isArray(sup.dietAllowed) && !sup.dietAllowed.includes(dietPref)) {
      excludedForSafety.push(`${sup.name} (diet preference: ${dietPref})`);
      continue;
    }
    const hitAllergen = (sup.allergens || []).find((a) => userAllergens.has(a.toLowerCase()));
    if (hitAllergen) {
      excludedForSafety.push(`${sup.name} (allergen: ${hitAllergen})`);
      continue;
    }
    const hitCaution = (sup.doctorCautionConditions || []).find((f) => cautionFlags.has(f));
    if (hitCaution) {
      excludedForSafety.push(`${sup.name} (requires doctor review: ${hitCaution})`);
      continue;
    }

    if (sup.id === "whey_protein" && (dietPref === "vegan" || userAllergens.has("milk"))) continue;
    if (sup.id === "plant_protein" && dietPref === "non-vegetarian" && !userAllergens.has("milk")) continue;
    if (sup.id === "omega3_fish_oil" && (dietPref === "vegan" || dietPref === "vegetarian")) continue;
    if (sup.id === "omega3_algae" && dietPref === "non-vegetarian" && !userAllergens.has("fish")) continue;

    const reason = (sup.reasonTemplate || "")
      .replace("{gap}", String(proteinGap))
      .replace("{goal}", goal.replace(/_/g, " "))
      .replace("{trainingDays}", String(trainingDays))
      .replace("{dietPreference}", dietPref);

    items.push({
      id: sup.id,
      name: sup.name,
      category: sup.category,
      reason,
      doseRange: sup.doseRange,
      whenToTake: sup.whenToTake,
      caution: age > 60 ? "Check with your doctor given age over 60." : "",
      disclaimer: "Not medical advice. Check with your dietitian or doctor.",
    });
  }

  return {
    items,
    excludedForSafety,
    consultDoctor: false,
    doctorConsultRequired: false,
    doctorMessage: null,
    disclaimer: "Not medical advice. Check with your dietitian or doctor.",
  };
}

module.exports = {
  normList,
  findMatchingAllergen,
  checkDietPreferenceViolation,
  checkMeatPolicyViolation,
  validateMealsAgainstSafety,
  validateSupplementsAgainstSafety,
  recomputePlanTotals,
  generateSupplementSuggestions,
};
