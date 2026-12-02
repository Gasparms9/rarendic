/* tools/gba-clean.js — passa els sprites de les fites i de les animacions (art/lm*.png, castell, gegants, drac) a un aspecte «GBA»:
   re-quantitzats a 14–16 colors SENSE dither, una mica més saturats i amb vora d'1 px de color fosc (selout), no negre.
   Ús:  CODIXEL=<carpeta de codixel> node tools/gba-clean.js [carpeta-art]
   (és idempotent: es pot repetir sense empitjorar el resultat) */
const path = require("path"), fs = require("fs");
const CODIXEL = process.env.CODIXEL || path.join(__dirname, "..", "..", "codixel-src");
const P = require(path.join(CODIXEL, "core", "pixel.js"));
const ART = process.argv[2] || path.join(__dirname, "..", "art");
const PREV = process.env.PREVIEW;
const sat = (c, k) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map(v => Math.max(0, Math.min(255, Math.round(m + (v - m) * k)))); };
const files = fs.readdirSync(ART).filter(f => /^(lm\d+|castell|gegant\d|drac-head)\.png$/.test(f));
const sheet = [];
for (const f of files) {
  let b = P.load(path.join(ART, f));
  const n = /^lm/.test(f) ? 16 : 14;
  const q = P.quantize(b, n, { dither: false });
  let out = P.cleanup(q.buf, { tol: 60 });
  // més saturació i vora fosca de color (no negre): es recalcula amb la paleta
  for (let i = 0; i < out.px.length; i++) { const c = out.px[i]; if (!(c >>> 24)) continue; const u = P.unpack(c); out.px[i] = P.col(sat(u, 1.16)); }
  P.save(out, path.join(ART, f)); sheet.push({ buf: out, label: f, scale: 2 });
}
if (PREV) P.save(P.sheet(sheet, { cols: 5, gap: 6 }), PREV);
console.log("netejats:", files.length);
