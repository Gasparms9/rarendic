/* tools/make-props.js — detalls de cada país al costat del camí (art/prop-*.png).
   Ús:  CODIXEL=<carpeta de codixel> node tools/make-props.js [carpeta-de-sortida] */
const path = require("path");
const P = require(path.join(process.env.CODIXEL || path.join(__dirname, "..", "..", "codixel-src"), "core", "pixel.js"));
const OUT = process.argv[2] || path.join(__dirname, "..", "art");
const DARK = [40, 30, 52], sheet = [];
function make(name, W, H, fn) {
  const b = new P.Buf(W, H);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) b.pset(x, y, c); };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const oval = (cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + 0.5) + (y * y) / (ry * ry + 0.5) <= 1) set(cx + x, cy + y, c); };
  const line = (x0, y0, x1, y1, c, t) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t || 1, 1, c); };
  fn({ set, rect, oval, line });
  const out = P.selout(b, [150, 140, 170], DARK); P.save(out, path.join(OUT, "prop-" + name + ".png")); sheet.push({ buf: out, label: name, scale: 4 });
}
const IRON = [58, 62, 82], GLOW = [255, 226, 130], CREAM = [246, 232, 200], RED = [214, 62, 56], REDD = [150, 36, 48], GOLD = [242, 190, 60], STONE = [226, 214, 186], STONED = [172, 154, 134],
  GREEN = [56, 128, 70], GREENL = [96, 170, 88], WOOD = [122, 80, 52], CAMEL = [204, 146, 78], CAMELD = [148, 98, 58], GREY = [156, 156, 176], GREYD = [108, 108, 134], PINK = [248, 168, 196], PINKL = [255, 214, 228], YEL = [250, 198, 40], BLUE = [70, 110, 190], WHITE = [250, 248, 240];
