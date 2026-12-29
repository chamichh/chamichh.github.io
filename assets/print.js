// Prints every paper on the desk into one 4096 px atlas. Each entry is a rectangle [x, y, w, h] in 0..1 of the atlas.
import { W } from './words.js';
const A = 4096, INK = '#0d1020', BLUE = '#1f35e8';
export function printAtlas(scale = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = A * scale;
  const c = cv.getContext('2d'); c.scale(scale, scale); c.fillStyle = '#fbfbfa'; c.fillRect(0, 0, A, A); c.textBaseline = 'alphabetic';
  const uv = (x, y, w, h) => [(x + 1) / A, (y + 1) / A, (w - 2) / A, (h - 2) / A];
  const font = (px, wt = 450, wd = 'normal') => { c.font = `${wt} ${px}px Mona`; c.fontStretch = wd; };
  const out = { docs: [], strips: [], rowsA: [], rowsB: [], tables: [], cards: [] };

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

  // The case list: every row with its date, then with the days left; the urgent ones in blue.
  const now = new Date(); now.setHours(12, 0, 0, 0); const at = (n) => new Date(now.getTime() + n * 864e5);
  const row = (x, y, l, r, blue) => { const w = 1400, h = 110; c.fillStyle = blue ? BLUE : '#fff'; c.fillRect(x, y, w, h); c.fillStyle = blue ? '#fff' : INK; font(58, 620); c.fillText(l, x + 36, y + 75); font(58, 420); c.textAlign = 'right'; c.fillText(r, x + w - 36, y + 75); c.textAlign = 'left'; return uv(x, y, w, h); };
  W.cases.forEach(([n, d], i) => { out.rowsA.push(row(0, 2050 + i * 110, n, W.date(at(d)))); out.rowsB.push(row(1400, 2050 + i * 110, n, W.left(d), d <= 7)); });

  // Tables, each senator's own way: its own colour, its own columns, its own idea of a date.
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
  // Six index cards for the tools.
  W.tools.forEach((t, i) => { const p = i < 4 ? [X, 990 + i * 262] : [2810, 3080 + (i - 4) * 256], cw = 836, h = 252; c.fillStyle = '#fff'; c.fillRect(p[0], p[1], cw, h); c.fillStyle = INK; font(84, 700, 'condensed'); c.fillText(t, p[0] + 34, p[1] + 104); out.cards.push(uv(p[0], p[1], cw, 252)); });
  // The quote.
  { const x = 2810, y = 2050, w = 724, h = 1024, m = 58, q = W.quote; c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.fillStyle = INK; font(68, 720, 'condensed'); c.fillText(q.h, x + m, y + 122); font(27); c.fillStyle = '#5b6070'; c.fillText(`${W.long(now)} · ${q.valid}`.replace(' · ', ', '), x + m, y + 172);
    let yy = y + 300; q.rows.forEach(([a, b, s]) => { c.fillStyle = INK; font(32, 560); c.fillText(a, x + m, yy); c.textAlign = 'right'; c.fillText(s, x + w - m, b ? yy + 44 : yy); c.textAlign = 'left'; if (b) { font(29); c.fillStyle = '#5b6070'; c.fillText(b, x + m, yy + 44); } yy += 130; });
    c.fillStyle = INK; c.fillRect(x + m, y + 760, w - 2 * m, 5); font(50, 720, 'condensed'); c.fillText(q.total[0], x + m, y + 836); c.textAlign = 'right'; c.fillText(q.total[1], x + w - m, y + 836); c.textAlign = 'left'; font(24); c.fillStyle = '#5b6070'; c.fillText(q.note, x + m, y + 950); out.quote = uv(x, y, w, h); }
  // The four numbers of "How we start".
  out.numbers = [1, 2, 3, 4].map((n, i) => { const x = 3650 + (i % 2) * 222, y = 3080 + Math.floor(i / 2) * 254; c.fillStyle = '#fff'; c.fillRect(x, y, 220, 252); c.fillStyle = BLUE; font(236, 760, 'condensed'); c.textAlign = 'center'; c.fillText(n, x + 110, y + 208); c.textAlign = 'left'; return uv(x, y, 220, 252); });
  return { canvas: cv, ...out };
}

