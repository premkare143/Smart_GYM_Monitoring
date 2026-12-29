# scripts/apply_design.ps1
# Enables the new presentation design layer for both Flutter Member App and React Web App.

$ErrorActionPreference = "Stop"

Write-Host "=== Applying Smart Gym Presentation Design Layer ===" -ForegroundColor Cyan

# 1. Enable in Flutter App (design_flag.dart)
$flutterFlagPath = Join-Path $PSScriptRoot "..\smart_gym_member_app\lib\theme\design_flag.dart"
if (Test-Path $flutterFlagPath) {
    $flagContent = Get-Content -Path $flutterFlagPath -Raw
    if ($flagContent -match "kUseNewDesign = false") {
        $flagContent = $flagContent -replace "kUseNewDesign = false", "kUseNewDesign = true"
        Set-Content -Path $flutterFlagPath -Value $flagContent -NoNewline
        Write-Host "[OK] Flutter: Set kUseNewDesign = true in lib\theme\design_flag.dart" -ForegroundColor Green
    } else {
        Write-Host "- Flutter: kUseNewDesign is already true." -ForegroundColor Yellow
    }
} else {
    Write-Host "! Flutter theme flag not found at $flutterFlagPath" -ForegroundColor Red
}

# 2. Enable in React Frontend (frontend/src/index.js)
$reactIndexPath = Join-Path $PSScriptRoot "..\frontend\src\index.js"
if (Test-Path $reactIndexPath) {
    $indexContent = Get-Content -Path $reactIndexPath -Raw
    if ($indexContent -match "// import '\./styles/theme\.css';") {
        $indexContent = $indexContent -replace "// import '\./styles/theme\.css';", "import './styles/theme.css';"
        Set-Content -Path $reactIndexPath -Value $indexContent -NoNewline
        Write-Host "[OK] React Web: Enabled import './styles/theme.css' in frontend\src\index.js" -ForegroundColor Green
    } elseif ($indexContent -match "import '\./styles/theme\.css';") {
        Write-Host "- React Web: Theme import is already active." -ForegroundColor Yellow
    } else {
        # If not present, append after index.css
        $indexContent = $indexContent -replace "import '\./index\.css';", "import './index.css';`nimport './styles/theme.css';"
        Set-Content -Path $reactIndexPath -Value $indexContent -NoNewline
        Write-Host "[OK] React Web: Added import './styles/theme.css' in frontend\src\index.js" -ForegroundColor Green
    }
} else {
    Write-Host "! React index.js not found at $reactIndexPath" -ForegroundColor Red
}

Write-Host "`nPresentation design layer applied successfully!" -ForegroundColor Cyan
