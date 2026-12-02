/* tools/make-buildings.js — fites d'edificis dibuixades amb codixel (geometria simple, 4 tons per material, llum des de l'esquerra):
   Sagrada Família (lm25), Monestir de Poblet (lm110) i Seu Vella de Lleida (lm200). Sense fotos. Després passa tools/gba-remap.js.
   Ús:  CODIXEL=<carpeta de codixel> node tools/make-buildings.js [carpeta-de-sortida] */
const path = require("path");
const P = require(path.join(process.env.CODIXEL || path.join(__dirname, "..", "..", "codixel-src"), "core", "pixel.js"));
const OUT = process.argv[2] || path.join(__dirname, "..", "art");
const ramp = (n, hue, sat, l0, l1, shift) => P.hueRamp(n, { hue, shift: shift == null ? 40 : shift, sat, satDrop: 0.3, light: [l0, l1] });
const h1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SAND = ramp(5, 34, 0.4, 0.2, 0.86), STONE = ramp(5, 38, 0.2, 0.2, 0.8), ROOF = ramp(4, 12, 0.55, 0.22, 0.62), GOLD = ramp(3, 44, 0.7, 0.4, 0.8), DARK = [40, 30, 52];
// bloc amb llum a l'esquerra: columna clara, cos, columna fosca, filera superior clara; juntes de pedra
function block(b, x, y, w, h, ramp, seed) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let k = i === 0 ? 3 : i >= w - 2 ? 1 : 2; if (j === 0) k = Math.min(4, k + 1); if (((j + (i >> 2)) % 5 === 0) && i > 0 && i < w - 1 && h1(seed + i + j * 3) > 0.35) k = Math.max(0, k - 1); b.pset(x + i, y + j, ramp[k]); }
}
function tower(b, cx, base, w, h, ramp, spike) {              // torre cònica/esglaonada
  for (let j = 0; j < h; j++) { const t = j / h, hw = Math.max(1, Math.round(w / 2 * (1 - Math.pow(t, 1.3) * 0.82))); for (let i = -hw; i <= hw; i++) { const k = i < -hw * 0.45 ? 3 : i > hw * 0.35 ? 1 : 2; b.pset(cx + i, base - j, ramp[j % 7 === 6 ? Math.max(0, k - 1) : k]); } if (j % 9 === 4 && hw > 1) { b.pset(cx, base - j, DARK); b.pset(cx, base - j - 1, DARK); } }
  if (spike) { for (let k = 0; k < 4; k++) b.pset(cx, base - h - k, GOLD[2]); b.pset(cx - 1, base - h - 2, GOLD[2]); b.pset(cx + 1, base - h - 2, GOLD[2]); }
}
function arch(b, x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const r = w / 2, dx = i - r + 0.5, inside = j >= r ? true : dx * dx + (j - r) * (j - r) <= r * r; if (inside) b.pset(x + i, y + j, DARK); } }
function merlons(b, x, y, w, ramp) { for (let i = 0; i < w; i += 4) { b.rect(x + i, y - 2, x + i + 2, y, ramp[2]); b.pset(x + i, y - 2, ramp[3]); } }
function save(name, b) { P.save(P.selout(b, [150, 140, 170], DARK), path.join(OUT, name + ".png")); }

