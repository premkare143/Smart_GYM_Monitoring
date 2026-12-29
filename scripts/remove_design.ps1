# scripts/remove_design.ps1
# Disables the new presentation design layer for both Flutter Member App and React Web App.

$ErrorActionPreference = "Stop"

Write-Host "=== Disabling Smart Gym Design Layer ===" -ForegroundColor Cyan

# 1. Disable in Flutter App (design_flag.dart)
$flutterFlagPath = Join-Path $PSScriptRoot "..\smart_gym_member_app\lib\theme\design_flag.dart"
if (Test-Path $flutterFlagPath) {
    $flagContent = Get-Content -Path $flutterFlagPath -Raw
    if ($flagContent -match "kUseNewDesign = true") {
        $flagContent = $flagContent -replace "kUseNewDesign = true", "kUseNewDesign = false"
        Set-Content -Path $flutterFlagPath -Value $flagContent -NoNewline
        Write-Host "[OK] Flutter: Set kUseNewDesign = false in lib\theme\design_flag.dart" -ForegroundColor Green
    } else {
        Write-Host "- Flutter: kUseNewDesign is already false." -ForegroundColor Yellow
    }
} else {
    Write-Host "! Flutter theme flag not found at $flutterFlagPath" -ForegroundColor Red
}

# 2. Disable in React Frontend (frontend/src/index.js)
$reactIndexPath = Join-Path $PSScriptRoot "..\frontend\src\index.js"
if (Test-Path $reactIndexPath) {
    $indexContent = Get-Content -Path $reactIndexPath -Raw
    if ($indexContent -match "import '\./styles/theme\.css';") {
        $indexContent = $indexContent -replace "import '\./styles/theme\.css';", "// import './styles/theme.css';"
        Set-Content -Path $reactIndexPath -Value $indexContent -NoNewline
        Write-Host "[OK] React Web: Commented out import './styles/theme.css' in frontend\src\index.js" -ForegroundColor Green
    } elseif ($indexContent -match "// import '\./styles/theme\.css';") {
        Write-Host "- React Web: Theme import is already commented out." -ForegroundColor Yellow
    } else {
        Write-Host "- React Web: No theme import found in frontend\src\index.js." -ForegroundColor Yellow
    }
} else {
    Write-Host "! React index.js not found at $reactIndexPath" -ForegroundColor Red
}

Write-Host "`nDesign layer disabled. All screens return to their original appearance." -ForegroundColor Cyan
