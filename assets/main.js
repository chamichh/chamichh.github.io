// Scroll drives one continuous shot: each [data-key] element is a pose; between two of them every sheet flies from one place to the next.
import { createDesk, camera, STRIDE, FOV } from './gl.js';
import { printAtlas, printPhotos, printExtra } from './print.js';
import { makePoses, N, rand, FILM, CARD, FILM_AR } from './poses.js';
import { W } from './words.js';

const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));

// Light per ground: lamp, sky, the colour bounced off the desk, the shadow's tint.
const TONE = {
  blue: { ground: lin('#1f35e8'), lamp: [0.72, 0.7, 0.68], sky: [0.4, 0.42, 0.5], shadow: [0.02, 0.03, 0.4, 0.5] },
  court: { ground: lin('#dfe3ea'), lamp: [0.66, 0.64, 0.61], sky: [0.42, 0.44, 0.48], shadow: [0.1, 0.13, 0.26, 0.42] },
  ink: { ground: lin('#0d1020'), lamp: [0.76, 0.74, 0.72], sky: [0.3, 0.32, 0.38], shadow: [0, 0, 0.01, 0.75] },
  red: { ground: lin('#a3182f'), lamp: [0.74, 0.71, 0.68], sky: [0.38, 0.34, 0.34], shadow: [0.2, 0, 0.03, 0.6] },
  night: { ground: lin('#10241f'), lamp: [0.92, 0.79, 0.61], sky: [0.17, 0.2, 0.22], shadow: [0, 0.03, 0.03, 0.75] },
  green: { ground: lin('#17603d'), lamp: [0.8, 0.78, 0.7], sky: [0.34, 0.4, 0.37], shadow: [0, 0.07, 0.03, 0.55] },
  sun: { ground: lin('#f6cf4a'), lamp: [0.8, 0.75, 0.66], sky: [0.4, 0.4, 0.42], shadow: [0.36, 0.17, 0, 0.44] },
  dawn: { ground: lin('#f3c9a5'), lamp: [0.92, 0.78, 0.64], sky: [0.4, 0.42, 0.48], shadow: [0.36, 0.12, 0.08, 0.42] },
};
const R = 'right', F = 'full';
const KEYS = {
  hero: { pose: 'storm', tone: 'blue', cam: { look: [0, 0, 0], fit: [12, 7.5], reg: F, pitch: 0.2 }, float: 1, sun: [-0.5, 0.62, 1.15] },
  mess: { pose: 'heap', early: 1, tone: 'blue', cam: { look: [0, 0, 0.5], fit: [6.6, 6], fitS: [7.4, 7.6], lookS: [0, -0.7, 0.5], reg: R, pitch: 0.5, yaw: -0.4 }, sun: [-0.5, 0.62, 1.15] },
  system: { pose: 'system', tone: 'court', cam: { look: [0, -0.7, 2.75], fit: [9.5, 8.4], reg: R, pitch: 1.16, yaw: 0.36 }, sun: [-0.62, -0.95, 1.05], lift: 1 },
  tables: { pose: 'tables', tone: 'court', cam: { look: [0.2, -0.1, 0.9], fit: [10.2, 7.6], fitS: [11.4, 9.6], reg: R, pitch: 0.92, yaw: 0.2 }, sun: [-0.62, -0.95, 1.05] },
  list: { pose: 'list', tone: 'court', cam: { look: [0, 0, 0], fit: [6.1, 7.9], reg: R } },
  mine: { pose: 'mine', tone: 'court', cam: { look: [0, 0.1, 0.4], fit: [6.4, 7.6], reg: R, pitch: 0.5, yaw: 0.34 }, lift: 0.3, rows: 1 },
  register: { pose: 'register', tone: 'court', cam: { look: [-0.5, -0.1, 1.3], fit: [10.4, 7], fitS: [12, 9.4], reg: R, pitch: 1.0, yaw: 0.22 }, sun: [-0.62, -0.95, 1.05], lift: 1.1 },
  urgent: { pose: 'urgent', tone: 'court', cam: { look: [0.7, 0.45, 1.85], fit: [7.4, 5.2], fitS: [8, 6.4], reg: R, pitch: 1.18, yaw: 0.12 }, sun: [-0.62, -0.95, 1.05], lift: 0.5 },
  sen: { pose: 'sen', tone: 'court', cam: { look: [0, 0, 1.15], fit: [7.7, 5.2], reg: R, pitch: 1.12, yaw: -0.24 }, tags: 'sen' },
  leak: { pose: 'leak', tone: 'ink', cam: { look: [0.45, 0.45, 0.9], fit: [9.8, 6.8], fitS: [11.6, 8.2], reg: R, pitch: 0.92, yaw: 0.14 }, tags: 'net', sun: [-0.5, -0.75, 1.3] },
  vault: { pose: 'vault', tone: 'ink', cam: { look: [0.45, 0.4, 0.7], fit: [9.8, 6.8], fitS: [11.6, 8.2], reg: R, pitch: 0.78, yaw: 0.14 }, tags: 'vault', sun: [-0.5, -0.75, 1.3] },
  find: { pose: 'find', tone: 'ink', cam: { look: [0, 0.75, 0], fit: [5.5, 5.9], fitS: [5.6, 7.4], lookS: [0, 0, 0], reg: R, pitch: 0.3, yaw: -0.12 }, slam: 1 },
  cover: { pose: 'cover', tone: 'ink', cam: { look: [0, 0.75, 0], fit: [5.5, 5.9], fitS: [5.6, 7.4], lookS: [0, 0, 0], reg: R, pitch: 0.3, yaw: 0.14 }, slam: 1 },
  twenty: { pose: 'twenty', tone: 'ink', cam: { look: [0, 0, 0], fit: [6.3, 6.9], reg: R }, lift: 0.4 },
  done: { pose: 'done', tone: 'ink', cam: { look: [0, 0, 1.3], fit: [5.2, 5.6], reg: R, pitch: 0.86, yaw: 0.5 } },
  drawer: { pose: 'drawer', tone: 'court', cam: { look: [0, -0.1, 0.5], fit: [4.7, 4.9], reg: R, pitch: 0.92, yaw: 0.34 }, sun: [-0.55, -0.95, 1.1] },
  used: { pose: 'three', tone: 'court', cam: { look: [0, -0.9, 1.3], fit: [9, 8.2], fitS: [12.4, 9.4], reg: R, pitch: 0.94, yaw: 0.14 }, tags: 'dept', sun: [-0.62, -0.95, 1.05] },
  seats: { pose: 'seats', tone: 'red', cam: { look: [0, 0.5, 0.3], fit: [9.2, 6.4], reg: R, pitch: 0.62 } },
  site: { pose: 'aside', tone: 'red', cam: { look: [0, 0.5, 0.3], fit: [9.2, 6.4], reg: R, pitch: 0.3 } },
  yard: { pose: 'yard', tone: 'green', cam: { look: [-1.7, 0, 0.4], fit: [10.8, 9.4], fitS: [12.4, 10], reg: R, pitch: 0.82, yaw: 0.5 }, sun: [-0.5, 0.62, 1.15] },
  count: { pose: 'link', tone: 'night', cam: { look: [3.0, -1.9, 1.0], fit: [12.2, 8.4], fitS: [11.4, 9.6], lookS: [2.4, -1.7, 1.0], reg: R, pitch: 0.92, yaw: 0.3 }, sun: [-0.7, -0.35, 0.95], tags: 'link' },
  quoted: { pose: 'quoted', tone: 'night', cam: { look: [3.0, -2.6, 1.3], fit: [12.2, 7.6], fitS: [8.2, 7.6], lookS: [0.75, -2.7, 1.4], reg: R, pitch: 0.74, yaw: 0.3 }, sun: [-0.6, -0.1, 1], lift: 0.6, tags: 'sale' },
  cut: { pose: 'cut', tone: 'dawn', cam: { look: [6.05, -0.2, 0.7], fit: [7.7, 6.0], fitS: [7.4, 7.4], lookS: [6.0, -0.3, 0.7], boxS: { cx: 0, cy: 0.5, w: 0.94, h: 0.37 }, reg: R, pitch: 0.84, yaw: 0.45 }, sun: [0.9, 0.55, 0.75], lift: 1.2, tags: 'craft' },
  date: { pose: 'date', tone: 'red', cam: { look: [0.5, 0, 0.6], fit: [7, 6.8], fitS: [8.4, 8.6], lookS: [0.5, -0.9, 0.6], reg: R, pitch: 0.62, yaw: 0.3 }, sun: [-0.7, -0.2, 1] },
  gates: { pose: 'audit', tone: 'red', cam: { look: [0.6, -0.35, 0.5], fit: [9.4, 7.2], reg: R, pitch: 0.72, yaw: 0.22 }, sun: [-0.6, -0.5, 1.1] },
  offer: { pose: 'offer', tone: 'sun', cam: { look: [0, 0, 0.8], fit: [15, 14], fitS: [17.6, 15], reg: R, pitch: 0.8, yaw: 0.12 }, tags: 'offer', sun: [-0.7, -0.35, 1.05] },
  sort: { pose: 'sort', lift: 0.3, tone: 'sun', cam: { look: [-4.0, 2.7, 1.1], fit: [9.8, 6.4], fitS: [9.8, 8.6], lookS: [-4.1, 2.7, 1.0], reg: R, pitch: 0.84, yaw: 0.12 }, sun: [-0.7, -0.35, 1.05], tags: 'sys' },
  train: { pose: 'train', lift: 0.3, tone: 'sun', cam: { look: [4.3, 3.1, 1.6], fit: [7.6, 7], reg: R, pitch: 1.02, yaw: -0.3 }, sun: [-0.7, -0.35, 1.05] },
  said: { pose: 'train', tone: 'sun', cam: { look: [4.3, 4.6, 2.3], fit: [6.9, 5], fitS: [8.6, 9.6], lookS: [4.3, 2.4, 0.5], reg: R, pitch: 1.24, yaw: 0.2 }, sun: [-0.7, -0.35, 1.05] },
  mentor: { pose: 'mentor', lift: 0.3, tone: 'sun', cam: { look: [10.55, -0.25, 0.3], fit: [9.2, 6.0], fitS: [8.6, 6.6], lookS: [10.85, -0.3, 0.3], reg: R, pitch: 0.66, pitchS: 0.72, yaw: 0.06 }, sun: [-0.7, -0.35, 1.05], tags: 'mentor' },
  web: { pose: 'web', lift: 0.3, tone: 'sun', cam: { look: [1.0, -4.1, 0.6], fit: [8.2, 6.4], reg: R, pitch: 0.6, yaw: 0.34 }, sun: [-0.7, -0.35, 1.05] },
  me: { pose: 'me', tone: 'court', cam: { look: [0, 0, 0.3], fit: [5.7, 6.1], fitS: [6.8, 7.4], lookS: [0, -0.6, 0.3], reg: R, pitch: 0.32, yaw: 0.14 }, sun: [-0.6, 0.3, 1.1] },
  plates: { pose: 'plates', tone: 'court', cam: { look: [0, 0.1, 0.5], fit: [7, 7.2], reg: R, pitch: 0.72, yaw: 0.3 }, sun: [-0.55, -0.95, 1.1] },
  stairs: { pose: 'stairs', tone: 'blue', cam: { look: [0, 0, 0.95], fit: [7.4, 6.4], reg: R, pitch: 0.92, yaw: -0.42 }, sun: [-0.75, -0.3, 1.05] },
  stack: { pose: 'stack', tone: 'blue', cam: { look: [0, 0, 1.35], fit: [4.6, 5], reg: R, pitch: 1.0, yaw: 0.55 }, sun: [-0.75, -0.1, 1] },
};

