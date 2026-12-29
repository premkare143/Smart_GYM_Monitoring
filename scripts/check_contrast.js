#!/usr/bin/env node
// Plain Node WCAG 2.1 contrast checker (zero dependencies).
// Reads frontend/src/styles/tokens.css and validates every text/background pair.

const fs = require('fs');
const path = require('path');

const tokensPath = path.join(__dirname, '..', 'frontend', 'src', 'styles', 'tokens.css');
const css = fs.readFileSync(tokensPath, 'utf8');

const vars = {};
const re = /(--color-[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g;
let m;
while ((m = re.exec(css)) !== null) {
  vars[m[1]] = m[2];
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

const pairs = [
  ['Primary text on white', '--color-text', '--color-white', 4.5],
  ['Primary text on off-white', '--color-text', '--color-off-white', 4.5],
  ['Muted text on white', '--color-text-muted', '--color-white', 4.5],
  ['Muted text on off-white', '--color-text-muted', '--color-off-white', 4.5],
  ['Muted text on surface-alt', '--color-text-muted', '--color-surface-alt', 4.5],
  ['Green link text on white', '--color-accent-text-light', '--color-white', 4.5],
  ['Green link text on off-white', '--color-accent-text-light', '--color-off-white', 4.5],
  ['Green link text on accent-soft', '--color-accent-text-light', '--color-accent-soft', 4.5],
  ['Text on Fitness Green', '--color-text-on-accent', '--color-accent', 4.5],
  ['Text on Fitness Green hover', '--color-text-on-accent', '--color-accent-hover', 4.5],
  ['White text on Charcoal', '--color-text-on-dark', '--color-charcoal', 4.5],
  ['White text on Graphite', '--color-text-on-dark', '--color-graphite', 4.5],
  ['Muted text on Charcoal', '--color-text-muted-on-dark', '--color-charcoal', 4.5],
  ['Muted text on Graphite', '--color-text-muted-on-dark', '--color-graphite', 4.5],
  ['Fitness Green on Charcoal (UI/accent)', '--color-accent', '--color-charcoal', 3.0],
  ['Fitness Green on Graphite (UI/accent)', '--color-accent', '--color-graphite', 3.0],
  ['Success text on success bg', '--color-success-text', '--color-success-bg', 4.5],
  ['White text on success solid', '--color-white', '--color-success', 4.5],
  ['Warning text on warning bg', '--color-warning-text', '--color-warning-bg', 4.5],
  ['Error text on error bg', '--color-error-text', '--color-error-bg', 4.5],
  ['White text on error solid', '--color-white', '--color-error', 4.5],
  ['Info text on info bg', '--color-info-text', '--color-info-bg', 4.5],
  ['White text on info solid', '--color-white', '--color-info', 4.5],
  ['Pending text on pending bg', '--color-pending-text', '--color-pending-bg', 4.5],
  ['Focus ring on white (UI)', '--color-focus', '--color-white', 3.0],
  ['Neutral grey icon on white (UI)', '--color-neutral-grey', '--color-white', 3.0],
];

let failed = 0;
console.log('WCAG 2.1 Contrast Audit — Smart Gym Design Tokens');
console.log('------------------------------------------------------------------------');
for (const [label, fgVar, bgVar, min] of pairs) {
  const fg = vars[fgVar];
  const bg = vars[bgVar];
  if (!fg || !bg) {
    console.log(`FAIL  [missing token] ${label} (${fgVar}, ${bgVar})`);
    failed++;
    continue;
  }
  const ratio = contrastRatio(fg, bg);
  const ok = ratio >= min;
  if (!ok) failed++;
  console.log(
    `${ok ? 'PASS' : 'FAIL'}  ${ratio.toFixed(2)}:1 (min ${min.toFixed(1)}:1)  ${label} [${fg} on ${bg}]`
  );
}
console.log('------------------------------------------------------------------------');
console.log(`Total: ${pairs.length}, Passed: ${pairs.length - failed}, Failed: ${failed}`);
process.exit(failed === 0 ? 0 : 1);
