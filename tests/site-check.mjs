// Site checks for the live page. Run from site/: node tests/site-check.mjs [--static]
//   --static  only the file checks (no browser)
// The private-term list lives outside this public repo: ../private-terms.txt, or the file named
// by KALIZ_PRIVATE_TERMS. One case-insensitive regular expression per line, # for comments.
// A missing or empty list is a failure, never a pass.
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { startServer, REPO_ROOT } from './server.mjs';

const STATIC = process.argv.includes('--static');
const PRIVATE_TERMS_PATH = process.env.KALIZ_PRIVATE_TERMS || resolve(REPO_ROOT, '..', 'private-terms.txt');
const PRIVATE_TERMS = existsSync(PRIVATE_TERMS_PATH)
  ? readFileSync(PRIVATE_TERMS_PATH, 'utf8').split('\n').map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#')).map((l) => new RegExp(l, 'i'))
  : null;
const MAIL = 'mailto:aleksis@kaliz.ai';
const failures = [];
const fail = (ctx, msg) => failures.push(`[${ctx}] ${msg}`);

// Files: every file git would commit, private terms in names and contents, and what the page must not carry.
function checkFiles() {
  const ctx = 'files';
  if (!PRIVATE_TERMS) fail(ctx, `private-term list not found at ${PRIVATE_TERMS_PATH}`);
  else if (!PRIVATE_TERMS.length) fail(ctx, `private-term list at ${PRIVATE_TERMS_PATH} is empty`);
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: REPO_ROOT })
    .toString().split('\0').filter(Boolean);
  for (const f of files) {
    for (const re of PRIVATE_TERMS || []) if (re.test(f)) fail(ctx, `private term /${re.source}/ in the file name ${f}`);
    const abs = resolve(REPO_ROOT, f);
    if (!existsSync(abs)) continue; // deleted in the working tree
    const buf = readFileSync(abs);
    if (buf.includes(0)) continue; // binary
    const text = buf.toString('utf8');
    for (const re of PRIVATE_TERMS || []) if (re.test(text)) fail(ctx, `private term /${re.source}/ in ${f}`);
    if (f.startsWith('tests/')) continue;
    if (/\btel:|\+371/.test(text)) fail(ctx, `a phone number or tel: link in ${f}`);
    if (f !== '.gitignore' && /\.superpowers|localhost|127\.0\.0\.1/.test(text)) fail(ctx, `a local path or address in ${f}`);
  }
  for (const f of ['index.html', 'CNAME', 'robots.txt', 'sitemap.xml', 'assets/main.js', 'assets/style.css', 'assets/img/og.jpg']) {
    if (!files.includes(f)) fail(ctx, `${f} is missing`);
  }
  if (existsSync(resolve(REPO_ROOT, 'CNAME')) && readFileSync(resolve(REPO_ROOT, 'CNAME'), 'utf8').trim() !== 'www.kaliz.ai') fail(ctx, 'CNAME is not www.kaliz.ai');
  const html = readFileSync(resolve(REPO_ROOT, 'index.html'), 'utf8');
  if (/class="hv"|\?hero=/.test(html)) fail(ctx, 'index.html still has the prototype opening switcher');
  // every local file the page and its scripts name must exist
  const refs = [...html.matchAll(/(?:src|srcset|href)="((?:assets\/)[^"#?]+)"/g)].map((m) => m[1]);
  for (const js of ['main.js', 'print.js']) {
    const t = readFileSync(resolve(REPO_ROOT, 'assets', js), 'utf8');
    refs.push(...[...t.matchAll(/'(assets\/img\/[^']+)'/g)].map((m) => m[1]));
  }
  for (const r of new Set(refs)) if (!existsSync(resolve(REPO_ROOT, r))) fail(ctx, `${r} is named but does not exist`);
  return files.length;
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = innerHeight * 0.8;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(400);
}

async function checkPage(browser, base, { lang, width, height, reduced = false, axe = false }) {
  const ctx = `${lang} ${width}${reduced ? ' reduced' : ''}`;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  const origin = new URL(base).origin;
  page.on('pageerror', (e) => fail(ctx, `page error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') fail(ctx, `console error: ${m.text()}`); });
  page.on('response', (r) => { if (r.url().startsWith(origin) && r.status() >= 400) fail(ctx, `${r.status()} ${r.url()}`); });
  await page.goto(base + (lang === 'lv' ? '?lang=lv' : ''), { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  // the first screen as a visitor sees it, before any scrolling (the headline fades while the page scrolls)
  const h1 = await page.evaluate(() => [...document.querySelectorAll('h1')].filter((el) => {
    const b = el.getBoundingClientRect(); const s = getComputedStyle(el);
    let o = 1; for (let x = el; x; x = x.parentElement) o *= +getComputedStyle(x).opacity;
    return b.width > 0 && b.height > 0 && b.top < innerHeight && s.visibility !== 'hidden' && o > 0.5;
  }).length);
  await scrollThrough(page);
  const r = await page.evaluate(() => {
    const ids = new Set([...document.querySelectorAll('[id]')].map((e) => e.id));
    return {
      lang: document.documentElement.lang,
      missing: document.documentElement.dataset.missing, // lv.js lists the keys it has no Latvian for
      overflow: document.documentElement.scrollWidth - innerWidth,
      booking: [...document.querySelectorAll('a[href^="mailto:"]')].map((a) => a.getAttribute('href')),
      linkedin: !!document.querySelector('a[href^="https://www.linkedin.com/in/"]'),
      badAnchors: [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)).filter((id) => id && !ids.has(id)),
      unsafeBlank: [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !/noopener/.test(a.rel)).map((a) => a.href),
      brokenImages: [...document.querySelectorAll('img')].filter((i) => i.complete && i.currentSrc && i.naturalWidth === 0).map((i) => i.currentSrc),
      canonical: document.querySelector('link[rel=canonical]')?.href,
      text: document.documentElement.outerHTML + '\n' + document.title,
    };
  });
  if (r.lang !== lang) fail(ctx, `html lang is ${r.lang}`);
  if (lang === 'lv' && r.missing !== '') fail(ctx, r.missing === undefined ? 'the Latvian texts did not run' : `untranslated keys: ${r.missing}`);
  if (h1 !== 1) fail(ctx, `${h1} visible h1 elements on the first screen`);
  if (r.overflow > 0) fail(ctx, `horizontal overflow of ${r.overflow}px`);
  if (r.booking.filter((h) => h.startsWith(MAIL)).length < 3) fail(ctx, `only ${r.booking.length} call links to ${MAIL}`);
  if (!r.linkedin) fail(ctx, 'no LinkedIn link');
  if (r.badAnchors.length) fail(ctx, `links to missing ids: ${r.badAnchors.join(', ')}`);
  if (r.unsafeBlank.length) fail(ctx, `target=_blank without noopener: ${r.unsafeBlank.join(', ')}`);
  if (r.brokenImages.length) fail(ctx, `broken images: ${r.brokenImages.join(', ')}`);
  const wantCanonical = 'https://www.kaliz.ai/' + (lang === 'lv' ? '?lang=lv' : '');
  if (r.canonical !== wantCanonical) fail(ctx, `canonical is ${r.canonical}, not ${wantCanonical}`);
  if (/\btel:|\+371/.test(r.text)) fail(ctx, 'a phone number on the page');
  for (const re of PRIVATE_TERMS || []) if (re.test(r.text)) fail(ctx, `private term /${re.source}/ on the rendered page`);
  if (axe) {
    const res = await new AxeBuilder({ page }).analyze();
    for (const v of res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')) {
      fail(ctx, `axe ${v.impact}: ${v.id} (${v.nodes.length}) ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
    }
  }
  await context.close();
}

// Without script: the words are all there, the desk is hidden, nothing is left blank.
async function checkNoScript(browser, base) {
  const ctx = 'no-JS 1440';
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: 'load' });
  const r = await page.evaluate(() => ({
    h1: document.querySelector('h1')?.innerText.trim() || '',
    words: document.body.innerText.split(/\s+/).length,
    desk: getComputedStyle(document.getElementById('desk')).display,
  }));
  if (!r.h1) fail(ctx, 'no visible h1 text');
  if (r.words < 600) fail(ctx, `only ${r.words} words of text`);
  if (r.desk !== 'none') fail(ctx, 'the desk canvas shows without script');
  await context.close();
}

const nFiles = checkFiles();
let pages = 0;
if (!STATIC) {
  const { proc, url } = await startServer();
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const c of [
      { lang: 'en', width: 1440, height: 900, axe: true },
      { lang: 'lv', width: 1440, height: 900 },
      { lang: 'en', width: 390, height: 844 },
      { lang: 'lv', width: 390, height: 844, axe: true },
      { lang: 'lv', width: 390, height: 844, reduced: true },
    ]) { await checkPage(browser, url, c); pages++; }
    await checkNoScript(browser, url); pages++;
  } finally {
    await browser.close();
    proc.kill();
  }
}
if (failures.length) {
  console.log(`FAIL (${failures.length})`);
  for (const f of failures) console.log(' - ' + f);
  process.exit(1);
}
console.log(`PASS: ${nFiles} files${STATIC ? '' : `, ${pages} page runs`}, ${PRIVATE_TERMS.length} private terms checked`);
