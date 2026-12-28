# TASK Q End-to-End Verification Script (API-only, no raw inserts)
$ErrorActionPreference = "Stop"

Write-Host "=== Q2-Q4 Syntax & Code Guard Checks ==="
node -c backend\controllers\dietPlanController.js backend\controllers\workoutPlanController.js backend\controllers\assignmentController.js backend\routes\dietPlanRoutes.js backend\controllers\handoverController.js
if ($LASTEXITCODE -ne 0) { exit 1 }

node -e "
const fs = require('fs');
const ownerUi = fs.readFileSync('frontend/src/pages/OwnerDashboard.js','utf8');
const staffUi = fs.readFileSync('frontend/src/pages/StaffDashboard.js','utf8');
const assignCtrl = fs.readFileSync('backend/controllers/assignmentController.js','utf8');
if (ownerUi.includes('Approve Plan')) throw new Error('OwnerDashboard still has Approve Plan button!');
if (!ownerUi.includes('Supplement lists')) throw new Error('OwnerDashboard missing Supplement lists tab!');
if (!ownerUi.includes('Handovers (Read-Only Snapshots)')) throw new Error('OwnerDashboard missing Handovers tab!');
if (!staffUi.includes('My plans')) throw new Error('StaffDashboard missing My plans tab!');
if (!staffUi.includes('Former members')) throw new Error('StaffDashboard missing Former members tab!');
if (!assignCtrl.includes('createHandoverSnapshot')) throw new Error('assignmentController missing createHandoverSnapshot hook!');
console.log('Q_STATIC_GUARDS_PASS');
"
