// Prints every paper on the desk into one 4096 px atlas. Each entry is a rectangle [x, y, w, h] in 0..1 of the atlas.
import { W } from './words.js';
const A = 4096, INK = '#0d1020', BLUE = '#1f35e8';
export function printAtlas(scale = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = A * scale;
  const c = cv.getContext('2d'); c.scale(scale, scale); c.fillStyle = '#fbfbfa'; c.fillRect(0, 0, A, A); c.textBaseline = 'alphabetic';
  const uv = (x, y, w, h) => [(x + 1) / A, (y + 1) / A, (w - 2) / A, (h - 2) / A];
  const font = (px, wt = 450, wd = 'normal') => { c.font = `${wt} ${px}px Mona`; c.fontStretch = wd; };
  const out = { docs: [], strips: [], tables: [], cards: [] };

  // A decision: running text with names in it. Names never break over a line; where each one landed is kept, so a strip can cover it.
  const page = (x, y, w, h, { title, sub, text, px, m, lh }) => {
    c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.fillStyle = INK; font(px * 1.55, 720, 'condensed'); c.fillText(title, x + m, y + m + px * 1.2);
    font(px * 0.8); c.fillStyle = '#5b6070'; c.fillText(sub, x + m, y + m + px * 2.7);
    let cx = x + m, cy = y + m + px * 5; const right = x + w - m, names = [];
    font(px, 450); c.fillStyle = INK; const sp = c.measureText(' ').width;
    for (const t of text) {
      const who = t.length > 1 ? t[0] : null, s = t[t.length - 1];
      if (who) {
        const tw = c.measureText(s).width; if (cx + tw > right) { cx = x + m; cy += px * lh; }
        c.fillText(s, cx, cy); names.push({ who, x: (cx + tw / 2 - x) / w, y: (cy - px * 0.34 - y) / h, w: (tw + px * 0.2) / w, h: px * 1.2 / h, px: [tw + px * 0.2, px * 1.2] }); cx += tw;
      } else s.split(/( )/).forEach((word) => {
        if (word === ' ') { cx += sp; return; } if (!word) return;
        const tw = c.measureText(word).width; if (cx + tw > right && !/^[.,]$/.test(word)) { cx = x + m; cy += px * lh; } c.fillText(word, cx, cy); cx += tw;
      });
    }
    return { uv: uv(x, y, w, h), names, end: cy };
  };
  out.big = page(0, 0, 1448, 2048, { title: W.page.title, sub: W.page.place, text: W.page.text, px: 104, m: 118, lh: 1.42 });
  for (let k = 0; k < 19; k++) {
    const text = []; for (let j = 0; j < 2 + (k % 3 > 0 ? 1 : 0); j++) { if (j) text.push([' ']); text.push(...W.says[(k * 3 + j * 4) % W.says.length]); }
    out.docs.push(page(1448 + (k % 5) * 362, Math.floor(k / 5) * 512, 362, 512, { title: W.kinds[k % W.kinds.length], sub: W.long(new Date(2025, (k * 5) % 12, 1 + (k * 11) % 28)), text, px: 24, m: 30, lh: 1.4 }));
  }
  // Strips: the replacement, cut to the width of the name it covers.
  const label = (x, y, w, h, s, bg) => { c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = '#fff'; let px = h * 0.74; font(px, 640); const tw = c.measureText(s).width; if (tw > w * 0.92) { px *= w * 0.92 / tw; font(px, 640); } c.fillText(s, x + h * 0.09, y + h / 2 + px * 0.35); return uv(x, y, w, h); };
  const X = 3258; let sy = 0;
  out.grey = label(X, sy, 838, 838 * out.big.names[0].px[1] / out.big.names[0].px[0], W.person[0], '#5d6270'); sy += Math.ceil(838 * out.big.names[0].px[1] / out.big.names[0].px[0]) + 4;
  out.big.names.forEach((n) => { const w = 720, h = Math.round(w * n.px[1] / n.px[0]); out.strips.push(label(X, sy, w, h, W.person[0], BLUE)); sy += h + 2; });
  let k = 0; out.docs.forEach((d) => d.names.forEach((n) => { const x = 3540 + (k % 3) * 185; const yy = 2050 + Math.floor(k / 3) * 38; n.uv = label(x, yy, 182, Math.max(18, Math.min(36, 182 * n.px[1] / n.px[0])), W.person[n.who === 'B' ? 1 : 0], n.who === 'B' ? '#0d1020' : BLUE); k++; }));

  // Dates near today, for the untidy tables below.
  const now = new Date(); now.setHours(12, 0, 0, 0); const at = (n) => new Date(now.getTime() + n * 864e5);

  // Untidy office tables, each its own way: its own colour, its own columns, its own idea of a date.
  const heads = ['#1e7a46', '#c9ced8', '#e2b93b', '#0d1020', '#c4573a', '#7fa7d9'];
  heads.forEach((hc, v) => {
    const x = v * 640, y = 3594, w = 640, h = 452; c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.fillStyle = hc; c.fillRect(x, y, w, v % 2 ? 54 : 34);
    const n = 5 + (v % 3), rh = (h - 60) / n; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (let i = 0; i < n; i++) {
      const ry = y + 60 + i * rh, [name, d] = W.cases[(i * 3 + v * 5) % 14]; if ((i + v) % 3 === 0 && v % 2) { c.fillStyle = `${hc}33`; c.fillRect(x, ry, w, rh); }
      c.strokeStyle = '#c3c7cf'; c.lineWidth = 2; c.strokeRect(x + (v % 3) * 24, ry, w, rh); c.fillStyle = v === 4 && i === 1 ? '#c22' : INK; font(26 + (v % 3) * 7, v % 2 && i % 2 ? 700 : 450); c.fillText(W.messy[(v + (v === 2 ? i : 0)) % 4](name, at(d)), x + 14 + ((i * 17 + v * 29) % 5) * 9, ry + rh * 0.66);
    }
    c.restore(); out.tables.push(uv(x, y, w, h));
  });
  // An index card for each tool.
  W.tools.forEach((t, i) => { const p = i < 4 ? [X, 990 + i * 262] : [2810, 3080 + (i - 4) * 256], cw = 836, h = 252; c.fillStyle = '#fff'; c.fillRect(p[0], p[1], cw, h); c.fillStyle = INK; font(84, 700, 'condensed'); c.fillText(t, p[0] + 34, p[1] + 104); out.cards.push(uv(p[0], p[1], cw, 252)); });
  // The quote.
  { const x = 2810, y = 2050, w = 724, h = 1024, m = 58, q = W.quote; c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.fillStyle = INK; font(68, 720, 'condensed'); c.fillText(q.h, x + m, y + 122); font(27); c.fillStyle = '#5b6070'; c.fillText(`${W.long(now)} · ${q.valid}`.replace(' · ', ', '), x + m, y + 172);
    let yy = y + 300; q.rows.forEach(([a, b, s]) => { c.fillStyle = INK; font(32, 560); c.fillText(a, x + m, yy); c.textAlign = 'right'; c.fillText(s, x + w - m, b ? yy + 44 : yy); c.textAlign = 'left'; if (b) { font(29); c.fillStyle = '#5b6070'; c.fillText(b, x + m, yy + 44); } yy += 130; });
    c.fillStyle = INK; c.fillRect(x + m, y + 760, w - 2 * m, 5); font(50, 720, 'condensed'); c.fillText(q.total[0], x + m, y + 836); c.textAlign = 'right'; c.fillText(q.total[1], x + w - m, y + 836); c.textAlign = 'left'; font(24); c.fillStyle = '#5b6070'; c.fillText(q.note, x + m, y + 950); out.quote = uv(x, y, w, h); }
  // Round 25: the same quote in the morning, larger, with what the salesperson added in blue pen.
  { const x = 60, y = 2060, w = 1060, h = 1499, m = 80, q = W.quote; c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.fillStyle = INK; font(132, 720, 'condensed'); c.fillText(q.h, x + m, y + 180);
    const row = (l, r, yy, px, wt) => { font(px, wt); c.fillStyle = INK; c.textAlign = 'right'; c.fillText(r, x + w - m, yy); const rw = c.measureText(r).width; c.textAlign = 'left'; const lw = c.measureText(l).width, mx = w - 2 * m - rw - 30; if (lw > mx) font(px * mx / lw, wt); c.fillText(l, x + m, yy); };
    q.rows.forEach(([a, b, s], i) => row(a, s, y + 330 + i * 90, 46, 520)); c.fillRect(x + m, y + 480, w - 2 * m, 6); row(q.total[0], q.total[1], y + 566, 56, 720);
    c.save(); c.translate(x + m, y + 760); c.rotate(-0.045); c.fillStyle = BLUE; q.added.forEach((l, i) => { font(104, 560); const tw = c.measureText(l).width; if (tw > w - 2 * m) font(104 * (w - 2 * m) / tw, 560); c.fillText(l, 0, i * 138); });
    c.strokeStyle = BLUE; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, 318); c.bezierCurveTo(240, 296, 480, 330, 800, 300); c.stroke(); font(70, 560); c.fillText(q.by, 520, 460); c.restore(); c.lineCap = 'butt'; out.added = uv(x, y, w, h); }
  // The four numbers of "How we start".
  out.numbers = [1, 2, 3, 4].map((n, i) => { const x = 3650 + (i % 2) * 222, y = 3080 + Math.floor(i / 2) * 254; c.fillStyle = '#fff'; c.fillRect(x, y, 220, 252); c.fillStyle = BLUE; font(236, 760, 'condensed'); c.textAlign = 'center'; c.fillText(n, x + 110, y + 208); c.textAlign = 'left'; return uv(x, y, 220, 252); });
  return { canvas: cv, ...out };
}