// The opening is the desk (B). The prototype compared other openings by address; the live page has only this one.
const HQ = null, HV = 7; root.dataset.hero = HV;
// The heap holds while the reader goes down the whole list of familiar situations: a second key at the foot of the list with the same pose.
KEYS.mess2 = { ...KEYS.mess, early: 0 };
if (HV === 1 || HV === 2) KEYS.hero = { ...KEYS.mess, early: 0, cam: HV === 2 ? { ...KEYS.mess.cam, look: [0, 22, 0.5], lookS: [0, 22, 0.5] } : KEYS.mess.cam };
if (HV === 1 || HV === 2 || HV === 10) { const f = document.getElementById('film'), slot = document.querySelector('.hero-film'); if (f && slot) slot.append(f); }
if (HV === 3) KEYS.hero = { pose: 'h-desk', tone: 'blue', cam: { look: [0, 0.0, 0], fit: [9.0, 6.9], fitS: [11.8, 8.6], reg: R, pitch: 0.42, yaw: 0.04 }, tags: 'desk', sun: [-0.5, 0.62, 1.15] };
// Round 15, B: on a phone the desk stands upright and fills the screen under the bar.
if (HV === 7) KEYS.hero = { pose: 'h-desk', tone: 'blue', cam: { look: [0.4, 0.0, 0], fit: [9.9, 8.0], lookS: [-0.15, -1.75, 0], fitS: [6.4, 12.4], boxS: { cx: 0, cy: -0.05, w: 0.96, h: 0.8 }, reg: R, pitch: 0.42, pitchS: 0.2, yaw: 0.04 }, tags: 'desk', sun: [-0.5, 0.62, 1.15] };
// Round 15, B: the opening is pinned. The film lands on the desk as the reader scrolls (or by itself after a few seconds on a computer), the desk then stays a while, and one scroll stop keeps a quick flick from passing it.
const PIN = HV === 7 && !still.matches;
if (PIN) { KEYS.hero2 = KEYS.hero; root.classList.add('pin7'); const hero = document.querySelector('.hero'), mk = (cls, key) => { const d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); if (key) { d.dataset.key = key; d.dataset.at = 'top'; } hero.append(d); }; mk('hero-hold', 'hero2'); }
if (HV === 4) KEYS.hero = { pose: 'h-plates', tone: 'blue', cam: { look: [1.45, 0.3, 0.7], fit: [8.8, 9.4], fitS: [11.4, 10.4], reg: R, pitch: 1.0, yaw: -0.5 }, sun: [-0.5, 0.2, 1.15] };
if (HV === 5) KEYS.hero = { pose: 'h-stack', tone: 'blue', cam: { look: [0, 0, 1.25], fit: [6.6, 6.4], reg: R, pitch: 0.86, yaw: 0.5 }, sun: [-0.5, 0.62, 1.15] };
// Round 13: A–C join the three liked openings (headline, film, clickable desk); D and E are the two the sales reviewers chose.
// box: where on a wide screen the desk stands, in screen units (centre and size), clear of the headline.
const SUN = [-0.5, 0.62, 1.15];
if (HV === 6) KEYS.hero = { pose: 'h-desk', tone: 'blue', cam: { look: [0, 0, 0], fit: [9.4, 6.6], fitS: [11.8, 8.6], box: { cx: 0.3, cy: -0.3, w: 0.66, h: 0.6 }, reg: R, pitch: 0.46, yaw: 0.04 }, tags: 'desk', sun: SUN };
if (HV === 8) KEYS.hero = { pose: 'h-big', tone: 'blue', cam: { look: [0.3, -0.2, 0], fit: [11.6, 5.2], fitS: [13.2, 7.6], box: { cx: 0.3, cy: -0.34, w: 0.68, h: 0.58 }, reg: R, pitch: 0.36, yaw: 0 }, tags: 'desk2', sun: SUN };
if (HV === 9) KEYS.hero = { pose: 'h-anon', tone: 'blue', cam: { look: [0.6, -0.2, 0], fit: [8.2, 6.2], fitS: [9.4, 8], box: { cx: 0.34, cy: -0.3, w: 0.62, h: 0.62 }, reg: R, pitch: 0.48, yaw: -0.06 }, tags: 'desk3', sun: SUN };
if (HV === 10) { KEYS.hero = { pose: 'h-dock', tone: 'blue', cam: { look: [0, 0, 0], lookS: [0, 22, 0.5], fit: [7.4, 2.6], fitS: [7.6, 4], box: { cx: -0.42, cy: 0.36, w: 0.54, h: 0.44 }, reg: R, pitch: 0.6, yaw: 0.05 }, tags: 'desk4', sun: SUN }; }
const canvas = $('#desk'), video = $('#film'), small = matchMedia('(max-width: 899px)');
// The switch between openings keeps the language and marks the one shown; it steps aside once the reader scrolls on.
// Round 19: the desk (B) is chosen, so the opening switcher shows only when a variant is asked for by address (?hero=…).
if (HQ === null && $('.hv')) $('.hv').remove();
{ const hv = $('.hv'); if (hv) { $$('a', hv).forEach((el) => { const u = new URL(location.href); u.hash = ''; u.searchParams.set('at', ''); u.searchParams.set('hero', el.dataset.hv); const q = new URLSearchParams(u.search); q.delete('at'); el.href = `${u.pathname}?${q}`; if (+el.dataset.hv === HV) el.setAttribute('aria-current', 'true'); }); const tick = () => hv.classList.toggle('away', scrollY > innerHeight * 0.6); addEventListener('scroll', tick, { passive: true }); tick(); } }
let desk = null;
try { desk = createDesk(canvas, N, { taps: small.matches ? 9 : 16, shadow: small.matches ? 1024 : 2048 }); } catch (e) { console.warn('The desk could not start:', e.message); }
if (!desk) root.classList.add('flat'); else start();

