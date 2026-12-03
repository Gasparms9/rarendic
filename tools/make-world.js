/* tools/make-world.js — fites del món (després de la sortida catalana), dibuixades amb codixel: geometria simple, llum des de l'esquerra.
   París (lm110), Roma (lm150), Giza (lm200), Agra (lm260), Gran Muralla (lm320), Fuji (lm400), Nova York (lm480).
   Ús:  CODIXEL=<carpeta de codixel> node tools/make-world.js [carpeta-de-sortida]  (no cal passar gba-remap) */
const path = require("path");
const P = require(path.join(process.env.CODIXEL || path.join(__dirname, "..", "..", "codixel-src"), "core", "pixel.js"));
const OUT = process.argv[2] || path.join(__dirname, "..", "art");
const ramp = (n, hue, sat, l0, l1) => P.hueRamp(n, { hue, shift: 36, sat, satDrop: 0.3, light: [l0, l1] });
const DARK = [40, 30, 52], WHITE = ramp(5, 40, 0.12, 0.45, 0.97), SAND = ramp(5, 38, 0.55, 0.28, 0.86), STONE = ramp(5, 32, 0.28, 0.24, 0.82),
  IRON = ramp(5, 22, 0.42, 0.18, 0.62), RED = ramp(4, 10, 0.55, 0.22, 0.62), GREEN = ramp(4, 120, 0.35, 0.2, 0.62), COPPER = ramp(5, 165, 0.4, 0.28, 0.82), BLUE = ramp(5, 222, 0.38, 0.3, 0.78);
