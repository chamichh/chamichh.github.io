// Every pose the 900 sheets take. A pose is one flat array, 20 numbers a sheet: place, bend, turn, size, print, colour, wood, print rectangle.
import { STRIDE } from './gl.js';
import { SEN, W } from './words.js';
import { PHOTO } from './print.js';
export const N = 900;
const rnd = (() => { const t = new Float32Array(N * 12); let s = 20261003; for (let i = 0; i < t.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; t[i] = s / 4294967296; } return (i, k) => t[(i * 12 + k) % t.length]; })();
export const rand = rnd;
const PI = Math.PI, WHITE = [0.985, 0.985, 0.98], BLUE = [0.122, 0.208, 0.91], TH = 0.014;
const quat = (x, y, z) => { const a = Math.cos(x / 2), b = Math.sin(x / 2), c = Math.cos(y / 2), d = Math.sin(y / 2), e = Math.cos(z / 2), f = Math.sin(z / 2); const q = [b * c, a * d, b * d, a * c]; return [q[0] * e - q[1] * f, q[1] * e + q[0] * f, q[2] * e + q[3] * f, q[3] * e - q[2] * f]; };
function put(a, i, { p, q, r = [0, 0, 0], d = [1, 1.414, TH], b = 0, t = 0, c = WHITE, w = 0, uv = [0.9, 0.99, 0.01, 0.005] }) { a.set([p[0], p[1], p[2], b, ...(q || quat(...r)), d[0], d[1], d[2], t, c[0], c[1], c[2], w, ...uv], i * STRIDE); }
const gone = (a, i, p) => put(a, i, { p, d: [0, 0, 0] });

// Fixed sheets with a part to play.
export const FILM = 0, ROW = 1, DOC = 15, GREY = 35, BIG = 36, SMALL = 39, CARD = 110, QUOTE = 116, BOARD = 120, CUT = 334, SLIP = 860;
export const FILM_AR = 1920 / 1060;
const BS = 1.55, BL = 4.2 * BS, BW = 0.145 * BS, BH = 0.045 * BS, CUTL = 3.1 * BS, OFFL = 1.09 * BS;

