/* tools/gba-remap.js — ronda 3: UN sol estil per a totes les fites i personatges de plaça.
   · fites (lm*.png): reduïdes a alçada <= 72 px (0,45 H), 12 colors sense dither, 25 % cap al color de l'horitzó (perspectiva atmosfèrica),
     una mica més saturades i amb vora fosca de color (selout, no negra);
   · gegants i castell: mostrejats a mida humana (gegants 58 px, castell 82 px) i re-quantitzats.
   Ús:  CODIXEL=<carpeta de codixel> node tools/gba-remap.js [carpeta-art]   (PREVIEW=full.png per a un full de prova) */
const path = require("path"), fs = require("fs");
const CODIXEL = process.env.CODIXEL || path.join(__dirname, "..", "..", "codixel-src");
const P = require(path.join(CODIXEL, "core", "pixel.js"));
const ART = process.argv[2] || path.join(__dirname, "..", "art"), SRC = process.env.SRC || ART;
const HORIZON = [196, 214, 238];
const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const sat = (c, k) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map(v => Math.max(0, Math.min(255, Math.round(m + (v - m) * k)))); };
// reducció per caixa amb pes d'alfa (alfa binari al final)
function down(b, nw, nh) {
  const out = new P.Buf(nw, nh), fx = b.w / nw, fy = b.h / nh;
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
    let r = 0, g = 0, bl = 0, a = 0, n = 0;
    for (let sy = Math.floor(y * fy); sy < Math.min(b.h, Math.ceil((y + 1) * fy)); sy++) for (let sx = Math.floor(x * fx); sx < Math.min(b.w, Math.ceil((x + 1) * fx)); sx++) { const c = b.px[sy * b.w + sx]; n++; if (c >>> 24) { const u = P.unpack(c); r += u[0]; g += u[1]; bl += u[2]; a++; } }
    if (a > n * 0.5) out.px[y * nw + x] = P.col([Math.round(r / a), Math.round(g / a), Math.round(bl / a)]);
  }
  return out;
}
function remap(name, o) {
  const b = P.load(path.join(SRC, name + ".png")), f = Math.min(1, o.maxH / b.h), nh = Math.max(8, Math.round(b.h * f)), nw = Math.max(6, Math.round(b.w * f * (o.wx || 1)));
  let s = f < 1 || o.wx ? down(b, nw, nh) : b;
  const q = P.quantize(s, o.n || 12, { dither: false }); s = P.cleanup(q.buf, { tol: o.tol || 60 });
  for (let i = 0; i < s.px.length; i++) { const c = s.px[i]; if (!(c >>> 24)) continue; let u = P.unpack(c); if (o.haze) u = mixc(u, HORIZON, o.haze); s.px[i] = P.col(sat(u, 1.22)); }
  s = P.selout(s, [118, 108, 150], [42, 34, 74]);
  P.save(s, path.join(ART, name + ".png")); return { buf: s, label: name, scale: 2 };
}
const sheet = [];
for (const k of [25, 60, 110, 150, 200, 260, 320, 400]) sheet.push(remap("lm" + k, { maxH: k === 25 || k === 260 ? 78 : 72, n: k === 25 ? 15 : 13, haze: 0.1 }));
sheet.push(remap("gegant0", { maxH: 58, n: 12, wx: 1.15 }), remap("gegant1", { maxH: 58, n: 12, wx: 1.15 }), remap("gegant2", { maxH: 58, n: 12, wx: 1.15 }));
sheet.push(remap("castell", { maxH: 82, n: 12, wx: 1 }));
if (process.env.PREVIEW) P.save(P.sheet(sheet, { cols: 6, gap: 6 }), process.env.PREVIEW);
console.log("remapats:", sheet.length);