// The second sheet, 2048 px: photographs, the parts of the court's screen, the calendar and the name plates.
const P = 2048, PUV = (x, y, w, h, glow = 0) => [2 + (x + 1) / P, (glow ? 2 : 0) + (y + 1) / P, (w - 2) / P, (h - 2) / P];
const NAV = (i) => [(i % 3) * 452, 1580 + Math.floor(i / 3) * 92, 450, 90];
export const PHOTO = {
  cls: PUV(0, 0, 1360, 722, 1), portrait: PUV(1364, 0, 684, 678), site: PUV(0, 726, 1360, 850, 1), date: PUV(1364, 682, 684, 780),
  plates: [0, 1, 2, 3].map((k) => PUV(1364, 1470 + k * 144, 684, 140)), nav: [0, 1, 2, 3, 4, 5].map((i) => PUV(...NAV(i))), head: PUV(0, 1764, 902, 90), phone: PUV(906, 1766, 140, 280, 1),
};
export function printPhotos(scale = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = P * scale; const c = cv.getContext('2d'); c.scale(scale, scale); c.fillStyle = '#e8eaf0'; c.fillRect(0, 0, P, P);
  const font = (px, wt, wd = 'normal') => { c.font = `${wt} ${px}px Mona`; c.fontStretch = wd; }, fit = (s, px, wt, w, wd) => { font(px, wt, wd); const m = c.measureText(s).width; if (m > w) font(px * w / m, wt, wd); };
  W.tools.forEach((t, i) => { const [x, y, w, h] = NAV(i); c.fillStyle = i ? BLUE : '#fff'; c.fillRect(x, y, w, h); c.fillStyle = i ? '#fff' : BLUE; fit(t, 46, 620, w - 50); c.fillText(t, x + 26, y + 60); });
  c.fillStyle = '#eceef3'; c.fillRect(0, 1764, 902, 90); c.fillStyle = INK; font(64, 720, 'condensed'); c.fillText(W.screen[0], 8, 1830); font(36, 480); c.textAlign = 'right'; c.fillStyle = '#4a5064'; c.fillText(W.screen[1], 894, 1828); c.textAlign = 'left';
  { const x = 1364, y = 682, w = 684, h = 780; c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.fillStyle = '#a3182f'; c.fillRect(x, y, w, 168); c.textAlign = 'center'; c.fillStyle = '#fff'; font(92, 700, 'condensed'); c.fillText(W.date3[0], x + w / 2, y + 116); c.fillStyle = INK; font(520, 760, 'condensed'); c.fillText('3', x + w / 2, y + 594); fit(W.date3[1], 58, 620, w - 60); c.fillText(W.date3[1], x + w / 2, y + 714); c.textAlign = 'left'; }
  W.plates.forEach((t, k) => { const x = 1364, y = 1470 + k * 144; c.fillStyle = BLUE; c.fillRect(x, y, 684, 142); c.fillStyle = '#fff'; fit(t, 88, 700, 684 - 64, 'condensed'); c.fillText(t, x + 32, y + 100); });
  const put = async (src, sx, sy, sw, sh, ...to) => { const im = new Image(); im.src = src; await im.decode(); c.imageSmoothingQuality = 'high'; c.drawImage(im, sx, sy, sw, sh, ...to); };
  return { canvas: cv, photos: () => Promise.all([put('assets/img/class.webp', 0, 0, 2840, 1508, 0, 0, 1360, 722), put('assets/img/me-boat.jpg', 0, 380, 1467, 1455, 1364, 0, 684, 678), put('assets/img/cvk-scroll.webp', 0, 0, 2880, 1800, 0, 726, 1360, 850), put('assets/img/cvk-phone.webp', 0, 0, 1170, 2340, 906, 1766, 140, 280)]) };
}

