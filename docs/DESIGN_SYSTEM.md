# Smart Gym Design System (`v1.1-design`)

A single, removable presentation layer built for the Smart Gym Management System (React web portal for Owner/Trainer/Dietitian and Flutter Member app) with **zero changes to routes, API calls, database, ML, state, permissions, or business logic**.

---

## 1. Design Principles
- Commercial fitness software look: clean, minimal, high contrast, practical, no decoration for decoration's sake.
- One token system across web (`frontend/src/styles/tokens.css`) and Flutter (`smart_gym_member_app/lib/theme/app_tokens.dart`).
- Strict removable layer controlled by `kUseNewDesign` (Flutter) and a single CSS import in `frontend/src/index.js` (React).
- No gradients, no glassmorphism/blur, no neon/glow, no purple, no emojis as icons, no uppercase table headers or labels, no infinite animations.

---

## 2. Colour Tokens & WCAG 2.1 Contrast Audit
Verified with `node scripts/check_contrast.js` (**26/26 PASS, 0 FAIL**):

| Token | Hex | Purpose |
| --- | --- | --- |
| `--color-charcoal` | `#171B20` | Sidebar/top header, dark app bar, primary text on light, text on green |
| `--color-graphite` | `#242A31` | Navigation bar under Charcoal header, secondary dark surface |
| `--color-white` | `#FFFFFF` | Cards, inputs, modals |
| `--color-off-white` | `#F5F6F3` | Main page background |
| `--color-accent` | `#A3D65C` | Fitness Green — fills, primary CTA buttons, active indicator on dark |
| `--color-accent-text-light` | `#3F6212` | High-contrast green text/links on light backgrounds (7.08:1 on white) |
| `--color-neutral-grey` | `#858D95` | Borders, icons, disabled states only (never body text) |
| `--color-text-muted` | `#4A525A` | Secondary/muted body text (7.94:1 on white) |
| `--color-success` / bg / text | `#237A42` / `#E6F4EA` / `#1E6B3A` | Active, Approved, Completed, Paid states |
| `--color-warning` / bg / text | `#B46E00` / `#FEF3D6` / `#8A5300` | Pending, Due soon states |
| `--color-error` / bg / text | `#B92D2D` / `#FDE8E8` / `#A12626` | Rejected, Overdue, Inactive states |
| `--color-info` / bg / text | `#2367B8` / `#E8F1FB` / `#1B5599` | Open, Draft, Under review states |
| `--color-pending` / bg / text | `#5E6670` / `#ECEEF1` / `#4A525A` | Archived / neutral states |

---

## 3. Typography
- **Font family:** Local bundled **Inter** (open licence):
  - Web: `frontend/src/styles/fonts/Inter-Regular.woff2` (400), `Inter-Medium.woff2` (500), `Inter-SemiBold.woff2` (600) with `font-display: swap`.
  - Flutter: `smart_gym_member_app/assets/fonts/Inter-Variable.ttf`, registered under `family: Inter` in `pubspec.yaml`.
  - Fallback: `system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif`.
- **Scale:** 12, 14, 15 (desktop body), 16 (mobile body), 20, 24, 32 px.
- **Weights:** 400 (body), 500 (labels/nav), 600 (headings/buttons/badges).
- **Sentence case:** Table headers and labels use `text-transform: none`.
- **Monospace:** Reserved strictly for IDs, receipt numbers, and code-like values (`.sg-mono`).

---

## 4. Layout, Spacing & Component Radii
- **Spacing:** 8 px base grid (4 px half-step).
- **Max widths:** Web pages `1280px`, narrow forms `720px`, Flutter centered tablet cap `600px`.
- **Distinct radii by purpose:**
  - Inputs / selects / textareas / inline alerts: `8px`
  - Buttons: `10px`
  - Cards / tables: `12px`
  - Dialogs / bottom sheets: `16px`
  - Status pills: `9999px`
