/* Drac de correfoc a partir de la foto de referència: cap i coll passats a píxels, cos imaginat amb la paleta de la foto. */
const path = require("path"), fs = require("fs");
const P = require(path.join(process.env.CODIXEL || path.join(__dirname, "..", "..", "..", "codixel-src"), "core", "pixel.js"));
const OUT = path.join(__dirname, "anim"); fs.mkdirSync(OUT, { recursive: true });
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const ramp = (n, hue, sat, l0, l1, shift) => P.hueRamp(n, { hue, shift: shift == null ? 45 : shift, sat, satDrop: 0.3, light: [l0, l1] });
const h1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ── 1. Cap + coll de la foto: retall, màscara, nivells, píxels
const img = P.load(path.join(__dirname, "ref", "drac.png"));
const poly = [[48, 192], [100, 176], [118, 158], [150, 138], [158, 100], [178, 82], [200, 105], [215, 125], [250, 110], [295, 120], [335, 128], [378, 138], [392, 100], [420, 58], [452, 40], [483, 50], [483, 80], [462, 96], [484, 112], [484, 135], [458, 150], [446, 172], [462, 230], [492, 258], [516, 268], [542, 300], [576, 322], [616, 326], [640, 338], [640, 520], [560, 492], [470, 470], [400, 458], [345, 448], [322, 440], [305, 402], [268, 396], [242, 386], [226, 352], [204, 386], [166, 392], [154, 362], [126, 312], [112, 285], [150, 262], [100, 230], [48, 215]].map(p => [p[0] / 2, p[1] / 2]);
const inPoly = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const GG = P.hueRamp(7, { hue: 88, shift: 34, sat: 0.42, satDrop: 0.3, light: [0.04, 0.44] }), RR = P.hueRamp(5, { hue: 4, shift: 14, sat: 0.78, light: [0.16, 0.56] }), IV = P.hueRamp(5, { hue: 42, shift: 14, sat: 0.4, light: [0.5, 0.94] });
let head = P.crop(img, 390, 160, 320, 290);
for (let y = 0; y < head.h; y++) for (let x = 0; x < head.w; x++) {
  const i = y * head.w + x;
  if (!inPoly(x, y)) { head.px[i] = 0; continue; }
  const [r, g, b] = P.unpack(head.px[i]), mx = Math.max(r, g, b), mn = Math.min(r, g, b), lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255, sat = mx ? (mx - mn) / mx : 0;
  let col;
  if (r > 1.45 * g && r > 85) col = RR[Math.max(0, Math.min(RR.length - 1, Math.floor(Math.pow(lum * 2.6, 0.8) * RR.length)))];
  else if (lum > 0.5 && sat < 0.5) col = IV[Math.max(0, Math.min(IV.length - 1, Math.floor((lum - 0.4) * 2.2 * IV.length)))];
  else col = GG[Math.max(0, Math.min(GG.length - 1, Math.floor(Math.pow(Math.min(1, lum * 2.7), 0.85) * GG.length)))];
  head.px[i] = col;
}
let small = P.resize(head, 108);
const q = P.quantize(small, 16, { dither: true }); small = P.smoothEdge(P.cleanup(q.buf, { tol: 20 }));
const SW = small.w, SH = small.h;
const headSpr = new P.Buf(SW, SH); headSpr.sprite(small, 0, 0, true);           // mira cap a la dreta
const BODY = [GG[0], GG[1], GG[2], GG[3], GG[4]];   // mateixa rampa que el cap: cap i cos són d'una peça
const headF = new P.Buf(SW, SH);
for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const c = headSpr.px[y * SW + x]; if (!(c >>> 24)) continue; if (x < 16 && P.bt(x, y) > (x + 1) / 16) continue; headF.pset(x, y, c); }
fs.mkdirSync(path.join(__dirname, "art-anim"), { recursive: true }); P.save(headF, path.join(__dirname, "art-anim", "drac-head.png"));
const RED = ramp(4, 6, 0.7, 0.22, 0.6, 20), WING = ramp(4, 205, 0.22, 0.1, 0.42, 15);
const neckTop = Math.round(338 / 2 * (SW / 320)), neckBot = Math.round(520 / 2 * (SW / 320)), neckR = (neckBot - neckTop) / 2, neckY = (neckBot + neckTop) / 2;
const mouth = [SW - Math.round(24 * SW / 320), Math.round(96 * SW / 320)];

