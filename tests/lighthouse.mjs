// Lighthouse gate (mobile preset). Run: node tests/lighthouse.mjs [--root DIR] [--write-baseline]
// Thresholds: Performance ≥ 95, Accessibility = 100, Best Practices ≥ 95, SEO = 100,
// total transferred bytes ≤ tests/baseline.json totalBytes (cold load).
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, REPO_ROOT } from './server.mjs';

const args = process.argv.slice(2);
const rootIdx = args.indexOf('--root');
const root = rootIdx >= 0 ? path.resolve(args[rootIdx + 1]) : REPO_ROOT;
const writeBaseline = args.includes('--write-baseline');
const BASELINE_FILE = path.join(REPO_ROOT, 'tests', 'baseline.json');
const THRESHOLDS = { performance: 95, accessibility: 100, 'best-practices': 95, seo: 100 };

const { proc, url } = await startServer(root);
// Playwright's own Chromium when it is installed, otherwise the Chrome that chrome-launcher finds.
const chromePath = fs.existsSync(chromium.executablePath()) ? chromium.executablePath() : undefined;
let chrome, lhr;
try {
  chrome = await chromeLauncher.launch({ chromePath, chromeFlags: ['--headless=new'] });
  ({ lhr } = await lighthouse(url, { port: chrome.port, output: 'json', logLevel: 'error' }));
} finally {
  if (chrome) await chrome.kill();
  proc.kill();
}

const totalBytes = Math.round(lhr.audits['total-byte-weight'].numericValue);
const scores = Object.fromEntries(Object.keys(THRESHOLDS).map((k) => [k, Math.round(lhr.categories[k].score * 100)]));
console.log(`scores: ${JSON.stringify(scores)}  totalBytes: ${totalBytes}`);

if (writeBaseline) {
  fs.writeFileSync(BASELINE_FILE, JSON.stringify({ totalBytes, scores, measuredFrom: root, date: new Date().toISOString().slice(0, 10) }, null, 2) + '\n');
  console.log(`baseline written to ${BASELINE_FILE}`);
  process.exit(0);
}

const failures = [];
for (const [k, min] of Object.entries(THRESHOLDS)) if (scores[k] < min) failures.push(`${k} ${scores[k]} < ${min}`);
const baseline = JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8'));
if (totalBytes > baseline.totalBytes) failures.push(`totalBytes ${totalBytes} > baseline ${baseline.totalBytes}`);
for (const k of Object.keys(THRESHOLDS)) {
  const fails = Object.values(lhr.audits).filter((a) => a.score !== null && a.score < 0.9 && lhr.categories[k].auditRefs.some((r) => r.id === a.id && r.weight > 0));
  if (scores[k] < THRESHOLDS[k]) fails.slice(0, 5).forEach((a) => failures.push(`  ${k}: ${a.id} (${a.displayValue || a.score})`));
}
if (failures.length) {
  console.log(`FAIL (${failures.length})`);
  failures.forEach((f) => console.log(' - ' + f));
  process.exit(1);
}
console.log('PASS: lighthouse gate green');
