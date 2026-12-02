/* tools/make-art.js — genera els sprites de les fites a art/*.png amb codixel (MIT, github.com/mankidev/codixel).
   Ús:  CODIXEL=<carpeta de codixel> node tools/make-art.js [carpeta-de-sortida]
   Roca amb ombrejat real (rockHeight + surface), rampes amb canvi de to (hueRamp), llum des de dalt a l'esquerra,
   neu/vegetació sobre les cares que miren amunt, dither només a la unió de bandes i contorn de vora (rimLight + selout). */
const path = require("path"), fs = require("fs");
const CODIXEL = process.env.CODIXEL || path.join(__dirname, "..", "..", "codixel-src");
const P = require(path.join(CODIXEL, "core", "pixel.js"));
const OUT = process.argv[2] || path.join(__dirname, "..", "art");
const PREV = process.env.PREVIEW || null;
fs.mkdirSync(OUT, { recursive: true });
const h1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const done = [];
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];   // codixel vol arrays/enters, no text hex
const save = (name, buf) => { P.save(buf, path.join(OUT, name + ".png")); done.push({ buf, label: name, scale: 3 }); };
const ramp = (n, hue, sat, l0, l1, shift) => P.hueRamp(n, { hue, shift: shift == null ? 45 : shift, sat, satDrop: 0.3, light: [l0, l1] });

// Massís genèric: perfil(x) → [alçada, costat]; roca amb esquerdes, neu/vegetació a les cares que miren amunt
function massif(W, H, profile, o) {
  const b = new P.Buf(W, H), hs = [], side = [];
  for (let x = 0; x < W; x++) { const r = profile(x); hs[x] = Array.isArray(r) ? r[0] : r; side[x] = Array.isArray(r) ? r[1] : 0; }
  const mask = (x, y) => y >= H - hs[x];
  const cols = o.cols, rock = P.rockHeight(o.rock || { sx: 14, sy: 18, seed: 3, crack: 0.13, tilt: 1.2, warp: 8, sub: 0.5 });
  P.surface(b, { height: rock, cols, moss: o.moss, mossUp: o.mossUp == null ? 0.3 : o.mossUp, mossCut: o.mossCut == null ? 0.58 : o.mossCut, mask, relief: o.relief || 3.2,
    light: [-0.55, -0.5, 0.6], gain: o.gain || 1.05, dither: 0.12,
    shade: (x, y) => { const top = H - hs[x], dep = (y - top) / Math.max(1, hs[x]); return Math.max(0.32, 1.12 - (o.side == null ? 0.34 : o.side) * side[x] - 0.28 * dep + (y < top + 2 ? 0.22 : 0)); } });
  if (o.after) o.after(b, hs);
  return P.selout(P.rimLight(b, cols), cols[3], cols[0]);
}
const house = (b, x, y, w, h, wall, roof, dark) => { b.rect(x, y, x + w, y + h, wall[2]); b.rect(x, y, x + 1, y + h, wall[3]); b.rect(x + w - 1, y, x + w, y + h, wall[1]);
  for (let i = 0; i < w + 1; i++) { const rh = Math.round(3 * (1 - Math.abs(i - w / 2) / (w / 2 + 1))); for (let j = 0; j <= rh; j++) b.pset(x + i, y - j, roof[i < w / 2 ? 2 : 1]); }
  b.pset(x + Math.floor(w / 2), y + 3, dark); b.pset(x + Math.floor(w / 2), y + 4, dark); };

