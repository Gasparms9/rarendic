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
  for (let j = 0; j < h; j++) { const t = j / h, hw = Math.max(1, Math.round(w / 2 * (1 - Math.pow(t, 1.3) * 0.62))); for (let i = -hw; i <= hw; i++) { const k = i < -hw * 0.45 ? 3 : i > hw * 0.35 ? 1 : 2; b.pset(cx + i, base - j, ramp[j % 7 === 6 ? Math.max(0, k - 1) : k]); } if (j % 9 === 4 && hw > 1) { b.pset(cx, base - j, DARK); b.pset(cx, base - j - 1, DARK); } }
  if (spike) { for (let k = 0; k < 4; k++) b.pset(cx, base - h - k, GOLD[2]); b.pset(cx - 1, base - h - 2, GOLD[2]); b.pset(cx + 1, base - h - 2, GOLD[2]); }
}
function arch(b, x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const r = w / 2, dx = i - r + 0.5, inside = j >= r ? true : dx * dx + (j - r) * (j - r) <= r * r; if (inside) b.pset(x + i, y + j, DARK); } }
function merlons(b, x, y, w, ramp) { for (let i = 0; i < w; i += 4) { b.rect(x + i, y - 2, x + i + 2, y, ramp[2]); b.pset(x + i, y - 2, ramp[3]); } }
function save(name, b) { P.save(P.selout(b, [150, 140, 170], DARK), path.join(OUT, name + ".png")); }

// Sagrada Família (ronda 4): façana del Naixement amb 4 campanars esvelts en dues parelles (perforats, acaben en un floró bulbós amb mosaic de colors),
// la torre central de Jesús (més alta, amb creu blanca i daurada), la torre de Maria (més baixa, amb estrella) i dues grues grogues d'obra.
// Es dibuixa a la mida final (sense reduir) i es passa per gba-remap amb pocs canvis.
function sagrada() {
  const W = 80, H = 72, b = new P.Buf(W, H), g = H - 1, WARM = ramp(5, 28, 0.62, 0.2, 0.9, 32), YEL = [248, 208, 48], RED = [222, 62, 48], WHT = [255, 248, 224], CRANE = [246, 198, 30], CRANE2 = [190, 140, 20];
  const taper = (t, p, k) => 1 - Math.pow(t, p) * k;
  const shaft = (cx, base, w, h, p, k, dots, seed) => {                                      // columna cònica esvelta amb llum a l'esquerra i perforacions
    for (let j = 0; j < h; j++) {
      const t = j / h, hw = Math.max(1, Math.round(w / 2 * taper(t, p, k)));
      for (let i = -hw; i <= hw; i++) { let c = i <= -hw * 0.4 ? 3 : i >= hw * 0.45 ? 1 : 2; if (j % 6 === 5 && i !== 0) c = Math.max(0, c - 1); b.pset(cx + i, base - j, WARM[c]); }
      if (dots && j % 4 === 2 && j > 6 && hw >= 1) { b.pset(cx, base - j, DARK); if (hw >= 3) { b.pset(cx - 1, base - j, WARM[0]); } }
    }
  };
  const bulb = (cx, top, r, mosaic) => {                                                    // floró bulbós amb mosaic groc/vermell/blanc
    for (let y = -r - 1; y <= r + 1; y++) for (let x = -r; x <= r; x++) { const dx = x / r, dy = y / (r + 1); if (dx * dx + dy * dy <= 1) { const k = (x + y + 20) % 3; b.pset(cx + x, top - r - 1 + y, mosaic ? (k === 0 ? YEL : k === 1 ? RED : WHT) : WARM[3]); } }
    b.pset(cx, top - 2 * r - 2, YEL); b.pset(cx, top - 2 * r - 3, WHT);
  };
  const cross = (cx, top) => { for (let k = 0; k < 8; k++) b.pset(cx, top - k, k % 3 === 2 ? YEL : WHT); b.rect(cx - 2, top - 5, cx + 3, top - 4, WHT); b.pset(cx - 2, top - 5, YEL); b.pset(cx + 2, top - 5, YEL); };
  // torre de Jesús (central, la més alta) i torre de Maria (a la dreta, més baixa)
  shaft(40, g - 16, 12, 34, 1.5, 0.7, true); bulb(40, g - 16 - 34 + 2, 4, true); cross(40, g - 16 - 34 - 8);
  shaft(68, g - 14, 9, 24, 1.5, 0.7, true); bulb(68, g - 14 - 24 + 2, 3, true); b.pset(68, g - 14 - 24 - 9, YEL); b.pset(67, g - 14 - 24 - 8, YEL); b.pset(69, g - 14 - 24 - 8, YEL);
  // façana: cos base amb portals i textura ornamental (files de punts)
  for (let j = 0; j < 20; j++) for (let i = 0; i < 50; i++) { const x = 15 + i; let c = i < 2 ? 3 : i > 46 ? 1 : 2; if (j === 0) c = 4; if ((i + j) % 5 === 0 && j > 3 && j < 18) c = Math.max(0, c - 1); if (j % 6 === 3 && i % 3 === 0 && j > 3) c = Math.min(4, c + 1); b.pset(x, g - j, WARM[c]); }
  for (const [x, w, h] of [[25, 6, 11], [34, 8, 15], [45, 6, 11]]) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const r = w / 2, dx = i - r + 0.5, inside = j >= h - r ? dx * dx + (j - (h - r)) * (j - (h - r)) <= r * r : true; if (inside) b.pset(x + i, g - j, j > h - 3 ? WARM[1] : DARK); }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 7; i++) b.pset(37 + i - 3, g - 20 - j, WARM[2 + ((i + j) & 1) * 1 - (i > 4 ? 1 : 0)]);   // pinacle central de l'arbre de la vida
  // 4 campanars en dues parelles (alts, esvelts, perforats), amb bulb de mosaic
  for (const [cx, h] of [[19, 34], [28, 40], [52, 40], [61, 34]]) { shaft(cx, g - 20, 8, h, 1.7, 0.72, true); bulb(cx, g - 20 - h + 2, 3, true); }
  // grues d'obra (grogues, fines)
  const line = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) b.pset(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); };
  line(5, g, 5, 4, CRANE); line(6, g, 6, 6, CRANE2); line(0, 4, 30, 4, CRANE); line(5, 4, 26, 12, CRANE2); line(26, 4, 26, 20, [90, 90, 90]); b.rect(24, 20, 29, 21, [90, 90, 90]); b.rect(0, 2, 3, 5, CRANE2);
  line(76, g - 8, 76, 24, CRANE); line(77, g - 8, 77, 25, CRANE2); line(56, 24, 79, 24, CRANE); line(66, 24, 76, 30, CRANE2); line(58, 24, 58, 36, [90, 90, 90]);
  P.save(P.selout(b, [240, 190, 120], DARK), path.join(OUT, "lm25.png"));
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