// The third sheet, 4096 × 2760 px (x offset 4 in the shader): the other departments' case lists, white name plates, the audit papers.
const EW = 4096, EH = 2760, EUV = (x, y, w, h, glow = 0) => [4 + (x + 1) / EW, (glow ? 2 : 0) + (y + 1) / EH, (w - 2) / EW, (h - 2) / EH];
export function printExtra(scale = 1) {
  const cv = document.createElement('canvas'); cv.width = EW * scale; cv.height = EH * scale; const c = cv.getContext('2d'); c.scale(scale, scale); c.fillStyle = '#fbfbfa'; c.fillRect(0, 0, EW, EH);
  const font = (px, wt = 450, wd = 'normal') => { c.font = `${wt} ${px}px Mona`; c.fontStretch = wd; }, fit = (s, px, wt, w, wd) => { font(px, wt, wd); const m = c.measureText(s).width; if (m > w) font(px * w / m, wt, wd); };
  const out = { civil: [], criminal: [], plates: [] };
  // Round 16: the screens that stand large in a scene are drawn 1.75 times over in the right-hand column (x 3080 on), so their small type stays sharp on a 2x display.
  const SC = 1.75, big = (X, Y, draw) => { c.save(); c.translate(X, Y); c.scale(SC, SC); draw((x, y, w, h) => EUV(X + x * SC + 2, Y + y * SC + 2, w * SC - 4, h * SC - 4, 1)); c.restore(); };
  // Rows exactly like the register's (1400 × 110): the case, then the days left; the urgent ones in blue.
  const row = (x, y, l, d) => { const w = 1400, h = 110, blue = d <= 7; c.fillStyle = blue ? BLUE : '#fff'; c.fillRect(x, y, w, h); c.fillStyle = blue ? '#fff' : INK; fit(l, 58, 620, 900); c.fillText(l, x + 36, y + 75); font(58, 420); c.textAlign = 'right'; c.fillText(W.left(d), x + w - 36, y + 75); c.textAlign = 'left'; return { uv: EUV(x, y, w, h), hot: blue }; };
  W.civil.forEach(([n, d], i) => out.civil.push(row(0, i * 110, n, d)));
  W.criminal.forEach(([n, d], i) => out.criminal.push(row(0, 770 + i * 110, n, d)));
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
  // Round 14: three senators' spreadsheets (500 × 340), each with its own columns; a notebook page on how a case moves (500 × 700); the register's change history (500 × 360).
  out.sheets = W.sheets.map((S, k) => { const x0 = 2050, y0 = 790 + k * 350, w = 500, h = 340, cw = w / S.h.length; c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h); c.fillStyle = '#e3e6ea'; c.fillRect(x0, y0, w, 28); c.fillStyle = '#c4c9d0'; for (let q = 0; q < 6; q++) c.fillRect(x0 + 12 + q * 26, y0 + 8, 18, 12);
    c.fillStyle = '#f1f3f5'; c.fillRect(x0, y0 + 28, w, 40); c.fillStyle = INK; S.h.forEach((t, j) => { fit(t, 20, 650, cw - 12); c.fillText(t, x0 + j * cw + 6, y0 + 56); });
    S.r.forEach((row, r) => { const y = y0 + 68 + r * 44; if (row[row.length - 1] && k !== 1) { c.fillStyle = r === 4 ? '#ffd7d2' : '#fff3bf'; c.fillRect(x0 + (S.h.length - 1) * cw, y, cw, 44); } c.fillStyle = '#2b3142'; row.forEach((t, j) => { fit(t, 19, 450, cw - 12); c.fillText(t, x0 + j * cw + 6, y + 29); }); });
    c.strokeStyle = '#c8ccd2'; c.lineWidth = 1.5; for (let j = 0; j <= S.h.length; j++) { c.beginPath(); c.moveTo(x0 + j * cw, y0 + 28); c.lineTo(x0 + j * cw, y0 + h); c.stroke(); } for (let r = 0; r <= 6; r++) { c.beginPath(); c.moveTo(x0, y0 + 68 + r * 44); c.lineTo(x0 + w, y0 + 68 + r * 44); c.stroke(); }
    return EUV(x0, y0, w, h); });
  { const x0 = 2560, y0 = 790, w = 500, h = 700, F = W.flow; c.fillStyle = '#fbfaf5'; c.fillRect(x0, y0, w, h); c.strokeStyle = '#d5dcef'; c.lineWidth = 2; for (let y = y0 + 92; y < y0 + h; y += 38) { c.beginPath(); c.moveTo(x0 + 20, y); c.lineTo(x0 + w - 20, y); c.stroke(); }
    c.fillStyle = BLUE; fit(F.t, 40, 650, w - 60); c.fillText(F.t, x0 + 30, y0 + 64); c.strokeStyle = BLUE; c.lineWidth = 4;
    F.s.forEach((t, k) => { const y = y0 + 120 + k * 136; c.strokeRect(x0 + 40, y, 250, 76); fit(t, 30, 560, 220); c.fillText(t, x0 + 56, y + 48); if (k < 3) { c.beginPath(); c.moveTo(x0 + 165, y + 82); c.lineTo(x0 + 165, y + 130); c.moveTo(x0 + 153, y + 116); c.lineTo(x0 + 165, y + 130); c.lineTo(x0 + 177, y + 116); c.stroke(); } });
    c.beginPath(); c.ellipse(x0 + 400, y0 + 330, 88, 60, -0.12, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x0 + 312, y0 + 350); c.lineTo(x0 + 296, y0 + 400); c.stroke(); const qw = F.q.split(' '), hf = Math.ceil(qw.length / 2); font(24, 600); c.fillText(qw.slice(0, hf).join(' '), x0 + 338, y0 + 324); c.fillText(qw.slice(hf).join(' '), x0 + 338, y0 + 352);
    out.flow = EUV(x0, y0, w, h); }
  { const x0 = 2560, y0 = 1500, w = 500, h = 360, Lg = W.log; c.fillStyle = '#fff'; c.fillRect(x0, y0, w, h); c.fillStyle = BLUE; c.fillRect(x0, y0, w, 56); c.fillStyle = '#fff'; fit(Lg.t, 28, 650, w - 40); c.fillText(Lg.t, x0 + 22, y0 + 38);
    Lg.i.forEach(([tm, tx], k) => { const y = y0 + 100 + k * 54; c.fillStyle = '#7a8196'; font(22, 500); c.fillText(tm, x0 + 22, y); c.fillStyle = INK; fit(tx, 22, 520, w - 120); c.fillText(tx, x0 + 100, y); });
    c.fillStyle = '#eef0f5'; c.fillRect(x0, y0 + h - 56, w, 56); c.fillStyle = BLUE; c.fillRect(x0 + 22, y0 + h - 38, 16, 20); c.fillStyle = INK; fit(Lg.a, 22, 560, w - 80); c.fillText(Lg.a, x0 + 50, y0 + h - 21);
    out.log = EUV(x0, y0, w, h); }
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
  // Round 15b: the Supreme Court's platform as it opens (560 × 350), its six tools side by side and no one case; a mentor's badge (240 × 340).
  { const x0 = 4, y0 = 2404, w = 560, h = 350, T = W.atHome; c.fillStyle = '#f1f3f7'; c.fillRect(x0, y0, w, h); c.fillStyle = INK; c.fillRect(x0, y0, w, 64);
    c.fillStyle = '#fff'; fit(T.t, 30, 720, 320, 'condensed'); c.fillText(T.t, x0 + 22, y0 + 42); c.fillStyle = '#b9c0d6'; font(17, 480); c.textAlign = 'right'; c.fillText(T.s, x0 + w - 22, y0 + 40); c.textAlign = 'left';
    const cw = (w - 44 - 28) / 3, ch = 112; W.tools.forEach((n, k) => { const x = x0 + 22 + (k % 3) * (cw + 14), y = y0 + 86 + Math.floor(k / 3) * (ch + 14); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, cw, ch, 10); c.fill(); c.fillStyle = '#d5daea'; c.beginPath(); c.roundRect(x + 14, y + 14, 28, 28, 7); c.fill(); c.fillStyle = INK; fit(n, 20, 620, cw - 28); c.fillText(n, x + 14, y + ch - 22); });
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
  return { canvas: cv, ...out };
}