export function makePoses(print, layout) {
  const all = {}, pose = (name, fn) => { const a = new Float32Array(N * STRIDE); for (let i = 0; i < N; i++) fn(a, i); all[name] = a; };
  const SZ = layout.sheet, printed = (i) => { const v = rnd(i, 7); return v < 0.5 ? { t: 1, uv: print.docs[i % 19].uv, d: [SZ, 1.414 * SZ, TH] } : v < 0.72 ? { t: 1, uv: print.tables[i % 6], d: [1.414 * SZ, SZ, TH] } : { d: [SZ, 1.414 * SZ, TH] }; };

  const by = W.cases.map((_, i) => i).sort((x, y) => W.cases[x][1] - W.cases[y][1]);

  // The storm: thrown across the whole desk and far past its edges, but never over the headline.
  const { unproject, avoid, film } = layout;
  pose('storm', (a, i) => {
    if (i === FILM) return put(a, i, { p: film.p, r: film.r, d: [film.w, film.w / FILM_AR, 0.03], b: 0.22, t: 1, uv: [0, 0, -1, -1] });
    let u, v, z, k = 0;
    do { u = (rnd(i + k * 37, 0) * 2 - 1) * 1.75; v = (rnd(i + k * 53, 1) * 2 - 1) * 1.75; z = 0.12 + Math.pow(rnd(i + k * 11, 2), 2.1) * 6; k++; } while (k < 60 && avoid(u, v, z));
    if (k >= 60) { u = 2 + rnd(i, 3); v = (rnd(i, 4) - 0.5) * 3; }
    const [x, y] = unproject(u, v, z), calm = Math.min(1, z / 2.2), tilt = 0.35 + 1.0 * calm;
    put(a, i, { p: [x, y, z], r: [(rnd(i, 4) - 0.5) * 2 * tilt, (rnd(i, 5) - 0.5) * 2 * tilt, rnd(i, 6) * 6.28], b: (rnd(i, 8) - 0.35) * 1.5 * (0.35 + calm), ...printed(i) });
  });
  // Things that stand: a rig turns flat positions (u right, v up, h towards the reader) into places on a leaning, turned panel.
  const rig = (B, A, Y = 0, S = 1) => { const ca = Math.cos(A), sa = Math.sin(A), cy = Math.cos(Y), sy = Math.sin(Y), q = [Math.cos(Y / 2) * Math.sin(A / 2), Math.sin(Y / 2) * Math.sin(A / 2), Math.sin(Y / 2) * Math.cos(A / 2), Math.cos(Y / 2) * Math.cos(A / 2)];
    return (u, v, h, d, o = {}) => { const x = u * S, y = (v * ca - h * sa) * S, z = (v * sa + h * ca) * S; return { p: [B[0] + x * cy - y * sy, B[1] + x * sy + y * cy, B[2] + z], q, d: d.map((k) => k * S), ...o }; }; };
  const flat = (B, Y = 0, S = 1) => rig(B, 0, Y, S);
  // A pose from a list of things; `at` keeps chosen things on chosen sheets, so they fly from the scene before.
  const scene = (name, parts, at = {}) => { const map = new Map(), free = []; for (let i = N - 1; i > 0; i--) if (!Object.values(at).includes(i)) free.push(i); parts.forEach((s, k) => map.set(at[k] ?? free.shift(), s)); if (parts.length > N - 1) console.warn(name, parts.length); pose(name, (a, i) => (map.has(i) ? put(a, i, map.get(i)) : gone(a, i, [(rnd(i, 1) - 0.5) * 6, (rnd(i, 2) - 0.5) * 5, 0.2]))); };
  const INKC = [0.075, 0.09, 0.16], PALE = [0.925, 0.933, 0.953], STONE = [0.8, 0.83, 0.89], SAND = [0.87, 0.89, 0.93], ALUM = [0.74, 0.77, 0.82];

  // The platform as its people see it: one screen, the tools down the side, the cases by deadline. The rows are the same sheets as in the list that follows.
  const mainRows = (n) => by.slice(0, n).map((r) => ({ uv: print.rowsB[r], hot: W.cases[r][1] <= 7 }));
  const computer = (X, Y, turn, S, list, pop) => {
    const A = 1.4, up = rig([X, Y, (0.75 + 2.8 * Math.sin(A)) * S], A, turn, S), on = flat([X, Y, 0], turn, S), o = [];
    list.forEach((rw, j) => o.push(up(0.98, 1.38 - j * 0.535, rw.hot ? 0.16 : 0.07, [5.95, 0.4675, 0.05], { t: 1, c: rw.hot ? BLUE : WHITE, uv: rw.uv })));
    // Round 16: the display has a thin dark bezel with a slightly deeper chin and a housing at the back that the stand holds.
    // A screen-filling picture lights itself (y offset 2 in the shader) and needs no app chrome beneath it, so none of it can show through at the edges.
    const whole = pop && pop.w >= 8; o.push(up(0, -0.05, -0.13, [8.8, 5.7, 0.22], { c: INKC }));
    if (!whole) { o.push(up(0, 0, 0, [8.4, 5.2, 0.03], { c: PALE }), up(-3.22, 0, 0.02, [1.96, 5.2, 0.03], { c: BLUE }), up(0.98, 2.08, 0.03, [5.95, 0.594, 0.02], { t: 1, uv: PHOTO.head, c: PALE }));
      PHOTO.nav.forEach((uv, k) => o.push(up(-3.22, 1.9 - k * 0.5, 0.05, [1.84, 0.368, 0.03], { t: 1, uv, c: k ? BLUE : WHITE }))); }
    o.push(up(0, 0.2, -0.42, [5.4, 3.4, 0.4], { c: INKC }));
    // An aluminium stand (a slim neck on a thin foot), a keyboard with real keys whose back edge is a little raised, and a mouse with a curved shell.
    const st = rig([X, Y, 0], PI / 2, turn, S), kb = rig(on(-0.35, -2.45, 0, [1, 1, 1]).p, 0.05, turn, S), ms = flat(on(3.55, -2.45, 0, [1, 1, 1]).p, turn - 0.1, S);
    o.push(st(0, 1.45, -0.62, [0.62, 2.9, 0.12], { c: ALUM }), on(0, -0.05, 0.025, [2.9, 2.3, 0.05], { c: ALUM }));
    o.push(kb(0, 0, 0.07, [4.96, 1.86, 0.08], { c: ALUM }), kb(0, 0, 0.112, [4.9, 1.8, 0.006], { t: 1, uv: print.extra.kbd, c: WHITE }));
    // The mouse: a shell curved along its length over a lower body; the scroll wheel and the seam between the buttons at the far end, towards the screen.
    const mT = turn - 0.1, mp = (y, z) => ms(0, y, z, [1, 1, 1]).p;
    o.push(ms(0, 0, 0.1, [0.66, 0.8, 0.2], { c: ALUM }), ms(0, 0, 0.26, [0.72, 1.35, 0.12], { c: WHITE, b: -1.2 }));
    o.push(rig(mp(0.31, 0.27), -0.27, mT, S)(0, 0, 0, [0.07, 0.17, 0.08], { c: [0.3, 0.32, 0.38] }), rig(mp(0.55, 0.178), -0.49, mT, S)(0, 0, 0, [0.014, 0.27, 0.02], { c: [0.66, 0.69, 0.75] }));
    if (pop && pop.w) { const g = pop.uv[0] >= 2 && pop.uv[1] < 2 ? [pop.uv[0], pop.uv[1] + 2, pop.uv[2], pop.uv[3]] : pop.uv; o.push(whole ? up(pop.u, pop.v, 0.02, [pop.w, pop.h, 0.03], { t: 1, uv: g, c: WHITE }) : up(pop.u, pop.v, pop.z ?? 0.3, [pop.w, pop.h, 0.03], { t: 1, uv: g, c: WHITE })); } return o;
  };
  const rowAt = Object.fromEntries(Array.from({ length: 8 }, (_, j) => [j, ROW + by[j]]));
  scene('system', computer(0, 0, 0, 1, mainRows(8)), rowAt);
  // Three departments, three desks: each screen shows that department's own cases, and each desk has its own things on it.
  const FOLDER = [[0.86, 0.79, 0.62], [0.64, 0.7, 0.82], [0.93, 0.93, 0.9]];
  const files = (X, Y, turn, S, n, u, v) => Array.from({ length: n }, (_, k) => flat([X, Y, 0], turn + (rnd(k + n * 7 + 31, 1) - 0.5) * 0.3, S)(u, v, 0.06 + k * 0.11, [2.1, 2.9, 0.1], { c: FOLDER[(k + n) % 3] }));
  // Round 16: a real mug. Its wall is one sheet rolled into a ring (bend -2π, standing on end), coffee in it (three squares turned 30° apart make a round-enough top) and a handle bent into a half ring.
  const cup = (X, Y, turn, S, u, v) => {
    const C = flat([X, Y, 0], turn, S)(u, v, 0, [1, 1, 1]).p, R = 0.3, HC = 0.68, RH = 0.15, cz = Math.cos(turn), sz = Math.sin(turn), COFFEE = [0.3, 0.19, 0.12];
    const qz = [0, 0, Math.sin(turn / 2), Math.cos(turn / 2)], qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    const at = (rr, z) => [C[0] + rr * S * cz, C[1] + rr * S * sz, z * S];
    return [{ p: at(-R, HC / 2), q: qm(qz, [0, -Math.SQRT1_2, 0, Math.SQRT1_2]), d: [HC * S, 2 * PI * R * S, 0.04 * S], b: -2 * PI, c: WHITE },
      ...[0, PI / 6, PI / 3].map((t) => ({ p: at(0, HC - 0.08), r: [0, 0, turn + t], d: [0.42 * S, 0.42 * S, 0.02 * S], c: COFFEE })),
      { p: at(R + RH - 0.03, HC * 0.52), q: qm(qz, [0.5, 0.5, 0.5, 0.5]), d: [0.08 * S, PI * RH * S, 0.05 * S], b: -PI, c: WHITE }]; };
  const E = print.extra;
  scene('three', [...computer(0.1, -2.9, 0, 0.5, mainRows(8)), ...files(0.1, -2.9, 0, 0.5, 4, 5.9, -2.6),
    ...computer(-2.4, 1.5, 0.12, 0.5, E.civil), ...files(-2.4, 1.5, 0.12, 0.5, 2, -5.6, -1.4),
    ...computer(2.45, 1.5, -0.12, 0.5, E.criminal), ...files(2.45, 1.5, -0.12, 0.5, 6, 3.4, -4.9), ...cup(2.45, 1.5, -0.12, 0.5, 5.6, -1.6)], rowAt);
  all.deptTags = [[0.1, -3.9, 0.2], [-2.4, 1.8, 3.62], [2.45, 1.8, 3.62]].map((p) => ({ p }));

  // Sixty tables, each senator's own.
  const pile = (a, i, spread) => {
    const g = i % 60, l = Math.floor(i / 60), col = g % 6, row = Math.floor(g / 6);
    if (l > 5 || i === FILM) return gone(a, i, [(col - 2.5) * 1.75, (4.5 - row) * 1.28, 0]);
    const top = l === 5, turn = (rnd(g, 3) - 0.5) * 0.75 * spread;
    put(a, i, { p: [(col - 2.5) * 1.75 + (rnd(g, 1) - 0.5) * 0.4 * spread, (4.5 - row) * 1.28 + (rnd(g, 2) - 0.5) * 0.34 * spread, 0.012 + l * 0.024], r: [0, 0, turn + (top ? 0 : (rnd(i, 4) - 0.5) * 0.3)], d: [1.5 * (0.86 + rnd(g, 5) * 0.28), 1.06 * (0.86 + rnd(g, 5) * 0.28), 0.018], t: top ? 1 : 0, uv: print.tables[g % 6], b: top ? 0.1 * rnd(g, 6) : 0 });
  };
  // Round 14: first the court's work. A desk of the senators' own spreadsheets, on the screen and printed, and a notebook page working out how a case moves.
  const spread = (x, y, n, s0) => Array.from({ length: n }, (_, k) => ({ p: [x + (rnd(k + s0, 11) - 0.5) * 1.3, y + (rnd(k + s0, 12) - 0.5) * 0.9, 0.02 + k * 0.012], r: [0, 0, (rnd(k + s0, 13) - 0.5) * 0.8], d: [2.6, 1.77, 0.01], t: 1, uv: E.sheets[(k + s0) % 3] }));
  scene('tables', [...computer(0.9, 1.5, -0.1, 0.5, [], { u: 0, v: 0, w: 8.3, h: 5.1, z: 0.06, uv: E.sheets[1] }), ...spread(-3.6, 0.2, 8, 0), ...spread(4.1, -1.0, 6, 5), { p: [-0.2, -2.5, 0.03], r: [0, 0, 0.1], d: [2.4, 3.36, 0.02], t: 1, uv: E.flow }, { p: [1.25, -2.6, 0.06], r: [0, 0, 0.45], d: [0.08, 1.9, 0.08], c: INKC }, ...files(-3.6, 2.9, 0.25, 0.55, 3, 0, 0), ...cup(4.2, 2.2, 0, 0.55, 0, 0)]);

  // One list: fourteen rows, each a small pile of its own.
  const rows = (name, slot, opt) => pose(name, (a, i) => {
    const r = ((i - ROW) % 14 + 14) % 14, l = Math.floor((i - ROW) / 14), top = i >= ROW && i < ROW + 14;
    if (i === FILM || l > 10) return gone(a, i, [0, (6.5 - slot(r)) * 0.54, 0]);
    const o = opt(r); put(a, i, { p: [o.x || 0, (6.5 - slot(r)) * 0.54, (o.z || 0) + (top ? 0.2 : 0.012 + (l - 1) * 0.017) ], d: [5.6, 0.44, top ? 0.02 : 0.015], t: top ? (o.t ?? 1) : 0, c: o.c || WHITE, uv: o.uv });
  });
  rows('list', (r) => r, (r) => ({ uv: print.rowsA[r] }));
  rows('mine', (r) => r, (r) => (W.cases[r][2] ? { uv: print.rowsA[r], z: 1.15 } : { uv: print.rowsA[r], t: 0.28, c: [0.79, 0.82, 0.87] }));
  // Round 14: one register. One screen with the list, the old printouts tied up in a single pile beside it; then the change history opens on the screen.
  const tied = (x, y) => [...Array.from({ length: 24 }, (_, k) => ({ p: [x + (rnd(k + 40, 1) - 0.5) * 0.06, y + (rnd(k + 40, 2) - 0.5) * 0.06, 0.015 + k * 0.026], r: [0, 0, 0.12 + (rnd(k + 40, 3) - 0.5) * 0.07], d: [2.6, 1.77, 0.02], t: k === 23 ? 1 : 0, uv: k === 23 ? E.sheets[0] : undefined })), ...[-0.6, 0.6].map((o) => ({ p: [x + o * Math.cos(0.12), y + o * Math.sin(0.12), 0.32], r: [0, 0, 0.12], d: [0.07, 1.84, 0.66], c: INKC }))];
  const regParts = (log) => [...computer(0, 0.6, 0, 0.62, mainRows(8), log ? { u: 1.7, v: -0.5, w: 4.8, h: 3.45, z: 0.34, uv: E.log } : null), ...tied(-3.9, -2.5), ...cup(3.9, -1.6, 0, 0.55, 0, 0)];
  scene('register', regParts(false), rowAt); scene('urgent', regParts(true), rowAt);
  // Sorted by deadline: each case stands on its own file, and the nearer its deadline, the higher it stands.
  pose('stairsOld', (a, i) => {
    const r = ((i - ROW) % 14 + 14) % 14, l = Math.floor((i - ROW) / 14), k = by.indexOf(r), hot = W.cases[r][1] <= 7, H = 0.3 + (13 - k) * 0.19, y = (6.5 - k) * 0.54;
    if (i === FILM || l > 10) return gone(a, i, [0, y, 0]);
    if (l === 0) return put(a, i, { p: [0, y, H + 0.014], d: [5.6, 0.44, 0.026], t: 1, c: hot ? BLUE : WHITE, uv: print.rowsB[r] });
    put(a, i, { p: [(rnd(i, 1) - 0.5) * 0.03, y + (rnd(i, 2) - 0.5) * 0.015, (l - 0.5) / 10 * H], d: [5.5, 0.42, (H / 10) * 0.88], c: hot ? [0.84, 0.87, 0.98] : WHITE });
  });

  // Management: one sheet is one day. Blue slips in front are overdue cases.
  const stacks = (name, set, gap, w) => pose(name, (a, i) => {
    const X = (k) => (k - (set.length - 1) / 2) * gap; let k = 0, l = i - 1; while (k < set.length && l >= set[k][0]) { l -= set[k][0]; k++; }
    if (i >= SLIP && i < SLIP + 10) { let s = i - SLIP, q = 0; while (q < set.length && s >= set[q][1]) { s -= set[q][1]; q++; } return q < set.length ? put(a, i, { p: [X(q) - w * 0.34 + s * w * 0.17, -w * 0.98, 0.02 + s * 0.012], r: [0, 0, 0.12 - s * 0.05], d: [w * 0.28, w * 0.4, 0.02], c: BLUE }) : gone(a, i, [0, -1, 0]); }
    if (i === FILM || k >= set.length) return gone(a, i, [X(i % set.length), 0, 0.3]);
    put(a, i, { p: [X(k) + (rnd(i, 1) - 0.5) * 0.05, (rnd(i, 2) - 0.5) * 0.05, 0.028 + l * 0.056], r: [0, 0, (rnd(i, 3) - 0.5) * 0.09], d: [w, w * 1.3, 0.04] });
  });
  stacks('sen', SEN, 1.28, 0.92);
  all.senTags = SEN.map((d, k) => ({ p: [(k - 2.5) * 1.28, 0.2, d[0] * 0.056 + 0.1], v: d }));

  // A public tool: the decisions stream off the desk and out of sight. The court's own server: a walled case that keeps every one of them.
  const LK = 260, paperOf = (i) => (i === DOC ? print.big.uv : print.docs[i % 19].uv), isFile = (i) => (i >= DOC && i < DOC + 20) || (i > QUOTE && i < QUOTE + LK - 20);
  const fileNo = (i) => (i < DOC + 20 ? i - DOC : i - QUOTE + 19);
  // Local AI, drawn as a street: on the left the court behind its wall, with its own server; across the street an outside AI service.
  // 'leak': the wall is low and the decisions fly over it into the outside service. 'vault': the wall stands high, the decisions go
  // through the court's own server and come out anonymised on the court's side, and nothing goes across the street.
  const NC = [-1.55, -0.3], NPW = 4.3, NPD = 3.5, NR = [NC[0] + 0.15, NC[1] + 0.35], NE = [3.05, 1.6], SRC = [NC[0] - 1.35, NC[1] - 0.85], OUT = [NC[0] + 1.35, NC[1] - 0.85];
  const RACK = [0.96, 0.96, 0.97], UNIT = BLUE, LED = [0.55, 0.75, 1], CLOUD = [0.46, 0.49, 0.58], CUNIT = [0.3, 0.33, 0.42], WALL = [0.3, 0.36, 0.56], FLOOR = [0.16, 0.19, 0.31], COL = [0.36, 0.42, 0.6];
  const rack = (o, x, y, h, body, unit, n, led = LED) => { o.push({ p: [x, y, 0.08 + h / 2], d: [0.95, 0.8, h], c: body }); for (let u = 0; u < n; u++) { const z = 0.32 + (u + 0.5) * (h - 0.4) / n; o.push({ p: [x - 0.04, y - 0.41, z], d: [0.78, 0.03, ((h - 0.4) / n) * 0.7], c: unit }, { p: [x + 0.36, y - 0.42, z], d: [0.07, 0.03, 0.06], c: led }); } };
  const street = (high) => {
    const o = [], wh = high ? 0.62 : 0.2, T = 0.16, z = 0.08 + wh / 2;
    o.push({ p: [NC[0], NC[1], 0.04], d: [NPW, NPD, 0.08], c: FLOOR });
    o.push({ p: [NC[0], NC[1] + NPD / 2 - T / 2, z], d: [NPW, T, wh], c: WALL }, { p: [NC[0], NC[1] - NPD / 2 + T / 2, z], d: [NPW, T, wh], c: WALL }, { p: [NC[0] - NPW / 2 + T / 2, NC[1], z], d: [T, NPD - 2 * T, wh], c: WALL }, { p: [NC[0] + NPW / 2 - T / 2, NC[1], z], d: [T, NPD - 2 * T, wh], c: WALL });
    // The court: a portico of six columns at the back of its ground.
    // Round 16: light stone on two steps, six columns, an architrave and a gable roof, so it reads as a court from across the page.
    const py = NC[1] + NPD / 2 - 0.5, ST = [0.8, 0.82, 0.88], SH = [0.62, 0.65, 0.74], th = 0.3;
    o.push({ p: [NC[0], py - 0.04, 0.13], d: [3.95, 0.9, 0.1], c: SH }, { p: [NC[0], py, 0.22], d: [3.75, 0.74, 0.08], c: ST });
    for (let k = 0; k < 6; k++) o.push({ p: [NC[0] - 1.5 + k * 0.6, py, 0.26 + 0.55], d: [0.2, 0.2, 1.1], c: ST });
    o.push({ p: [NC[0], py, 1.44], d: [3.75, 0.6, 0.18], c: ST }, { p: [NC[0], py + 0.03, 1.6], d: [2.9, 0.44, 0.14], c: SH }, { p: [NC[0], py + 0.03, 1.74], d: [1.6, 0.44, 0.14], c: SH });
    [-1, 1].forEach((sd) => o.push({ p: [NC[0] + sd * 0.95, py, 1.56 + 0.95 * Math.tan(th) + 0.04], r: [0, sd * th, 0], d: [2.0, 0.66, 0.09], c: ST }));
    rack(o, NR[0], NR[1], 2.0, RACK, UNIT, 8);
    // Across the street: someone else's data centre.
    o.push({ p: [NE[0], NE[1] + 0.25, 0.03], d: [3.4, 2.2, 0.06], c: [0.2, 0.23, 0.35] }); [-1, 0, 1].forEach((k) => (high ? rack(o, NE[0] + k * 1.02, NE[1] + 0.25, 2.3, [0.23, 0.25, 0.32], [0.17, 0.19, 0.25], 9, [0.2, 0.22, 0.28]) : rack(o, NE[0] + k * 1.02, NE[1] + 0.25, 2.3, CLOUD, CUNIT, 9)));
    return o;
  };
  const bez = (A, B, C, s) => A.map((v, j) => (1 - s) * (1 - s) * v + 2 * (1 - s) * s * B[j] + s * s * C[j]);
  const SRCN = 50, FLOWN = 22, F0 = 400, S0 = 460, PW = 0.82, FW = 0.62;
  const LP = [[SRC[0], SRC[1], 1.25], [0.2, 0.1, 3.3], [NE[0], NE[1] - 0.2, 1.35]];
  const V1 = [[SRC[0], SRC[1], 0.95], [NC[0] - 0.85, NC[1] - 0.6, 1.55], [NR[0] - 0.25, NR[1] - 0.5, 1.2]], V2 = [[NR[0] + 0.3, NR[1] - 0.5, 0.8], [NC[0] + 1.05, NC[1] - 0.7, 1.2], [OUT[0], OUT[1], 0.4]];
  all.flows = {
    // Out of the court, over the wall and into the outside service, without end.
    leak: { first: F0, n: FLOWN, fill(arr, k, time) { const s = (k / FLOWN + time * 0.065) % 1, sc = Math.max(0, Math.min(1, s / 0.05, (1 - s) / 0.12)); put(arr, 0, { p: bez(...LP, s), r: [Math.sin(s * 7 + k) * 0.6, Math.cos(s * 5 + k * 1.3) * 0.5, s * 2.4 + k * 0.7], d: [FW * sc, FW * 1.414 * sc, 0.012], b: Math.sin(s * 9 + k) * 0.35, t: 1, uv: print.docs[k % 19].uv }); } },
    // Into the court's own server and out again on the court's side.
    vault: { first: F0, n: FLOWN, fill(arr, k, time) { const s = (k / FLOWN + time * 0.065) % 1; let p, sc, r;
      if (s < 0.44) { const u = s / 0.44; p = bez(...V1, u); sc = Math.min(1, u / 0.1, (1 - u) / 0.16); r = [Math.sin(u * 5 + k) * 0.5, Math.cos(u * 4 + k) * 0.4, u * 1.6 + k * 0.7]; }
      else if (s < 0.56) { p = [NR[0], NR[1], 1]; sc = 0; r = [0, 0, 0]; }
      else { const u = (s - 0.56) / 0.44; p = bez(...V2, u); sc = Math.min(1, u / 0.14, (1 - u) / 0.07); r = [Math.sin(u * 4 + k) * 0.4 * (1 - u), Math.cos(u * 3 + k) * 0.3 * (1 - u), (1 - u) * (1.2 + k * 0.7)]; }
      sc = k % 2 ? 0 : Math.max(0, sc); put(arr, 0, { p, r, d: [FW * sc, FW * 1.414 * sc, 0.012], b: Math.sin(s * 8 + k) * 0.2, t: 1, uv: print.docs[k % 19].uv }); } },
  };
  const tmp = new Float32Array(STRIDE), flowSheet = (name, k) => { all.flows[name].fill(tmp, k, 0); const q = tmp; return { p: [q[0], q[1], q[2]], b: q[3], q: [q[4], q[5], q[6], q[7]], d: [q[8], q[9], q[10]], t: q[11], c: [q[12], q[13], q[14]], w: q[15], uv: [q[16], q[17], q[18], q[19]] }; };
  const netScene = (name, high) => {
    const o = street(high), at = {}, pin = (i, part) => { at[o.length] = i; o.push(part); };
    for (let k = 0; k < SRCN; k++) pin(S0 + k, { p: [SRC[0] + (rnd(k, 1) - 0.5) * 0.05, SRC[1] + (rnd(k, 2) - 0.5) * 0.05, 0.1 + k * 0.017], r: [0, 0, (rnd(k, 3) - 0.5) * 0.12], d: [PW, PW * 1.414, 0.012], t: 1, uv: print.docs[k % 19].uv });
    for (let k = 0; k < FLOWN; k++) pin(F0 + k, flowSheet(name, k));
    // The twenty decisions of the next steps: in 'leak' on top of the pile, in 'vault' anonymised on the court's side, the first on top.
    const top = high ? { x: OUT[0], y: OUT[1], z0: 0.1 } : { x: SRC[0], y: SRC[1], z0: 0.1 + SRCN * 0.017 };
    for (let k = 19; k >= 0; k--) pin(DOC + k, { p: [top.x + (k ? (rnd(k, 4) - 0.5) * 0.05 : 0), top.y + (k ? (rnd(k, 5) - 0.5) * 0.05 : 0), top.z0 + (19 - k) * 0.017], r: [0, 0, k ? (rnd(k, 6) - 0.5) * 0.1 : 0.02], d: [PW, PW * 1.414, 0.012], t: 1, uv: k ? print.docs[k - 1].uv : print.big.uv });
    const P = { x: top.x, y: top.y, z: top.z0 + 19 * 0.017 + 0.012, w: PW };
    print.big.names.forEach((n, k) => { const sp = onPage(n, P); pin(BIG + k, high ? { p: sp.p, d: [sp.d[0], sp.d[1], 0.008], t: 1, uv: print.strips[k], c: BLUE } : { p: [SRC[0], SRC[1], 0.5], d: [0, 0, 0] }); });
    scene(name, o, at);
  };
  // onPage is defined with the anonymiser below; hoisted here as a plain function of the page.
  function onPage(n, P) { return { p: [P.x + (n.x - 0.5) * P.w, P.y + (0.5 - n.y) * P.w * 1.414, P.z], d: [n.w * P.w, n.h * P.w * 1.414] }; }
  netScene('leak', false); netScene('vault', true);
  all.netTags = [{ p: [SRC[0], NC[1] - NPD / 2, 0.75] }, { p: [NR[0], NR[1], 2.45] }, { p: [NE[0], NE[1] + 0.25, 2.7] }];
  all.vaultTags = [{ p: [SRC[0], NC[1] - NPD / 2, 1.05] }, { p: [NR[0], NR[1], 2.3] }, { p: [OUT[0] + 0.2, NC[1] - NPD / 2, 0.1] }, { p: [NE[0], NE[1] + 0.25, 2.7] }];

  // The anonymiser: one decision up close, then twenty.
  const BP = { x: 0, y: 0, z: 0.05, w: 5 }, small = []; print.docs.forEach((d, k) => d.names.forEach((n) => small.push([k + 1, n]))); all.small = small.length;
  const DOCS = Array.from({ length: 20 }, (_, k) => ({ x: ((k % 5) - 2) * 1.2, y: (1.5 - Math.floor(k / 5)) * 1.62, z: 0.09, w: 1.06 }));
  const strip = (a, i, n, P, uv, c, lift, h) => { const s = onPage(n, P); put(a, i, { p: [s.p[0], s.p[1], s.p[2] + lift], d: [s.d[0], s.d[1], h], t: 1, uv, c }); };
  const close = (name, step) => pose(name, (a, i) => {
    if (i === DOC) return put(a, i, { p: [0, 0, 0.03], d: [5, 7.07, 0.02], t: 1, uv: print.big.uv });
    if (i === GREY) return step >= 1 ? strip(a, i, print.big.names[0], BP, print.grey, [0.36, 0.38, 0.44], 0.03, 0.06) : gone(a, i, [1, 1, 2.6]);
    if (i >= BIG && i < BIG + 3) { const n = print.big.names[i - BIG]; return step >= 2 ? strip(a, i, n, BP, print.strips[i - BIG], BLUE, i === BIG ? 0.1 : 0.04, 0.08) : gone(a, i, [onPage(n, BP).p[0], onPage(n, BP).p[1], 3]); }
    if (i > DOC && i < DOC + 20) { const q = i - DOC; return put(a, i, { p: [0.05 * q * (rnd(i, 1) - 0.4), 0.04 * q * (rnd(i, 2) - 0.5), 0.0012 * q], r: [0, 0, (rnd(i, 3) - 0.5) * 0.16], d: [5, 7.07, 0.001] }); }
    gone(a, i, [(rnd(i, 1) - 0.5) * 12, (rnd(i, 2) - 0.5) * 9, 0.05]);
  });
  close('page', 0); close('find', 1); close('cover', 2);
  const many = (name, place, turn) => pose(name, (a, i) => {
    if (i >= DOC && i < DOC + 20) { const P = place(i - DOC); return put(a, i, { p: [P.x, P.y, P.z - 0.02], r: [0, 0, 0], d: [P.w, P.w * 1.414, 0.02], t: 1, uv: i === DOC ? print.big.uv : print.docs[i - DOC - 1].uv }); }
    if (i >= BIG && i < BIG + 3) return strip(a, i, print.big.names[i - BIG], place(0), print.strips[i - BIG], BLUE, 0.005, 0.03);
    if (i >= SMALL && i < SMALL + small.length && i < CARD) { const [k, n] = small[i - SMALL]; return strip(a, i, n, place(k), n.uv, n.who === 'B' ? [0.05, 0.063, 0.125] : BLUE, 0.005, turn ? 0.004 : 0.03); }
    if (i > QUOTE && i < QUOTE + 100) { const k = i % 20, P = place(k), l = Math.floor((i - QUOTE - 1) / 20) % 5; return put(a, i, { p: turn ? [P.x + (rnd(i, 1) - 0.5) * 0.03, P.y + (rnd(i, 2) - 0.5) * 0.03, 0.02 + (i - QUOTE) * 0.022] : [P.x, P.y, 0.01 + l * 0.012], r: turn ? [0, 0, (rnd(i, 3) - 0.5) * 0.02] : [0, 0, (rnd(i, 3) - 0.5) * 0.09], d: [P.w, P.w * 1.414, 0.012] }); }
    gone(a, i, [0, 0, 0.02]);
  });
  many('twenty', (k) => DOCS[k], 0);
  // Ready: the twenty files squared up into one stack, the first on top.
  many('done', (k) => ({ x: 0, y: 0, z: 2.75 - k * 0.026, w: 3.1 }), 1);

  // The card index: a drawer of upright sheets; six of them carry a tool's name.
  all.cardY = (k) => 1.75 - k * 0.72;
  pose('drawer', (a, i) => {
    if (i >= CARD && i < CARD + 6) { const k = i - CARD; return put(a, i, { p: [0, all.cardY(k) - 0.03, 0.86], r: [PI / 2 + 0.16, 0, 0], d: [3.2, 0.965, 0.02], t: 1, uv: print.cards[k] }); }
    const j = i - 200; if (j < 0 || j >= 170) return gone(a, i, [(rnd(i, 1) - 0.5) * 3, (rnd(i, 2) - 0.5) * 5, 0.2]);
    put(a, i, { p: [(rnd(i, 1) - 0.5) * 0.05, 2.5 - j * 0.0295, 0.44 + (rnd(i, 2) - 0.5) * 0.07], r: [PI / 2 + 0.16 + (rnd(i, 3) - 0.5) * 0.05, 0, 0], d: [3.2, 0.9, 0.012], c: j % 29 === 0 ? [0.86, 0.88, 0.92] : WHITE });
  });

  // The Saeima: one hundred seats in five rising rows.
  const seats = []; [12, 16, 20, 24, 28].forEach((n, k) => { for (let s = 0; s < n; s++) for (let l = 0; l <= k * 2; l++) seats.push([k, (s + 0.5) / n, l]); });
  pose('seats', (a, i) => {
    const s = seats[i - 1]; if (!s || i === FILM) return gone(a, i, [0, 0.4, 0]);
    const [k, f, l] = s, R = 1.35 + k * 0.66, th = PI * (1.02 - f * 1.04); put(a, i, { p: [Math.cos(th) * R, Math.sin(th) * R - 1.5, 0.06 + l * 0.125], r: [0, 0, th - PI / 2], d: [0.33 + 0.012 * k, 0.5, 0.11] });
  });
  pose('aside', (a, i) => { const s = seats[i - 1]; if (!s) return gone(a, i, [0, 0.4, 0]); const an = -0.9 + rnd(i, 1) * 1.3, R = 16 + rnd(i, 2) * 8; put(a, i, { p: [Math.cos(an) * R, Math.sin(an) * R, 0.05 + rnd(i, 3) * 2], r: [rnd(i, 4), rnd(i, 5), an], d: [0.34, 0.5, 0.05] }); });

  // The timber warehouse: exactly 214 boards, 60 of them sold, 20 of those cut to 3.1 m. All to scale.
  const G = BW * 1.05, H = BH * 1.03, stackX = -1.75, soldX = 2.15;
  // Round 15: one space for the whole story. The customer's phone lies in front of the piles, the warehouse system's screen stands to the right of them; only the camera moves.
  // The question goes up to the system as blue packets and the answer comes back white; then the system works out the price, the quote floats up from the phone, and in the morning a person cuts and paints the custom part.
  const PHN = [0.9, -5.0, 0.06], PHR = 0.3, LNK = { X: 6.0, Y: 0.9, S: 0.5, turn: 0.22 }, PAINT = [0.42, 0.45, 0.49], STEEL = [0.78, 0.8, 0.85], RAIL = [0.2, 0.23, 0.3];
  const mon = (uv) => computer(LNK.X, LNK.Y, LNK.turn, LNK.S, [], { u: 0, v: 0, w: 8.3, h: 5.1, z: 0.06, uv }), MON = { inv: mon(E.inv), calc: mon(E.calc), full: mon(E.calcFull) };
  const CUP = rig([LNK.X, LNK.Y, (0.75 + 2.8 * Math.sin(1.4)) * LNK.S], 1.4, LNK.turn, LNK.S), LP0 = 602, LF = 680, LFN = 16, CL = LF + LFN, CF = 710, SAW0 = 760;
  if (LP0 + MON.inv.length > LF) console.warn('link parts', MON.inv.length);
  const phTop = [PHN[0] - Math.sin(PHR) * 1.45, PHN[1] + Math.cos(PHR) * 1.45, 0.2], scrA = CUP(-4.75, -0.7, -0.25, [1, 1, 1]).p, scrB = CUP(-4.75, -1.5, -0.25, [1, 1, 1]).p; // Round 16: the packets go in and come out at the display's left edge, never across its text.
  const UP1 = [phTop, [(phTop[0] + scrA[0]) / 2 - 0.4, (phTop[1] + scrA[1]) / 2, 2.0], scrA], DN1 = [scrB, [(phTop[0] + scrB[0]) / 2 + 0.5, (phTop[1] + scrB[1]) / 2 - 0.3, 1.4], [phTop[0] + 0.35, phTop[1] - 0.1, 0.2]];
  const packet = (arr, k, time) => { const back = k % 2, s = ((k >> 1) / (LFN / 2) + time * 0.17) % 1, sc = Math.max(0, Math.min(1, s / 0.08, (1 - s) / 0.08)); put(arr, 0, { p: bez(...(back ? DN1 : UP1), s), r: [0.35, 0.1, (s - 0.5) * 0.8 + (k % 5) * 0.2], d: [0.36 * sc, 0.22 * sc, 0.03], c: back ? WHITE : BLUE }); };
  // The price lines, laid over the empty lines of the screen; each one grows from the left as it is worked out.
  const calcLine = (j, sc) => { const r = E.calcRows[j], w = 8.3 * r.w, u0 = -4.15 + 8.3 * (8 / 572); return CUP(u0 + w * sc / 2, 5.1 * (0.5 - r.y), 0.05, [w * sc, 5.1 * r.h, 0.02], { t: 1, uv: [r.uv[0], r.uv[1], r.uv[2] * Math.max(sc, 0.002), r.uv[3]], c: WHITE }); /* never 0 wide: a print 0 wide is the film in the shader */ };
  const linePhase = (j, time) => { const ph = time % 7.5; return Math.max(0, Math.min(1, (ph - 0.9 - j * 1.25) / 0.45, (7.3 - ph) / 0.25)); };
  all.flows.link = { first: LF, n: LFN, fill: packet };
  all.flows.quoted = all.flows.link;
  all.linkTags = [{ p: [PHN[0] + 0.55, PHN[1] - 2.0, 0.1] }, { p: [LNK.X + 0.1, LNK.Y + 0.35, 3.6] }];
  all.saleTags = [{ p: [soldX, 2.2, 0.6] }, { p: [stackX, -0.6, 1.3] }]; // Round 18: the customer's label stands on the far end of its pile, clear of the quote

  // Round 16: the morning as a small workshop that reads from left to right. A board comes off the pile onto the saw bench with its far end against the stop,
  // the mitre saw comes down at 3.1 m and the 1.1 m offcut tips off the end of the bench into the crate below; the board goes over to two trestles,
  // a roller paints it grey from the far end, and it joins the finished stack. Everything is at true scale: 1 m is 1.55 units, the blade is 32 cm across.
  const CPX = 3.3, XB = 4.75, BT = 1.35, YC = BL / 2 - CUTL, PZ = BT + 0.2, XP = 6.65, TT = 0.95, PX = 8.75, SZ0 = 0.13, YE = -1.95, CT = 16, CPH = 0.155;
  const SX = XB, BY = YC, MAINY = (BL - CUTL) / 2, OFFY = -(BL / 2 - OFFL / 2), BZ = BT + 0.014 + BH / 2, TZ = TT + BH / 2, CRATE = [XB, -2.47];
  const FRAME = [0.2, 0.23, 0.3], TOP = [0.27, 0.3, 0.37], ALU = [0.7, 0.73, 0.79], CRATEC = [0.55, 0.42, 0.3], HORSE = [0.86, 0.66, 0.42], MOTOR = [0.25, 0.28, 0.35];
  const SAW = [
    // The bench: a dark top on four braced legs, long enough for the 3.1 m piece, so only the offcut hangs over its near end.
    { p: [XB, (YE + 3.45) / 2, BT - 0.05], d: [0.95, 3.45 - YE, 0.1], c: TOP },
    ...[[-0.38, -1.2], [0.38, -1.2], [-0.38, 3.0], [0.38, 3.0]].map(([dx, y]) => ({ p: [XB + dx, y, (BT - 0.1) / 2], d: [0.08, 0.08, BT - 0.1], c: FRAME })),
    ...[-0.38, 0.38].map((dx) => ({ p: [XB + dx, 0.9, 0.32], d: [0.06, 4.2, 0.06], c: FRAME })),
    // The saw's turntable flush with the bench, the fence behind the board with a gap for the blade, the post the arm pivots on, and the blue stop 3.1 m from the cut.
    { p: [XB + 0.1, YC, BT + 0.007], d: [1.05, 0.56, 0.014], c: ALU },
    { p: [XB + 0.17, (YC + 0.07 + 3.45) / 2, BT + 0.09], d: [0.05, 3.45 - YC - 0.07, 0.18], c: ALU }, { p: [XB + 0.17, (YE + YC - 0.07) / 2, BT + 0.09], d: [0.05, YC - 0.07 - YE, 0.18], c: ALU },
    { p: [XB + 0.5, YC + 0.14, BT + 0.11], d: [0.14, 0.14, 0.22], c: FRAME },
    { p: [XB, BL / 2 + 0.06, BT + 0.08], d: [0.34, 0.1, 0.16], c: BLUE },
    // The crate under the overhang.
    { p: [CRATE[0], CRATE[1], 0.02], d: [1.3, 1.95, 0.04], c: CRATEC }, ...[[-0.62, 0, 0.06, 1.95], [0.62, 0, 0.06, 1.95], [0, -0.945, 1.3, 0.06], [0, 0.945, 1.3, 0.06]].map(([dx, dy, w, h]) => ({ p: [CRATE[0] + dx, CRATE[1] + dy, 0.25], d: [w, h, 0.5], c: CRATEC })),
    // Two trestles, a roller tray with grey paint and the paint tin.
    ...[-0.55, 2.35].flatMap((y) => [{ p: [XP, y, TT - 0.05], d: [0.9, 0.13, 0.1], c: HORSE }, ...[[-0.34, 1], [-0.34, -1], [0.34, 1], [0.34, -1]].map(([dx, sd]) => ({ p: [XP + dx, y + sd * 0.11, (TT - 0.1) / 2], r: [sd * 0.22, 0, 0], d: [0.07, 0.07, TT - 0.06], c: HORSE }))]),
    { p: [XP + 0.05, -2.3, 0.035], r: [0, 0, 0.12], d: [0.62, 0.8, 0.07], c: ALU }, { p: [XP + 0.05, -2.33, 0.072], r: [0, 0, 0.12], d: [0.5, 0.5, 0.008], c: PAINT },
    { p: [XP + 0.95, -2.05, 0.21], d: [0.36, 0.36, 0.42], c: ALU }, { p: [XP + 0.95, -2.05, 0.424], d: [0.3, 0.3, 0.012], c: PAINT },
    // Bearers under the finished stack.
    ...[-0.4, 2.1].map((y) => ({ p: [PX, y, 0.06], d: [1.45, 0.16, 0.12], c: [0.36, 0.3, 0.26] })),
  ];
  const cl = (v) => Math.max(0, Math.min(1, v)), sm = (v) => { v = cl(v); return v * v * (3 - 2 * v); };
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const PILE = [CPX + 1.5 * G, MAINY, H * 7 + 0.12], STK = (b) => [PX + (((b + 1) % 5) - 2) * (BW + 0.04), MAINY, SZ0 + (BH + 0.006) * 3.5];
  // The arm's angle while one board is on the bench: up, down through the board at the mark, a moment in the cut, up again.
  const sawA = (f) => (f < 0.09 ? 0.6 : f < 0.15 ? 0.6 * (1 - sm((f - 0.09) / 0.06)) : f < 0.17 ? 0 : 0.6 * sm((f - 0.17) / 0.05));
  const head = (al) => { const c = Math.cos(al), s = Math.sin(al), bc = [XB + 0.5 - 0.5 * c, YC, PZ + 0.5 * s]; return { bc, q: [0, Math.sin(al / 2), 0, Math.cos(al / 2)], at: (lx, ly, lz) => [bc[0] + lx * c + lz * s, YC + ly, bc[2] - lx * s + lz * c] }; };
  // Four boards go round one after another, a quarter of the cycle apart: one is always on the bench, one on the trestles.
  all.flows.cut = { first: CF, n: 36, fill(arr, k, time) {
    const T = time / CT + CPH, f = T % 0.25, woodC = [0.85, 0.64, 0.4], H = head(sawA(f));
    const which = (lo) => { for (let b = 0; b < 4; b++) { const ph = (T + b / 4) % 1; if (ph >= lo && ph < lo + 0.25) return { b, ph }; } return { b: 0, ph: lo }; }, jitOf = (b) => (rnd(b + 3, 3) - 0.5) * 0.04;
    if (k < 8) { const b = k >> 1, ph = (T + b / 4) % 1, jit = jitOf(b); let P, sc = 1;
      if (ph < 0.07) { P = bez(PILE, [(PILE[0] + XB) / 2, MAINY, BZ + 0.6], [XB, MAINY, BZ], sm(ph / 0.07)); sc = cl(ph / 0.012); }
      else if (ph < 0.22) P = [XB, MAINY, BZ];
      else if (ph < 0.3) P = bez([XB, MAINY, BZ], [(XB + XP) / 2 + 0.2, MAINY, BZ + 1.1], [XP, MAINY, TZ], sm((ph - 0.22) / 0.08));
      else if (ph < 0.47) P = [XP, MAINY, TZ];
      else if (ph < 0.58) { P = bez([XP, MAINY, TZ], [(XP + PX) / 2, MAINY, TZ + 0.9], STK(b), sm((ph - 0.47) / 0.09)); sc = 1 - cl((ph - 0.55) / 0.03); }
      else { P = STK(b); sc = 0; }
      if (k % 2 === 0) {
        // On the trestles this sheet is the part not yet painted; the painted part is its own sheet, growing from the far end.
        const v = cl((ph - 0.31) / 0.15), y0 = MAINY - CUTL / 2, yr = MAINY + CUTL / 2 - v * CUTL, grey = ph >= 0.47;
        if (ph >= 0.3 && ph < 0.47 && v > 0) { const L = Math.max(0.001, yr - y0); return put(arr, 0, { p: [P[0] + jit, y0 + L / 2, P[2]], d: [BW, L, BH], c: woodC, w: 1 }); }
        return put(arr, 0, { p: [P[0] + jit, P[1], P[2]], d: [BW * sc, CUTL, BH * sc], c: grey ? PAINT : woodC, w: grey ? 0 : 1 });
      }
      // The offcut: part of its board until the cut, then it tips over the end of the bench and drops into the crate.
      const rest = [CRATE[0] + (((b + 1) % 5) - 2) * 0.235, CRATE[1] + jit * 2, 0.08 + 3 * 0.075], zE = BT + 0.014, dy0 = OFFY - YE, dz0 = BH / 2;
      const tip = (th) => [XB + jit, YE + dy0 * Math.cos(th) - dz0 * Math.sin(th), zE + dy0 * Math.sin(th) + dz0 * Math.cos(th)];
      if (ph < 0.15) return put(arr, 0, { p: [P[0] + jit, OFFY, P[2]], d: [BW * sc, OFFL, BH * sc], c: woodC, w: 1 });
      if (ph < 0.2) { const th = sm((ph - 0.15) / 0.05) * 0.95; return put(arr, 0, { p: tip(th), r: [th, 0, 0], d: [BW, OFFL, BH], c: woodC, w: 1 }); }
      if (ph < 0.26) { const s = cl((ph - 0.2) / 0.06), A = tip(0.95); return put(arr, 0, { p: A.map((v, j) => v + (rest[j] - v) * (j === 2 ? s * s : s)), r: [0.95 * (1 - s), 0, jit * s], d: [BW, OFFL, BH], c: woodC, w: 1 }); }
      const out = cl((ph - 0.9) / 0.06); return put(arr, 0, { p: rest, r: [0, 0, jit], d: [BW * (1 - out), OFFL * (1 - out), BH * (1 - out)], c: woodC, w: 1 });
    }
    // The blade: eight steel strips make a round, toothed disc, spinning in the plane of the cut.
    if (k < 16) { const th = time * 9 + (k - 8) * PI / 8, sx = Math.SQRT1_2, sy = Math.sin(th / 2), cy = Math.cos(th / 2); return put(arr, 0, { p: H.bc, q: [cy * sx, sx * sy, -sy * sx, cy * sx], d: [0.5, 0.082, 0.01], c: STEEL }); }
    // The saw head moves as one: the arm to the pivot, the motor on the blade's axle, the D handle, the blue guard over the top of the blade.
    if (k < 21) { const j = k - 16;
      if (j === 4) return put(arr, 0, { p: H.at(0, 0, 0.285), q: qmul(H.q, [0, 0, Math.SQRT1_2, Math.SQRT1_2]), d: [0.11, PI * 0.285, 0.035], b: -PI, c: BLUE });
      const [lx, ly, lz, d, c] = [[0.28, 0.14, 0.05, [0.5, 0.09, 0.1], FRAME], [0, 0.16, 0, [0.3, 0.2, 0.28], MOTOR], [-0.31, 0.06, 0.13, [0.07, 0.07, 0.26], FRAME], [-0.31, 0.06, 0.27, [0.07, 0.24, 0.07], FRAME]][j];
      return put(arr, 0, { p: H.at(lx, ly, lz), q: H.q, d, c }); }
    // Sawdust, only while the blade is in the wood.
    if (k < 28) { const j = k - 21, I = f > 0.11 && f < 0.18 ? Math.sin(cl((f - 0.11) / 0.07) * PI) : 0, ph = (time * 1.9 + j * 0.14) % 1, sc = 0.05 * (1 - ph) * I, x = XB - 0.2 - ph * 0.7 * (0.6 + rnd(j, 1)), z = BT + 0.08 + ph * 0.3 - ph * ph * 0.7;
      return put(arr, 0, { p: [x, YC + (rnd(j, 2) - 0.5) * 0.35 * ph, x > XB - 0.5 ? Math.max(BT + 0.02, z) : z], r: [ph * 4 + j, ph * 3, j], d: [sc, sc, sc * 0.4], c: [0.95, 0.82, 0.58] }); }
    // The roller: in its tray until a board is on the trestles, then from the far end of the board to the near end, and back to the tray.
    if (k < 31) { const { ph: pf } = which(0.25), v = cl((pf - 0.31) / 0.15), y1 = MAINY + CUTL / 2 - 0.12, y2 = MAINY - CUTL / 2 + 0.12, onB = [XP, y1 - v * (y1 - y2), TZ + BH / 2 + 0.055], tray = [XP + 0.05, -2.33, 0.135];
      const u = pf < 0.29 ? 0 : pf < 0.31 ? sm((pf - 0.29) / 0.02) : pf < 0.46 ? 1 : 1 - sm((pf - 0.46) / 0.03), R = tray.map((t, j) => t + (onB[j] - t) * u); if (u > 0 && u < 1) R[2] += Math.sin(u * PI) * 0.4;
      if (k === 28) return put(arr, 0, { p: R, d: [0.34, 0.11, 0.11], c: PAINT });
      const th = 0.85, ay = -Math.sin(th), az = Math.cos(th), off = k === 29 ? 0.25 : 0.6;
      return put(arr, 0, { p: [R[0] + 0.19, R[1] + ay * off, R[2] + az * off], r: [th, 0, 0], d: k === 29 ? [0.025, 0.025, 0.5] : [0.065, 0.065, 0.2], c: k === 29 ? ALU : INKC }); }
    // The painted part of the board on the trestles.
    if (k === 31) { const { b, ph: pf } = which(0.25), v = cl((pf - 0.31) / 0.15), y1 = MAINY + CUTL / 2, yr = y1 - v * CUTL, on = pf >= 0.3 && pf < 0.47 && v > 0; return put(arr, 0, { p: [XP + jitOf(b), (yr + y1) / 2, TZ + 0.0005], d: on ? [BW * 1.01, y1 - yr, BH * 1.02] : [0, 0, 0], c: PAINT }); }
    put(arr, 0, { p: [XP, MAINY, TZ], d: [0, 0, 0] });
  } };
  all.craftTags = [{ p: [XB + 0.1, 2.2, BT + 0.75] }, { p: [PX, -1.25, 0.6] }];

  const nightPhone = (i) => i === 600 ? { p: PHN, r: [0, 0, PHR], d: [1.6, 3.2, 0.11], c: INKC } : { p: [PHN[0], PHN[1], PHN[2] + 0.061], r: [0, 0, PHR], d: [1.46, 2.92, 0.01], t: 1, uv: [E.chat[0], E.chat[1] + 2, E.chat[2], E.chat[3]] }; // the phone's screen lights itself
  // sold: the 60 sold boards on their own pile; quote: where the quote is; screen: what the system shows; flow: which moving things are on; cut: the morning.
  const boards = (name, { sold = false, quote = null, screen = 'inv', flow = null, cut = false }) => pose(name, (a, i) => {
    const wood = { w: 1, c: [0.82 + rnd(i, 1) * 0.06, 0.62 + rnd(i, 2) * 0.04, 0.4] };
    if (i >= BOARD && i < BOARD + 214) {
      const j = i - BOARD, s = j - 154, mv = sold && s >= 0, q = mv ? s : j, col = q % 12, lay = Math.floor(q / 12), jit = (rnd(i, 3) - 0.5) * 0.1;
      if (cut && s < 0) return gone(a, i, [stackX + (col - 5.5) * G, jit, H * (lay + 0.5)]);
      if (cut && s >= 0 && s < 40) return put(a, i, { p: [CPX + ((s % 6) - 2.5) * G, jit, H * (Math.floor(s / 6) + 0.5)], d: [BW, BL, BH], ...wood });  // the 40 uncut boards, moved next to the saw bench
      if (cut && s >= 40 && s < 44) return gone(a, i, [XB, MAINY, BZ]);
      if (cut && s >= 44) { const m = s - 44; return put(a, i, { p: [PX + ((m % 5) - 2) * (BW + 0.04), MAINY + jit * 0.4, SZ0 + (BH + 0.006) * (Math.floor(m / 5) + 0.5)], d: [BW, CUTL, BH], c: PAINT, w: 0 }); }
      return put(a, i, { p: [(mv ? soldX : stackX) + (col - 5.5) * G, jit, H * (lay + 0.5)], d: [BW, BL, BH], ...wood });
    }
    if (i >= CUT && i < CUT + 20) {
      const s = 40 + i - CUT, jit = (rnd(BOARD + 154 + s, 3) - 0.5) * 0.1, q = sold ? s : 154 + s;
      if (!cut) return put(a, i, { p: [(sold ? soldX : stackX) + ((q % 12) - 5.5) * G, jit + OFFY + 0.03, H * (Math.floor(q / 12) + 0.5)], d: [BW * 0.94, OFFL * 0.96, BH * 0.9], ...wood });  // inside the near end of its board
      const k = i - CUT - 4; if (k < 0) return gone(a, i, [SX, BY, 0.6]); return put(a, i, { p: [CRATE[0] + ((k % 5) - 2) * 0.235 + (rnd(i, 4) - 0.5) * 0.06, CRATE[1] + (rnd(i, 5) - 0.5) * 0.18, 0.08 + Math.floor(k / 5) * 0.075], r: [0, 0, (rnd(i, 6) - 0.5) * 0.25], d: [BW, OFFL, BH], ...wood });
    }
    if (i === QUOTE) return quote ? put(a, i, { p: quote.p, r: quote.r, d: [quote.w, quote.w * 1.414, 0.014], t: 1, uv: print.quote, b: quote.b ?? 0.12 }) : gone(a, i, [PHN[0], PHN[1], 0.2]);
    if (i === 600 || i === 601) return cut ? gone(a, i, PHN) : put(a, i, nightPhone(i));
    if (i >= LP0 && i < LP0 + MON.inv.length) { const part = MON[screen === 'off' ? 'inv' : screen][i - LP0]; return screen === 'off' ? gone(a, i, part.p) : put(a, i, part); }
    if (i >= LF && i < LF + LFN) return flow ? put(a, i, flowSheet(flow, i - LF)) : gone(a, i, phTop);
    if (i >= CL && i < CL + 3) { const part = calcLine(i - CL, screen === 'calc' || screen === 'full' ? 1 : 0); return screen === 'off' ? gone(a, i, part.p) : put(a, i, part); }
    if (i >= CF && i < CF + 36) return cut ? put(a, i, flowSheet('cut', i - CF)) : gone(a, i, [SX, BY, 0.6]);
    if (i >= SAW0 && i < SAW0 + SAW.length) return cut ? put(a, i, SAW[i - SAW0]) : gone(a, i, SAW[i - SAW0].p);
    gone(a, i, [stackX, 0, 0.2]);
  });
  // Round 14: the warehouse by day, several packs in its yard, each on bearers and tied with two bands.
  const PACKS = [[-4.4, 2.5, 0.03, 7], [-1.7, 2.6, -0.02, 5], [1.0, 2.4, 0.04, 6], [-3.0, -2.5, -0.03, 4], [-0.3, -2.4, 0.02, 7]];
  pose('yard', (a, i) => {
    const wood = { w: 1, c: [0.82 + rnd(i, 1) * 0.06, 0.62 + rnd(i, 2) * 0.04, 0.4] }, at = (k, dx, dy) => { const [px, py, r] = PACKS[k], c = Math.cos(r), s = Math.sin(r); return [px + dx * c - dy * s, py + dx * s + dy * c]; };
    if (i >= BOARD && i < BOARD + 210) { const j = i - BOARD, k = Math.floor(j / 42), q = j % 42, col = q % 6, lay = Math.floor(q / 6), L = BL * (0.62 + (k % 2) * 0.08), [x, y] = at(k, (col - 2.5) * G, (rnd(i, 3) - 0.5) * 0.08); if (lay >= PACKS[k][3]) return gone(a, i, [x, y, 0.2]); return put(a, i, { p: [x, y, 0.14 + H * (lay + 0.5)], r: [0, 0, PACKS[k][2]], d: [BW, L, BH], ...wood }); }
    if (i >= CUT && i < CUT + 15) { const j = i - CUT, k = Math.floor(j / 3), L = BL * (0.62 + (k % 2) * 0.08), [x, y] = at(k, 0, ((j % 3) - 1) * L * 0.38); return put(a, i, { p: [x, y, 0.06], r: [0, 0, PACKS[k][2]], d: [6 * G + 0.16, 0.13, 0.12], c: [0.55, 0.42, 0.3] }); }
    if (i >= 640 && i < 650) { const j = i - 640, k = Math.floor(j / 2), n = PACKS[k][3], L = BL * (0.62 + (k % 2) * 0.08), [x, y] = at(k, 0, (j % 2 ? 1 : -1) * L * 0.3); return put(a, i, { p: [x, y, 0.14 + n * H / 2], r: [0, 0, PACKS[k][2]], d: [6 * G + 0.03, 0.05, n * H + 0.03], c: [0.17, 0.2, 0.27] }); }
    gone(a, i, [0, 0, 0.2]);
  });
  boards('link', { flow: 'link' });
  boards('quoted', { sold: true, screen: 'full', flow: 'quoted', quote: { p: [PHN[0] + 2.3, PHN[1] + 1.5, 2.1], r: [0.78, 0, PHR], w: 2.6 } });
  boards('cut', { sold: true, screen: 'off', cut: true });

  // Election day: a calendar whose block is nearly used up. The days before it lie torn off on the desk.
  { const o = [], C = flat([0, 0.2, 0], 0.1);
    for (let k = 0; k < 44; k++) o.push(C((rnd(k, 1) - 0.5) * 0.03, (rnd(k, 2) - 0.5) * 0.03, 0.02 + k * 0.03, [3.9, 4.45, 0.022])); o.push(C(0, 0, 1.36, [3.9, 4.45, 0.02], { t: 1, uv: PHOTO.date }), C(0, 2.32, 0.72, [3.98, 0.24, 1.5], { c: INKC }));
    for (let k = 0; k < 26; k++) { const an = -1.75 + (k / 26) * 3.9 + rnd(k, 3) * 0.2, R = 2.5 + rnd(k, 4) * 1.2; o.push({ p: [Math.cos(an) * R * 1.05, Math.sin(an) * R * 1.1 - 0.2, 0.03 + rnd(k, 5) * 0.16], r: [(rnd(k, 6) - 0.5) * 0.2, (rnd(k, 7) - 0.5) * 0.2, (rnd(k, 8) - 0.5) * 2.4], d: [1.9, 2.17, 0.012], b: (rnd(k, 9) - 0.2) * 0.9 }); }
    scene('date', o); }

  // The checks, on paper: the security requirements, each ticked off; two audit reports, each stamped; behind them the site they were about.
  { const o = [], E = print.extra, scr = rig([0.55, 1.95, 0], 1.36);
    o.push(scr(0, 1.9, -0.1, [5.2, 3.3, 0.16], { c: INKC }), scr(0, 1.9, 0.0, [5.0, 3.1, 0.03], { t: 1, uv: PHOTO.site }), { p: [0.55, 2.1, 0.06], d: [1.9, 1.0, 0.1], c: STONE }, rig([0.55, 2.2, 0], PI / 2)(0, 0.55, -0.3, [0.5, 1.1, 0.16], { c: STONE }));
    [[-2.25, -0.75, 0.15, E.req], [0.2, -1.25, -0.06, E.aud], [2.55, -0.7, 0.11, E.aud2]].forEach(([x, y, rz, uv], k) => o.push({ p: [x, y, 0.03 + k * 0.022], r: [0, 0, rz], d: [2.15, 3.04, 0.014], t: 1, uv, b: 0.05 }));
    // The stamp that did it.
    const SW = { w: 1, c: [0.84, 0.6, 0.36] }; o.push({ p: [4.15, -2.35, 0.035], r: [0, 0, 0.3], d: [1.0, 0.6, 0.07], c: BLUE }, { p: [4.15, -2.35, 0.17], r: [0, 0, 0.3], d: [1.08, 0.68, 0.2], ...SW }, { p: [4.15, -2.35, 0.47], r: [0, 0, 0.3], d: [0.2, 0.2, 0.42], ...SW }, { p: [4.15, -2.35, 0.82], r: [0, 0, 0.3], d: [0.46, 0.46, 0.34], ...SW });
    scene('audit', o); all.gatesTags = [0, 1, 2].map(() => ({ p: [0, 0, 0] })); }

  // The offer, three things on one desk: loose papers go into a tool and come out sorted; a class in front of its screen; a website with its phone version.
  { const o = [], A = [-4.3, 3.1], B = [4.3, 2.7], C = [0.5, -4.6], add = (G, x, y, z, d, e = {}) => o.push({ p: [G[0] + x, G[1] + y, z], d, ...e });
    // Round 15: the systems as a real desk. Mixed papers wait in the tray, the automations' screen takes them in, sorted stacks come out, and one paper in seven goes to a person to decide.
    const IN = [A[0] - 3.0, A[1] + 0.1], CX = A[0] - 0.45, CY = A[1] + 0.95, CS = 0.46, TR = [A[0] - 0.4, A[1] - 1.75];
    for (let k = 0; k < 40; k++) add(IN, (rnd(k, 1) - 0.5) * 1.3, (rnd(k, 2) - 0.5) * 1.6, 0.02 + k * 0.016, [0.92, 1.3, 0.012], { r: [(rnd(k, 3) - 0.5) * 0.2, (rnd(k, 4) - 0.5) * 0.2, (rnd(k, 5) - 0.5) * 1.4], b: (rnd(k, 6) - 0.3) * 0.4, t: k % 3 ? 1 : 0, uv: k % 2 ? print.docs[k % 19].uv : print.tables[k % 6] });
    o.push(...computer(CX, CY, 0, CS, [], { u: 0, v: 0, w: 8.3, h: 5.1, z: 0.06, uv: E.auto }));
    for (let g = 0; g < 3; g++) for (let l = 0; l < 24 - g * 5; l++) add(A, 3.45, 0.75 - g * 1.36, 0.02 + l * 0.034, [1.4, 0.99, 0.026], { t: l === 23 - g * 5 ? 1 : 0, uv: print.tables[[0, 2, 5][g]] });
    add(TR, 0, 0, 0.03, [1.5, 1.95, 0.06], { c: INKC }); add(TR, 0, 0, 0.075, [1.0, 1.414, 0.012], { t: 1, uv: E.deal, r: [0, 0, 0.06] }); add(TR, 0.56, 0.3, 0.09, [0.24, 0.1, 0.02], { c: BLUE, r: [0, 0, 0.06] }); add(TR, 1.05, -0.25, 0.05, [0.07, 1.1, 0.07], { c: INKC, r: [0, 0, 0.35] });
    const FS0 = 400, FSN = 16, scrUp = rig([CX, CY, (0.75 + 2.8 * Math.sin(1.4)) * CS], 1.4, 0, CS), sIn = scrUp(-4.75, 0.9, 0.3, [1, 1, 1]).p, sOut = scrUp(4.75, -1.2, 0.3, [1, 1, 1]).p, inTop = [IN[0], IN[1], 0.02 + 40 * 0.016];
    const stackTop = (g) => [A[0] + 3.45, A[1] + 0.75 - g * 1.36, 0.06 + (24 - g * 5) * 0.034];
    all.flows.sort = { first: FS0, n: FSN, fill(arr, k, time) {
      if (k < 9) { const s = (k / 9 + time * 0.15) % 1, sc = Math.max(0, Math.min(1, s / 0.06, (1 - s) / 0.3)); return put(arr, 0, { p: bez(inTop, [(inTop[0] + sIn[0]) / 2 - 0.3, (inTop[1] + sIn[1]) / 2 - 0.6, 2.2], sIn, s), r: [Math.sin(s * 6 + k) * 0.5 * (1 - s), Math.cos(s * 5 + k) * 0.4 * (1 - s), s * 2 + k], d: [0.62 * sc, 0.88 * sc, 0.012], b: Math.sin(s * 8 + k) * 0.25, t: 1, uv: print.docs[k % 19].uv }); }
      const j = k - 9, s = (j / 7 + time * 0.15 + 0.43) % 1, g = j % 4, dec = g === 3, T = dec ? [TR[0], TR[1], 0.12] : stackTop(g), sc = Math.max(0, Math.min(1, s / 0.12, (1 - s) / 0.08));
      put(arr, 0, { p: bez(sOut, dec ? [sOut[0] + 0.9, (sOut[1] + T[1]) / 2 - 0.4, 0.45] : [(sOut[0] + T[0]) / 2, (sOut[1] + T[1]) / 2, 2.1], T, s), r: [0, 0, (1 - s) * (0.6 + j * 0.3) + (dec ? 0.06 : 0)], d: dec ? [1.0 * sc, 1.414 * sc, 0.012] : [1.4 * sc, 0.99 * sc, 0.012], t: 1, uv: dec ? E.deal : print.tables[[0, 2, 5][g]] });
    } };
    all.sysTags = [{ p: [IN[0], IN[1] - 1.3, 0.5] }, { p: [CX, CY + 0.2, 3.05] }, { p: [TR[0], TR[1] - 1.2, 0.1] }];
    const scr = rig([B[0], B[1] + 2.5, 0], 1.45); o.push(scr(0, 2.42, 0, [6.3, 3.5, 0.12], { c: INKC }), scr(0, 2.42, 0.07, [6.1, 3.24, 0.03], { t: 1, uv: PHOTO.cls }), scr(-2.2, 0.35, -0.02, [0.16, 0.8, 0.16], { c: INKC }), scr(2.2, 0.35, -0.02, [0.16, 0.8, 0.16], { c: INKC }));
    // Round 16: a real classroom. A desk top on two dark frames, a silver laptop whose screen is on, a chair with a seat, a back and a sled frame.
    for (let k = 0; k < 12; k++) { const x = (k % 4 - 1.5) * 1.55, y = 0.55 - Math.floor(k / 4) * 1.5;
      add(B, x, y, 0.57, [1.3, 0.72, 0.06], { c: PALE }); [-0.56, 0.56].forEach((s) => add(B, x + s, y, 0.27, [0.06, 0.6, 0.54], { c: INKC }));
      add(B, x, y - 0.04, 0.612, [0.54, 0.36, 0.024], { c: STONE }); add(B, x, y - 0.1, 0.626, [0.44, 0.15, 0.004], { c: [0.55, 0.58, 0.66] });
      o.push(rig([B[0] + x, B[1] + y + 0.14, 0.624], 1.22)(0, 0.18, 0, [0.54, 0.36, 0.02], { c: STONE, t: 1, uv: E.auto }));
      add(B, x, y - 0.7, 0.42, [0.52, 0.48, 0.05], { c: BLUE }); add(B, x, y - 0.93, 0.68, [0.52, 0.05, 0.42], { c: BLUE }); [-0.23, 0.23].forEach((s) => add(B, x + s, y - 0.74, 0.2, [0.04, 0.44, 0.4], { c: INKC })); }
    // Round 16: the website on its own devices. An open laptop shows the real cvk.lv, and the phone beside it shows the same page as a visitor's phone does.
    const cutC = o.length, lt = flat([C[0] - 0.9, C[1] + 0.2, 0], 0.06), lid = rig([C[0] - 0.9 - 1.45 * Math.sin(0.06), C[1] + 0.2 + 1.45 * Math.cos(0.06), 0.12], 1.24, 0.06), ph = flat([C[0] + 2.75, C[1] - 0.55, 0], -0.14);
    o.push(lt(0, 0, 0.06, [4.6, 2.9, 0.12], { c: STONE }), lt(0, 0.45, 0.125, [4.1, 1.46, 0.006], { t: 1, uv: E.keys, c: STONE }), lt(0, -0.9, 0.124, [1.5, 0.78, 0.004], { c: [0.74, 0.77, 0.83] }));
    o.push(lid(0, 1.45, 0, [4.6, 2.9, 0.06], { c: INKC }), lid(0, 1.5, 0.035, [4.3, 2.68, 0.01], { t: 1, uv: PHOTO.site }));
    o.push(ph(0, 0, 0.07, [1.5, 2.96, 0.14], { c: INKC }), ph(0, 0.02, 0.145, [1.36, 2.72, 0.01], { t: 1, uv: PHOTO.phone }));
    // The same desk with one of the three left on it: the others shrink where they stand.
    // The moving papers sit on fixed sheets: on the tray in the overview, moving in 'sort', shrunk on the tray elsewhere.
    const fAt = Object.fromEntries(Array.from({ length: FSN }, (_, k) => [o.length + k, FS0 + k])), pile = (k, on) => ({ p: [inTop[0] + (rnd(k + 50, 1) - 0.5) * 0.5, inTop[1] + (rnd(k + 50, 2) - 0.5) * 0.5, inTop[2] + k * 0.016], r: [0, 0, (rnd(k + 50, 3) - 0.5) * 1.4], d: on ? [0.92, 1.3, 0.012] : [0, 0, 0], t: 1, uv: print.docs[k % 19].uv });
    const extra = (mode) => Array.from({ length: FSN }, (_, k) => (mode === 'flow' ? flowSheet('sort', k) : pile(k, mode === 'pile')));
    const cutA = o.findIndex((s) => s.p[0] > 0), only = (name, a, b, mode) => scene(name, [...o.map((s, k) => (k >= a && k < b ? s : { ...s, d: [0, 0, 0] })), ...extra(mode)], fAt);
    scene('offer', [...o, ...extra('pile')], fAt); only('sort', 0, cutA, 'flow'); only('train', cutA, cutC, 'none'); only('web', cutC, o.length, 'none'); all.offerTags = [[A[0], A[1] - 1.7, 1.2], [B[0], B[1] + 2.4, 0.75], [C[0], C[1] - 2.1, 0.2]].map((p) => ({ p }));
    // Round 20: each of the three is a link into its own scene: its footprint, how tall it stands, the key it opens, its section and its label.
    // The website's box has an empty corner (the phone is low, the lid is tall), so it lies under the other two where they meet.
    all.offerItems = [{ c: [A[0] + 0.1, A[1] - 0.65], h: [4.15, 2.2], z: 2.9, key: 'sort', to: 'systems', tag: 0 }, { c: [B[0], B[1] - 0.25], h: [3.25, 3.15], z: 4.1, key: 'train', to: 'training', tag: 1 },
      { c: [C[0] + 0.15, C[1] + 0.2], h: [3.4, 2.45], z: 2.9, key: 'web', to: 'websites', tag: 2, low: 1 }]; }

  // Round 15: mentoring, from idea to a prototype in two months. A hand-drawn sketch, a two-month calendar whose weeks fill one by one, and the same app working on a phone.
  { const M = [10.5, -0.6], o = [], at = {}, add = (x, y, z, d, e = {}) => o.push({ p: [M[0] + x, M[1] + y, z], d, ...e }), MF = 430;
    // Round 16: closer together and larger. The sketch at the back, the eight weeks in one row in front of it, the phone lying over the end of the row.
    add(-2.3, 1.35, 0.02, [3.5, 3.04, 0.012], { t: 1, uv: E.sketch, r: [0, 0, 0.06] }); add(-0.5, 0.95, 0.05, [0.08, 1.5, 0.08], { c: INKC, r: [0, 0, 0.35] }); add(-0.76, 1.65, 0.05, [0.09, 0.18, 0.09], { c: BLUE, r: [0, 0, 0.35] });
    add(-0.3, -1.35, 0.02, [5.75, 1.12, 0.03], { c: WHITE });
    const cell = (k) => [-0.3 + (k - 3.5) * 0.68, -1.35];
    all.flows.mentor = { first: MF, n: 8, fill(arr, k, time) { const ph = (time % 9.5) / 9.5, on = Math.max(0, Math.min(1, (ph * 9.5 - 0.6 - k * 0.8) / 0.3)) * Math.max(0, Math.min(1, (9.3 - ph * 9.5) / 0.3)), [x, y] = cell(k); put(arr, 0, { p: [M[0] + x, M[1] + y, 0.06 + on * 0.04], d: [0.58, 0.8, 0.04 + on * 0.04], c: [PALE[0] + (BLUE[0] - PALE[0]) * on, PALE[1] + (BLUE[1] - PALE[1]) * on, PALE[2] + (BLUE[2] - PALE[2]) * on] }); } };
    for (let k = 0; k < 8; k++) { at[o.length] = MF + k; const [x, y] = cell(k); add(x, y, 0.1, [0.58, 0.8, 0.08], { c: BLUE }); }
    add(3.2, 0.55, 0.12, [1.85, 3.7, 0.16], { c: INKC, r: [0, 0, -0.08] }); add(3.2, 0.55, 0.205, [1.68, 3.36, 0.01], { t: 1, uv: E.app, r: [0, 0, -0.08] });
    all.mentorTags = [{ p: [M[0] - 2.3, M[1] - 0.05, 0.1] }, { p: [M[0] - 2.1, M[1] - 2.15, 0.1] }, { p: [M[0] + 3.2, M[1] - 1.5, 0.1] }];
    scene('mentor', o, at); }

  // Who does the work: a printed photograph on the desk.
  { const o = [], F = flat([0, 0, 0], 0.06); for (let k = 0; k < 16; k++) o.push({ p: [(rnd(k, 1) - 0.4) * 2.6, (rnd(k, 2) - 0.5) * 3, 0.02 + k * 0.014], r: [0, 0, (rnd(k, 3) - 0.5) * 1.5], d: [2.9, 4.1, 0.012] });
    o.push(F(0, 0, 0.42, [5, 5.35, 0.03], { b: 0.12 }), F(0, 0.14, 0.445, [4.6, 4.56, 0.012], { t: 1, uv: PHOTO.portrait, b: 0.11 })); scene('me', o); }

  // Where the work is done: four name plates, one behind the other.
  all.plate = 300;
  { const o = [], at = {}; for (let k = 0; k < 4; k++) { const y = 2.9 - k * 1.95, x = (k % 2 - 0.5) * 0.4; at[o.length] = all.plate + k; o.push(rig([x, y, 0.16], 1.12)(0, 0.62, 0, [5.6, 1.15, 0.12], { t: 1, uv: PHOTO.plates[k], c: BLUE })); o.push({ p: [x, y + 0.02, 0.1], d: [5.9, 0.62, 0.2] }); } scene('plates', o, at); }

  // How it starts: four steps up, each with its number.
  all.stair = 310;
  { const o = [], at = {}; for (let k = 0; k < 4; k++) { const n = 14 + k * 17, x = (k - 1.5) * 1.62; for (let l = 0; l < n; l++) o.push({ p: [x + (rnd(l + k * 90, 1) - 0.5) * 0.04, (rnd(l + k * 90, 2) - 0.5) * 0.04, 0.02 + l * 0.034], r: [0, 0, (rnd(l + k * 90, 3) - 0.5) * 0.04], d: [1.5, 1.72, 0.027] }); at[o.length] = all.stair + k; o.push({ p: [x, 0, 0.03 + n * 0.034], d: [1.5, 1.72, 0.03], t: 1, uv: print.numbers[k] }); } scene('stairs', o, at); }

  // Home: a heap, then one square stack.
  // Round 15: five printed papers lie buried in the messy heap, one for each familiar situation. Hovering a line pulls its paper out: sideways from under the others (go, never towards the text on the left), then up to the reader (main.js).
  const NEED = [
    { i: 520, uv: E.sheets[0], d: [2.9, 1.97], at: [-1.35, -0.95], r: 0.35, go: [0.25, -1.7] },
    { i: 600, uv: print.docs[0].uv, d: [2, 2.83], at: [1.25, -1.15], r: -0.4, go: [1.0, -1.4] },
    { i: 560, uv: print.quote, d: [2, 2.83], at: [-1.65, 0.55], r: 0.6, go: [-0.2, 1.9] },
    { i: 640, uv: PHOTO.site, d: [2.9, 1.81], at: [1.6, 0.45], r: -0.3, go: [1.9, 0.35] },
    { i: 680, uv: PHOTO.cls, d: [2.9, 1.54], at: [0.15, -1.35], r: 0.15, go: [0.3, -1.6] },
  ], heapZ = (i, mess) => 0.004 + (N - 1 - i) * (mess ? 0.0009 : 0.0036), NEEDOUT = rig([-0.25, -0.75, 2.35], 0.5, -0.4);
  all.need = NEED.map((n) => { return { i: n.i, rest: { p: [n.at[0], n.at[1], heapZ(n.i, 1)], q: quat(0, 0, n.r) }, out: NEEDOUT(0, 0, 0, [n.d[0], n.d[1], 0.0034]), go: n.go }; });
  // Round 16: the same heap, but some of its papers are printed (letters, tables) and they lie flatter, so it reads as paper, not shards.
  const paperIn = (i) => { const v = rnd(i, 7), w = 0.94 + rnd(i, 9) * 0.06, white = [w, w, Math.min(1, w + 0.01)];
    if (i !== FILM && v >= 0.84) return { d: [2, 2.83, 0.0034], c: white }; /* the film's sheet lies on top of the heap, so it is printed too */
    if (v < 0.56) return { d: [2, 2.83, 0.0034], t: 1, uv: print.docs[i % 19].uv, c: white };
    return { d: [2.83, 2, 0.0034], t: 1, uv: print.tables[i % 6], c: white }; };
  const needAt = new Map(NEED.map((n) => [n.i, n]));
  // Round 19: the heap as it would lie on a desk. Every sheet is flat (any tilt cuts it through its neighbours), the papers are squared to four rough directions instead of every way, and the lower layers spread wider than the top, so the heap rises like a mound and no sheet hangs in the air. Most papers are printed, so the top never reads as missing pictures.
  const HA = [-0.35, 0, 0.3, 0.62], spr = (i) => 1.3 - 0.65 * (N - 1 - i) / (N - 1);
  const heap = (name, mess) => pose(name, (a, i) => mess && needAt.has(i) ? put(a, i, { p: [needAt.get(i).at[0], needAt.get(i).at[1], heapZ(i, 1)], r: [0, 0, needAt.get(i).r], d: [...needAt.get(i).d, 0.0034], t: 1, uv: needAt.get(i).uv }) : put(a, i, { p: [(rnd(i, 1) - 0.5) * 3.4 * mess * spr(i) + (rnd(i, 4) - 0.5) * 0.016, (rnd(i, 2) - 0.5) * 3 * mess * spr(i) + (rnd(i, 5) - 0.5) * 0.016, heapZ(i, mess)], r: [0, 0, mess * (HA[i % 4] + (rnd(i, 3) - 0.5) * 0.44)], ...(mess ? paperIn(i) : { d: [2, 2.83, 0.0034] }) }));
  heap('heap', 1); heap('stack', 0);

  // Five openings to choose from (?hero=1…5). 1 and 2 show the film on the page itself; these three lay it on the desk.
  // Round 14: the timber warehouse's assistant, a phone lying on the desk with the chat on its screen (instead of the court's computer).
  const phone = (x, y, s = 1, r = 0) => [{ p: [x, y, 0.05 * s], r: [0, 0, r], d: [1.3 * s, 2.62 * s, 0.1 * s], c: INKC }, { p: [x, y, 0.1 * s + 0.006], r: [0, 0, r], d: [1.18 * s, 2.36 * s, 0.01], t: 1, uv: print.extra.chat }];
  // 3, the work on the desk: one thing from each project, squared up, the way a craftsman lays out his tools.
  // Round 15: four works, two by two. The timber warehouse's assistant is one work: its phone lies on a pack of boards, as in the night scene further down. The film is the training (it lands where the class photo was).
  { const o = [], at = {}, pin = (i, part) => { at[o.length] = i; o.push(part); }, M = !!layout.small;
    // Round 15b: six works. On the top row what runs (the assistant, the Supreme Court's platform, cvk.lv), on the bottom row the document and the teaching (the anonymiser, the training film, the mentor's badge). On a phone two by three.
    const L = M ? { ph: [-1.75, 2.15], court: [1.45, 2.3], doc: [-1.75, -2.1], site: [1.45, -1.95], badge: [-1.75, -5.85], film: [1.45, -5.75] } : { ph: [-3.3, 1.95], court: [0.05, 2.15], site: [3.6, 2.25], doc: [-3.3, -2.2], film: [0.05, -1.95], badge: [3.6, -2.05] }, FW = 2.95;
    // The court's platform on a tablet lying flat; the badge with its lanyard in a loose loop beside it (towards the middle of the desk).
    o.push({ p: [L.court[0], L.court[1], 0.04], r: [0, 0, -0.03], d: [2.62, 1.68, 0.08], c: INKC }, { p: [L.court[0], L.court[1], 0.085], r: [0, 0, -0.03], d: [2.46, 1.54, 0.01], t: 1, uv: E.atHome });
    // Mentoring as it happens: the team's idea sketch with the mentor's blue pen on it, two sticky notes with the mentor's questions, a pen, and the mentor's badge on its lanyard on top. On a phone mirrored and a little smaller.
    { const [bx, by] = L.badge, sg = 1, du = M ? 0.1 : 0, S = M ? 0.84 : 1, at = (u, v, z, d, r, e = {}) => ({ p: [bx + (u + du) * S, by + v * S, z], r: [0, 0, r], d: [d[0] * S, d[1] * S, d[2]], ...e });
      o.push(at(-0.3, 0.02, 0.02, [2.24, 1.95, 0.012], 0.05, { t: 1, uv: E.coach }));
      o.push(at(0.55, 1.0, 0.05, [0.68, 0.68, 0.01], -0.14, { t: 1, uv: E.notes[0] }), at(-1.4, -0.8, 0.05, [0.68, 0.68, 0.01], 0.12, { t: 1, uv: E.notes[1] }));
      o.push(at(-0.5, 1.1, 0.04, [0.07, 1.1, 0.07], 1.5, { c: INKC }), at(-1.06, 1.14, 0.04, [0.09, 0.2, 0.09], 1.5, { c: BLUE }));
      const pts = []; for (let k = 0; k <= 30; k++) { const t = (k / 30) * 2 * PI, al = 1.05 * (1 - Math.cos(t)) / 2, ac = 0.36 * Math.sin(t) * Math.sin(t / 2), u = 1.08 + 0.22 * al + ac, v = 0.2 + al - 0.22 * ac; pts.push([bx + (u + du) * S, by + v * S]); }
      for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = [pts[k], pts[k + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]); o.push({ p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.016], r: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) - PI / 2], d: [0.075 * S, len + 0.012, 0.008], c: INKC }); }
      o.push(at(1.0, -0.36, 0.07, [0.78, 1.1, 0.012], -0.2, { t: 1, uv: E.badge }), at(1.08, 0.18, 0.085, [0.2, 0.09, 0.03], -0.2, { c: STONE })); }
    o.push({ p: [L.site[0], L.site[1], 0.02], r: [0, 0, 0.02], d: [2.8, 1.75, 0.012], t: 1, uv: PHOTO.site });
    for (let k = 0; k < 18; k++) o.push({ p: [L.ph[0] + ((k % 6) - 2.5) * 0.3, L.ph[1] + (rnd(k, 3) - 0.5) * 0.06, 0.045 + Math.floor(k / 6) * 0.083], d: [0.28, 3.3, 0.078], w: 1, c: [0.82 + rnd(k, 1) * 0.06, 0.62 + rnd(k, 2) * 0.04, 0.4] });
    o.push(...phone(L.ph[0] + 0.05, L.ph[1] - 0.05, 0.98, 0.16).map((s) => ({ ...s, p: [s.p[0], s.p[1], s.p[2] + 0.25] })));
    const P = { x: L.doc[0], y: L.doc[1], z: 0.045, w: 1.72 };
    pin(DOC, { p: [P.x, P.y, 0.03], r: [0, 0, 0], d: [P.w, P.w * 1.414, 0.014], t: 1, uv: print.big.uv });
    print.big.names.forEach((n, k) => { const sp = onPage(n, P); pin(BIG + k, { p: [sp.p[0], sp.p[1], 0.05], d: [sp.d[0], sp.d[1], 0.012], t: 1, uv: print.strips[k], c: BLUE }); });
    pin(FILM, { p: [L.film[0], L.film[1], 0.03], r: [0, 0, -0.02], d: [FW, FW / FILM_AR, 0.02], t: 1, uv: [0, 0, -1, -1] });
    scene('h-desk', o, at);
    // A label under each work, in W.desk order (WhatsApp assistant, anonymiser, timber warehouse, cvk.lv, training); the third has no work of its own here.
    // Round 19: the eighth is the caption over the desk, centred above its top row.
    all.deskTags = [[L.ph[0], L.ph[1] - 1.95], [L.doc[0], L.doc[1] - 1.6], null, [L.site[0], L.site[1] - 1.15], [L.film[0], L.film[1] - 1.1], [L.court[0], L.court[1] - (M ? 1.36 : 1.12)], [L.badge[0] + 0.1, L.badge[1] - 1.22], [M ? -0.15 : 0.15, M ? 4.6 : 4.35]].map((t) => (t ? { p: [t[0], t[1], 0.1] } : null));
    // Round 13: the desk is clickable. Each work knows its footprint, how tall it stands, the section it opens and its label.
    // In reading order, so the keyboard goes along the rows.
    const IT = { ph: { c: L.ph, h: [0.95, 1.7], z: 0.42, to: 'sales', tag: 0 }, doc: { c: L.doc, h: [0.92, 1.28], z: 0.1, to: 'anon', tag: 1 }, site: { c: L.site, h: [1.45, 0.92], z: 0.05, to: 'cvk', tag: 3 }, film: { c: L.film, h: [FW / 2 + 0.03, FW / FILM_AR / 2 + 0.03], z: 0.05, to: 'services', tag: 4 }, court: { c: L.court, h: [1.33, 0.86], z: 0.1, to: 'work', tag: 5 }, badge: { c: [L.badge[0] + 0.12, L.badge[1] + 0.1], h: [M ? 1.3 : 1.5, M ? 1.0 : 1.15], z: 0.07, to: 'mentor', tag: 6 } };
    all.deskItems = { 'h-desk': (M ? ['ph', 'court', 'doc', 'site', 'badge', 'film'] : ['ph', 'court', 'site', 'doc', 'film', 'badge']).map((k) => IT[k]) };
    all.redact = { first: BIG, n: print.big.names.length }; }
  // The same works, laid out three other ways: L names where each one lies, the rest of the desk stays empty.
  const deskScene = (name, set, L) => { const o = [], at = {}, items = [], tg = [null, null, null, null, null], pin = (i, part) => { at[o.length] = i; o.push(part); };
    if (L.comp) { const [x, y, s] = L.comp; o.push(...phone(x, y, s, -0.05)); items.push({ c: [x, y], h: [0.7 * s, 1.36 * s], z: 0.15 * s, to: 'sales', tag: 0 }); tg[0] = [x, y - 1.58 * s]; }
    if (L.doc) { const [x, y, w, r = 0] = L.doc, P = { x, y, z: 0.045, w }; pin(DOC, { p: [x, y, 0.03], r: [0, 0, r], d: [w, w * 1.414, 0.014], t: 1, uv: print.big.uv }); print.big.names.forEach((n, k) => { const sp = onPage(n, P); pin(BIG + k, { p: [sp.p[0], sp.p[1], 0.05], d: [sp.d[0], sp.d[1], 0.012], t: 1, uv: print.strips[k], c: BLUE }); }); items.push({ c: [x, y], h: [w / 2 + 0.05, w * 0.707 + 0.05], z: 0.1, to: 'anon', tag: 1 }); tg[1] = [x, y - w * 0.707 - 0.22]; }
    if (L.wood) { const [x, y] = L.wood; for (let k = 0; k < 12; k++) o.push({ p: [x + ((k % 4) - 1.5) * 0.31, y + 0.05, 0.045 + Math.floor(k / 4) * 0.083], d: [0.29, 2.6, 0.078], w: 1, c: [0.82 + rnd(k, 1) * 0.06, 0.62 + rnd(k, 2) * 0.04, 0.4] }); pin(QUOTE, { p: [x + 0.12, y - 0.05, 0.3], r: [0, 0, 0.1], d: [1.55, 2.19, 0.014], t: 1, uv: print.quote }); items.push({ c: [x, y], h: [0.95, 1.35], z: 0.4, to: 'sales', tag: 2 }); tg[2] = [x, y - 1.6]; }
    if (L.site) { const [x, y, s, r = 0] = L.site; o.push({ p: [x, y, 0.02], r: [0, 0, r], d: [2.8 * s, 1.75 * s, 0.012], t: 1, uv: PHOTO.site }); items.push({ c: [x, y], h: [1.45 * s, 0.92 * s], z: 0.05, to: 'cvk', tag: 3 }); tg[3] = [x, y - 0.95 * s]; }
    if (L.cls) { const [x, y, s, r = 0] = L.cls; o.push({ p: [x, y, 0.02], r: [0, 0, r], d: [2.8 * s, 1.49 * s, 0.012], t: 1, uv: PHOTO.cls }); items.push({ c: [x, y], h: [1.45 * s, 0.8 * s], z: 0.05, to: 'services', tag: 4 }); tg[4] = [x, y - 0.85 * s]; }
    if (L.film) { const [x, y, w] = L.film; pin(FILM, { p: [x, y, 0.03], d: [w, w / FILM_AR, 0.02], t: 1, uv: [0, 0, -1, -1] }); items.push({ c: [x, y], h: [w / 2, w / FILM_AR / 2], z: 0.05, to: 'about', tag: -1 }); }
    scene(name, o, at); all.deskItems[name] = items; all[`${set}Tags`] = tg.map((t) => (t ? { p: [t[0], t[1], 0.1] } : null)); };
  // C, the big screen: the film in the middle of the desk, the works around it.
  deskScene('h-big', 'desk2', { film: [0.4, 0.05, 5.2], site: [-4.2, 1.35, 0.82, 0.05], doc: [-4.0, -1.45, 1.25, -0.04], comp: [4.75, 1.2, 0.95], wood: [4.85, -1.45] });
  // D, the anonymised page: one ruling, large, its names being covered; the register and cvk.lv half out of the frame.
  deskScene('h-anon', 'desk3', { doc: [1.3, -0.35, 3.3, -0.05], comp: [-2.7, 1.4, 0.9], site: [-2.9, -1.55, 0.9, 0.07] });
  // E, the person: three works in a row at the foot of the film.
  deskScene('h-dock', 'desk4', { comp: [-2.45, 0, 0.7], doc: [0, 0, 1.3], site: [2.45, 0.05, 0.78] });
  // 4, the institutions: their name plates standing in a row on the desk.
  { const o = [], E = print.extra; for (let k = 0; k < 4; k++) { const x = 0.2 + k * 0.5, y = 2.6 - k * 1.75, R = rig([x, y, 0.16], 1.22, -0.12); o.push(R(0, 0.66, 0, [5.6, 1.15, 0.13], { t: 1, uv: E.plates[k], c: WHITE })); o.push({ p: [x, y + 0.02, 0.1], r: [0, 0, -0.12], d: [5.9, 0.66, 0.2], c: [0.84, 0.86, 0.93] }); } scene('h-plates', o); }
  // 5, order: one squared-up ream with the film as its top sheet.
  { const o = [], at = {}, n = 150, w = 3.7, h = w / FILM_AR; for (let k = 0; k < n; k++) o.push({ p: [(rnd(k, 1) - 0.5) * 0.035, (rnd(k, 2) - 0.5) * 0.035, 0.012 + k * 0.0172], r: [0, 0, (rnd(k, 3) - 0.5) * 0.022], d: [w, h, 0.012] }); at[o.length] = FILM; o.push({ p: [0, 0, 0.022 + n * 0.0172], d: [w, h, 0.02], t: 1, uv: [0, 0, -1, -1] }); scene('h-stack', o, at); }
  return all;
}
