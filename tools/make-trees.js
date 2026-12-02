/* tools/make-trees.js — arbres de la travessa amb codixel (MIT, github.com/mankidev/codixel): P.branchTree (roure, pollancre, olivera)
   i P.conifer (pi, avet), en 3 mides i 3 variants (estiu, tardor, nevat) → art/trees/<tipus>-<mida>-<variant>.png
   Ús:  CODIXEL=<carpeta de codixel> node tools/make-trees.js [carpeta-de-sortida]   (PREVIEW=full.png per a un full de prova)
   Totes les rampes surten de P.hueRamp (fosc → blau/violeta, clar → groc). */
const path = require("path"), fs = require("fs");
const CODIXEL = process.env.CODIXEL || path.join(__dirname, "..", "..", "codixel-src");
const P = require(path.join(CODIXEL, "core", "pixel.js"));
const OUT = process.argv[2] || path.join(__dirname, "..", "art", "trees");
fs.mkdirSync(OUT, { recursive: true });
const ramp = (n, hue, sat, l0, l1, shift) => P.hueRamp(n, { hue, shift: shift == null ? 45 : shift, sat, satDrop: 0.3, light: [l0, l1] });
const BARK = ramp(4, 28, 0.32, 0.1, 0.46, 25), BARK_SNOW = ramp(4, 28, 0.3, 0.08, 0.4, 25);
const LEAF = {
  oak:    { summer: ramp(5, 108, 0.42, 0.1, 0.62), autumn: ramp(5, 30, 0.62, 0.1, 0.62, 35), snow: ramp(5, 128, 0.3, 0.08, 0.5, 40) },
  poplar: { summer: ramp(5, 100, 0.4, 0.1, 0.6), autumn: ramp(5, 44, 0.66, 0.12, 0.64, 30), snow: ramp(5, 128, 0.3, 0.08, 0.5, 40) },
  olive:  { summer: ramp(5, 112, 0.2, 0.14, 0.66, 30), autumn: ramp(5, 70, 0.28, 0.14, 0.62, 30), snow: ramp(5, 120, 0.2, 0.1, 0.56, 40) },
  pine:   { summer: ramp(5, 128, 0.36, 0.07, 0.5), autumn: ramp(5, 112, 0.3, 0.07, 0.48), snow: ramp(5, 135, 0.3, 0.06, 0.46, 40) },
  fir:    { summer: ramp(5, 150, 0.34, 0.06, 0.46), autumn: ramp(5, 140, 0.3, 0.06, 0.44), snow: ramp(5, 145, 0.3, 0.06, 0.44, 40) },
};
const SNOW = ramp(5, 214, 0.16, 0.5, 0.99, 30);
const SIZES = { s: 0, m: 1, l: 2 };
const sheet = [];
function make(type, sz, variant) {
  const f = [0.6, 0.9, 1.25][SIZES[sz]], W = Math.round(44 * f) + 8, H = Math.round(56 * f) + 6, buf = new P.Buf(W, H), cols = LEAF[type][variant], bark = variant === "snow" ? BARK_SNOW : BARK, x = W / 2, base = H - 2, seed = 11 + SIZES[sz] * 7 + type.length * 3;
  if (type === "oak") P.branchTree(buf, { x, base, trunk: 15 * f, width: 2.6 * f, depth: 3, spread: 0.55, up: 0.15, decay: 0.74, clumpR: [4.5 * f, 8 * f], tipClumps: 3, cols, bark, seed, cell: 2.1 });
  else if (type === "poplar") P.branchTree(buf, { x, base, trunk: 10 * f, width: 2.2 * f, depth: 5, spread: 0.34, up: 0.55, decay: 0.8, clumpR: [3.6 * f, 6.4 * f], tipClumps: 3, cols, bark, seed, cell: 2 });
  else if (type === "olive") P.branchTree(buf, { x, base, trunk: 8 * f, width: 2.8 * f, depth: 3, spread: 0.95, up: 0.02, decay: 0.8, jitter: 0.7, lean: 0.12, clumpR: [3.2 * f, 6 * f], tipClumps: 4, cols, bark, seed, cell: 1.9, gaps: 0.18 });
  else if (type === "pine") P.conifer(buf, { x, base, h: 46 * f, rx: 11 * f, cols, bark, width: 1.8 * f, bare: 7 * f, seed });
  else P.conifer(buf, { x, base, h: 50 * f, rx: 7 * f, cols, bark, width: 1.6 * f, bare: 4 * f, seed });
  let out = P.trim(buf, 0);
  out = P.cleanup(P.quantize(out, 12, { dither: false }).buf, { tol: 50 });       // GBA: colors plans, sense dither
  if (variant === "snow") {                                  // neu sobre les cares que miren amunt (+ vora dithered)
    const w = out.w, h = out.h, solid = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && (out.px[yy * w + xx] >>> 24) > 0, snowed = new Set();
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { if (!solid(xx, yy)) continue; const up1 = !solid(xx, yy - 1), up2 = !solid(xx, yy - 2), up3 = !solid(xx, yy - 3); if (up1 || (up2 && (xx + yy) % 2 === 0) || (up3 && (xx * 3 + yy) % 5 === 0 && type !== "poplar")) snowed.add(yy * w + xx); }
    for (const i of snowed) { const xx = i % w, yy = (i / w) | 0; out.px[i] = P.col(SNOW[P.ditherIndex(0.62 + 0.3 * (1 - yy / h) - (solid(xx, yy + 1) && !snowed.has((yy + 1) * w + xx) ? 0.15 : 0), SNOW.length, xx, yy, 0.1)]); }
  }
  out = P.selout(out, cols[3], cols[0]);
  const name = type + "-" + sz + "-" + variant;
  P.save(out, path.join(OUT, name + ".png")); sheet.push({ buf: out, label: name, scale: 2 });
}
for (const t of Object.keys(LEAF)) for (const s of Object.keys(SIZES)) for (const v of ["summer", "autumn", "snow"]) make(t, s, v);
if (process.env.PREVIEW) P.save(P.sheet(sheet, { cols: 9, gap: 6 }), process.env.PREVIEW);
console.log("arbres:", sheet.length);