- **Elevation:** Cards use a single hairline border (`#E4E7EC`) with no shadow. Shadows are reserved for sticky header, dropdown menus, and modal dialogs.
- **Motion:** 120–200 ms transitions. Respects `@media (prefers-reduced-motion: reduce)` (web) and `MediaQuery.disableAnimations` (Flutter).
- **Icons:** One outline style (`frontend/src/design/Icon.jsx` Lucide-style SVGs on web; Material icons on Flutter). All emojis removed from UI code.

---

## 5. Responsive & Accessibility
- Web: Responsive shell collapses cleanly below `1100px` with horizontal scrollable nav; tables scroll inside their wrapper container rather than the page; visible 2 px focus ring (`#1B5599`, 7.48:1 on white).
- Flutter: `DesignWrapper` clamps system text scaling up to `1.3` to prevent overflow, caps content width on wide screens, and enforces `48dp` minimum touch targets on buttons.

---

## 6. Inventory Summary (Before Redesign)
- Web: 3 pages (`Login.js`, `OwnerDashboard.js`, `StaffDashboard.js`), 2 components (`DietitianPanel.js`, `PaymentsPanel.js`), 1 existing stylesheet (`theme.css`). Emojis found: 15 in `OwnerDashboard.js`, 21 in `StaffDashboard.js`, 2 in old `theme.css` → all removed (0 remaining).
- Flutter: 14 screens, 5 widgets, 4 theme files. Emojis found: 3 in `dashboard_screen.dart`, 3 in `trainer_selection_screen.dart` → all removed (0 remaining).

---

## 7. Automated 21-Mistake Audit
| Check | Result |
| --- | --- |
| No `blur(` / `backdrop-filter` glassmorphism | PASS (0 found) |
| No `text-transform: uppercase` on headers/labels | PASS (0 found) |
| No gradients (including purple/gradient text) | PASS (0 found) |
| No infinite animations | PASS (0 found) |
| No thick `border-left` / `border-top` stripes on cards | PASS (0 found) |
| No emojis in CSS / JSX / Dart screens | PASS (0 found) |
| WCAG contrast ≥4.5:1 text, ≥3:1 UI | PASS (26/26 pairs) |
| Distinct radii per component type | PASS (8/10/12/16/pill) |
| No fake stats/marketing content | PASS (unchanged data) |

---

## 8. Structure Gate (`git diff --name-status before-redesign`)
- Deleted files (`D`): **0**
- Renamed files (`R`): **0**
- Modified files (`M`): 13 (wiring + presentation-only emoji removal & login wordmark + theme files + `pubspec.yaml` font registration)
- Added files (`A`): `frontend/src/styles/{tokens,base,layout,components}.css`, `frontend/src/styles/fonts/*.woff2`, `frontend/src/design/Icon.jsx`, `smart_gym_member_app/lib/theme/app_tokens.dart`, `smart_gym_member_app/assets/fonts/Inter-Variable.ttf`, `scripts/check_contrast.js`, `docs/DESIGN_SYSTEM.md`, `docs/CHECKPOINT_DESIGN.md`

---

## 9. How to Switch the Design Off / On
```powershell
# Revert to original plain look:
powershell -ExecutionPolicy Bypass -File scripts\remove_design.ps1

# Re-enable Smart Gym Design System:
powershell -ExecutionPolicy Bypass -File scripts\apply_design.ps1
```
Verified both scripts ran cleanly and updated `design_flag.dart` and `frontend/src/index.js`.

---

## 10. Known Limitations (Honest Notes)
- Existing inline styles (`style={{...}}`) inside JSX (`OwnerDashboard.js`, `StaffDashboard.js`, `DietitianPanel.js`, `PaymentsPanel.js`) and hard-coded Material colours inside a few Flutter screens were **left where removing them risked breaking layout or exceeding the minimal presentation-only diff**; the CSS layer overrides table/card/button/input/badge presentation cleanly.
- Live headless browser screenshots and `adb` emulator screenshots at multiple resolutions were not run in this session because MongoDB, backend, ML, React dev server, and the Android emulator were not running at the start of the task. Run manual visual review after starting the servers (`backend`, `frontend`, `ml`, and `flutter run -d emulator-5554`).
