# Presentation Design Layer Guide

## Overview
A presentation-ready visual design layer for the Smart Gym Management System. It enhances visual hierarchy, typography, card elevation, responsive layout, table zebra-striping, pill buttons, and status badges without altering any underlying business logic, models, controllers, or screen widgets.

## Files Added
- **Flutter Member App:**
  - `smart_gym_member_app/lib/theme/app_colors.dart`: Standardized color constants (Navy `#0B2545`, Teal `#13A89E`, Mint `#E6F7F5`, Sky Background `#F2F7FB`, etc.).
  - `smart_gym_member_app/lib/theme/app_theme.dart`: Centralized `ThemeData` (Card 16px radius, StadiumBorder buttons, rounded inputs, dialogs, typography).
  - `smart_gym_member_app/lib/theme/design_wrapper.dart`: Top gradient accent bar + soft sky background gradient + max-width container on wide screens.
  - `smart_gym_member_app/lib/theme/design_flag.dart`: Single boolean switch (`kUseNewDesign`).
- **React Web App:**
  - `frontend/src/styles/theme.css`: Responsive CSS theme layer (Gradient header, centered branded login card, rounded tables, pill navigation).
- **Scripts:**
  - `scripts/remove_design.ps1`: Toggles off design flag in Flutter and comments out CSS import in React in one command.
  - `scripts/apply_design.ps1`: Re-enables the presentation design layer.

## How to Switch Off and On
- **Disable Design:**
  ```powershell
  .\scripts\remove_design.ps1
  ```
- **Re-enable Design:**
  ```powershell
  .\scripts\apply_design.ps1
  ```
- **Full Removal (Git Checkout):**
  ```powershell
  git checkout before-design -- smart_gym_member_app/lib/main.dart frontend/src/index.js
  Remove-Item -Recurse -Force smart_gym_member_app/lib/theme, frontend/src/styles
  ```

## Screens That Could Not Be Themed Without Code Edits
Per strict isolation rules, no individual screen files were modified. The following elements retain their hardcoded inline styles until screen-level code is directly edited:
1. `smart_gym_member_app/lib/screens/dashboard_screen.dart`: Hardcoded `Colors.indigo.shade50`, `Colors.green.shade50`, and `Colors.blue.shade50` container background colors inside workout plan and trainer info cards.
2. `smart_gym_member_app/lib/screens/recommendation_screen.dart`: Hardcoded inline card colors (`Colors.amber.shade50`, `Colors.green.shade50`, `Colors.blue.shade50`).
3. `smart_gym_member_app/lib/screens/health_information_screen.dart`: Hardcoded lock status banners (`Colors.green.shade50`, `Colors.amber.shade50`).
4. `frontend/src/pages/StaffDashboard.js`: Inline `style={{ background: "#e3f2fd" }}` and `style={{ color: "#1976d2" }}` attributes on specific sub-containers.
