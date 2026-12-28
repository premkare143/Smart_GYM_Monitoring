# TASK P Verification Script
$ErrorActionPreference = "Stop"

Write-Host "=== P1-P4 Syntax Check ==="
node -c backend\index.js backend\controllers\memberController.js backend\controllers\workoutPlanController.js backend\controllers\dietPlanController.js backend\models\HandoverRecord.js backend\helper\handover.js backend\controllers\handoverController.js backend\routes\handoverRoutes.js scripts\backfill_handovers.js
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "=== P1-P4 Code Guards Check ==="
node -e "
const fs = require('fs');
const mc = fs.readFileSync('backend/controllers/memberController.js','utf8');
const wpc = fs.readFileSync('backend/controllers/workoutPlanController.js','utf8');
const dpc = fs.readFileSync('backend/controllers/dietPlanController.js','utf8');
if (!mc.includes('PERSONAL_INFO_LOCKED')) throw new Error('Missing PERSONAL_INFO_LOCKED');
if (!wpc.includes('Owner has read-only access to plans.')) throw new Error('Missing Owner RO guard in workoutPlanController');
if (!dpc.includes('Owner has read-only access to plans.')) throw new Error('Missing Owner RO guard in dietPlanController');
console.log('TASK_P_GUARDS_PASS');
"
