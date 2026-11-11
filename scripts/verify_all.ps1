# scripts/verify_all.ps1
# Master Verification Script for Smart Gym Management System
# Automates test suites for B1, C1, C3, C6, C2, B3, D, B2, B4, C4, B5

$ErrorActionPreference = "Continue"

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host " SMART GYM AUTOMATED MASTER VERIFICATION SUITE" -ForegroundColor Cyan
Write-Host " Date: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

$results = [ordered]@{}

function Run-Suite($name, $cmd) {
    Write-Host "`n------------------------------------------------------------" -ForegroundColor Yellow
    Write-Host " RUNNING: $name" -ForegroundColor Yellow
    Write-Host " Command: $cmd" -ForegroundColor Gray
    Write-Host "------------------------------------------------------------" -ForegroundColor Yellow
    
    $output = Invoke-Expression $cmd 2>&1
    $exitCode = $LASTEXITCODE
    Write-Host ($output -join "`n")
    
    if ($exitCode -eq 0) {
        Write-Host "-> RESULT: PASS" -ForegroundColor Green
        $results[$name] = "PASS"
    } else {
        Write-Host "-> RESULT: FAIL (exit code $exitCode)" -ForegroundColor Red
        $results[$name] = "FAIL"
    }
}

# 1. ML Microservice Health Check (D)
Run-Suite "ML Microservice GET /health (Port 8000)" "curl.exe -s -f http://127.0.0.1:8000/health"

# 2. ML Engine Direct Validation & Jaccard Non-Repetition (D)
Run-Suite "ML Generator & Safety Filters (D)" "py scripts/test_ml_generation.py"

# 3. New Member Isolation & Password Flow (B1 & C1)
Run-Suite "New Member Isolation & Temp Password (B1, C1)" "node scripts/test_b1_member_isolation.js"

# 4. Slot Booking & Concurrency Conflict Checks (C3)
Run-Suite "Atomic Slot Booking & Concurrency (C3)" "node scripts/test_c3_slots.js"

# 5. Health Locking, History Versioning & Trainer Isolation (B3, C6, C2)
Run-Suite "Health History Versioning & Access Control (B3, C6, C2)" "node scripts/test_b3_health_history.js"

# 6. Multi-version Workout Plans, Approval, Archival, Controlled Equipment, Today & Progress (B2, B4, C4, B5)
Run-Suite "Workout Plans Generation, Approval & Progress (B2, B4, C4, B5)" "node scripts/test_b2_plans.js"

# 7. Flutter Static Analysis & Unit Tests
Run-Suite "Flutter Member App flutter analyze" "flutter analyze smart_gym_member_app"
Run-Suite "Flutter Member App flutter test" "cd smart_gym_member_app; flutter test; cd .."

# Summary Table
Write-Host "`n=================================================================" -ForegroundColor Cyan
Write-Host " MASTER VERIFICATION SUMMARY TABLE" -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

$allPass = $true
foreach ($suite in $results.Keys) {
    $res = $results[$suite]
    if ($res -eq "PASS") {
        Write-Host ("  [PASS] " + $suite) -ForegroundColor Green
    } else {
        Write-Host ("  [FAIL] " + $suite) -ForegroundColor Red
        $allPass = $false
    }
}

Write-Host "=================================================================" -ForegroundColor Cyan
if ($allPass) {
    Write-Host " OVERALL STATUS: ALL TEST SUITES PASSED (100% GREEN)!" -ForegroundColor Green
} else {
    Write-Host " OVERALL STATUS: SOME SUITES FAILED" -ForegroundColor Red
}
Write-Host "=================================================================" -ForegroundColor Cyan