async function start() {
  await Promise.race([Promise.all(['450 20px Mona', '720 20px Mona'].map((f) => document.fonts.load(f, 'Aāšģķ'))), new Promise((r) => setTimeout(r, 2500))]);
  const print = printAtlas(small.matches ? 0.75 : 1); desk.setAtlas(print.canvas); print.canvas.width = print.canvas.height = 1; print.canvas = null;
  const extra = printExtra(small.matches ? 0.75 : 1); desk.setAtlas(extra.canvas, 2); extra.canvas.width = extra.canvas.height = 1; print.extra = extra;
  const second = printPhotos(small.matches ? 0.75 : 1); desk.setAtlas(second.canvas, 1); second.photos().then(() => desk.setAtlas(second.canvas, 1)).catch(() => {});
  let vw, vh, textR = 0, poses, cams = {}, keys = [], p = 0, target = 0, intro = still.matches || scrollY > 40 || HV === 1 || HV === 2 || HV >= 6 ? 1 : 0, last = 0, tags = [], solid = [], holds = [], dirty = true, fine = 1, slow = -90, pace = 16.7, trial = null, dprNow = 1;
  const cur = new Float32Array(N * STRIDE), flowTmp = new Float32Array(STRIDE), aspect = () => vw / vh;

  const region = (reg, c) => (reg === F ? { cx: 0, cy: 0, w: 1, h: 1 } : small.matches ? (c && c.boxS) || { cx: 0, cy: 0.4, w: 0.94, h: 0.44 } : (c && c.box) || { cx: 0.45, cy: -0.02, w: 0.5, h: 0.84 });
  const solve = (c) => {
    const g = region(c.reg, c), t = Math.tan(FOV / 2) * 2, S = small.matches, fit = (S && c.fitS) || c.fit; let dist;
    if (c.reg === F) dist = Math.max(c.fit[0] / (t * aspect()), c.fit[1] / t) * (small.matches ? 0.62 : 1);
    else dist = Math.max(fit[0] / (t * aspect() * g.w), fit[1] / (t * g.h));
    return { look: (S && c.lookS) || c.look, dist, pitch: S && c.pitchS != null ? c.pitchS : c.pitch || 0, yaw: S && c.yawS != null ? c.yawS : c.yaw || 0, roll: c.roll || 0, sx: g.cx, sy: g.cy };
  };

  function layout() {
    vw = document.documentElement.clientWidth; vh = innerHeight; textR = HV === 7 && !small.matches && $('.hero-text') ? $('.hero-text').getBoundingClientRect().right : 0; /* Round 19: on a computer the desk's labels keep to the right of the opening words */ const dpr = Math.min(devicePixelRatio || 1, small.matches ? 1.75 : 2) * (vw * vh > 2.6e6 ? 0.8 : 1);
    canvas.style.height = `${vh}px`; dprNow = dpr; desk.resize(Math.round(vw * dpr * fine), Math.round(vh * dpr * fine));
    // Round 17 (council): with reduced motion nothing is pinned, so on a phone the desk fills only the room between the bar and the headline.
    // Round 18: under 40 % of the screen the desk is too small to read (or beyond the far plane), so the opening is words on blue and the desk comes with the next screen.
    if (HV === 7 && still.matches && small.matches) { const h1 = document.querySelector('.hero h1'), bar = document.querySelector('.nav'); if (h1 && bar) { const a = (bar.offsetHeight + 8) / vh, b = (h1.getBoundingClientRect().top + scrollY - 26) / vh; const ok = b - a >= 0.4; KEYS.hero.cam.boxS = ok ? { cx: 0, cy: 1 - a - b, w: 0.94, h: b - a } : { cx: 0, cy: 1.7, w: 0.94, h: 0.3 }; KEYS.hero.tags = ok ? 'desk' : ''; /* no room: the desk waits above the screen and its labels stay hidden */ } }
    for (const k in KEYS) cams[k] = solve(KEYS[k].cam);
    // Where the headline stands on the screen: the storm leaves it clear.
    const hc = cams.hero, t = Math.tan(FOV / 2), r = $('.hero-text').getBoundingClientRect(), top = r.top + scrollY;
    const box = { l: -1.1, r: (r.right / vw) * 2 - 1 + 0.04, t: 1 - (top / vh) * 2 + 0.06, b: -1.4 };
    const e = [0, -Math.sin(hc.pitch) * hc.dist, Math.cos(hc.pitch) * hc.dist];
    const unproject = (u, v, z) => { const X = u * t * aspect(), Y = v * t, cp = Math.cos(hc.pitch), sp = Math.sin(hc.pitch), d = [X, Y * cp + sp, Y * sp - cp], s = (z - e[2]) / d[2]; return [e[0] + d[0] * s, e[1] + d[1] * s]; };
    const sheet = small.matches ? 0.5 : 0.62, fz = 2.6, fu = small.matches ? 0.1 : 0.5, fv = small.matches ? 0.46 : 0.2, filmW = small.matches ? 2.9 : 4.7, fw = filmW / 2 / ((hc.dist - fz) * t * aspect());
    const avoid = (u, v, z) => { const near = sheet * 1.12 * hc.dist / (hc.dist - z), mx = near / (hc.dist * t * aspect()) * 0.95, my = near / (hc.dist * t) * 0.95; if (z > 1.7 && Math.abs(u - fu) < fw * 0.86 && Math.abs(v - fv) < fw * aspect() / FILM_AR * 0.86) return true; return (u - mx < box.r && u + mx > box.l && v - my < box.t && v + my > box.b) || (v + my > 1 - 136 / vh && v - my < 1 && Math.abs(u) - mx < 1); };
    const [fx, fy] = unproject(fu, fv, fz);
    poses = makePoses(print, { small: small.matches, unproject, avoid, sheet, film: { p: [fx, fy, fz], r: [0.2, 0.3, -0.13], w: filmW } });
    // The first frame is one square stack where the film will be; it bursts into the storm.
    poses.burst = Float32Array.from(poses.stack); if (!HV) for (let i = 0; i < N; i++) { poses.burst[i * STRIDE] += fx; poses.burst[i * STRIDE + 1] += fy; }
    // Round 17 (council): a section taller than the screen settles with its heading under the bar, not behind it (lists everywhere; on a phone other text sits under the scene on purpose).
    const bar = $('.nav') ? $('.nav').offsetHeight : 72, barH = bar + 24;
    const sticky = new Set($$('.hold').filter((h) => getComputedStyle(h).position === 'sticky')); root.classList.add('measure'); /* Round 18: the holds are sticky; measured in their own place the stops do not depend on the scroll position */
    keys = $$('[data-key]').map((el) => { const b = el.getBoundingClientRect(); let y = el.dataset.at === 'top' || (el.dataset.at === 'top-s' && small.matches) ? b.top + scrollY : b.top + scrollY + (b.height - vh) / 2; const hd = el.matches('section') && (el.classList.contains('tools') || !small.matches) && el.querySelector('h2, h3'); if (hd) { const top = hd.getBoundingClientRect().top + scrollY, hold = hd.closest('.hold'), hb = sticky.has(hold) && hold.getBoundingClientRect(), T = hb ? hb.top + scrollY : 0, end = hb ? b.bottom + scrollY - hb.height : 0; const at = (v) => (hb ? (v < T ? T - v : v <= end ? 0 : end - v) + top - T : top - v); /* where the heading stands on the screen at scroll v, a stuck hold included */ if (at(y) < bar + 8) y = Math.min(y, top - barH); } return { k: el.dataset.key, y }; });
    root.classList.remove('measure');
    solid = $$('.solid').map((el) => { const b = el.getBoundingClientRect(); return [b.top + scrollY, b.bottom + scrollY]; });
    holds = $$('.hold').filter((h) => !h.closest('.last')); dirty = true;
  }

  // Tags over the stacks: the figures, in the page's own type.
  const box = $('.tags'); const tag = (set, i, name, [d, o] = []) => { const el = document.createElement('p'); if (name && name.cap) { set = set.replace(' chip', ' cap'); el.textContent = name.cap; } else if (Array.isArray(name)) { el.innerHTML = `<strong>${name[0]}</strong><span>${name[1]}</span>`; el._top = 1; /* a two-line label hangs down from its work instead of growing up over it */ } else el.innerHTML = `${d ? `<b>${d}</b>` : ''}<span>${name}</span>${o ? `<i>${W.overdue(o)}</i>` : ''}`; el.className = set; box.append(el); return { set: set.split(' ')[0], i, el }; };
  import('./words.js').then(({ SEN }) => { tags = [...SEN.map((v, i) => tag('sen', i, W.sen(i + 1), v)), ...['dept', 'offer', 'net', 'vault', 'link', 'sale', 'craft', 'sys', 'mentor', 'desk', 'desk2', 'desk3', 'desk4'].flatMap((set) => (W[set] || W.desk).map((n, i) => tag(`${set} chip${set === 'vault' && i === 3 ? ' off' : ''}`, i, n)))]; dirty = true; });

  const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0 };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', (e) => { mouse.tx = (e.clientX / vw) * 2 - 1; mouse.ty = 1 - (e.clientY / vh) * 2; mouse.on = 1; }, { passive: true });
  const heroText = $('.hero-text');
  const fades = $$('.tools > .over > :not(ul, ol), .tools li');
  // Lists whose lines each have a thing on the desk: the one being read, or pointed at, rises.
  // Round 13: the opening desk is a set of links. A work rises under the pointer; a click dives into it and lands in its section.
  const DK = { pose: KEYS.hero.pose, items: null, groups: [], lifts: new Float32Array(8), hot: -1, shown: -2, dive: null, src: null, links: [] };
  const quad = (w, h, q) => { const [x0, y0, x1, y1, x2, y2, x3, y3] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1 || 1e-9, g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den, a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e2 = y3 - y0 + hh * y3; return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e2 / h},0,${hh / h},0,0,1,0,${x0},${y0},0,1)`; };
  const toScreen = (m, X, Y, Z) => { const cw = m[3] * X + m[7] * Y + m[11] * Z + m[15]; return [((m[0] * X + m[4] * Y + m[8] * Z + m[12]) / cw * 0.5 + 0.5) * vw, (0.5 - (m[1] * X + m[5] * Y + m[9] * Z + m[13]) / cw * 0.5) * vh]; };
  if (HV >= 3 && HV !== 4 && HV !== 5) {
    DK.box = document.createElement('div'); DK.box.className = 'desk-hits'; document.body.append(DK.box);
    DK.veil = document.createElement('div'); DK.veil.className = 'veil'; document.body.append(DK.veil);
  }
  const deskLinks = () => { DK.items = poses.deskItems && poses.deskItems[DK.pose]; DK.src = poses; if (!DK.items || !DK.box) { DK.items = null; return; }
    const pose = poses[DK.pose]; DK.groups = DK.items.map((it) => { const g = []; for (let s = 0; s < N; s++) { const o = s * STRIDE; if (pose[o + 8] <= 0) continue; if (Math.abs(pose[o] - it.c[0]) <= it.h[0] + 0.06 && Math.abs(pose[o + 1] - it.c[1]) <= it.h[1] + 0.06) g.push(s); } return g; });
    if (DK.links.length) return;
    DK.links = DK.items.map((it, i) => { const a = document.createElement('a'), nav = document.querySelector(`header a[href="#${it.to}"], nav a[href="#${it.to}"]`); a.href = `#${it.to}`; a.className = 'hit'; a.setAttribute('aria-label', (it.tag >= 0 && [].concat(W.desk[it.tag] || []).join(', ')) || (nav && nav.textContent.trim()) || it.to);
      a.addEventListener('pointerenter', () => { DK.hot = i; }); a.addEventListener('pointerleave', () => { if (DK.hot === i) DK.hot = -1; }); a.addEventListener('focus', () => { DK.hot = i; }); a.addEventListener('blur', () => { if (DK.hot === i) DK.hot = -1; });
      a.addEventListener('click', (ev) => { const sec = document.getElementById(it.to); if (!sec || still.matches || DK.dive) return; ev.preventDefault(); let el = sec, bg = ''; while (el && el !== document.documentElement) { bg = getComputedStyle(el).backgroundColor; if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') break; bg = ''; el = el.parentElement; } DK.veil.style.background = bg || '#fff'; DK.dive = { i, t: 0, sec, jumped: 0, fade: 1 }; });
      DK.box.append(a); return a; }); };
  // Round 20: the services desk is a set of links too. A click plays the scroll transition from 'offer' straight to that service's key:
  // the camera swoops in close and settles, the other two shrink where they stand, and the page lands on the section without a cut.
  const SV = { items: null, src: null, groups: [], lifts: new Float32Array(3), hot: -1, shown: -2, links: [], box: null }; let FLY = null;
  if (KEYS.offer) { SV.box = document.createElement('div'); SV.box.className = 'desk-hits svc-hits'; document.body.append(SV.box); }
  const placeHit = (el, it, lz, vp) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const z of [0, it.z + lz]) { const [sx, sy] = toScreen(vp, it.c[0] + dx * it.h[0], it.c[1] + dy * it.h[1], z); x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy); }
    const key = `${x0.toFixed(0)},${y0.toFixed(0)},${(x1 - x0).toFixed(0)},${(y1 - y0).toFixed(0)}`; if (el._box === key) return; el._box = key; const a = el.style; a.transform = `translate(${x0.toFixed(0)}px, ${y0.toFixed(0)}px)`; a.width = `${(x1 - x0).toFixed(0)}px`; a.height = `${(y1 - y0).toFixed(0)}px`; };
  const stopScroll = (ev) => ev.preventDefault(), stopKeys = (ev) => { if ([' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(ev.key)) ev.preventDefault(); };
  const fly = (it, kk, keyboard) => { FLY = { i: SV.items.indexOf(it), to: it.key, kb: { ...KEYS[it.key], sync: 1 }, id: it.to, y: kk.y, k: 0, keyboard, swing: [-0.2, 0.22, -0.2][it.tag] || 0 }; SV.hot = -1;
    const out = $('[data-key="offer"] .hold'); if (out) out.classList.add('leave'); addEventListener('wheel', stopScroll, { passive: false }); addEventListener('touchmove', stopScroll, { passive: false }); addEventListener('keydown', stopKeys); };
  const landFly = () => { const v = FLY; FLY = null; removeEventListener('wheel', stopScroll); removeEventListener('touchmove', stopScroll); removeEventListener('keydown', stopKeys);
    const out = $('[data-key="offer"] .hold'); if (out) out.classList.remove('leave');
    const sec = document.getElementById(v.id), hold = sec && $('.hold', sec); if (hold) { hold.classList.remove('arrive'); void hold.offsetWidth; hold.classList.add('arrive'); hold.addEventListener('animationend', () => hold.classList.remove('arrive'), { once: true }); }
    history.replaceState(null, '', `#${v.id}`); if (v.keyboard && sec) { sec.tabIndex = -1; sec.focus({ preventScroll: true }); } };
  const svcLinks = () => { SV.src = poses; SV.items = poses.offerItems || null; if (!SV.items || !SV.box) { SV.items = null; return; }
    const pose = poses.offer; SV.groups = SV.items.map((it) => { const g = []; for (let s = 0; s < N; s++) { const o = s * STRIDE; if (pose[o + 8] <= 0) continue; if (Math.abs(pose[o] - it.c[0]) <= it.h[0] && Math.abs(pose[o + 1] - it.c[1]) <= it.h[1]) g.push(s); } return g; });
    if (SV.links.length) return;
    SV.links = SV.items.map((it, i) => { const a = document.createElement('a'); a.href = `#${it.to}`; a.className = 'hit'; a.style.zIndex = it.low ? 0 : 1; a.setAttribute('aria-label', [].concat(W.offer[it.tag] || it.to).join(', '));
      a.addEventListener('pointerenter', () => { SV.hot = i; }); a.addEventListener('pointerleave', () => { if (SV.hot === i) SV.hot = -1; }); a.addEventListener('focus', () => { SV.hot = i; }); a.addEventListener('blur', () => { if (SV.hot === i) SV.hot = -1; });
      a.addEventListener('click', (ev) => { const kk = keys.find((q) => q.k === it.key); if (!kk || still.matches || FLY || DK.dive) return; ev.preventDefault(); fly(it, kk, ev.detail === 0); });
      SV.box.append(a); return a; }); };
  // B: the film first fills the screen, then lands on the desk as one of the works (a perspective map onto its sheet).
  const MO = HV === 7 && !still.matches ? { k: 0, go: false, fixed: false } : null;
  if (MO) { MO.layer = document.createElement('div'); MO.layer.className = 'morph'; MO.box = document.createElement('div'); MO.box.className = 'mbox'; MO.layer.append(MO.box); document.body.append(MO.layer); MO.box.append(video); window.__morph = (k) => { MO.k = k; MO.fixed = true; }; }
  // Round 19: the arrow at the foot of the opening tells a first-time reader that the page goes on; a click goes to the next stop (the desk, then the familiar situations).
  { const cue = $('.cue'); if (cue) cue.addEventListener('click', (ev) => { const nx = keys.find((k) => k.y > scrollY + 8); if (!nx) return; ev.preventDefault(); scrollTo({ top: nx.y, behavior: still.matches ? 'auto' : 'smooth' }); }); }
  // The landing follows the scroll only, and the scroll itself is the browser's own: no listener holds or redirects it.
  // Round 15: the familiar situations. Hovering (or focusing) a line pulls its paper out of the heap; on a phone the line in the middle of the screen does.
  const NE = { ul: $('.needs .tool-list'), items: $$('.needs .tool-list li'), hovered: -1, u: new Float32Array(8) };
  NE.items.forEach((li, i) => { const on = () => { NE.hovered = i; }, off = () => { if (NE.hovered === i) NE.hovered = -1; }; li.addEventListener('pointerenter', on); li.addEventListener('pointerleave', off); li.addEventListener('focusin', on); li.addEventListener('focusout', off); });
  const picks = $$('[data-pick]').map((ul) => { const pose = ul.dataset.pick, items = [...ul.children], L = { pose, ul, items, lifts: new Float32Array(items.length), hovered: -1, by: { drawer: 0.42, plates: 0.34, stairs: 0.3 }[pose] }; items.forEach((li, i) => { li.addEventListener('pointerenter', () => { L.hovered = i; }); li.addEventListener('pointerleave', () => { L.hovered = -1; }); }); return L; });

  // One sheet between two poses: its own delay, an arc off the desk, a tumble and a bend on the way.
  const hold = (f) => clamp((f - 0.2) / 0.6);
  function blend(A, B, t, kb) {
    if (t <= 0 || A === B) return cur.set(A); if (t >= 1) return cur.set(B);
    const liftMax = kb.lift ?? 1.5, plain = kb.slam || kb.lift;
    for (let i = 0; i < N; i++) {
      const o = i * STRIDE, id = kb.rows ? (i + 13) % 14 : i, dl = (kb.slam ? (i % 3) / 3 : kb.sync ? 0 : rand(id, 9)) * 0.42, u = ease(clamp((t - dl) / 0.58)), hump = Math.sin(Math.PI * u), sa = A[o + 8], sb = B[o + 8];
      if (sa === 0 && sb === 0) { cur[o + 8] = cur[o + 9] = cur[o + 10] = 0; continue; }
      for (let k = 0; k < 4; k++) cur[o + k] = mix(A[o + k], B[o + k], u);
      const far = Math.min(1, Math.hypot(A[o] - B[o], A[o + 1] - B[o + 1]) / 1.5);
      let dq = 0; for (let k = 4; k < 8; k++) dq += A[o + k] * B[o + k]; const sg = dq < 0 ? -1 : 1;
      // Round 16: a sheet that stays where it is (a part of the phone, the monitor, the bench) does not hop, so an object never comes apart between two scenes.
      const stays = far < 0.02 && Math.abs(A[o + 2] - B[o + 2]) < 0.02 && Math.abs(dq) > 0.9995;
      cur[o + 2] += stays ? 0 : hump * (kb.slam ? 0 : liftMax * (0.25 + rand(id, 10)) * (plain ? (far < 0.02 ? 0 : 0.2 + 0.8 * far) : 0.35 + 0.65 * far)); for (let k = 4; k < 8; k++) cur[o + k] = mix(A[o + k], B[o + k] * sg, u);
      if (!plain) { const w = hump * far; cur[o + 4] += w * (rand(i, 4) - 0.5) * 0.9; cur[o + 5] += w * (rand(i, 5) - 0.5) * 0.9; cur[o + 3] += w * (1 - mix(A[o + 15], B[o + 15], u)) * (rand(i, 8) - 0.4) * 1.3; }
      const l = Math.hypot(cur[o + 4], cur[o + 5], cur[o + 6], cur[o + 7]) || 1; for (let k = 4; k < 8; k++) cur[o + k] /= l;
      for (let k = 8; k < 11; k++) cur[o + k] = mix(A[o + k], B[o + k], u); for (let k = 12; k < 16; k++) cur[o + k] = mix(A[o + k], B[o + k], u);
      // Print changes only while blank, so two texts never show through each other.
      const same = A[o + 16] === B[o + 16] && A[o + 17] === B[o + 17], src = same || u >= 0.5 ? B : A;
      cur[o + 11] = same || sa === 0 || sb === 0 ? mix(sa === 0 ? B[o + 11] : A[o + 11], sb === 0 ? A[o + 11] : B[o + 11], u) : u < 0.5 ? A[o + 11] * (1 - 2 * u) : B[o + 11] * (2 * u - 1);
      const s2 = sa === 0 ? B : sb === 0 ? A : src; for (let k = 16; k < 20; k++) cur[o + k] = s2[o + k];
    }
  }

  function frame(now) {
    requestAnimationFrame(frame); const raw = now - last, dt = Math.min(0.05, raw / 1000 || 0.016); last = now; if (document.hidden || !keys.length) return;
    const y = scrollY, covered = solid.some(([a, b]) => a <= y && b >= y + vh);
    let i = 0; while (i < keys.length - 2 && y >= keys[i + 1].y) i++;
    target = clamp(i + (y - keys[i].y) / Math.max(1, keys[i + 1].y - keys[i].y), 0, keys.length - 1); if (y < keys[0].y) target = 0;
    if (still.matches) p = Math.round(target); else { if (Math.abs(target - p) > 1.4) p = target - Math.sign(target - p) * 1.4; p += (target - p) * (1 - Math.exp(-dt * 7)); if (Math.abs(target - p) < 0.0004) p = target; }
    if (FLY && FLY.land) { p = target; landFly(); }
    if (MO) { if (MO.go && !MO.fixed) MO.k = Math.min(1, MO.k + dt / 1.15); MO.e = MO.fixed ? MO.k : Math.max(MO.k, clamp(y / (vh * 0.55))); }
    if (covered) { if (canvas.dataset.on !== '0') { canvas.dataset.on = '0'; canvas.style.visibility = 'hidden'; video.pause(); } return; }
    // A slower machine gets a slightly coarser picture instead of a stuttering one.
    if (raw > 19 && raw < 120) slow += raw > 28 ? 2 : 1; else slow = Math.max(0, slow - 0.34);
    if (intro < 1) slow = -90;
    // If coarser is no faster, the screen itself is slow (a laptop saving its battery): the full picture comes back and stays.
    if (raw < 120) pace += (raw - pace) * 0.06; const scale = (v) => { fine = v; slow = -40; desk.resize(Math.round(vw * dprNow * fine), Math.round(vh * dprNow * fine)); };
    if (trial && ++trial.n > 70) { if (pace > trial.pace * 0.93) { scale(trial.from); trial = { n: -Infinity }; } else trial = null; }
    if (slow > 14 && !trial && !window.__lockFine && dprNow * fine > 0.95) { trial = { n: 0, pace, from: fine }; scale(fine * 0.86); }
    if (canvas.dataset.on !== '1') { canvas.dataset.on = '1'; canvas.style.visibility = ''; }

    if (small.matches) holds.forEach((h) => { const r = h.getBoundingClientRect(); if (r.bottom > -40 && r.top < vh) h.style.opacity = clamp(1 + (r.bottom - vh + 24) / (vh * 0.16)); });
    { const y0 = PIN && !small.matches && keys[1] ? keys[1].y : 0; if (y < y0 + vh * 1.2) { const o = PIN && small.matches ? clamp(1.3 - y / (vh * 0.3)) : clamp(1.15 - (y - y0) / (vh * 0.42)); heroText.style.opacity = o; heroText.style.visibility = o < 0.01 ? 'hidden' : ''; if (HV === 2) for (const el of heroText.children) el.style.opacity = o; } else if (heroText.style.visibility !== 'hidden') { heroText.style.opacity = 0; heroText.style.visibility = 'hidden'; /* Round 19: a jump past the opening hides it too (the arrow is fixed to the screen) */ } }
    if (small.matches) fades.forEach((el) => { const v = clamp((el.getBoundingClientRect().top / vh - 0.44) / 0.07); el.style.opacity = el.parentNode.dataset.pick && !el.classList.contains('on') ? v * 0.72 : v; });
    const n = Math.min(Math.floor(p), keys.length - 2), f = clamp(p - n); let kA = keys[n].k, kB = keys[n + 1].k, ka = KEYS[kA], kb = KEYS[kB], t = still.matches ? Math.round(f) : kb.early ? clamp((f - 0.03) / 0.4) : hold(f);
    if (FLY) { if (!window.__flyAt) FLY.k = Math.min(1, FLY.k + dt / 1.4); else FLY.k = window.__flyAt; kA = 'offer'; kB = FLY.to; ka = KEYS[kA]; kb = KEYS[kB]; t = FLY.k;
      if (FLY.k >= 1 && !FLY.land) { FLY.land = 1; root.style.scrollBehavior = 'auto'; scrollTo(0, FLY.y); root.style.scrollBehavior = ''; } }
    if (intro < 1) intro = Math.min(1, intro + dt / 2.1);
    if (intro < 1 && n === 0 && t === 0) blend(poses.burst, poses[KEYS.hero.pose], clamp(intro * 1.12 - 0.12), { lift: HV ? 2 : undefined }); else if (FLY) blend(poses[ka.pose], poses[kb.pose], clamp(FLY.k / 0.8), FLY.kb); else blend(poses[ka.pose], poses[kb.pose], t, kb); /* Round 20: in a flight the other works shrink whole, all their parts at once, before the camera comes close */

    // Life: the storm drifts, and the hand of the reader stirs the air.
    const fl = (ka.float || 0) * (1 - t) + (kb.float || 0) * t; mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 5)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 5));
    const e = ease(t), ca = cams[kA], cb = cams[kB], cam = {}; for (const k of ['dist', 'pitch', 'yaw', 'roll', 'sx', 'sy']) cam[k] = mix(ca[k], cb[k], e); cam.look = ca.look.map((v, k) => mix(v, cb.look[k], e));
    // Round 20: on the way the camera dives in closer than it lands and swings round the work, then settles back as the scene opens.
    if (FLY) { const s = Math.sin(Math.PI * e); cam.dist *= 1 - 0.3 * s; cam.yaw += FLY.swing * s; cam.pitch += 0.12 * s; }
    if (fl > 0 && !still.matches) {
      const s = now / 1000, half = Math.tan(FOV / 2) * cam.dist, hx = mouse.x * half * aspect(), hy = mouse.y * half;
      for (let q = 0; q < N; q++) {
        const o = q * STRIDE, a = rand(q, 11) * 6.28, z = clamp(cur[o + 2] / 2.5) * fl; if (cur[o + 8] === 0) continue;
        const isF = q === FILM ? 0.35 : 1; cur[o] += Math.sin(s * 0.32 + a) * 0.22 * z * isF; cur[o + 1] += Math.cos(s * 0.27 + a * 1.7) * 0.2 * z * isF; cur[o + 2] += Math.sin(s * 0.5 + a * 2.3) * 0.18 * z * isF;
        let rx = Math.sin(s * 0.6 + a) * 0.13 * z * isF, ry = Math.cos(s * 0.5 + a * 1.3) * 0.13 * z * isF; cur[o + 3] += Math.sin(s * 0.9 + a * 3) * 0.16 * z * isF;
        if (mouse.on && q !== FILM) { const dx = cur[o] - hx, dy = cur[o + 1] - hy, g = Math.exp(-(dx * dx + dy * dy) / 2.4) * fl; cur[o + 2] += g * 0.55; cur[o] += dx * g * 0.35; cur[o + 1] += dy * g * 0.35; rx -= dy * g * 0.5; ry += dx * g * 0.5; }
        const x = cur[o + 4], y1 = cur[o + 5], z1 = cur[o + 6], w = cur[o + 7]; cur[o + 4] = x + 0.5 * (rx * w + ry * z1); cur[o + 5] = y1 + 0.5 * (ry * w - rx * z1); cur[o + 6] = z1 + 0.5 * (rx * y1 - ry * x); cur[o + 7] = w - 0.5 * (rx * x + ry * y1);
        const l = Math.hypot(cur[o + 4], cur[o + 5], cur[o + 6], cur[o + 7]); for (let k = 4; k < 8; k++) cur[o + k] /= l;
      }
    }
    if (!still.matches) { cam.yaw += mouse.x * 0.045; cam.pitch += mouse.y * -0.03; }
    if (DK.dive) { const v = DK.dive, it = DK.items[v.i];
      if (!v.jumped) { v.t = Math.min(1, v.t + dt / 0.95); const k = v.t * v.t * (3 - 2 * v.t), aim = [it.c[0], it.c[1], it.z * 0.45]; cam.look = cam.look.map((x, j) => mix(x, aim[j], k)); cam.dist *= 1 - 0.82 * k; cam.pitch = mix(cam.pitch, 0.1, k); cam.yaw = mix(cam.yaw, 0, k); cam.sx = mix(cam.sx, 0, k); cam.sy = mix(cam.sy, 0, k); DK.veil.style.opacity = clamp((v.t - 0.5) / 0.42);
        if (v.t >= 1) { v.jumped = 1; const first = v.sec.matches('[data-key]') ? v.sec : v.sec.querySelector('[data-key]'), kk = first && keys.find((q) => q.k === first.dataset.key), top = kk ? kk.y : v.sec.getBoundingClientRect().top + scrollY; root.style.scrollBehavior = 'auto'; scrollTo(0, Math.max(0, top)); root.style.scrollBehavior = ''; history.replaceState(null, '', `#${v.sec.id}`); } }
      else if (v.jumped === 1) { p = target; v.jumped = 2; }
      else { v.fade -= dt / 0.5; DK.veil.style.opacity = clamp(v.fade); if (v.fade <= 0) DK.dive = null; } }
    // Streams: sheets that keep moving along a path while their scene is on (the decisions leaving, or staying).
    if (poses.flows && !still.matches) for (const [pn, w] of [[ka.pose, 1 - e], [kb.pose, e]]) {
      const F = poses.flows[pn]; if (!F || w <= 0.001 || ka.pose === kb.pose) continue;
      for (let k = 0; k < F.n; k++) { F.fill(flowTmp, k, now / 1000); const o = (F.first + k) * STRIDE; let dq = 0; for (let j = 4; j < 8; j++) dq += cur[o + j] * flowTmp[j]; const sg = dq < 0 ? -1 : 1;
        for (let j = 0; j < 16; j++) cur[o + j] = mix(cur[o + j], j >= 4 && j < 8 ? flowTmp[j] * sg : flowTmp[j], w); const l = Math.hypot(cur[o + 4], cur[o + 5], cur[o + 6], cur[o + 7]) || 1; for (let j = 4; j < 8; j++) cur[o + j] /= l; if (w > 0.5) for (let j = 16; j < 20; j++) cur[o + j] = flowTmp[j]; }
    }

    for (const L of picks) {
      const w = (ka.pose === L.pose ? 1 - e : 0) + (kb.pose === L.pose ? e : 0); if (w <= 0) continue;
      const r = L.ul.getBoundingClientRect(), len = L.items.length, first = { drawer: CARD, plates: poses.plate, stairs: poses.stair }[L.pose], act = L.hovered >= 0 ? L.hovered : clamp(Math.floor(((vh * (small.matches ? 0.78 : 0.5) - r.top) / r.height) * len), 0, len - 1);
      for (let q = 0; q < len; q++) { L.lifts[q] += ((q === act ? 1 : 0) - L.lifts[q]) * (still.matches ? 1 : 1 - Math.exp(-dt * 9)); cur[(first + q) * STRIDE + 2] += L.lifts[q] * L.by * w; L.items[q].classList.toggle('on', q === act); }
    }

    if (NE.ul && poses.need) { const w = (ka.pose === 'heap' ? 1 - t : 0) + (kb.pose === 'heap' ? t : 0), len = NE.items.length;
      let act = w > 0 ? NE.hovered : -1; if (act < 0 && small.matches && w > 0) { const r = NE.ul.getBoundingClientRect(); act = r.top < vh * 0.7 && r.bottom > vh * 0.35 ? clamp(Math.floor(((vh * 0.6 - r.top) / r.height) * len), 0, len - 1) : -1; }
      if (NE.act !== act) { NE.act = act; NE.items.forEach((li, q) => li.classList.toggle('pull', q === act)); }
      poses.need.forEach((nd, q) => { const goal = w > 0 && q === act ? 1 : 0; NE.u[q] = still.matches ? goal : goal ? Math.min(1, NE.u[q] + dt / 1.15) : Math.max(0, NE.u[q] - dt / 0.55); const u = NE.u[q]; if (u <= 0 || w <= 0) return;
        // Out from under the others with a short tug, then up to the reader.
        const s1 = clamp(u / 0.55), a = ease(s1), b = ease(clamp((u - 0.42) / 0.58)), tug = Math.sin(s1 * Math.PI * 3) * 0.04 * (1 - s1), o = nd.i * STRIDE;
        const P = [nd.rest.p[0] + nd.go[0] * (a + tug), nd.rest.p[1] + nd.go[1] * (a + tug), nd.rest.p[2] + 0.04 * a]; for (let j = 0; j < 3; j++) cur[o + j] = mix(cur[o + j], mix(P[j], nd.out.p[j], b), w);
        let dq = 0; for (let j = 0; j < 4; j++) dq += nd.rest.q[j] * nd.out.q[j]; const sg = dq < 0 ? -1 : 1, Q = nd.rest.q.map((v, j) => mix(v, nd.out.q[j] * sg, b)); let dc = 0; for (let j = 0; j < 4; j++) dc += cur[o + 4 + j] * Q[j]; const sc = dc < 0 ? -1 : 1;
        for (let j = 0; j < 4; j++) cur[o + 4 + j] = mix(cur[o + 4 + j], Q[j] * sc, w); const l = Math.hypot(cur[o + 4], cur[o + 5], cur[o + 6], cur[o + 7]) || 1; for (let j = 4; j < 8; j++) cur[o + j] /= l;
        // The papers lying on it lift a little while it slides out from under them.
        const lift = Math.sin(Math.PI * s1) * w; if (lift > 0.01) for (let n = Math.max(1, nd.i - 80); n < nd.i; n++) { const m = n * STRIDE, dx = cur[m] - P[0], dy = cur[m + 1] - P[1], near = 1 - Math.hypot(dx, dy) / 2.2; if (near > 0) cur[m + 2] += lift * 0.12 * near * ((n - nd.i + 80) / 80); }
      }); }
    if (DK.box && DK.src !== poses) deskLinks();
    const heroW = (ka.pose === DK.pose ? 1 - e : 0) + (kb.pose === DK.pose ? e : 0);
    if (DK.items) { const live = heroW > 0.5 && intro >= 1 && !DK.dive && !(MO && MO.e < 1);
      for (let i = 0; i < DK.items.length; i++) { DK.lifts[i] += ((live && i === DK.hot ? 1 : 0) - DK.lifts[i]) * (still.matches ? 1 : 1 - Math.exp(-dt * 10)); const l = DK.lifts[i] * heroW; if (l < 0.002) continue; for (const s of DK.groups[i]) cur[s * STRIDE + 2] += l * 0.42; }
      const hot = live && DK.hot >= 0 ? DK.items[DK.hot].tag : -1; if (hot !== DK.shown) { DK.shown = hot; for (const t of tags) if (t.set === KEYS.hero.tags) t.el.classList.toggle('on', t.i === hot); } }
    if (SV.box && SV.src !== poses) svcLinks();
    const svW = (ka.pose === 'offer' ? 1 - e : 0) + (kb.pose === 'offer' ? e : 0);
    if (SV.items) { const live = svW > 0.5 && !FLY && !DK.dive;
      for (let i = 0; i < SV.items.length; i++) { const goal = FLY ? (i === FLY.i ? 1 : 0) : live && i === SV.hot ? 1 : 0; SV.lifts[i] += (goal - SV.lifts[i]) * (still.matches ? 1 : 1 - Math.exp(-dt * 10)); const l = SV.lifts[i] * (FLY ? 1 - t : svW); if (l < 0.002) continue; for (const s of SV.groups[i]) cur[s * STRIDE + 2] += l * 0.28; }
      const hot = live && SV.hot >= 0 ? SV.items[SV.hot].tag : -1; if (hot !== SV.shown) { SV.shown = hot; for (const tg of tags) if (tg.set === 'offer') tg.el.classList.toggle('on', tg.i === hot); } }
    if (DK.pose === 'h-anon' && poses.redact && heroW > 0) { const ph = (now / 1000) % 7.5, R = poses.redact, base = poses['h-anon']; for (let k = 0; k < R.n; k++) { const o = (R.first + k) * STRIDE, full = base[o + 8], g = still.matches ? 1 : clamp((ph - 1.1 - k * 0.55) / 0.35) * clamp((7.2 - ph) / 0.3), sw = Math.max(0.0005, mix(full, full * g, heroW)); cur[o] -= (full - sw) / 2; cur[o + 8] = sw; } }

    // Film: plays only when its sheet is in view.
    const filmOn = p < (PIN ? 2 : 1); if (filmOn && !still.matches) { if (video.paused && !video.dataset.wait) { video.dataset.wait = 1; video.play().catch(() => {}).finally(() => { delete video.dataset.wait; }); } if (HV !== 1 && HV !== 2 && HV !== 10 && video.readyState >= 2 && video.currentTime !== frame.t && !(MO && MO.cover)) { frame.t = video.currentTime; desk.setFilm(video); } } else if (!video.paused) video.pause();

    const ta = TONE[ka.tone], tb = TONE[kb.tone], look = {}; for (const k of ['ground', 'lamp', 'sky', 'shadow']) look[k] = ta[k].map((v, j) => mix(v, tb[k][j], e));
    const S = [-0.55, 0.6, 1.15], sa = ka.sun || S, sb = kb.sun || S; look.sun = sa.map((v, j) => mix(v, sb[j], e));
    look.center = [cam.look[0], cam.look[1], cam.look[2] * 0.5]; look.extent = clamp(Math.tan(FOV / 2) * cam.dist * Math.max(aspect() * (small.matches ? 1 : 0.62), 1) * mix(ka.cam.reg === F ? 2.1 : 1.05, kb.cam.reg === F ? 2.1 : 1.05, e), 3.4, 16);
    const C = camera(cam, aspect()); desk.data.set(cur); desk.draw(C, look);
    if (DK.items) { const show = heroW > 0.5 && intro >= 1 && !DK.dive && !(MO && MO.e < 1); if (DK.box.style.visibility !== (show ? 'visible' : 'hidden')) DK.box.style.visibility = show ? 'visible' : 'hidden';
      if (show) DK.items.forEach((it, i) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const lz = DK.lifts[i] * 0.42; for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const z of [0, it.z + lz]) { const [sx, sy] = toScreen(C.vp, it.c[0] + dx * it.h[0], it.c[1] + dy * it.h[1], z); x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy); } const el = DK.links[i], key = `${x0.toFixed(0)},${y0.toFixed(0)},${(x1 - x0).toFixed(0)},${(y1 - y0).toFixed(0)}`; if (el._box === key) return; el._box = key; const a = el.style; a.transform = `translate(${x0.toFixed(0)}px, ${y0.toFixed(0)}px)`; a.width = `${(x1 - x0).toFixed(0)}px`; a.height = `${(y1 - y0).toFixed(0)}px`; }); }
    if (SV.items) { const show = svW > 0.5 && !FLY && !DK.dive; if (SV.box.style.visibility !== (show ? 'visible' : 'hidden')) SV.box.style.visibility = show ? 'visible' : 'hidden'; if (show) SV.items.forEach((it, i) => placeHit(SV.links[i], it, SV.lifts[i] * 0.28, C.vp)); }
    if (MO && MO.layer) { const k = MO.e * MO.e * (3 - 2 * MO.e);
      const o = FILM * STRIDE, X = cur[o], Y = cur[o + 1], Z = cur[o + 2], qx = cur[o + 4], qy = cur[o + 5], qz = cur[o + 6], qw = cur[o + 7], w = cur[o + 8] / 2, h = cur[o + 9] / 2, dz = cur[o + 10] / 2;
      const rot = (u, v, z) => { const tx = 2 * (qy * z - qz * v), ty = 2 * (qz * u - qx * z), tz = 2 * (qx * v - qy * u); return [u + qw * tx + (qy * tz - qz * ty), v + qw * ty + (qz * tx - qx * tz), z + qw * tz + (qx * ty - qy * tx)]; };
      const q = [[-w, h], [w, h], [w, -h], [-w, -h]].map(([u, v]) => { const r = rot(u, v, dz); return toScreen(C.vp, X + r[0], Y + r[1], Z + r[2]); });
      const Wd = Math.max(vw, vh * FILM_AR), Hd = Wd / FILM_AR, ox = (vw - Wd) / 2, oy = (vh - Hd) / 2, s0 = [[ox, oy], [ox + Wd, oy], [ox + Wd, oy + Hd], [ox, oy + Hd]];
      MO.box.style.width = `${Wd}px`; MO.box.style.height = `${Hd}px`; MO.box.style.transform = quad(Wd, Hd, s0.flatMap((pt, j) => [mix(pt[0], q[j][0], k), mix(pt[1], q[j][1], k)])); MO.layer.style.setProperty('--k', k.toFixed(3)); const op = MO.e < 1 ? 1 : clamp((heroW - 0.35) / 0.3); MO.cover = op > 0.999; MO.layer.style.opacity = op.toFixed(3); }

    const we = { sen: 0, dept: 0, offer: 0, gates: 0, vault: 0, net: 0, link: 0, sale: 0, craft: 0, sys: 0, mentor: 0, desk: 0, desk2: 0, desk3: 0, desk4: 0 }; if (ka.tags && ka.tags === kb.tags) we[ka.tags] = 1; else { if (ka.tags) we[ka.tags] += clamp(1 - t * 3.2); if (kb.tags) we[kb.tags] += clamp((t - 0.72) / 0.28); }
    tags.forEach(({ set, i: q, el }) => { const w = we[set], an = poses[`${set}Tags`] && poses[`${set}Tags`][q]; if (w <= 0 || !an) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; return; } const [x, yy, z] = an.p, m = C.vp, cw = m[3] * x + m[7] * yy + m[11] * z + m[15], sx = (m[0] * x + m[4] * yy + m[8] * z + m[12]) / cw, sy = (m[1] * x + m[5] * yy + m[9] * z + m[13]) / cw; el.style.visibility = 'visible'; el.style.opacity = w; const sc = el._s = (el._s || 1) + ((el.classList.contains('on') ? 1.08 : 1) - (el._s || 1)) * (still.matches ? 1 : 1 - Math.exp(-dt * 14)); if (!el._hw) { el._hw = el.offsetWidth / 2; el._hh = el.offsetHeight / 2; } const hw = el._hw * sc + 8, hh = el._hh * sc, px = Math.min(Math.max((sx * 0.5 + 0.5) * vw, hw, el._top && textR ? textR + hw + 6 : 0), vw - hw); let py = (0.5 - sy * 0.5) * vh; const top = small.matches ? 12 : 16; if (el._top) py = Math.min(Math.max(py, 64 + top), vh - hh * 2 - 8 + top); else if (set !== 'sen') py = Math.min(Math.max(py, hh + 64), vh - hh - 8); el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, ${set === 'sen' ? '-100%' : el._top ? `-${top}px` : '-50%'}) scale(${sc.toFixed(3)})`; });
    if (dirty) { dirty = false; root.classList.add('ready'); }
  }

  const poster = new Image(); poster.src = 'assets/img/hero-poster.webp'; poster.decode().then(() => { if (video.readyState < 2 || still.matches) desk.setFilm(poster); }).catch(() => {});
  layout(); target = p = (() => { let i = 0; while (i < keys.length - 2 && scrollY >= keys[i + 1].y) i++; return clamp(i + (scrollY - keys[i].y) / Math.max(1, keys[i + 1].y - keys[i].y), 0, keys.length - 1); })();
  let rw = innerWidth, rh = innerHeight, timer; const again = () => { document.querySelectorAll('.tags > p').forEach((el) => { el._hw = 0; }); clearTimeout(timer); timer = setTimeout(layout, 120); };
  // Phones change the height when the address bar hides: only a real change re-lays the desk.
  addEventListener('resize', () => { if (innerWidth !== rw || Math.abs(innerHeight - rh) > (small.matches ? 160 : 0)) { rw = innerWidth; rh = innerHeight; again(); } });
  new ResizeObserver(again).observe(document.body); document.fonts.ready.then(again); requestAnimationFrame(frame);
  canvas.addEventListener('webglcontextlost', () => { root.classList.add('flat'); });
  window.__desk = { get p() { return p; }, get keys() { return keys; }, get fine() { return fine; }, settle() { p = target; intro = 1; } };
}

// The bar leaves on the way down and returns on the way up, in the colour of the section under it.
{
  const nav = $('.nav'), secs = $$('[data-tone]'); let prev = scrollY, set = '';
  const on = () => { const y = scrollY; if (y < 80) nav.classList.remove('bar'); else nav.classList.add('bar'); /* Round 16: the bar stays in view, so the call button is always one click away */ prev = y; let tone = 'blue'; for (const s of secs) if (s.getBoundingClientRect().top <= 36) tone = s.dataset.tone; if (tone !== set) nav.dataset.tone = set = tone; };
  addEventListener('scroll', on, { passive: true }); on(); nav.addEventListener('focusin', () => nav.classList.remove('away'));
}
// Bars of the timeline and the photo prints arrive once.
if (!still.matches) { root.classList.add('motion'); const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); $$('[data-in]').forEach((el) => io.observe(el)); }