const sheet = [];
function make(name, W, H, fn) {
  const b = new P.Buf(W, H), g = H - 1;
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) b.pset(x, y, c); };
  const rect = (x, y, w, h, r) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, r[i === 0 || j === 0 ? 3 : i >= w - 2 ? 1 : 2]); };
  const line = (x0, y0, x1, y1, c) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };
  const arch = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const r = w / 2, dx = i - r + 0.5; if (j >= r || dx * dx + (j - r) * (j - r) <= r * r) set(x + i, y + j, c || DARK); } };
  const dome = (cx, base, r, h, rp) => { for (let j = 0; j <= h; j++) { const t = j / h, hw = Math.round(r * Math.sqrt(Math.max(0, 1 - t * t)) * (j < 3 ? 0.9 : 1)); for (let i = -hw; i <= hw; i++) set(cx + i, base - j, rp[i < -hw * 0.4 ? 4 : i > hw * 0.4 ? 1 : 3]); } };
  fn({ W, H, g, set, rect, line, arch, dome });
  const out = P.selout(b, [150, 140, 170], DARK); P.save(out, path.join(OUT, name + ".png")); sheet.push({ buf: out, label: name, scale: 3 });
}
// Torre Eiffel
make("lm110", 58, 82, ({ g, set, line, rect }) => {
  const hw = y => y < 24 ? 25 - y * 0.55 : y < 46 ? 11.5 - (y - 24) * 0.3 : Math.max(1, 5 - (y - 46) * 0.14);
  for (let y = 0; y < 74; y++) {
    const w = Math.round(hw(y)), leg = y < 24 ? Math.max(3, 7 - y * 0.12) : y < 46 ? 3 : w;
    for (let i = -w; i <= w; i++) { const edge = Math.abs(i) > w - leg, lattice = y >= 24 && y < 46 && ((i + y) % 4 === 0 || (i - y) % 4 === 0); if (edge || lattice) set(29 + i, g - y, IRON[i < -w * 0.3 ? 4 : i > w * 0.4 ? 1 : 2]); }
  }
  for (let x = -14; x <= 14; x++) { const y = Math.round(17 * Math.sqrt(1 - (x / 14) * (x / 14))); set(29 + x, g - y, IRON[3]); set(29 + x, g - y + 1, IRON[2]); }
  for (const [y, w] of [[22, 15], [45, 7], [70, 3]]) rect(29 - w, g - y - 2, w * 2 + 1, 3, IRON);
  line(29, g - 74, 29, g - 81, IRON[3]);
});
// Coliseu
make("lm150", 120, 62, ({ g, set, rect, arch }) => {
  for (let x = 6; x < 114; x++) {
    const top = x < 62 ? 52 : x < 72 ? 52 - (x - 62) * 1.6 : 36 - ((x >> 2) % 3);
    for (let y = 0; y < top; y++) set(x, g - y, SAND[x < 22 ? 4 : x > 98 ? 1 : y % 12 === 11 ? 4 : y % 12 === 10 ? 1 : 2]);
  }
  for (let row = 0; row < 3; row++) for (let x = 10; x < 108; x += 9) { if (row === 2 && x > 66) continue; arch(x, g - 11 - row * 12, 5, row ? 8 : 11); }
  for (let x = 12; x < 58; x += 9) rect(x, g - 47, 3, 4, [DARK, DARK, DARK, DARK]);
});
// Piràmides de Giza
make("lm200", 140, 66, ({ g, set }) => {
  const pyr = (cx, half, h) => { for (let y = 0; y < h; y++) { const w = Math.round(half * (1 - y / h)); for (let i = -w; i <= w; i++) { let k = i < w * 0.15 ? 3 : 1; if (y % 4 === 3) k -= 1; if (y > h * 0.84) k = i < w * 0.15 ? 4 : 2; set(cx + i, g - y, SAND[k]); } } };
  pyr(104, 34, 44); pyr(24, 23, 29); pyr(62, 46, 62);
});
// Taj Mahal
make("lm260", 118, 76, ({ g, set, rect, arch, dome, line }) => {
  rect(4, g - 7, 110, 8, STONE);
  for (const x of [8, 22, 92, 106]) { const h = x === 8 || x === 106 ? 50 : 40; rect(x, g - 7 - h, 4, h, WHITE); for (const t of [0.5, 1]) rect(x - 1, g - 7 - Math.round(h * t), 6, 2, WHITE); dome(x + 2, g - 8 - h, 3, 5, WHITE); }
  rect(32, g - 35, 54, 28, WHITE); rect(47, g - 40, 24, 33, WHITE); arch(52, g - 34, 14, 27, WHITE[1]); arch(55, g - 28, 8, 21);
  for (const x of [35, 74]) for (const y of [31, 19]) arch(x, g - y, 8, 10, WHITE[1]);
  rect(49, g - 45, 20, 6, WHITE); dome(59, g - 46, 14, 21, WHITE); line(59, g - 67, 59, g - 73, [240, 200, 70]);
  for (const x of [40, 78]) { rect(x - 4, g - 40, 9, 5, WHITE); dome(x, g - 41, 6, 8, WHITE); }
});
// Gran Muralla
make("lm320", 150, 70, ({ g, set, rect }) => {
  const hill = x => Math.round(14 + 20 * Math.exp(-Math.pow((x - 48) / 26, 2)) + 30 * Math.exp(-Math.pow((x - 112) / 24, 2)));
  for (let x = 0; x < 150; x++) { const h = hill(x), s = hill(x + 2) - hill(x - 2); for (let y = 0; y < h; y++) set(x, g - y, GREEN[y > h - 3 && s >= 0 ? 3 : s >= 0 ? 2 : 1]); }
  for (let x = 4; x < 146; x++) { const y = g - hill(x); for (let j = -8; j < 2; j++) set(x, y + j, STONE[j === -8 ? 4 : j > -2 ? 1 : 3]); if (x % 5 < 2) { set(x, y - 9, STONE[4]); set(x, y - 10, STONE[4]); } }
  for (const x of [16, 48, 80, 112, 138]) { const y = g - hill(x); rect(x - 6, y - 18, 13, 19, STONE); for (let i = -6; i <= 4; i += 5) rect(x + i, y - 21, 3, 3, STONE); rect(x - 3, y - 14, 3, 5, [DARK, DARK, DARK, DARK]); rect(x + 2, y - 14, 3, 5, [DARK, DARK, DARK, DARK]); }
});
// Fuji, amb un torii
make("lm400", 150, 74, ({ g, set, rect }) => {
  for (let y = 0; y < 68; y++) { const w = Math.round(11 + 63 * Math.pow(1 - y / 68, 1.7)); for (let i = -w; i <= w; i++) { const snow = y > 44 + 5 * Math.sin(i * 0.65) + 3 * Math.sin(i * 1.7); set(75 + i, g - y, snow ? WHITE[i < 0 ? 4 : 2] : BLUE[i < -w * 0.2 ? 2 : 1]); } }
  for (const x of [20, 40]) rect(x, g - 24, 4, 25, RED); rect(15, g - 28, 34, 4, RED); rect(18, g - 20, 28, 3, RED);
});
// Estàtua de la Llibertat i gratacels de Nova York
make("lm480", 130, 90, ({ g, set, rect, line }) => {
  for (const [x, w, h] of [[2, 12, 34], [15, 10, 52], [27, 13, 28], [80, 11, 40], [93, 9, 68], [104, 12, 46], [117, 11, 30]]) { rect(x, g - h, w, h + 1, BLUE); for (let j = 4; j < h - 2; j += 5) for (let i = 2; i < w - 2; i += 3) set(x + i, g - j, [250, 214, 110]); }
  line(97, g - 69, 97, g - 80, BLUE[3]);
  rect(46, g - 12, 30, 13, STONE); rect(51, g - 28, 20, 17, STONE);
  for (let y = 0; y < 32; y++) { const w = Math.round(9 - y * 0.16); for (let i = -w; i <= w; i++) set(61 + i, g - 29 - y, COPPER[i < -w * 0.35 ? 3 : i > w * 0.35 ? 1 : (i + (y >> 3)) % 4 === 0 ? 1 : 2]); }
  rect(58, g - 68, 7, 8, COPPER); for (const [dx, dy] of [[-8, -5], [-5, -9], [0, -11], [5, -9], [8, -5]]) line(61, g - 67, 61 + dx, g - 67 + dy, COPPER[4]);
  for (const o of [0, 1, 2]) line(66 + o, g - 56, 74 + o, g - 78, COPPER[o ? 2 : 3]);
  rect(72, g - 81, 7, 3, SAND); rect(74, g - 87, 4, 6, [[255, 150, 40], [255, 190, 60], [255, 205, 70], [255, 235, 140]]);
});
if (process.env.PREVIEW) P.save(P.sheet(sheet, { cols: 3, gap: 8 }), process.env.PREVIEW);
console.log("món:", sheet.length);