// The second sheet, 2048 px: photographs, the calendar and the name plates.
const P = 2048, PUV = (x, y, w, h, glow = 0) => [2 + (x + 1) / P, (glow ? 2 : 0) + (y + 1) / P, (w - 2) / P, (h - 2) / P];
export const PHOTO = {
  cls: PUV(0, 0, 1360, 722, 1), portrait: PUV(1364, 0, 684, 678), site: PUV(0, 726, 1360, 850, 1), date: PUV(1364, 682, 684, 780),
  plates: [0, 1, 2, 3].map((k) => PUV(1364, 1470 + k * 144, 684, 140)), phone: PUV(906, 1766, 140, 280, 1),
};
export function printPhotos(scale = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = P * scale; const c = cv.getContext('2d'); c.scale(scale, scale); c.fillStyle = '#e8eaf0'; c.fillRect(0, 0, P, P);
  const font = (px, wt, wd = 'normal') => { c.font = `${wt} ${px}px Mona`; c.fontStretch = wd; }, fit = (s, px, wt, w, wd) => { font(px, wt, wd); const m = c.measureText(s).width; if (m > w) font(px * w / m, wt, wd); };
  { const x = 1364, y = 682, w = 684, h = 780; c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.fillStyle = '#a3182f'; c.fillRect(x, y, w, 168); c.textAlign = 'center'; c.fillStyle = '#fff'; font(92, 700, 'condensed'); c.fillText(W.date3[0], x + w / 2, y + 116); c.fillStyle = INK; font(520, 760, 'condensed'); c.fillText('3', x + w / 2, y + 594); fit(W.date3[1], 58, 620, w - 60); c.fillText(W.date3[1], x + w / 2, y + 714); c.textAlign = 'left'; }
  W.plates.forEach((t, k) => { const x = 1364, y = 1470 + k * 144; c.fillStyle = BLUE; c.fillRect(x, y, 684, 142); c.fillStyle = '#fff'; fit(t, 88, 700, 684 - 64, 'condensed'); c.fillText(t, x + 32, y + 100); });
  const put = async (src, sx, sy, sw, sh, ...to) => { const im = new Image(); im.src = src; await im.decode(); c.imageSmoothingQuality = 'high'; c.drawImage(im, sx, sy, sw, sh, ...to); };
  return { canvas: cv, photos: () => Promise.all([put('assets/img/class.webp', 0, 0, 2840, 1508, 0, 0, 1360, 722), put('assets/img/me-boat.jpg', 0, 380, 1467, 1455, 1364, 0, 684, 678), put('assets/img/cvk-scroll.webp', 0, 0, 2880, 1800, 0, 726, 1360, 850), put('assets/img/cvk-phone.webp', 0, 0, 1170, 2340, 906, 1766, 140, 280)]) };
}

