/* Gegants i castell a partir de les referències: passats a píxels i animats. */
const path = require("path"), fs = require("fs");
const P = require(path.join(process.env.CODIXEL || path.join(__dirname, "..", "..", "..", "codixel-src"), "core", "pixel.js"));
const OUT = path.join(__dirname, "anim"); fs.mkdirSync(OUT, { recursive: true });
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const ramp = (n, hue, sat, l0, l1, shift) => P.hueRamp(n, { hue, shift: shift == null ? 45 : shift, sat, satDrop: 0.3, light: [l0, l1] });
const h1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function save(name, frames, delay, extra) {
  fs.writeFileSync(path.join(OUT, name + ".gif"), Buffer.from(P.gif(frames, { delay, scale: 4 })));
  const step = Math.ceil(frames.length / 8), items = (extra || []).slice();
  frames.forEach((f, i) => { if (i % step === 0) items.push({ buf: f, label: String(i), scale: 2 }); });
  P.save(P.sheet(items, { cols: 3, gap: 4 }), path.join(OUT, name + "-frames.png"));
}

// ───────── GEGANTS: la il·lustració de referència, sense fons i en píxels; cada gegant balla pel seu compte
const W = 150, H = 170;
function plaza(b, t) {
  const sky = ramp(7, 232, 0.5, 0.05, 0.36, 40); b.rect(0, 0, W, H, sky[0]); b.field((x, y) => 1 - y / 112, sky, 0.3);
  for (let i = 0; i < 44; i++) if (((i + Math.floor(t / 5)) % 6) !== 0) b.pset((i * 37) % W, (i * 53) % 60, rgb("#fff0c8"));
  const gold = ramp(4, 44, 0.8, 0.4, 0.9, 20);
  for (let i = 0; i < W; i++) { const y = 12 + Math.round(Math.sin(i / W * Math.PI * 3) * 4); b.pset(i, y, rgb("#24182e")); if (i % 8 === 0) { b.rect(i, y + 1, i + 2, y + 3, gold[3]); b.pset(i, y + 3, gold[1]); } }
  b.rect(0, H - 16, W, H, rgb("#241c30")); for (let i = 0; i < W; i += 3) b.pset(i, H - 16, rgb("#34284a"));
  for (let i = 0; i < 34; i++) { const x = i * 4.6 + 2, y = H - 8 + (i % 3) * 2 + Math.round(Math.sin(t / 6 + i) * 0.6); b.blob(x, y, 2.4, rgb("#100a18")); b.rect(x - 2, y + 2, x + 3, H, rgb("#100a18")); }
}
let gi = P.load(path.join(__dirname, "ref", "gegants.png"));
gi = P.trim(P.removeBg(gi, { tol: 36, erode: 1 }), 0);
const gx0 = 145;                                  // només 3 gegants: el moro del turbant, el rei i la reina
let gs = P.resize(P.crop(gi, gx0, 0, gi.w - gx0, gi.h), 104);
const gq = P.quantize(gs, 28, { dither: true }); gs = P.smoothEdge(P.cleanup(gq.buf, { tol: 20 }));
const cuts = [[0, 42], [42, 73], [73, 104]];
const giants = cuts.map(c => P.crop(gs, c[0], 0, c[1] - c[0], gs.h));
fs.mkdirSync(path.join(__dirname, "art-anim"), { recursive: true }); giants.forEach((g, i) => P.save(g, path.join(__dirname, "art-anim", "gegant" + i + ".png")));
function sway(spr, amp, ph, bob) {
  const o = new P.Buf(spr.w + 16, spr.h + 6);
  for (let y = 0; y < spr.h; y++) { const k = Math.pow(1 - y / spr.h, 1.25), dx = Math.round(amp * k * Math.sin(ph)); for (let x = 0; x < spr.w; x++) { const c = spr.px[y * spr.w + x]; if (c >>> 24) o.pset(x + 8 + dx, y + 3 - Math.round(bob), c); } }
  return o;
}
function gegants(t, N) {
  const b = new P.Buf(W, H); plaza(b, t); const ph = t / N * Math.PI * 2, x0 = Math.round((W - gs.w) / 2), feet = H - 12;
  giants.forEach((g, i) => { const gph = ph + i * 0.3, bob = Math.max(0, Math.sin(ph * 2 + i * 1.7)) * 2.4, s = sway(g, 5, gph, bob), x = x0 + cuts[i][0] - 8; b.sprite(s, x, feet - gs.h - 3); });
  const conf = [rgb("#ffe27a"), rgb("#ff7a5a"), rgb("#7ad0ff"), rgb("#ffffff")];
  for (let k = 0; k < 22; k++) { const p = ((t / N) + k / 22) % 1, x = 8 + h1(k * 5.3) * 134, y = 18 + p * 120; b.pset(x, y, conf[k % 4]); b.pset(x + 1, y, conf[k % 4]); }
  return b;
}
{ const N = 40, fr = []; for (let t = 0; t < N; t++) fr.push(gegants(t, N)); save("gegants-ref", fr, 80, [{ buf: P.resize(P.load(path.join(__dirname, "ref", "gegants.png")), 160), label: "referencia", scale: 1 }, { buf: gs, label: "en pixels", scale: 2 }]); }

