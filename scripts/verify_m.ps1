# TASK M Verification Script (M1-M4)
$ErrorActionPreference = "Stop"

Write-Host "=== M1: Meat policy allowlist & diet generation ==="
C:\Users\PREM\AppData\Local\Python\bin\python.exe -c "
from collections import Counter
from ml.src.diet_generate import DietPlanGenerator
g = DietPlanGenerator()
ps = Counter()
for i in range(10):
    p = g.generate({'age':26,'gender':'male','heightCm':178,'weightKg':76,'goal':'muscle_gain','dietPreference':'non-vegetarian','allergies':[],'medicalConditions':[],'trainingDays':6}, seed=100+i*17)
    for d in p['days']:
        for m in d['meals']:
            for it in m['items']:
                ps[it.get('proteinSource','?')] += 1
assert ps['other_meat'] == 0
print('M1_ML_NONVEG_PASS:', dict(ps))
"

Write-Host "=== M1/M2/M3/M4: Backend safety & date math ==="
node -c backend\config\membership.js backend\models\Payment.js backend\models\PaymentClaim.js backend\models\PaymentSettings.js backend\models\SupplementRequest.js backend\models\SupplementSuggestion.js backend\helper\dietSafety.js backend\controllers\dietPlanController.js backend\routes\dietPlanRoutes.js backend\controllers\membershipController.js backend\routes\membershipRoutes.js
if ($LASTEXITCODE -ne 0) { exit 1 }

node -e "
const d = require('./backend/helper/dietSafety');
const m = require('./backend/controllers/membershipController');
if (!d.checkMeatPolicyViolation('beef curry')) process.exit(1);
if (!d.checkMeatPolicyViolation('pork sausage')) process.exit(1);
const s5 = d.generateSupplementSuggestions({allergies:[], dietPreference:'vegetarian', medicalConditions:['diabetes','kidney disease'], onMedication:true, goal:'general_fitness', age:52, trainingDays:5}, null);
if (!s5.consultDoctor || s5.items.length !== 0) process.exit(1);
const s6 = d.generateSupplementSuggestions({allergies:[], dietPreference:'non-vegetarian', medicalConditions:[], goal:'general_fitness', age:17, trainingDays:5}, null);
if (!s6.consultDoctor || s6.items.length !== 0) process.exit(1);
const now = new Date(); const DAY = 86400000;
if (m.computeStatusFromEndDate(new Date(now.getTime()+4*DAY), now).status !== 'Due soon') process.exit(1);
if (m.computeStatusFromEndDate(new Date(now.getTime()-5*DAY), now).status !== 'Overdue') process.exit(1);
if (m.computeStatusFromEndDate(new Date(now.getTime()-6*DAY), now).status !== 'Deactivated') process.exit(1);
console.log('M1_M2_M3_M4_ALL_PASS');
"