// París: fanal i terrassa de cafè
make("paris", 44, 34, ({ rect, line, oval }) => {
  rect(4, 8, 2, 26, IRON); rect(2, 32, 6, 2, IRON); rect(2, 3, 6, 6, GLOW); rect(1, 2, 8, 1, IRON); rect(3, 0, 4, 2, IRON);
  for (let i = 0; i < 28; i++) rect(14 + i, 6, 1, 5 + ((i % 7) < 4 ? 1 : 0), (i % 8) < 4 ? RED : CREAM);
  rect(15, 11, 1, 23, WOOD); rect(40, 11, 1, 23, WOOD); rect(22, 24, 12, 2, CREAM); rect(27, 26, 2, 8, IRON);
  for (const x of [18, 36]) { oval(x, 19, 2, 2, [240, 190, 150]); rect(x - 2, 22, 5, 7, x === 18 ? BLUE : GREEN); rect(x - 2, 29, 1, 5, DARK); rect(x + 2, 29, 1, 5, DARK); rect(x - 2, 16, 5, 2, DARK); }
});
// Roma: columnes i pi pinyer
make("roma", 52, 46, ({ rect, oval, line }) => {
  for (const [x, h] of [[2, 30], [11, 30], [20, 17]]) { rect(x, 46 - h, 5, h, STONE); rect(x + 3, 46 - h, 2, h, STONED); rect(x - 1, 46 - h - 2, 7, 2, STONE); rect(x - 1, 44, 7, 2, STONED); }
  rect(1, 12, 16, 3, STONE); line(40, 45, 38, 14, WOOD, 3); oval(39, 11, 12, 5, GREEN); oval(35, 9, 7, 4, GREENL); oval(45, 9, 6, 3, GREENL);
});
// Egipte: dos camells
make("egipte", 58, 34, ({ rect, oval, line }) => {
  const camel = x => { oval(x + 11, 19, 9, 5, CAMEL); oval(x + 10, 13, 4, 4, CAMEL); line(x + 18, 19, x + 22, 8, CAMEL, 3); rect(x + 21, 6, 6, 4, CAMEL); rect(x + 22, 4, 1, 2, CAMELD); rect(x + 25, 7, 1, 1, DARK); for (const [lx, c] of [[4, CAMELD], [8, CAMEL], [15, CAMELD], [19, CAMEL]]) rect(x + lx, 23, 2, 11, c); rect(x + 1, 18, 2, 8, CAMELD); rect(x + 7, 14, 8, 6, RED); rect(x + 7, 19, 8, 1, GOLD); };
  camel(0); camel(29);
});
// Índia: elefant engalanat
make("india", 46, 36, ({ rect, oval, line }) => {
  oval(19, 18, 14, 10, GREY); for (const [x, c] of [[8, GREYD], [14, GREY], [23, GREYD], [28, GREY]]) rect(x, 24, 5, 12, c);
  oval(33, 15, 8, 8, GREY); oval(29, 15, 4, 7, GREYD); line(39, 17, 42, 28, GREY, 3); line(42, 28, 44, 31, GREY, 2); rect(37, 12, 2, 2, DARK); line(38, 21, 43, 23, WHITE);
  rect(11, 8, 16, 14, RED); rect(11, 20, 16, 2, GOLD); rect(11, 8, 16, 1, GOLD); for (let x = 13; x < 26; x += 4) rect(x, 14, 2, 2, GOLD); rect(14, 2, 10, 6, GOLD); rect(18, 0, 2, 2, GOLD); rect(34, 6, 4, 3, GOLD); line(4, 14, 2, 24, GREYD);
});
// Xina: pagoda i fanalets
make("xina", 54, 52, ({ rect, line, oval }) => {
  for (let k = 0; k < 4; k++) { const y = 42 - k * 11, w = 22 - k * 4; rect(14 - w / 2 + 2, y, w - 4, 10, k % 2 ? REDD : RED); rect(13, y + 3, 3, 5, GLOW); rect(14 - w / 2 - 2, y - 2, w + 4, 3, GREEN); rect(14 - w / 2 - 3, y - 3, 2, 2, GOLD); rect(14 + w / 2 + 1, y - 3, 2, 2, GOLD); }
  rect(13, 2, 2, 5, GOLD); rect(51, 12, 2, 40, WOOD); line(26, 16, 51, 14, DARK);
  for (const x of [30, 38, 46]) { line(x, 16, x, 19, DARK); oval(x, 23, 3, 3, RED); rect(x - 1, 19, 3, 1, GOLD); rect(x - 1, 27, 3, 1, GOLD); rect(x, 28, 1, 2, GOLD); }
});
// Japó: cirerer florit
make("japo", 46, 44, ({ rect, line, oval, set }) => {
  line(22, 43, 21, 22, WOOD, 4); line(22, 28, 10, 16, WOOD, 2); line(23, 26, 35, 15, WOOD, 2);
  for (const [x, y, rx, ry] of [[11, 14, 10, 7], [34, 13, 11, 7], [22, 8, 12, 8], [22, 19, 8, 5]]) oval(x, y, rx, ry, PINK);
  for (let i = 0; i < 70; i++) { const x = 4 + (i * 17) % 38, y = 2 + (i * 11) % 18; if ((x - 22) * (x - 22) / 400 + (y - 11) * (y - 11) / 100 < 1) set(x, y, i % 3 ? PINKL : WHITE); }
});
// Nova York: taxi groc i semàfor
make("novayork", 54, 36, ({ rect, oval }) => {
  rect(2, 20, 40, 10, YEL); rect(10, 12, 22, 9, YEL); rect(13, 14, 8, 6, BLUE); rect(23, 14, 7, 6, BLUE); rect(17, 8, 8, 4, WHITE); for (let x = 4; x < 40; x += 4) { rect(x, 24, 2, 2, DARK); rect(x + 2, 26, 2, 2, DARK); }
  rect(40, 22, 2, 3, WHITE); rect(2, 22, 2, 3, RED); for (const x of [11, 33]) { oval(x, 30, 5, 5, DARK); oval(x, 30, 2, 2, GREY); }
  rect(49, 6, 2, 30, IRON); rect(47, 0, 6, 14, DARK); rect(49, 2, 2, 2, RED); rect(49, 6, 2, 2, YEL); rect(49, 10, 2, 2, GREENL);
});
if (process.env.PREVIEW) P.save(P.sheet(sheet, { cols: 4, gap: 8 }), process.env.PREVIEW);
console.log("detalls:", sheet.length);