// ── 2. Escena: plaça de nit
const W = 240, H = 150;
function plaza(b, t) {
  const sky = ramp(7, 232, 0.5, 0.05, 0.36, 40); b.rect(0, 0, W, H, sky[0]); b.field((x, y) => 1 - y / 100, sky, 0.3);
  for (let i = 0; i < 46; i++) if (((i + Math.floor(t / 5)) % 6) !== 0) b.pset((i * 37) % W, (i * 53) % 60, rgb("#fff0c8"));
  b.rect(0, 112, W, H, rgb("#241c30")); for (let i = 0; i < W; i += 3) b.pset(i, 112, rgb("#34284a"));
  for (let i = 0; i < 40; i++) { const x = i * 6 + 2, y = 124 + (i % 3) * 3 + Math.round(Math.sin(t / 6 + i) * 0.6); b.blob(x, y, 2.6, rgb("#100a18")); b.rect(x - 2, y + 2, x + 3, H, rgb("#100a18")); }
}
function dragon(t, N) {
  const b = new P.Buf(W, H); plaza(b, t); const ph = t / N * Math.PI * 2;
  const hx = 118 + Math.round(Math.sin(ph) * 1), hy = 22 + Math.round(Math.sin(ph + 0.6) * 2);   // cap
  const nx = hx, ny = hy + neckY;                                                              // inici del coll (a l'esquerra del cap)
  const flap = Math.sin(ph) * 14;
  for (const s of [-1, 1]) {
    const rx = nx - 26 - (s < 0 ? 8 : 0), ry = ny - neckR - 1, fa = flap * (s > 0 ? 1 : 0.8), sc = s > 0 ? 1 : 0.8;
    const tips = [[-30, -48], [-62, -38], [-86, -12]].map(p => [rx + p[0] * sc, ry + p[1] * sc - fa * (0.6 + Math.abs(p[0]) / 90)]);
    const pts2 = [[rx, ry]]; for (let k = 0; k < 3; k++) { pts2.push(tips[k]); if (k < 2) pts2.push([(tips[k][0] + tips[k + 1][0]) / 2 + 3, (tips[k][1] + tips[k + 1][1]) / 2 + 12]); }
    pts2.push([rx - 40, ry + 8]);
    b.poly(pts2, s > 0 ? WING[1] : WING[0]);
    for (const tp of tips) { b.line(rx, ry, tp[0], tp[1], WING[3]); b.pset(tp[0], tp[1], RED[3]); }
    for (let k = 0; k < pts2.length - 1; k++) b.line(pts2[k][0], pts2[k][1], pts2[k + 1][0], pts2[k + 1][1], WING[2]);
  }
  const segs = 44, pts = [];
  for (let i = 0; i < segs; i++) { const u = i / segs, r = Math.max(2.2, neckR * (1 - u * 0.86) + (i < 6 ? 2 : 0)), x = nx + 14 - i * 2.9, y = ny + Math.sin(ph - i * 0.32) * (3 + u * 10) + u * u * 10; pts.push([x, y, r]); }
  for (let i = segs - 1; i >= 0; i--) { const [x, y, r] = pts[i]; b.blob(x, y, r, BODY[1]); b.blob(x - 1, y - 1.5, r * 0.78, BODY[2]); if (i > 9) b.blob(x - 2, y - r * 0.4, r * 0.3, BODY[3]);
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + (i % 2) * 0.45 + 3.6, rr = r * (0.35 + 0.3 * ((i + k) % 2)); b.pset(x + Math.cos(a) * rr, y + Math.sin(a) * rr, BODY[4]); } }
  for (let i = 1; i < segs - 4; i += 2) { const [x, y, r] = pts[i], hh = 3 + r * 0.3; b.poly([[x - 2, y - r + 1], [x + 1, y - r - hh], [x + 3, y - r + 1]], RED[2]); b.poly([[x - 2, y - r + 1], [x + 1, y - r - hh], [x, y - r + 1]], RED[3]); }
  b.sprite(headF, hx, hy);
  const mx = hx + mouth[0], my = hy + mouth[1];
  for (let k = 0; k < 130; k++) { const ph2 = ((t / N) * 2 + k / 130) % 1, ang = -0.35 - h1(k * 3.1) * 0.9, v = 40 + h1(k * 7.7) * 90, px = mx + Math.cos(ang) * v * ph2, py = my + Math.sin(ang) * v * ph2 + 60 * ph2 * ph2;
    const col = ph2 < 0.25 ? rgb("#ffffff") : ph2 < 0.55 ? rgb("#ffe27a") : rgb("#ff9a3a"); b.pset(px, py, col); if (ph2 < 0.5) b.pset(px - Math.cos(ang) * 1.5, py - Math.sin(ang) * 1.5, col); }
  b.blob(mx, my, 6, rgb("#fff4c8"), 0.5, 1.2); b.blob(mx, my, 2.5, rgb("#ffffff"));
  return b;
}
function sheetFrames(name, N, fn, delay) {
  const frames = []; for (let t = 0; t < N; t++) frames.push(fn(t, N));
  fs.writeFileSync(path.join(OUT, name + ".gif"), Buffer.from(P.gif(frames, { delay, scale: 4 })));
  const step = Math.ceil(N / 8), items = [{ buf: P.crop(img, 390, 160, 320, 290), label: "referencia", scale: 1 }, { buf: headSpr, label: "cap en pixels", scale: 3 }];
  frames.forEach((f, i) => { if (i % step === 0) items.push({ buf: f, label: String(i), scale: 2 }); });
  P.save(P.sheet(items, { cols: 3, gap: 4 }), path.join(OUT, name + "-frames.png"));
}
sheetFrames("drac-ref", 40, dragon, 70);
console.log("ok", SW, SH, neckTop, neckBot);