function sagrada() {
  const W = 118, H = 140, b = new P.Buf(W, H), g = H - 1;
  block(b, 8, g - 34, 100, 34, SAND, 1); merlons(b, 8, g - 34, 100, SAND);
  for (let k = 0; k < 6; k++) arch(b, 16 + k * 16, g - 22, 6, 22);
  block(b, 14, g - 74, 90, 44, SAND, 4); merlons(b, 14, g - 74, 90, SAND);
  const TW = [[22, 66, 13], [38, 84, 13], [54, 98, 15], [64, 112, 10], [76, 98, 15], [92, 84, 13], [108, 66, 12]];
  for (const t of TW) tower(b, t[0], g - 30, t[2], t[1], SAND, true);
  for (const t of TW) for (let j = 0; j < 3; j++) b.pset(t[0], g - 30 - t[1] * (0.25 + j * 0.2), DARK);
  for (let i = 0; i < 4; i++) b.rect(61 + i * 0, g - 130 + i, 66 + i * 0, g - 129 + i, GOLD[1 + (i % 2)]);   // creu del cimbori central
  b.rect(63, g - 130, 64, g - 122, GOLD[2]); b.rect(60, g - 127, 67, g - 126, GOLD[2]);
  save("lm25", b);
}
function poblet() {
  const W = 150, H = 80, b = new P.Buf(W, H), g = H - 1;
  block(b, 6, g - 26, 138, 26, STONE, 5); merlons(b, 6, g - 26, 138, STONE);
  for (const t of [[8, 44], [62, 52], [124, 40]]) { block(b, t[0], g - t[1], 16, t[1], STONE, t[0]); merlons(b, t[0], g - t[1], 16, STONE); for (let j = 0; j < 3; j++) { b.pset(t[0] + 7, g - t[1] + 8 + j * 9, DARK); b.pset(t[0] + 8, g - t[1] + 8 + j * 9, DARK); } }
  for (const x of [10, 64, 126]) { const top = x === 64 ? g - 52 : x === 10 ? g - 44 : g - 40; for (let j = 0; j < 12; j++) { const hw = Math.round(8 * (1 - j / 12)); for (let i = -hw; i <= hw; i++) b.pset(x + 7 + i, top - j - 1, ROOF[i < -hw * 0.3 ? 3 : 2 - (j % 4 === 3 ? 1 : 0)]); } }
  block(b, 84, g - 44, 34, 20, SAND, 9);                                                                 // església
  for (let i = 0; i < 38; i++) { const hh = Math.round(13 * (1 - Math.abs(i - 19) / 20)); for (let j = 0; j < hh; j++) b.pset(83 + i, g - 44 - j - 1, ROOF[i < 19 ? 3 : 2]); }
  arch(b, 96, g - 44 + 4, 8, 14); arch(b, 32, g - 15, 10, 15);
  save("lm110", b);
}
function seu() {
  const W = 128, H = 92, b = new P.Buf(W, H), g = H - 1;
  for (let i = 0; i < W; i++) { const h = Math.round(18 * Math.pow(Math.max(0, 1 - Math.pow((i - 64) / 64, 2)), 0.6)) + 4; for (let j = 0; j < h; j++) b.pset(i, g - j, SAND[j > h - 3 ? 3 : i < 40 ? 2 : 1]); }  // turó
  block(b, 22, g - 38, 84, 20, SAND, 3); merlons(b, 22, g - 38, 84, SAND); for (let k = 0; k < 9; k++) arch(b, 28 + k * 9, g - 32, 4, 9);
  block(b, 84, g - 76, 18, 58, SAND, 7); merlons(b, 84, g - 76, 18, SAND);                                 // campanar
  for (let j = 0; j < 3; j++) { arch(b, 90, g - 70 + j * 16, 6, 10); }
  for (let j = 0; j < 10; j++) { const hw = Math.round(9 * (1 - j / 10)); for (let i = -hw; i <= hw; i++) b.pset(93 + i, g - 77 - j, ROOF[i < -hw * 0.3 ? 3 : 2]); }
  block(b, 40, g - 52, 28, 16, SAND, 11); for (let i = 0; i < 30; i++) { const hh = Math.round(8 * (1 - Math.abs(i - 15) / 16)); for (let j = 0; j < hh; j++) b.pset(39 + i, g - 52 - j - 1, ROOF[i < 15 ? 3 : 2]); }
  save("lm200", b);
}
sagrada(); poblet(); seu();
console.log("edificis: lm25, lm110, lm200");