// ───────── CASTELL: només els castellers (sense cel ni edificis); la torre es munta pis a pis
const cimg = P.load(path.join(__dirname, "ref", "castell.png"));
const cpoly = [[160, 34], [172, 32], [186, 38], [190, 56], [192, 72], [194, 100], [194, 150], [196, 190], [198, 210], [204, 235], [204, 262], [206, 290], [214, 305], [236, 310], [250, 325], [262, 350], [268, 372], [276, 392], [300, 418], [330, 428], [330, 495], [0, 495], [0, 440], [42, 424], [55, 398], [78, 372], [92, 350], [104, 330], [118, 315], [130, 300], [128, 272], [136, 262], [140, 236], [148, 206], [152, 150], [152, 100], [154, 70], [158, 50]];
const inC = (x, y) => { let c = false; for (let i = 0, j = cpoly.length - 1; i < cpoly.length; j = i++) { const a = cpoly[i], b = cpoly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
let cm = new P.Buf(cimg.w, cimg.h);
for (let y = 0; y < cimg.h; y++) for (let x = 0; x < cimg.w; x++) { const px = cimg.px[y * cimg.w + x], [r, g, b] = P.unpack(px); if (!inC(x, y)) continue; if (b > g + 18 && b > r + 30) continue; if (r > 150 && g > 130 && r - g < 40 && g - b > 35) continue; cm.px[y * cimg.w + x] = px; }
let cs = P.trim(cm, 0); cs = P.resize(cs, 100);
const cq = P.quantize(cs, 32, { dither: true }); cs = P.smoothEdge(P.cleanup(cq.buf, { tol: 20 }));
const CW = cs.w, CH = cs.h;
P.save(cs, path.join(__dirname, "art-anim", "castell.png"));
function castell(t, N) {
  const b = new P.Buf(W, H); plaza(b, t); const build = clamp(t / (N * 0.55), 0, 1), e = build * build * (3 - 2 * build), revealY = Math.round(CH * (1 - e)), x0 = Math.round((W - CW) / 2), y0 = H - CH - 3;
  for (let y = revealY; y < CH; y++) for (let x = 0; x < CW; x++) { const c = cs.px[y * CW + x]; if (c >>> 24) b.pset(x0 + x, y0 + y, c); }
  if (build >= 1) { const ph = (t - N * 0.55) / (N * 0.45), cols = [rgb("#2cc4a0"), rgb("#ffffff"), rgb("#d93a3a"), rgb("#ffe27a")];
    for (let k = 0; k < 50; k++) { const p = (ph + k / 50 * 0.7) % 1, x = x0 - 10 + h1(k * 3.7) * (CW + 20) + Math.sin(p * 9 + k) * 3, y = 6 + p * (H * 0.8); b.rect(x, y, x + 2, y + 1, cols[k % 4]); } }
  return b;
}
{ const N = 48, fr = []; for (let t = 0; t < N; t++) fr.push(castell(t, N)); save("castell-ref", fr, 90, [{ buf: P.resize(cimg, 110), label: "referencia", scale: 1 }, { buf: cs, label: "nomes castellers", scale: 2 }]); }
console.log("ok", gs.w, gs.h, CW, CH);
