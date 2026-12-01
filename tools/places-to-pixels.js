/* Fotos amb llicència lliure (Wikimedia Commons) -> sprites pixel-art de les fites, amb codixel. */
const path = require("path"), fs = require("fs");
const P = require(path.join(process.env.CODIXEL || path.join(__dirname, "..", "..", "codixel-src"), "core", "pixel.js"));
const IN = path.join(process.env.REFS || path.join(__dirname, "ref"), "places"), OUT = process.argv[2] || path.join(__dirname, "art-photo");
fs.mkdirSync(OUT, { recursive: true });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// pla: arxiu, km, ample final, retall relatiu [x0,y0,x1,y1], regla de cel
const PLAN = [
  { f: "barceloneta-1", km: 0, w: 130, crop: [0.25, 0, 1, 0.52] },
  { f: "sagrada-4", km: 25, w: 120, crop: [0.02, 0, 0.98, 0.9] },
  { f: "montserrat-2", km: 60, w: 140, crop: [0, 0, 1, 0.8] },
  { f: "poblet-2", km: 110, w: 150, crop: [0, 0, 1, 0.66] },
  { f: "siurana-2", km: 150, w: 130, crop: [0, 0.18, 1, 1] },
  { f: "seuvella-9", km: 200, w: 140, crop: [0, 0.06, 1, 0.92], dark: true },
  { f: "montrebei-1", km: 260, w: 150, crop: [0, 0, 1, 0.8] },
  { f: "aiguestortes-2", km: 320, w: 150, crop: [0, 0, 1, 0.92] },
  { f: "pica-0", km: 400, w: 120, crop: [0.1, 0.06, 0.92, 0.96], bw: true },
  { f: "aran-3", km: 480, w: 140, crop: [0, 0.1, 1, 0.6] },
];
function skyMask(b, bw, dark) {   // flood des de dalt per tots els píxels "de cel": blau o molt clar i poc saturat
  const w = b.w, h = b.h, sky = new Uint8Array(w * h), st = [];
  const isSky = (x, y) => { const [r, g, bl] = P.unpack(b.px[y * w + x]), mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), lum = (r + g + bl) / 3, sat = mx ? (mx - mn) / mx : 0;
    if (dark) return (bl > r + 12 && bl >= g - 4) || (sat < 0.25 && y < h * 0.62 && lum > 40);
    return bw ? lum > 175 : ((bl > r + 8 && bl > 105 && bl >= g - 6) || (lum > 195 && sat < 0.16) || (lum > 150 && sat < 0.1 && y < h * 0.35)); };
  for (let x = 0; x < w; x++) if (isSky(x, 0)) st.push([x, 0]);
  for (let y = 0; y < h * 0.5; y++) { if (isSky(0, y)) st.push([0, y]); if (isSky(w - 1, y)) st.push([w - 1, y]); }
  while (st.length) { const [x, y] = st.pop(); if (x < 0 || y < 0 || x >= w || y >= h || sky[y * w + x] || !isSky(x, y)) continue; sky[y * w + x] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  return sky;
}
const sheet = [];
for (const it of PLAN) {
  let img = P.load(path.join(IN, it.f + ".png")), [x0, y0, x1, y1] = it.crop;
  img = P.crop(img, Math.round(img.w * x0), Math.round(img.h * y0), Math.round(img.w * (x1 - x0)), Math.round(img.h * (y1 - y0)));
  const sky = skyMask(img, it.bw, it.dark); for (let i = 0; i < sky.length; i++) if (sky[i]) img.px[i] = 0;
  img = P.trim(img, 0); let s = P.resize(img, it.w);
  if (it.bw) { const ramp = P.hueRamp(7, { hue: 222, shift: 30, sat: 0.2, light: [0.1, 0.97] }); for (let i = 0; i < s.px.length; i++) { if (!(s.px[i] >>> 24)) continue; const [r, g, b] = P.unpack(s.px[i]); const l = clamp(((r + g + b) / 3 / 255 - 0.12) * 1.25, 0, 0.999); s.px[i] = ramp[Math.floor(l * ramp.length)]; } }
  const FLAT = process.env.FLAT === "1"; const q = P.quantize(s, FLAT ? 13 : 28, { dither: !FLAT }); s = P.smoothEdge(P.cleanup(q.buf, { tol: FLAT ? 70 : 20 }));
  if (FLAT) { s = P.smoothEdge(P.cleanup(s, { tol: 90 })); }
  s = P.selout(s, [120, 100, 130], [30, 22, 44]);
  for (let y = s.h - 10; y < s.h; y++) for (let x = 0; x < s.w; x++) { if (P.bt(x, y) < (y - (s.h - 10)) / 10) s.px[y * s.w + x] = 0; }
  const FW = 14; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const e = Math.min(x, s.w - 1 - x); if (e < FW && P.bt(x, y) > (e + 1) / FW) s.px[y * s.w + x] = 0; }
  P.save(s, path.join(OUT, "lm" + it.km + ".png")); sheet.push({ buf: s, label: it.f + " km" + it.km, scale: 2 });
}
const cand = JSON.parse(fs.readFileSync(path.join(IN, "candidates.json"), "utf8")); let cr = "# Crèdits de les fotos de referència\n\nSprites derivats de fotos de Wikimedia Commons (només com a referència; passades a píxels amb codixel).\n\n";
for (const it of PLAN) { const m = it.f.match(/^(.*)-([0-9]+)$/), c = (cand[m[1]] || [])[+m[2]]; if (c) cr += "- **" + m[1] + "** (km " + it.km + "): " + c.title + " — " + (c.artist || "autor desconegut") + " — " + c.lic + " — " + c.page + "\n"; }
fs.writeFileSync(path.join(OUT, "CREDITS.md"), cr);
P.save(P.sheet(sheet, { cols: 4, gap: 6 }), path.join(OUT, "_sheet.png")); console.log("ok", sheet.length);