// ── Montserrat: massís de pilars de conglomerat
function montserrat() {
  const W = 150, H = 132, fingers = [];
  for (let i = 0; i < 30; i++) { const cx = 6 + i * 4.6 + (h1(i * 3.7) - 0.5) * 3, mid = 1 - Math.abs(cx - 75) / 75; fingers.push([cx, 3.2 + h1(i * 1.3) * 4.2, 26 + mid * 58 + h1(i * 5.1) * 34 * (0.3 + mid)]); }
  const sand = ramp(4, 30, 0.3, 0.3, 0.8, 20);
  save("lm60", massif(W, H, (x) => { let best = 18 + 4 * h1(Math.floor(x / 3)), bs = 0; for (const F of fingers) { const d = (x - F[0]) / F[1]; if (Math.abs(d) < 1) { const v = F[2] * Math.pow(Math.sqrt(1 - d * d), 0.5); if (v > best) { best = v; bs = d; } } } return [best, bs]; },
    { cols: ramp(6, 22, 0.42, 0.13, 0.74), moss: ramp(4, 100, 0.34, 0.12, 0.38, 30), rock: { sx: 9, sy: 34, seed: 5, crack: 0.14, tilt: 1.1, warp: 6, sub: 0.5 },
      after: (b) => { const mx = 62, my = H - 52; b.rect(mx, my, mx + 18, my + 10, sand[2]); b.rect(mx, my, mx + 4, my + 10, sand[3]); b.rect(mx + 14, my, mx + 18, my + 10, sand[1]); for (let i = 0; i < 4; i++) { b.pset(mx + 3 + i * 4, my + 4, sand[0]); b.pset(mx + 3 + i * 4, my + 5, sand[0]); } b.rect(mx + 6, my - 5, mx + 12, my, sand[3]); } }));
}
// ── Pica d'Estats: cim rocós amb neu i bandera
function pica() {
  const W = 156, H = 124; let tx = 0, th = 0;
  save("lm400", massif(W, H, (x) => { const peaks = [[78, 112, 56], [38, 76, 40], [122, 84, 44]]; let best = 6; for (const p of peaks) { const d = Math.abs(x - p[0]) / p[2]; if (d < 1) best = Math.max(best, p[1] * Math.pow(1 - d, 0.95) + (P.fbm(x * 0.17, 0, 3, 9) - 0.5) * 20 * (1 - d)); } if (best > th) { th = best; tx = x; } return [Math.max(0, best), (x - 78) / 70]; },
    { cols: ramp(6, 225, 0.2, 0.12, 0.7), moss: ramp(5, 215, 0.22, 0.52, 0.98, 20), mossUp: 0.1, mossCut: 0.26, rock: { sx: 20, sy: 22, seed: 8, crack: 0.12, tilt: 1.5, warp: 9, sub: 0.5 }, relief: 3.8,
      after: (b) => { const ty = H - th; for (let j = 0; j < 13; j++) b.pset(tx, ty - j, rgb("#5a3a30")); for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) b.pset(tx + 1 + i, ty - 13 + j, j % 2 ? rgb("#d03c3c") : rgb("#ffd860")); } }));
}
// ── Siurana: cingle amb el poble a dalt de tot
function siurana() {
  const W = 156, H = 116, top = 74, cols = ramp(6, 28, 0.26, 0.13, 0.72), wall = ramp(4, 32, 0.3, 0.32, 0.86, 20), roof = ramp(3, 12, 0.5, 0.28, 0.58, 20);
  save("lm150", massif(W, H, (x) => { if (x < 74) return [top + 3 * (P.fbm(x * 0.1, 1, 2, 4) - 0.5), (x < 8 ? 0.2 : 0)]; if (x < 80) return [top - (x - 74) * 0.9, 0]; return [20 + 5 * P.fbm(x * 0.08, 0, 2, 6), 0.1]; },
    { cols, moss: ramp(4, 90, 0.3, 0.14, 0.4, 30), mossUp: 0.35, mossCut: 0.55, rock: { sx: 11, sy: 38, seed: 2, crack: 0.15, tilt: 1.0, warp: 5, sub: 0.55 }, side: 0.12,
      after: (b) => { const gy = H - top; for (let k = 0; k < 8; k++) house(b, 4 + k * 9 + (k % 2) * 2, gy - 7 - (k % 3), 7 + (k % 3), 7 + (k % 3), wall, roof, wall[0]); b.rect(72, gy - 22, 78, gy, wall[2]); b.rect(72, gy - 22, 74, gy, wall[3]); for (let j = 0; j < 4; j++) b.pset(75, gy - 20 + j * 4, wall[0]);
        for (let i = 0; i < 60; i++) { const ty = H - 18 - Math.round(P.fbm(100 + i * 0.1, 0, 2, 6) * 5); if (i % 4 === 0) { b.rect(86 + i, ty - 5, 86 + i + 4, ty, rgb("#46685a")); b.rect(86 + i, ty - 5, 86 + i + 1, ty, rgb("#6a8c70")); } } } }));
}
// ── Mont-rebei: congost amb perspectiva. Dues parets altes que convergeixen cap a un punt de fuga, estrats que hi conflueixen,
//    esquerdes (rockHeight + surface), vegetació penjant, riu turquesa en V que s'endinsa i passera penjada amb catenària.
function montrebei() {
  const W = 176, H = 124, VX = 88, TOPV = 54, WLV = 84, WLB = H - 4;           // punt de fuga a (VX, ~TOPV..WLV)
  const cols = ramp(6, 28, 0.2, 0.12, 0.74), shadow = ramp(6, 230, 0.2, 0.1, 0.5), moss = ramp(4, 100, 0.34, 0.12, 0.4, 30), turq = ramp(6, 178, 0.5, 0.16, 0.8, 30);
  const b = new P.Buf(W, H), hf = P.rockHeight({ sx: 9, sy: 26, seed: 7, crack: 0.14, tilt: 1.2, warp: 6, sub: 0.55 });
  const edges = (x) => { const u = Math.min(1, Math.abs(x - VX) / VX), top = TOPV * Math.pow(1 - u, 1.12) - 6 * u, wl = WLV + (WLB - WLV) * Math.pow(u, 0.9); return { u, top, wl }; };
  // paret: coordenades de la cara (u = distància al fugat, v = alçada normalitzada) → textura amb perspectiva
  for (const side of [-1, 1]) {
    const inside = (x, y) => { if (side < 0 ? x >= VX - 3 : x < VX + 3) return false; const e = edges(x); return y >= e.top && y < H; };
    const wh = (x, y) => { const e = edges(x), v = (y - e.top) / Math.max(1, e.wl - e.top), tx = 1 / (0.12 + 0.88 * e.u); return hf(tx * 20 * side + (side > 0 ? 40 : 0), v * 70 + (1 - e.u) * 4) + Math.sin(v * 34 + (x < VX ? 0.4 : 1.3)) * 0.12; };   // estrats que conflueixen
    P.surface(b, { height: wh, cols: side < 0 ? cols : shadow, moss, mossUp: 0.15, mossCut: 0.6, mask: inside, relief: 3.4, light: [-0.5, -0.6, 0.6], gain: side < 0 ? 1.1 : 0.88, dither: 0.14,
      shade: (x, y) => { const e = edges(x); return Math.max(0.35, 1.08 - 0.5 * (1 - e.u) * 0.7 - 0.3 * ((y - e.top) / Math.max(1, e.wl - e.top))); } });
  }
  // fons: boirina blava a l'escletxa i serralada llunyana
  for (let y = TOPV - 4; y < WLV + 1; y++) for (let x = VX - 4; x <= VX + 4; x++) if (!(b.get(x, y) >>> 24)) b.pset(x, y, turq[P.band(0.75 - (y - TOPV) / 80, 6, x, y)]);
  // riu en V (turquesa) que s'estreny cap al punt de fuga, amb ones i reflex
  for (let y = WLV - 2; y < H; y++) { const t = (y - WLV) / (H - WLV), half = 2 + 54 * Math.pow(Math.max(0, t), 0.95); for (let x = Math.round(VX - half); x <= Math.round(VX + half); x++) { const e = Math.abs(x - VX) / half, wave = Math.sin(y * 1.6 + x * 0.35 + Math.sin(x * 0.2) * 2) * 0.5 + 0.5, l = 0.62 - e * 0.28 + wave * 0.13 + (h1(x * 1.7 + y * 3.3) > 0.94 ? 0.22 : 0) - (1 - t) * 0.08; b.pset(x, y, turq[P.band(P.clamp(l), 6, x, y)]); } }
  // vegetació penjant i arbustos als cants
  const g = ramp(4, 105, 0.36, 0.1, 0.42, 30);
  for (let k = 0; k < 42; k++) { const side = k % 2 ? 1 : -1, u = 0.12 + h1(k * 3.1) * 0.8, x = Math.round(VX + side * VX * u), e = edges(x), len = 3 + Math.floor(h1(k * 7.7) * 9); for (let j = 0; j < len; j++) b.pset(x + (j % 3 === 2 ? 1 : 0), Math.round(e.top + 1 + j), g[1 + ((j + k) % 3)]); }
  for (let k = 0; k < 24; k++) { const x = 6 + k * 7 + (k % 3) * 2; if (Math.abs(x - VX) < 8) continue; const e = edges(x), y = Math.round(e.wl) - 1; for (let j = 0; j < 4; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + j < 5) b.pset(x + i, y - j, g[(i + j) & 1 ? 2 : 1]); }
  // passera penjada (catenària) de paret a paret, amb cables i tauladets
  const wood = ramp(4, 30, 0.4, 0.18, 0.62, 20), xa = 12, xb = W - 12, ya = 46, yb = 44;
  for (let x = xa; x <= xb; x++) { const t = (x - xa) / (xb - xa), cat = Math.cosh((t - 0.5) * 2.6) - 1, y = Math.round(lerpv(ya, yb, t) + (1 - (cat / (Math.cosh(1.3) - 1))) * 9); b.pset(x, y, wood[3]); b.pset(x, y + 1, wood[1]); if ((x - xa) % 5 === 2) for (let j = 2; j < 4; j++) b.pset(x, y + j, wood[2]); }
  save("lm260", P.selout(b, cols[3], cols[0]));
}
const lerpv = (a, b, t) => a + (b - a) * t;
// ── Aigüestortes: cims nevats, estany i avets
function aiguestortes() {
  const W = 168, H = 92, cols = ramp(6, 218, 0.16, 0.14, 0.7);
  save("lm320", massif(W, H, (x) => [Math.max(6, 20 + 56 * Math.pow(P.fbm(x * 0.05 + 4, 2, 4, 7), 1.35) - Math.abs(x - 84) * 0.12), (x - 84) / 90],
    { cols, moss: ramp(5, 215, 0.2, 0.55, 0.98, 20), mossUp: 0.12, mossCut: 0.3, rock: { sx: 18, sy: 20, seed: 6, crack: 0.12, tilt: 1.4, warp: 8, sub: 0.5 }, relief: 3.6,
      after: (b) => { const lake = ramp(5, 200, 0.45, 0.22, 0.74), pine = ramp(4, 150, 0.35, 0.1, 0.4, 30);
        for (let y = 62; y < H; y++) for (let x = 6; x < W - 6; x++) { const k = (x - 84) / 78, j = (y - 77) / 15; if (k * k + j * j < 1) b.pset(x, y, lake[P.band(0.5 - j * 0.18 + (((x + y * 2) % 7 === 0) ? 0.2 : 0) + (h1(x * 0.3 + y) - 0.5) * 0.1, 5, x, y)]); }
        for (let t = 0; t < 28; t++) { const px = 4 + t * 6 + (t % 3) * 2, py = 70 + (t % 4) * 2 + ((t > 8 && t < 20) ? 14 : 0); if (py > H - 2) continue; for (let yy = 0; yy < 13; yy++) { const half = Math.floor((13 - yy) / 4); for (let i = -half; i <= half; i++) b.pset(px + i, py - yy + 4, pine[i <= 0 ? 2 : 0]); } } } }));
}
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;   // p. ex. ONLY=montrebei per no tocar la resta d'sprites
for (const [n, f] of Object.entries({ montserrat, pica, siurana, montrebei, aiguestortes })) if (!ONLY || ONLY.includes(n)) f();
if (PREV) P.save(P.sheet(done, { cols: 3, gap: 8 }), PREV);
console.log("fet:", done.map(d => d.label).join(", "));