// The third sheet, 4096 × 2760 px (x offset 4 in the shader): white name plates, the audit papers, and the screens and papers of the later scenes.
const EW = 4096, EH = 2760, EUV = (x, y, w, h, glow = 0) => [4 + (x + 1) / EW, (glow ? 2 : 0) + (y + 1) / EH, (w - 2) / EW, (h - 2) / EH];
export function printExtra(scale = 1) {
  const cv = document.createElement('canvas'); cv.width = EW * scale; cv.height = EH * scale; const c = cv.getContext('2d'); c.scale(scale, scale); c.fillStyle = '#fbfbfa'; c.fillRect(0, 0, EW, EH);
  const font = (px, wt = 450, wd = 'normal') => { c.font = `${wt} ${px}px Mona`; c.fontStretch = wd; }, fit = (s, px, wt, w, wd) => { font(px, wt, wd); const m = c.measureText(s).width; if (m > w) font(px * w / m, wt, wd); };
  const out = { plates: [] };
  // Round 16: the screens that stand large in a scene are drawn 1.75 times over in the right-hand column (x 3080 on), so their small type stays sharp on a 2x display.
  const SC = 1.75, big = (X, Y, draw) => { c.save(); c.translate(X, Y); c.scale(SC, SC); draw((x, y, w, h) => EUV(X + x * SC + 2, Y + y * SC + 2, w * SC - 4, h * SC - 4, 1)); c.restore(); };
  // Name plates in white, for the blue desk of the opening.
  W.plates.forEach((t, k) => { const x = (k % 2) * 688, y = 1544 + Math.floor(k / 2) * 144; c.fillStyle = '#fff'; c.fillRect(x, y, 684, 140); c.fillStyle = INK; fit(t, 88, 700, 684 - 64, 'condensed'); c.fillText(t, x + 32, y + 100); out.plates.push(EUV(x, y, 684, 140)); });
  // The audit papers: a list of requirements, each ticked; two audit reports, each stamped.
  const A = W.audit, PW = 540, PH = 764;
  const paper = (x, title) => { c.fillStyle = '#fff'; c.fillRect(x, 0, PW, PH); c.fillStyle = INK; fit(title, 64, 720, PW - 96, 'condensed'); c.fillText(title, x + 48, 104); font(26, 480); c.fillStyle = '#5b6070'; c.fillText(A.site, x + 48, 148); };
  const tick = (cx, cy, r) => { c.strokeStyle = BLUE; c.lineWidth = r * 0.34; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(cx - r * 0.7, cy); c.lineTo(cx - r * 0.18, cy + r * 0.55); c.lineTo(cx + r * 0.8, cy - r * 0.62); c.stroke(); };
  { const x = 1404; paper(x, A.req); A.items.forEach((t, i) => { const y = 236 + i * 104; c.fillStyle = '#eef0f5'; c.fillRect(x + 40, y - 52, PW - 80, 84); c.fillStyle = INK; fit(t, 34, 560, PW - 190); c.fillText(t, x + 64, y + 2); tick(x + PW - 92, y - 10, 26); }); out.req = EUV(x, 0, PW, PH); }
  const stamp = (cx, cy, s) => { c.save(); c.translate(cx, cy); c.rotate(-0.2); c.strokeStyle = BLUE; c.fillStyle = BLUE; c.lineWidth = 10; const w = 400, h = 150; c.strokeRect(-w / 2, -h / 2, w, h); c.lineWidth = 4; c.strokeRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28); c.textAlign = 'center'; fit(s, 84, 760, w - 70, 'condensed'); c.fillText(s, 0, 30); c.restore(); };
  [1948, 2492].forEach((x, k) => {
    paper(x, A.aud); font(28, 450); c.fillStyle = INK;
    A.items.slice(0, 4).forEach((t, i) => { const y = 238 + i * 74; c.fillStyle = INK; fit(t, 28, 450, PW - 170); c.fillText(t, x + 48, y); tick(x + PW - 78, y - 10, 18); c.fillStyle = '#d9dce4'; c.fillRect(x + 48, y + 20, PW - 96, 3); });
    font(30, 640); c.fillStyle = INK; c.fillText(`${A.result}:`, x + 48, 590); stamp(x + PW / 2 + 20, 640, A.ok);
    out[k ? 'aud2' : 'aud'] = EUV(x, 0, PW, PH);
  });
  // Round 15: the warehouse system the assistant reads before it answers (572 × 344, in the strip below 2048).
  big(3080, 4, (U) => { const x0 = 0, y0 = 0, w = 572, h = 344, I = W.inv, cw = [0.36, 0.22, 0.17, 0.25].map((f) => f * (w - 32)); c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h); c.fillStyle = INK; c.fillRect(x0, y0, w, 50); c.fillStyle = '#fff'; fit(I.t, 26, 680, w - 200); c.fillText(I.t, x0 + 16, y0 + 34);
    c.fillStyle = '#41c07a'; c.beginPath(); c.arc(x0 + w - 140, y0 + 25, 7, 0, 7); c.fill(); c.fillStyle = '#d5dae6'; fit(I.live, 20, 560, 124); c.fillText(I.live, x0 + w - 126, y0 + 32);
    c.fillStyle = INK; fit(I.s, 30, 720, w - 32); c.fillText(I.s, x0 + 16, y0 + 87);
    let cx = x0 + 16; c.fillStyle = '#7a8196'; I.h.forEach((t, j) => { fit(t, 17, 620, cw[j] - 8); c.fillText(t, cx, y0 + 116); cx += cw[j]; });
    I.r.forEach((row, r) => { const y = y0 + 124 + r * 44; if (r === 0) { c.fillStyle = BLUE; c.fillRect(x0 + 8, y, w - 16, 42); } else { c.fillStyle = '#e6e9ef'; c.fillRect(x0 + 16, y, w - 32, 2); } c.fillStyle = r === 0 ? '#fff' : INK; cx = x0 + 16; row.forEach((t, j) => { fit(t, 23, j === 3 || r === 0 ? 700 : 540, cw[j] - 8); c.fillText(t, cx, y + 30); cx += cw[j]; }); });
    c.fillStyle = '#eef0f5'; c.fillRect(x0, y0 + h - 40, w, 40); c.fillStyle = BLUE; c.fillRect(x0 + 16, y0 + h - 27, 14, 14); fit(I.q, 20, 640, w - 60); c.fillText(I.q, x0 + 40, y0 + h - 13);
    out.inv = U(x0, y0, w, h); });
  // Round 15: the same system working out the price. One copy with the lines empty for the screen, one filled; the filled lines are laid over the empty ones one by one.
  const calc = (full, U) => { const x0 = 0, y0 = 0, w = 572, h = 344, K = W.calc; c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h); c.fillStyle = INK; c.fillRect(x0, y0, w, 50); c.fillStyle = '#fff'; fit(K.t, 26, 680, w - 200); c.fillText(K.t, x0 + 16, y0 + 34);
    c.fillStyle = '#41c07a'; c.beginPath(); c.arc(x0 + w - 140, y0 + 25, 7, 0, 7); c.fill(); c.fillStyle = '#d5dae6'; fit(K.live, 20, 560, 124); c.fillText(K.live, x0 + w - 126, y0 + 32);
    c.fillStyle = INK; fit(K.s, 30, 720, w - 32); c.fillText(K.s, x0 + 16, y0 + 87);
    c.fillStyle = '#eef0f5'; c.fillRect(x0 + 8, y0 + 100, w - 16, 48); c.fillStyle = INK; fit(K.item, 23, 640, w - 170); c.fillText(K.item, x0 + 20, y0 + 132); c.textAlign = 'right'; font(23, 700); c.fillText(K.qty, x0 + w - 20, y0 + 132); c.textAlign = 'left';
    const rows = K.r.map(([l, r], k) => { const y = y0 + 154 + k * 47, last = k === K.r.length - 1; if (!full) return null;
      if (last) { c.fillStyle = BLUE; c.fillRect(x0 + 8, y, w - 16, 42); } else { c.fillStyle = '#e6e9ef'; c.fillRect(x0 + 16, y + 40, w - 32, 2); }
      c.fillStyle = last ? '#fff' : INK; fit(l, last ? 25 : 24, last ? 740 : 560, w - 230); c.fillText(l, x0 + 20, y + 30); c.textAlign = 'right'; font(last ? 26 : 24, last ? 780 : 660); c.fillText(r, x0 + w - 20, y + 30); c.textAlign = 'left';
      return { uv: U(x0 + 8, y, w - 16, 42), y: (y + 21 - y0) / h, w: (w - 16) / w, h: 42 / h }; });
    c.fillStyle = '#eef0f5'; c.fillRect(x0, y0 + h - 40, w, 40); c.fillStyle = BLUE; c.fillRect(x0 + 16, y0 + h - 27, 14, 14); fit(K.q, 20, 640, w - 60); c.fillText(K.q, x0 + 40, y0 + h - 13);
    return { uv: U(x0, y0, w, h), rows }; };
  big(3080, 614, (U) => { out.calc = calc(false, U).uv; }); big(3080, 1224, (U) => { const f = calc(true, U); out.calcFull = f.uv; out.calcRows = f.rows; });
  // Round 15: the automations as their owner sees them: what runs, when it last ran, and the one thing waiting for a person.
  big(3080, 1834, (UV) => { const x0 = 0, y0 = 0, w = 572, h = 344, U = W.auto, cw = [0.46, 0.2, 0.34].map((f) => f * (w - 32)); c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h); c.fillStyle = INK; c.fillRect(x0, y0, w, 46); c.fillStyle = '#fff'; fit(U.t, 25, 680, w - 200); c.fillText(U.t, x0 + 16, y0 + 32);
    c.fillStyle = '#41c07a'; c.beginPath(); c.arc(x0 + w - 140, y0 + 23, 7, 0, 7); c.fill(); c.fillStyle = '#d5dae6'; fit(U.live, 20, 560, 124); c.fillText(U.live, x0 + w - 126, y0 + 30);
    let cx = x0 + 16; c.fillStyle = '#7a8196'; U.h.forEach((t, j) => { fit(t, 16, 620, cw[j] - 8); c.fillText(t, cx, y0 + 68); cx += cw[j]; });
    U.r.forEach((row, r) => { const y = y0 + 76 + r * 36, wait = r === U.r.length - 1; if (wait) { c.fillStyle = '#e4e8ff'; c.fillRect(x0 + 8, y, w - 16, 34); } else { c.fillStyle = '#e6e9ef'; c.fillRect(x0 + 16, y + 34, w - 32, 2); } cx = x0 + 16;
      row.forEach((t, j) => { if (j === 2) { c.fillStyle = wait ? BLUE : '#41c07a'; c.beginPath(); c.arc(cx + 6, y + 18, 6, 0, 7); c.fill(); c.fillStyle = wait ? BLUE : INK; fit(t, 20, wait ? 720 : 560, cw[j] - 26); c.fillText(t, cx + 18, y + 24); } else { c.fillStyle = INK; fit(t, 21, j === 0 ? 640 : 520, cw[j] - 8); c.fillText(t, cx, y + 24); } cx += cw[j]; }); });
    const cy = y0 + 230, ch = 72; c.fillStyle = BLUE; c.fillRect(x0 + 8, cy, w - 16, ch); c.fillStyle = '#fff'; fit(U.card, 24, 740, 300); c.fillText(U.card, x0 + 22, cy + 30); fit(U.cs, 18, 520, 300); c.fillStyle = '#d6dcff'; c.fillText(U.cs, x0 + 22, cy + 55);
    const bw = 104, bx = x0 + w - 22 - bw * 2 - 8; c.fillStyle = '#fff'; c.fillRect(bx, cy + 18, bw, 36); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(bx + bw + 8, cy + 19, bw - 2, 34); c.textAlign = 'center'; c.fillStyle = BLUE; fit(U.ok, 16, 700, bw - 12); c.fillText(U.ok, bx + bw / 2, cy + 42); c.fillStyle = '#fff'; fit(U.no, 16, 600, bw - 12); c.fillText(U.no, bx + bw * 1.5 + 8, cy + 42); c.textAlign = 'left';
    c.fillStyle = '#eef0f5'; c.fillRect(x0, y0 + h - 40, w, 40); c.fillStyle = '#41c07a'; c.fillRect(x0 + 16, y0 + h - 27, 14, 14); c.fillStyle = INK; fit(U.q, 20, 640, w - 60); c.fillText(U.q, x0 + 40, y0 + h - 13);
    out.auto = UV(x0, y0, w, h); });
  // Round 15: mentoring. The same small app twice: drawn by hand as an idea, then working on a phone.
  { const x0 = 2324, y0 = 2052, w = 172, h = 344, P = W.proto; c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h); c.fillStyle = BLUE; c.fillRect(x0, y0, w, 52); c.fillStyle = '#fff'; fit(P.app, 19, 700, w - 28); c.fillText(P.app, x0 + 14, y0 + 34);
    P.f.forEach((t, k) => { const y = y0 + 74 + k * 60, tall = k === 2; c.fillStyle = '#5b6070'; fit(t, 12, 560, w - 28); c.fillText(t, x0 + 14, y); c.strokeStyle = '#c3c8d4'; c.lineWidth = 2; c.strokeRect(x0 + 14, y + 7, w - 28, tall ? 62 : 30); });
    c.fillStyle = BLUE; c.fillRect(x0 + 14, y0 + h - 58, w - 28, 38); c.fillStyle = '#fff'; c.textAlign = 'center'; fit(P.b, 15, 700, w - 40); c.fillText(P.b, x0 + w / 2, y0 + h - 33); c.textAlign = 'left';
    out.app = EUV(x0, y0, w, h); }
  { const x0 = 2500, y0 = 2052, w = 396, h = 344, P = W.proto; c.fillStyle = '#fbfaf4'; c.fillRect(x0, y0, w, h); c.fillStyle = '#e3e6ee'; for (let gx = 16; gx < w; gx += 22) for (let gy = 16; gy < h; gy += 22) c.fillRect(x0 + gx, y0 + gy, 2, 2);
    const pen = (pts, wd = 2.4) => { c.strokeStyle = '#3d4352'; c.lineWidth = wd; c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x0 + x, y0 + y) : c.moveTo(x0 + x, y0 + y))); c.stroke(); };
    const box = (x, y, bw, bh, j = 1.5) => pen([[x, y + j], [x + bw, y - j], [x + bw + j, y + bh], [x - j, y + bh + j], [x, y + j]]);
    c.fillStyle = INK; font(34, 760, 'condensed'); c.save(); c.translate(x0 + 22, y0 + 52); c.rotate(-0.05); c.fillText(P.sk, 0, 0); c.restore();
    box(214, 26, 128, 296, 2); box(226, 44, 104, 30); pen([[234, 60], [262, 58], [290, 61]], 2);
    [96, 150].forEach((y) => { box(228, y, 100, 24); }); box(228, 204, 100, 54); pen([[240, 220], [300, 218]], 1.6); pen([[240, 234], [286, 236]], 1.6);
    box(228, 276, 100, 30); for (let k = 0; k < 7; k++) pen([[236 + k * 13, 304], [246 + k * 13, 280]], 1.6);
    // The note keeps to the space left of the drawn form: two lines when one would run into it.
    c.fillStyle = '#3d4352'; font(17, 520); { const L = []; let line = ''; for (const wd of P.note.split(' ')) { const t = line ? `${line} ${wd}` : wd; if (c.measureText(t).width > 176 && line) { L.push(line); line = wd; } else line = t; } L.push(line); c.save(); c.translate(x0 + 26, y0 + 150 - (L.length - 1) * 21); c.rotate(-0.04); L.forEach((l, k) => c.fillText(l, 0, k * 21)); c.restore(); } pen([[60, 168], [120, 186], [200, 176]], 2); pen([[188, 168], [202, 176], [190, 186]], 2);
    pen([[30, 240], [70, 228], [110, 246], [150, 232]], 2); pen([[34, 270], [96, 262], [140, 274]], 2);
    out.sketch = EUV(x0, y0, w, h); }
  // Round 15: the contract on the decision tray (168 × 238): a title, the clauses, two signature lines with one still empty.
  { const x0 = 2900, y0 = 2052, w = 168, h = 238, D = W.deal; c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h); c.fillStyle = INK; fit(D.t, 24, 760, w - 28, 'condensed'); c.fillText(D.t, x0 + 14, y0 + 30); c.fillStyle = '#6b7183'; fit(D.s, 11, 500, w - 28); c.fillText(D.s, x0 + 14, y0 + 46);
    c.fillStyle = '#c9cdd6'; for (let k = 0; k < 9; k++) c.fillRect(x0 + 14 + (k % 3 === 0 ? 0 : 8), y0 + 64 + k * 12 + Math.floor(k / 3) * 6, (k % 3 === 2 ? 0.55 : 0.92) * (w - 28) - (k % 3 === 0 ? 0 : 8), 4);
    D.p.forEach((l, k) => { const x = x0 + 14 + k * 76; c.fillStyle = '#3d4352'; c.fillRect(x, y0 + 206, 62, 1.5); c.fillStyle = '#6b7183'; font(9, 500); c.fillText(l, x, y0 + 220); }); c.strokeStyle = BLUE; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + 16, y0 + 202); c.bezierCurveTo(x0 + 26, y0 + 184, x0 + 34, y0 + 206, x0 + 44, y0 + 192); c.bezierCurveTo(x0 + 50, y0 + 186, x0 + 58, y0 + 200, x0 + 70, y0 + 194); c.stroke();
    out.deal = EUV(x0, y0, w, h); }
  // Round 15b: the Supreme Court's tools on one screen (560 × 350), side by side; a mentor's badge (240 × 340).
  { const x0 = 4, y0 = 2404, w = 560, h = 350, T = W.atHome; c.fillStyle = '#f1f3f7'; c.fillRect(x0, y0, w, h); c.fillStyle = INK; c.fillRect(x0, y0, w, 64);
    c.fillStyle = '#fff'; fit(T.t, 30, 720, 320, 'condensed'); c.fillText(T.t, x0 + 22, y0 + 42); c.fillStyle = '#b9c0d6'; font(17, 480); c.textAlign = 'right'; c.fillText(T.s, x0 + w - 22, y0 + 40); c.textAlign = 'left';
    const cw = (w - 44 - 28) / 3, nr = Math.ceil(W.tools.length / 3), ch = (h - 86 - 22 - (nr - 1) * 14) / nr; W.tools.forEach((n, k) => { const x = x0 + 22 + (k % 3) * (cw + 14), y = y0 + 86 + Math.floor(k / 3) * (ch + 14); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, cw, ch, 10); c.fill(); c.fillStyle = '#d5daea'; c.beginPath(); c.roundRect(x + 14, y + 14, 28, 28, 7); c.fill(); c.fillStyle = INK; fit(n, 20, 620, cw - 28); c.fillText(n, x + 14, y + ch - 22); });
    out.atHome = EUV(x0, y0, w, h); }
  { const x0 = 572, y0 = 2404, w = 240, h = 340, B = W.badge, mw = w - 36; c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h); c.fillStyle = BLUE; c.fillRect(x0, y0, w, 56); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x0 + w / 2 - 30, y0 + 20, 60, 14, 7); c.fill();
    c.fillStyle = INK; fit(B.t, 52, 760, mw, 'condensed'); c.fillText(B.t, x0 + 18, y0 + 112); let y = y0 + 158;
    B.r.forEach(([o, s]) => { font(21, 660); const L = []; let line = ''; for (const wd of o.split(' ')) { const t = line ? `${line} ${wd}` : wd; if (c.measureText(t).width > mw && line) { L.push(line); line = wd; } else line = t; } L.push(line);
      c.fillStyle = INK; L.forEach((l) => { c.fillText(l, x0 + 18, y); y += 25; }); c.fillStyle = '#6b7183'; fit(s, 17, 480, mw); c.fillText(s, x0 + 18, y + 2); y += 46; });
    out.badge = EUV(x0, y0, w, h); }
  { const x0 = 816, y0 = 2404, w = 396, h = 344, K = W.coach; c.drawImage(cv, 2500 * scale, 2052 * scale, w * scale, h * scale, x0, y0, w, h);
    const pen = (pts, wd = 3) => { c.strokeStyle = BLUE; c.lineWidth = wd; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x0 + x, y0 + y) : c.moveTo(x0 + x, y0 + y))); c.stroke(); };
    c.strokeStyle = BLUE; c.lineWidth = 3.2; c.beginPath(); c.ellipse(x0 + 278, y0 + 291, 66, 26, -0.05, 0.3, 6.6); c.stroke();
    pen([[348, 112], [357, 123], [376, 96]]); pen([[348, 166], [357, 177], [376, 150]]); pen([[176, 310], [194, 303], [209, 297]], 2.6); pen([[197, 292], [210, 297], [200, 305]], 2.6);
    c.fillStyle = BLUE; font(19, 600); c.save(); c.translate(x0 + 66, y0 + 318); c.rotate(-0.05); c.fillText(K.mark, 0, 0); c.restore();
    out.coach = EUV(x0, y0, w, h); }
  { const notes = W.coach.notes; notes.forEach((n, k) => { const x0 = 1220 + k * 168, y0 = 2404, w = 160, h = 160; c.fillStyle = '#f6cf4a'; c.fillRect(x0, y0, w, h); c.fillStyle = 'rgba(0,0,0,0.06)'; c.fillRect(x0, y0, w, 18);
    c.fillStyle = INK; font(25, 620); const L = []; let line = ''; for (const wd of n.split(' ')) { const t = line ? `${line} ${wd}` : wd; if (c.measureText(t).width > w - 30 && line) { L.push(line); line = wd; } else line = t; } L.push(line);
    c.save(); c.translate(x0 + 15, y0 + 62 + (3 - L.length) * 14); c.rotate(-0.03); L.forEach((l, i) => c.fillText(l, 0, i * 32)); c.restore(); (out.notes ||= []).push(EUV(x0, y0, w, h)); }); }
  // Round 14: the timber warehouse's chat on a phone screen (600 × 1200): a question late at night, the assistant's stock and price, the quote as a file.
  { const x0 = 1420, y0 = 820, w = 600, h = 1200, T = W.chat; c.fillStyle = '#eef0f5'; c.fillRect(x0, y0, w, h); c.fillStyle = INK; c.fillRect(x0, y0, w, 150);
    c.fillStyle = BLUE; c.beginPath(); c.arc(x0 + 72, y0 + 76, 42, 0, 7); c.fill(); c.fillStyle = '#fff'; fit(T.who, 46, 700, w - 160); c.fillText(T.who, x0 + 132, y0 + 70); c.fillStyle = '#b9c0d6'; font(31, 500); c.fillText(T.sub, x0 + 132, y0 + 114);
    const wrap = (s, mw) => { const out2 = []; let line = ''; for (const wd of s.split(' ')) { const t = line ? `${line} ${wd}` : wd; if (c.measureText(t).width > mw && line) { out2.push(line); line = wd; } else line = t; } out2.push(line); return out2; };
    const bubble = (s, y, mine, tm, file) => { font(file ? 36 : 43, 520); const L = file ? [s] : wrap(s, 452), bw = Math.min(file ? 544 : 520, Math.max(...L.map((l) => c.measureText(l).width)) + 56 + (file ? 74 : 0)), bh = L.length * 55 + 70, x = mine ? x0 + w - 28 - bw : x0 + 28;
      c.fillStyle = mine ? BLUE : '#fff'; c.beginPath(); c.roundRect(x, y, bw, bh, 22); c.fill(); if (file) { c.fillStyle = '#fff'; c.fillRect(x + 22, y + 18, 54, 66); c.fillStyle = BLUE; font(22, 760); c.fillText('PDF', x + 26, y + 60); font(36, 520); }
      c.fillStyle = mine ? '#fff' : INK; L.forEach((l, i) => c.fillText(l, x + 28 + (file ? 74 : 0), y + 56 + i * 55)); c.fillStyle = mine ? '#c9d0ff' : '#7a8196'; font(26, 500); c.textAlign = 'right'; c.fillText(tm, x + bw - 20, y + bh - 14); c.textAlign = 'left'; return y + bh + 26; };
    // The customer's own phone: their messages on the right, the warehouse's on the left, word for word and minute for minute as in the conversation beside it.
    let y = y0 + 190; y = bubble(T.q, y, true, T.t[0]); y = bubble(T.a, y, false, T.t[1]); y = bubble(T.a2, y, false, T.t[2]); bubble(T.pdf, y, false, T.t[3], true);
    out.chat = EUV(x0, y0, w, h); }
  // Round 16: a real keyboard layout, drawn twice. The laptop's deck (840 × 300) and a desk keyboard's top (840 × 310): a short function row,
  // the number row with its wide delete, tab, caps and return, the two shifts, and the bottom row with the space bar and the arrows as an inverted T.
  const board = (x0, y0, w, h, deck, cap, edge) => { c.fillStyle = deck; c.fillRect(x0, y0, w, h); const m = 14, u = (w - 2 * m) / 14.5, rh = (h - 2 * m) / 5.55, g = 4;
    const key = (x, y, kw, kh) => { c.fillStyle = cap; c.beginPath(); c.roundRect(x0 + m + x * u + g / 2, y0 + m + y * rh + g / 2, kw * u - g, kh * rh - g, 5); c.fill(); c.fillStyle = edge; c.fillRect(x0 + m + x * u + g / 2 + 4, y0 + m + y * rh + g / 2 + 1.5, kw * u - g - 8, 2); };
    const row = (y, ws) => { let x = 0; ws.forEach((kw) => { key(x, y, kw, 1); x += kw; }); };
    for (let k = 0; k < 14; k++) key(k * 14.5 / 14, 0, 14.5 / 14, 0.55);
    row(0.55, [...Array(13).fill(1), 1.5]); row(1.55, [1.5, ...Array(13).fill(1)]); row(2.55, [1.75, ...Array(11).fill(1), 1.75]); row(3.55, [2.25, ...Array(10).fill(1), 2.25]);
    let x = 0; [1, 1, 1, 1.25, 5, 1.25, 1].forEach((kw) => { key(x, 4.55, kw, 1); x += kw; }); key(x, 5.05, 1, 0.5); key(x + 1, 4.55, 1, 0.5); key(x + 1, 5.05, 1, 0.5); key(x + 2, 5.05, 1, 0.5); };
  board(4, 2052, 840, 300, '#c9cdd6', '#2a2f3c', '#3b4252'); out.keys = EUV(4, 2052, 840, 300);
  board(3080, 2446, 840, 310, '#cfd3db', '#fbfbfc', '#eceef2'); out.kbd = EUV(3080, 2446, 840, 310);

  // Round 22: the court as its people work, then one set of tools for all of them. Everything here is in the free blocks left of x 1400 and at x 2050–3060, y 790–2040.
  const lines = (s, mw) => { const L = []; let line = ''; for (const wd of s.split(' ')) { const t = line ? `${line} ${wd}` : wd; if (c.measureText(t).width > mw && line) { L.push(line); line = wd; } else line = t; } L.push(line); return L; };
  const said = (k) => W.says[k].map(([a, b]) => (b ? W.person[a === 'B' ? 1 : 0] : a)).join('');
  const SW = 816, SH = 500;
  // One screen of the court's tools (816 × 500): the court's name and the tools down a blue side, the open tool's name across the top.
  const chrome = (x0, y0, on, sub, title = W.tools[on]) => {
    c.fillStyle = '#eceef3'; c.fillRect(x0, y0, SW, SH); const sw = 196; c.fillStyle = BLUE; c.fillRect(x0, y0, sw, SH);
    c.fillStyle = '#fff'; fit(W.kit.t, 26, 720, sw - 36, 'condensed'); c.fillText(W.kit.t, x0 + 18, y0 + 42); c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(x0 + 18, y0 + 60, sw - 36, 2);
    W.tools.forEach((t, k) => { const y = y0 + 80 + k * 50; if (k === on) { c.fillStyle = '#fff'; c.fillRect(x0 + 8, y, sw - 16, 42); } c.fillStyle = k === on ? BLUE : '#fff'; fit(t, 20, k === on ? 700 : 560, sw - 44); c.fillText(t, x0 + 20, y + 28); });
    c.fillStyle = '#fff'; c.fillRect(x0 + sw, y0, SW - sw, 70); c.fillStyle = INK; fit(title, 40, 740, 360, 'condensed'); c.fillText(title, x0 + sw + 24, y0 + 50);
    c.fillStyle = '#5b6070'; fit(sub, 20, 500, 200); c.textAlign = 'right'; c.fillText(sub, x0 + SW - 24, y0 + 46); c.textAlign = 'left';
    return { cx: x0 + sw + 18, cy: y0 + 88, cw: SW - sw - 36 }; };
  const bars = (x, y, w, h, hot, lo, axis) => { const P2 = W.kit, mx = Math.max(...P2.v), bw = w / P2.v.length;
    P2.v.forEach((v, j) => { const bh = (h - 26) * v / mx; c.fillStyle = j === 9 ? hot : lo; c.fillRect(x + j * bw + bw * 0.18, y + h - 26 - bh, bw * 0.64, bh); c.fillStyle = axis; font(Math.min(15, bw * 0.42), 560); c.textAlign = 'center'; c.fillText(P2.m[j], x + j * bw + bw / 2, y + h - 4); c.textAlign = 'left'; });
    c.fillStyle = axis; c.fillRect(x, y + h - 25, w, 2); };
  out.kit = [];
  // The senators': an argument, and where the documents they gave the tool make the same one (file and page), the closest in blue.
  { const S = W.kit.sim, { cx, cy, cw } = chrome(0, 0, 1, S.n);
    c.fillStyle = '#fff'; c.fillRect(cx, cy, cw, 76); c.fillStyle = BLUE; c.fillRect(cx, cy, 6, 76); c.fillStyle = '#5b6070'; font(17, 560); c.fillText(S.s, cx + 22, cy + 28); c.fillStyle = INK; fit(`“${S.q}”`, 25, 620, cw - 44); c.fillText(`“${S.q}”`, cx + 22, cy + 60);
    c.fillStyle = '#5b6070'; fit(S.w, 18, 560, cw - 20); c.fillText(S.w, cx + 4, cy + 106);
    S.r.forEach(([k, y, pc], j) => { const ry = cy + 120 + j * 62, top = j === 0; c.fillStyle = top ? BLUE : '#fff'; c.fillRect(cx, ry, cw, 54);
      c.fillStyle = top ? '#fff' : INK; fit(k, 23, 660, cw * 0.44); c.fillText(k, cx + 18, ry + 35); c.fillStyle = top ? '#cdd3ff' : '#5b6070'; font(21, 500); c.fillText(y, cx + cw * 0.52, ry + 35);
      const bw = 110, bx = cx + cw - 96 - bw; c.fillStyle = top ? 'rgba(255,255,255,0.3)' : '#e3e6ee'; c.fillRect(bx, ry + 23, bw, 9); c.fillStyle = top ? '#fff' : BLUE; c.fillRect(bx, ry + 23, bw * pc / 100, 9);
      c.fillStyle = top ? '#fff' : INK; font(23, 720); c.textAlign = 'right'; c.fillText(`${pc} %`, cx + cw - 18, ry + 35); c.textAlign = 'left'; });
    out.kit.push(EUV(0, 0, SW, SH)); }
  // The assistants': twenty files through the anonymiser, one waiting for a person to check two names.
  { const A2 = W.kit.anon, { cx, cy, cw } = chrome(0, 504, 0, A2.n);
    c.fillStyle = '#fff'; c.fillRect(cx, cy, cw, 76); c.fillStyle = INK; fit(A2.p, 24, 680, cw - 40); c.fillText(A2.p, cx + 18, cy + 32); c.fillStyle = '#e3e6ee'; c.fillRect(cx + 18, cy + 48, cw - 36, 11); c.fillStyle = BLUE; c.fillRect(cx + 18, cy + 48, (cw - 36) * 0.85, 11);
    A2.r.forEach(([f, st, k], j) => { const ry = cy + 90 + j * 62, hot = k === 1; c.fillStyle = hot ? BLUE : '#fff'; c.fillRect(cx, ry, cw, 54);
      c.fillStyle = hot ? '#fff' : '#d5daea'; c.fillRect(cx + 16, ry + 12, 22, 30); c.fillStyle = hot ? BLUE : '#9aa3bd'; c.fillRect(cx + 20, ry + 20, 14, 3); c.fillRect(cx + 20, ry + 27, 14, 3); c.fillRect(cx + 20, ry + 34, 9, 3);
      c.fillStyle = hot ? '#fff' : INK; fit(f, 22, 600, cw * 0.5); c.fillText(f, cx + 52, ry + 35);
      c.fillStyle = hot ? '#fff' : k === 0 ? '#2e9e63' : '#9aa3bd'; c.beginPath(); c.arc(cx + cw * 0.62, ry + 27, 7, 0, 7); c.fill(); c.fillStyle = hot ? '#fff' : INK; fit(st, 21, hot ? 700 : 520, cw * 0.36 - 20); c.fillText(st, cx + cw * 0.62 + 16, ry + 35); });
    out.kit.push(EUV(0, 504, SW, SH)); }
  // The staff's: the platform as it opens, every tool one row, the staff's own in blue.
  { const H2 = W.kit.home, { cx, cy, cw } = chrome(0, 1008, -1, H2.s, H2.t), n = W.tools.length;
    W.tools.forEach((t, k) => { const y = cy + k * 128, hot = k === n - 1; c.fillStyle = hot ? BLUE : '#fff'; c.beginPath(); c.roundRect(cx, y, cw, 114, 12); c.fill();
      c.fillStyle = hot ? 'rgba(255,255,255,0.28)' : '#d5daea'; c.beginPath(); c.roundRect(cx + 22, y + 29, 56, 56, 12); c.fill();
      c.fillStyle = hot ? '#fff' : INK; fit(t, 30, 700, cw - 170); c.fillText(t, cx + 100, y + 67);
      c.strokeStyle = hot ? '#fff' : '#9aa3bd'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx + cw - 46, y + 43); c.lineTo(cx + cw - 30, y + 57); c.lineTo(cx + cw - 46, y + 71); c.stroke(); c.lineCap = 'butt'; });
    out.kit.push(EUV(0, 1008, SW, SH)); }
  // Before the tools: a draft judgment on the screen, with a senator's questions in the margin (816 × 500).
  { const x0 = 2050, y0 = 790, w = SW, h = SH, D = W.draft; c.fillStyle = '#dfe3ea'; c.fillRect(x0, y0, w, h);
    c.fillStyle = '#fff'; c.fillRect(x0, y0, w, 46); c.fillStyle = '#3d4352'; font(18, 560); let tx = x0 + 22; D.tb.forEach((t) => { c.fillText(t, tx, y0 + 30); tx += c.measureText(t).width + 30; });
    const px = x0 + 40, pw = 470, py = y0 + 64; c.fillStyle = '#fff'; c.fillRect(px, py, pw, h - 64);
    c.fillStyle = INK; fit(D.t, 32, 740, pw - 64, 'condensed'); c.fillText(D.t, px + 34, py + 52); c.fillStyle = '#7a8196'; font(16, 500); c.fillText(W.read.place.replace('2021', '2026'), px + 34, py + 78);
    font(18, 460); let y = py + 116, mark = []; [0, 3, 6, 5, 8].forEach((k, n) => { lines(said(k), pw - 68).forEach((l) => { if (n === 1 || n === 3) { c.fillStyle = '#fff1a8'; c.fillRect(px + 30, y - 18, c.measureText(l).width + 8, 25); mark.push(y); } c.fillStyle = '#2b3142'; c.fillText(l, px + 34, y); y += 27; }); y += 10; });
    D.c.forEach((q, k) => { const by = (mark[k === 0 ? 0 : mark.length - 1] || py + 140) - 30, bx = x0 + 540, bw = 250; font(18, 600); const L = lines(q, bw - 34), bh = L.length * 24 + 26;
      c.strokeStyle = '#e0b400'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + pw - 6, by + 18); c.lineTo(bx, by + 18); c.stroke();
      c.fillStyle = '#fff'; c.fillRect(bx, by, bw, bh); c.fillStyle = '#e0b400'; c.fillRect(bx, by, 5, bh); c.fillStyle = INK; L.forEach((l, i) => c.fillText(l, bx + 18, by + 30 + i * 24)); });
    out.draft = EUV(x0, y0, w, h); }
  // The rulings an assistant reads, marked up (360 × 510): two passages in yellow, one underlined in blue pen with a note beside it.
  out.read = [0, 1].map((v) => { const x0 = 2050 + v * 364, y0 = 1300, w = 360, h = 510, R2 = W.read; c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h);
    c.fillStyle = INK; fit(R2.t, 30, 740, w - 60, 'condensed'); c.fillText(R2.t, x0 + 30, y0 + 52); c.fillStyle = '#7a8196'; font(15, 500); c.fillText(R2.place.replace('2021', v ? '2019' : '2021'), x0 + 30, y0 + 76);
    font(16, 460); let y = y0 + 112, n = 0; (v ? [5, 1, 7, 9, 2, 4] : [2, 6, 0, 10, 3, 8]).forEach((k, s2) => { lines(said(k), w - 62).forEach((l) => { const tw = c.measureText(l).width;
      if (s2 === 1 || (s2 === 3 && v)) { c.fillStyle = '#fff1a8'; c.fillRect(x0 + 26, y - 16, tw + 8, 22); }
      if (s2 === 4) { c.strokeStyle = BLUE; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 + 30, y + 5); c.bezierCurveTo(x0 + 30 + tw * 0.3, y + 7, x0 + 30 + tw * 0.7, y + 3, x0 + 30 + tw, y + 6); c.stroke(); n = y; }
      c.fillStyle = '#2b3142'; c.fillText(l, x0 + 30, y); y += 24; }); y += 8; });
    c.strokeStyle = BLUE; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0 + 16, n - 34); c.lineTo(x0 + 12, n + 8); c.stroke();
    c.save(); c.translate(x0 + w - 108, y0 + h - 30); c.rotate(-0.08); c.fillStyle = BLUE; font(19, 600); c.fillText(R2.mark, 0, 0); c.restore();
    return EUV(x0, y0, w, h); });
  // The staff's figures, printed (500 × 340).
  { const x0 = 840, y0 = 710, w = 500, h = 340, F2 = W.figs; c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h); c.fillStyle = INK; fit(F2.t, 30, 740, w - 60, 'condensed'); c.fillText(F2.t, x0 + 28, y0 + 48); c.fillStyle = '#7a8196'; fit(F2.s, 16, 500, w - 60); c.fillText(F2.s, x0 + 28, y0 + 72);
    bars(x0 + 28, y0 + 92, w - 56, h - 112, '#3d4352', '#b7bcc8', '#5b6070'); out.figs = EUV(x0, y0, w, h); }
  // A notebook page (500 × 700) working out who needs what, and whether it could all be in one place.
  { const x0 = 840, y0 = 0, w = 500, h = 700, K2 = W.who; c.fillStyle = '#fbfaf5'; c.fillRect(x0, y0, w, h); c.strokeStyle = '#d5dcef'; c.lineWidth = 2; for (let y = y0 + 92; y < y0 + h; y += 38) { c.beginPath(); c.moveTo(x0 + 20, y); c.lineTo(x0 + w - 20, y); c.stroke(); }
    c.fillStyle = BLUE; fit(K2.t, 42, 680, w - 60); c.fillText(K2.t, x0 + 30, y0 + 64); c.strokeStyle = BLUE; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    K2.r.forEach(([r, n], k) => { const y = y0 + 122 + k * 132; c.strokeRect(x0 + 30, y, 196, 72); fit(r, 30, 600, 172); c.fillText(r, x0 + 46, y + 46);
      c.beginPath(); c.moveTo(x0 + 238, y + 36); c.lineTo(x0 + 282, y + 36); c.moveTo(x0 + 270, y + 26); c.lineTo(x0 + 284, y + 36); c.lineTo(x0 + 270, y + 46); c.stroke();
      font(26, 560); const L = lines(n, 150); c.save(); c.translate(x0 + 296, y + 34 - (L.length - 1) * 14); c.rotate(-0.04); L.forEach((l, i) => c.fillText(l, 0, i * 30)); c.restore(); });
    c.beginPath(); c.moveTo(x0 + 456, y0 + 150); c.quadraticCurveTo(x0 + 482, y0 + 152, x0 + 478, y0 + 200); c.lineTo(x0 + 476, y0 + 440); c.quadraticCurveTo(x0 + 474, y0 + 474, x0 + 446, y0 + 478); c.stroke();
    c.beginPath(); c.moveTo(x0 + 476, y0 + 300); c.quadraticCurveTo(x0 + 470, y0 + 520, x0 + 380, y0 + 572); c.moveTo(x0 + 394, y0 + 552); c.lineTo(x0 + 378, y0 + 574); c.lineTo(x0 + 404, y0 + 580); c.stroke();
    c.beginPath(); c.ellipse(x0 + 214, y0 + 612, 176, 50, -0.05, 0, 7); c.stroke(); font(32, 650); c.textAlign = 'center'; c.fillText(K2.q, x0 + 214, y0 + 623); c.textAlign = 'left'; c.lineCap = 'butt';
    out.who = EUV(x0, y0, w, h); }
  return { canvas: cv, ...out };
}
