/* world.js — «Rarèndic · La Travessa»
   Renderitzador píxel-art: parallax, sòl en pseudo-3D, il·luminació per hora del dia,
   caga tió + enxaneta, partícules. Els sprites (fites, heroi) es dibuixen per codi
   i, si existeixen, es substitueixen per art/<nom>.png (generat amb codixel, MIT). */
(function () {
  "use strict";
  let RM = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
  const RUTA_MAX = 480, K = 8, ANCHOR = 0.34;
  window.RUTA_MAX = RUTA_MAX;   // l'usa index.html (barra de ruta)
  // Posició horitzontal de l'heroi: surt de l'esquerra (línia de sortida) i s'acomoda al 34 % en els primers ~20 km
  function A() { return lerp(0.14, ANCHOR, sm(clamp(cam / 20, 0, 1))); }

  const LANDMARKS = [
    { km: 0,   n: "Barcelona", s: "Barcelona", l: "aquí comença la volta al món" },
    { km: 25,  n: "Sagrada Família", s: "Sagrada Família", l: "Gaudí encara no ha acabat" },
    { km: 60,  n: "Montserrat", s: "Montserrat", l: "l'últim adeu abans de sortir" },
    { km: 110, n: "París", s: "París", l: "la torre de ferro" },
    { km: 150, n: "Roma", s: "Roma", l: "tots els camins hi porten" },
    { km: 200, n: "Piràmides de Giza", s: "Giza", l: "quaranta segles et miren" },
    { km: 260, n: "Taj Mahal", s: "Taj Mahal", l: "marbre blanc a la vora del riu" },
    { km: 320, n: "La Gran Muralla", s: "Gran Muralla", l: "pedra fins on arriba la vista" },
    { km: 400, n: "Mont Fuji", s: "Fuji", l: "neu al cim del Japó" },
    { km: 480, n: "Nova York", s: "Nova York", l: "l'altra banda del món" },
  ];
  // La càmera i l'art treballen en unitats de ruta (0..480); als rètols es mostren quilòmetres de volta al món (480 = 40.075 km)
  const KM_MON = 40075 / RUTA_MAX;
  window.KM_MON = KM_MON;
  const DISTPTS = [[0, 0], [10, 4], [30, 13], [60, 28], [100, 48], [200, 100], [300, 150],
    [400, 200], [500, 250], [600, 300], [700, 345], [800, 390], [900, 435], [1000, 480]];
  function distOf(score) {
    if (score <= 0) return 0;
    for (let i = 1; i < DISTPTS.length; i++) if (score <= DISTPTS[i][0]) {
      const t = (score - DISTPTS[i - 1][0]) / (DISTPTS[i][0] - DISTPTS[i - 1][0]);
      return DISTPTS[i - 1][1] + t * (DISTPTS[i][1] - DISTPTS[i - 1][1]);
    }
    return 480 + (score - 1000) * 0.02;
  }

  // ───────────────────────── utilitats ─────────────────────────
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = t => t * t * (3 - 2 * t);
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = c => "rgb(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + ")";
  const H1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = x => { const i = Math.floor(x), f = x - i; return lerp(H1(i), H1(i + 1), sm(f)); };
  const fbm = (x, o) => { let a = 0.5, s = 0, f = 1; for (let i = 0; i < (o || 4); i++) { s += a * vn(x * f + i * 17.3); a *= 0.5; f *= 2; } return s / 0.9375; };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];
  // Paleta GBA: una mica més saturada
  const boost = c => { const m = (c[0] + c[1] + c[2]) / 3, k = 1.16; return [clamp(m + (c[0] - m) * k, 0, 255), clamp(m + (c[1] - m) * k, 0, 255), clamp(m + (c[2] - m) * k, 0, 255)]; };
  const R = a => a.map(hex).map(boost);
  // Tria el to d'una rampa (fosc→clar). Bandes planes; només una franja fina de dither on es troben (estil codixel)
  function pick(ramp, l, x, y) {
    const n = ramp.length, v = clamp(l, 0, 0.9999) * (n - 1), k = Math.floor(v), f = v - k;
    const strip = 0.0001, t = clamp((f - (0.5 - strip / 2)) / strip, 0, 1);   // GBA: bandes planes, sense dither
    return ramp[Math.min(n - 1, k + (t > bay(x | 0, y | 0) ? 1 : 0))];
  }

  const RP = {
    ochre:  R(["#3e2432", "#6e4046", "#a0624c", "#cf8a5a", "#f0b676"]),
    sand:   R(["#52343e", "#84585a", "#b58268", "#dcab7c", "#f8d8a8"]),
    green:  R(["#16323a", "#285838", "#3d7e42", "#62a64c", "#98ca5e"]),
    rock:   R(["#262a44", "#464c68", "#6c7390", "#98a0b8", "#c8d0e4"]),
    snow:   R(["#5666a0", "#8898cc", "#b6c6ee", "#e2ecfc", "#ffffff"]),
    wood:   R(["#2a1822", "#56322c", "#8a5636", "#b87c48", "#dea66a"]),
    red:    R(["#58122a", "#982230", "#d03c3c", "#f2684a", "#ff9c6c"]),
    gold:   R(["#784818", "#bf7e28", "#f0b43a", "#ffd860", "#fff4a8"]),
    skin:   R(["#8a4a40", "#c07858", "#e8a47c", "#ffcfa0"]),
    sea:    R(["#122e5a", "#1c5894", "#2c86c0", "#5cb6dc", "#aae8f2"]),
    cloud:  R(["#7a82b8", "#aab4da", "#d6def4", "#ffffff"]),
    moon:   R(["#8a92b8", "#b8c0dc", "#e4e8f6", "#ffffff"]),
    stone:  R(["#3a3040", "#645866", "#928290", "#bcaab0", "#e4d4d0"]),
    roof:   R(["#5a1c24", "#8e3430", "#c05a3c", "#e08a4c"]),
  };
  const GR = {
    sand:   R(["#a8754c", "#c8955e", "#dfb272", "#f0cd8c", "#fbe4aa"]),
    grass:  R(["#2c6838", "#40853e", "#5ca446", "#7cc052", "#a4d86a"]),
    dry:    R(["#946428", "#bc8636", "#dba848", "#eec65e", "#fae28a"]),
    alpine: R(["#285a48", "#3c7a58", "#58a062", "#7cba74", "#a6d490"]),
    snow:   R(["#8898d0", "#b2c0ea", "#d6e2fa", "#ecf4ff", "#ffffff"]),
  };
  const ROAD = R(["#5a3a3c", "#7e5a48", "#a47c58", "#c8a070", "#e4c690"]);
  const TOD = [[0, "#5b3f8f", "#ec7a8a", "#ffc482", "#ffe4d8"], [50, "#4678c8", "#8cbeeb", "#ffe1be", "#ffffff"],
    [140, "#2c6ed2", "#6eb4f0", "#c8e6fa", "#ffffff"], [230, "#3c5ab4", "#f0a06e", "#ffcd78", "#ffd2a8"],
    [320, "#2c266e", "#be5a78", "#fa9664", "#c09cc4"], [400, "#0a0c28", "#221e54", "#78467a", "#6470b0"],
    [480, "#040616", "#101238", "#3c326e", "#4a5490"]].map(r => [r[0], hex(r[1]), hex(r[2]), hex(r[3]), hex(r[4])]);
  function tod(km) {
    let i = 0; while (i < TOD.length - 2 && km > TOD[i + 1][0]) i++;
    const a = TOD[i], b = TOD[i + 1], t = clamp((km - a[0]) / (b[0] - a[0]), 0, 1);
    return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t), mix(a[4], b[4], t)];
  }
  function pw(pts, km) {
    for (let i = 1; i < pts.length; i++) if (km <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (km - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
    return pts[pts.length - 1][1];
  }
  const AMP = [[0, 0.4], [30, 0.55], [55, 1.0], [90, 0.8], [130, 0.5], [200, 0.26], [240, 0.34], [270, 0.8], [320, 1.1], [400, 1.35], [480, 1.2]];
  const regAmp = km => pw(AMP, clamp(km, 0, 480));
  const regSnow = km => sm(clamp((km - 300) / 80, 0, 1));
  function groundRamp(km) {
        const dry = sm(clamp((km - 120) / 40, 0, 1)) * (1 - sm(clamp((km - 250) / 40, 0, 1)));
    const alp = sm(clamp((km - 270) / 50, 0, 1)), sn = sm(clamp((km - 385) / 40, 0, 1)) * 0.85;
    const out = [];
    for (let k = 0; k < 5; k++) { let c = GR.grass[k]; c = mix(c, GR.dry[k], dry); c = mix(c, GR.alpine[k], alp); c = mix(c, GR.snow[k], sn); out.push(c); }
    return out;
  }

  // ───────────────────────── sprites ─────────────────────────
  function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; return [c, x]; }
  function spr(w, h, fn, outline) {
    const [c, x] = mk(w, h), id = x.createImageData(w, h), d = id.data;
    const set = (i, j, col) => { i |= 0; j |= 0; if (i < 0 || j < 0 || i >= w || j >= h) return; const o = (j * w + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; };
    const has = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 0;
    fn(set, has, w, h);
    if (outline) { const add = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!has(i, j) && (has(i - 1, j) || has(i + 1, j) || has(i, j - 1) || has(i, j + 1))) add.push([i, j]); for (const p of add) set(p[0], p[1], outline); }
    x.putImageData(id, 0, 0); return c;
  }
  const SL = -0.5 / 0.99, SL2 = -0.6 / 0.99, SL3 = 0.62 / 0.99;
  function blobs(set, list, ramp, maxY) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const b of list) { x0 = Math.min(x0, b[0] - b[2]); x1 = Math.max(x1, b[0] + b[2]); y0 = Math.min(y0, b[1] - b[2]); y1 = Math.max(y1, b[1] + b[2]); }
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      if (maxY != null && y > maxY) continue;
      let best = -1, bn = null;
      for (const b of list) { const dx = (x + 0.5 - b[0]) / b[2], dy = (y + 0.5 - b[1]) / b[2], d2 = dx * dx + dy * dy; if (d2 < 1) { const z = Math.sqrt(1 - d2), sc = z * b[2] + (b[3] || 0); if (sc > best) { best = sc; bn = [dx, dy, z]; } } }
      if (bn) set(x, y, pick(ramp, clamp((bn[0] * SL + bn[1] * SL2 + bn[2] * SL3) * 0.85 + 0.3, 0, 1), x, y));
    }
  }
  function disc(set, cx, cy, r, ramp) { blobs(set, [[cx, cy, r]], ramp); }
  function shadeRect(set, x0, y0, w, h, ramp, k) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let l = 0.82 - (i / w) * 0.6 + (H1(i * 1.9 + j * 0.31 + (k || 0)) - 0.5) * 0.1; if (j < 1) l += 0.2; set(x0 + i, y0 + j, pick(ramp, clamp(l, 0, 1), x0 + i, y0 + j)); }
  }
  function spire(set, cx, baseY, w0, hgt, ramp, bump, win) {
    for (let yy = 0; yy < hgt; yy++) {
      const t = yy / hgt, ww = Math.max(1.5, w0 * (1 - Math.pow(t, 1.3) * 0.86) * (1 + bump * 0.2 * Math.sin(t * 34))), half = ww / 2;
      for (let i = -Math.floor(half); i <= Math.floor(half); i++) { const u = (i + half) / ww; let l = 0.9 - 0.7 * u + (H1(i * 3.3 + yy * 0.4) - 0.5) * 0.08; if (win && yy % 10 === 5 && Math.abs(i) < 1 && t < 0.8) l = 0.02; set(cx + i, baseY - yy, pick(ramp, clamp(l, 0, 1), cx + i, baseY - yy)); }
    }
  }
  function terrain(w, h, hfn, ramp, o) {
    o = o || {};
    return spr(w, h, (set) => {
      const hs = [], side = [];
      for (let i = 0; i < w; i++) { const r = hfn(i); hs[i] = typeof r === "number" ? r : r[0]; side[i] = typeof r === "number" ? 0 : r[1]; }
      for (let i = 0; i < w; i++) {
        const top = h - hs[i], sl = hs[Math.min(w - 1, i + 1)] - hs[Math.max(0, i - 1)];
        for (let y = Math.max(0, Math.floor(top)); y < h; y++) {
          const dep = (y - top) / Math.max(1, hs[i]);
          let l = 0.58 + sl * (o.slope == null ? 0.2 : o.slope) - side[i] * 0.34 - dep * 0.2 + (H1(i * 3.1 + y * 0.37) - 0.5) * 0.1; if (y < top + 1.3) l += 0.22;
          const sn = o.snow && hs[i] > o.snow && (y < top + (hs[i] - o.snow) * 0.55 + (H1(i * 2.3) - 0.5) * 4);
          set(i, y, pick(sn ? RP.snow : ramp, clamp(l, 0, 1), i, y));
        }
      }
      if (o.after) o.after(set, hs);
    }, o.outline);
  }
  function merlons(set, x0, y, w, ramp) { for (let i = 0; i < w; i += 4) for (let j = 1; j <= 2; j++) { set(x0 + i, y - j, pick(ramp, 0.8, i, y)); set(x0 + i + 1, y - j, pick(ramp, 0.7, i, y)); } }

  function mkTree(kind, sz) {
    const f = [0.62, 1, 1.5][sz];
    if (kind === "pine") { const w = Math.round(14 * f), h = Math.round(30 * f);
      return spr(w, h, (set) => { for (let yy = 0; yy < h - 4 * f; yy++) { const t = yy / (h - 4 * f), tier = (t * 4) % 1, half = (1 - t) * (w / 2 - 1) * (0.55 + 0.45 * (1 - tier)); for (let i = -Math.floor(half); i <= Math.floor(half); i++) { const u = (i + half) / (2 * half + 1); set(w / 2 + i, h - 4 * f - yy, pick(RP.green, clamp(0.85 - 0.75 * u - tier * 0.15, 0, 1), i, yy)); } } shadeRect(set, Math.floor(w / 2) - 1, h - Math.ceil(4 * f), 2, Math.ceil(4 * f), RP.wood); }, RP.green[0]); }
    if (kind === "cypress") { const w = Math.round(9 * f), h = Math.round(34 * f);
      return spr(w, h, (set) => { blobs(set, [[w / 2, h * 0.45, w / 2, 0], [w / 2, h * 0.3, w / 2 - 0.5, 0], [w / 2, h * 0.65, w / 2 - 0.5, 0]], RP.green, h - 3); shadeRect(set, Math.floor(w / 2), h - 3, 1, 3, RP.wood); }, RP.green[0]); }
    if (kind === "palm") { const w = Math.round(30 * f), h = Math.round(36 * f);
      return spr(w, h, (set) => { const cx = w / 2; for (let yy = 0; yy < h * 0.72; yy++) { const x = cx + Math.sin(yy * 0.09) * 2; set(x, h - 1 - yy, pick(RP.wood, 0.7 - (yy % 4 === 0 ? 0.25 : 0), 0, yy)); set(x + 1, h - 1 - yy, pick(RP.wood, 0.35, 0, yy)); }
        const topY = h - h * 0.72, tx = cx + Math.sin(h * 0.72 * 0.09) * 2;
        for (let a = 0; a < 7; a++) { const ang = -Math.PI + (a / 6) * Math.PI, len = w * 0.46; for (let s = 0; s < len; s++) { const t = s / len, px = tx + Math.cos(ang) * s, py = topY + Math.sin(ang) * s * 0.55 + t * t * len * 0.5; set(px, py, pick(RP.green, 0.85 - t * 0.5, s, a)); set(px, py + 1, pick(RP.green, 0.4, s, a)); } }
        blobs(set, [[tx, topY + 1, 2, 0]], RP.wood); }, RP.green[0]); }
    if (kind === "olive") { const w = Math.round(22 * f), h = Math.round(20 * f);
      return spr(w, h, (set) => { shadeRect(set, Math.floor(w / 2) - 1, h - Math.round(8 * f), 3, Math.round(8 * f), RP.wood); blobs(set, [[w * 0.3, h * 0.4, w * 0.26, 0], [w * 0.55, h * 0.32, w * 0.3, 1], [w * 0.74, h * 0.46, w * 0.22, 0], [w * 0.5, h * 0.5, w * 0.28, -1]], R(["#2c4a3c", "#46685a", "#6a8c70", "#94b090", "#bcd0a8"]), h - Math.round(6 * f)); }, hex("#243c34")); }
    if (kind === "bush") { const w = Math.round(16 * f), h = Math.round(10 * f);
      return spr(w, h, (set) => blobs(set, [[w * 0.3, h * 0.6, h * 0.42, 0], [w * 0.6, h * 0.5, h * 0.5, 1], [w * 0.8, h * 0.62, h * 0.36, 0]], RP.green), RP.green[0]); }
    if (kind === "rock") { const w = Math.round(14 * f), h = Math.round(9 * f);
      return spr(w, h, (set) => blobs(set, [[w * 0.4, h * 0.6, h * 0.5, 0], [w * 0.7, h * 0.66, h * 0.4, 0]], RP.rock), RP.rock[0]); }
    const w = Math.round(22 * f), h = Math.round(30 * f);
    return spr(w, h, (set) => { shadeRect(set, Math.floor(w / 2) - 1, h - Math.round(11 * f), Math.max(2, Math.round(3 * f)), Math.round(11 * f), RP.wood);
      blobs(set, [[w * 0.3, h * 0.4, w * 0.27, 0], [w * 0.62, h * 0.3, w * 0.3, 1], [w * 0.76, h * 0.5, w * 0.23, 0], [w * 0.45, h * 0.52, w * 0.3, 2], [w * 0.5, h * 0.22, w * 0.22, 0]], RP.green, h - Math.round(8 * f)); }, RP.green[0]);
  }
  const TREE = {}; ["oak", "pine", "cypress", "palm", "olive", "bush", "rock"].forEach(k => { TREE[k] = [0, 1, 2].map(s => mkTree(k, s)); });
  const CLOUDS = [
    [[10, 11, 7, 0], [20, 8, 9, 1], [31, 11, 7, 0], [20, 12, 8, -1]], [[8, 10, 6, 0], [17, 7, 8, 1], [25, 10, 6, 0], [30, 11, 4, 0], [16, 11, 7, -1]],
    [[9, 14, 8, 0], [20, 10, 11, 1], [32, 8, 9, 2], [44, 12, 9, 0], [28, 14, 11, -1], [14, 12, 8, 0]], [[6, 8, 5, 0], [13, 6, 6, 1], [20, 8, 5, 0], [12, 9, 6, -1]],
    [[7, 6, 4, 0], [14, 5, 5, 0], [23, 5, 5, 1], [32, 6, 5, 0], [40, 6, 4, 0], [24, 8, 14, -2]], [[5, 6, 4, 0], [11, 4, 5, 1], [17, 6, 4, 0]],
    [[10, 18, 7, 0], [11, 11, 8, 1], [19, 8, 8, 2], [12, 5, 6, 1], [22, 16, 8, 0], [16, 19, 10, -1]],
  ].map(l => { let mx = 0, my = 0; l.forEach(b => { mx = Math.max(mx, b[0] + b[2]); my = Math.max(my, b[1] + b[2]); }); const base = my - Math.round(my * 0.12); return spr(Math.ceil(mx) + 1, Math.ceil(my) + 1, (set) => blobs(set, l, RP.cloud, base)); });

  // ───────────────────────── fites (primer esborrany procedural) ─────────────────────────
  const LM = {};
  function mkSagrada() {
    return spr(136, 128, (set, has, w, h) => {
      const b = h - 1; shadeRect(set, 14, b - 34, 108, 34, RP.sand, 3);
      for (let k = 0; k < 7; k++) { const x = 22 + k * 15; for (let j = 0; j < 10; j++) { set(x + 1, b - 28 + j, RP.stone[0]); set(x + 2, b - 28 + j, RP.stone[0]); } for (let i = 0; i < 4; i++) set(x + i, b - 29, RP.stone[0]); }
      const sp = [[26, 80, 8], [41, 96, 8], [56, 112, 9], [80, 112, 9], [95, 96, 8], [110, 80, 8]];
      sp.forEach(s => spire(set, s[0], b - 30, s[2], s[1] - 6, RP.sand, 1, true));
      spire(set, 68, b - 30, 10, 105, RP.sand, 1, true); spire(set, 68, b - 30, 5, 118, RP.sand, 0.6, false);
      sp.forEach(s => disc(set, s[0], b - 30 - (s[1] - 6) - 2, 2, RP.gold));
      const ty = b - 30 - 118; for (let i = 0; i < 6; i++) set(68, ty - i, RP.gold[3]); for (let i = 66; i <= 70; i++) set(i, ty - 3, RP.gold[3]);
      for (let j = 0; j < 70; j++) set(132, b - j, RP.stone[1]); for (let i = 0; i < 26; i++) set(112 + i, b - 70, RP.stone[1]);
    }, RP.sand[0]);
  }
  function mkMontserrat() {
    const fingers = []; for (let i = 0; i < 26; i++) { const cx = 6 + i * 4.3 + (H1(i * 3.7) - 0.5) * 3, mid = 1 - Math.abs(cx - 70) / 70; fingers.push([cx, 4 + H1(i * 1.3) * 4.5, 30 + mid * 54 + H1(i * 5.1) * 28 * (0.4 + mid)]); }
    return terrain(142, 128, (x) => { let best = 14 + 6 * fbm(x * 0.07, 2), bi = -1, bs = 0; for (let f = 0; f < fingers.length; f++) { const F = fingers[f], d = (x - F[0]) / F[1]; if (Math.abs(d) < 1) { const v = F[2] * Math.pow(Math.sqrt(1 - d * d), 0.55); if (v > best) { best = v; bi = f; bs = d; } } } return [best, bi < 0 ? 0 : bs]; },
      RP.ochre, { slope: 0.05, outline: RP.ochre[0], after: (set) => { for (let i = 0; i < 142; i++) for (let y = 0; y < 9; y++) if (H1(i * 2.7 + y) > 0.35) set(i, 127 - y + ((i * 7) % 3), pick(RP.green, 0.25 + y * 0.05, i, y)); shadeRect(set, 52, 100, 16, 9, RP.sand); for (let i = 0; i < 4; i++) set(55 + i * 3, 104, RP.stone[0]); merlons(set, 52, 100, 16, RP.sand); } });
  }
  function buildLandmarks() { LM[25] = mkSagrada(); LM[60] = mkMontserrat(); }

  // ───────────────────────── heroi: caga tió + enxaneta ─────────────────────────
  let TIO = null, RIDER = null;
  function buildHero() {
    TIO = spr(40, 24, (set) => {
      const x0 = 3, x1 = 31, y0 = 5, y1 = 19;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const ny = (y - (y0 + y1) / 2) / ((y1 - y0) / 2); let l = 0.78 - ny * 0.5 - 0.1 * Math.abs(ny); const bark = H1(x * 1.7 + Math.floor(y / 3) * 9.1); if (bark > 0.8) l -= 0.22; else if (bark < 0.12) l += 0.1; if (y === y0) l += 0.2;
        if ((x === x0 || x === x1) && (y === y0 || y === y1)) continue; set(x, y, pick(RP.wood, clamp(l, 0, 1), x, y));
      }
      for (let y = y0 + 1; y < y1; y++) for (let x = x0 - 2; x <= x0 + 2; x++) { const dx = (x - x0) / 2.6, dy = (y - (y0 + y1) / 2) / 6.6, d = Math.sqrt(dx * dx + dy * dy); if (d < 1) set(x, y, pick(RP.sand, clamp(0.85 - (Math.floor(d * 3) % 2) * 0.28, 0, 1), x, y)); }
      for (let x = 13; x <= 22; x++) for (let y = y0 - 1; y <= y1 - 3; y++) { const stripe = Math.floor((x - 13) / 2) % 2, ny = (y - y0) / (y1 - y0); set(x, y, pick(stripe ? RP.gold : RP.red, clamp(0.78 - ny * 0.45, 0, 1), x, y)); }
      for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = 28; x <= 38; x++) { const dx = (x - 31) / 7.5, dy = (y - 12) / 8; if (dx * dx + dy * dy < 1) set(x, y, pick(RP.wood, clamp(0.8 - dy * 0.35 - (dx > 0.5 ? 0.15 : 0), 0, 1), x, y)); }
      for (let y = 9; y <= 17; y++) for (let x = 31; x <= 37; x++) { const dx = (x - 34) / 4, dy = (y - 13) / 4.6; if (dx * dx + dy * dy < 1) set(x, y, pick(RP.skin, 0.78 - dy * 0.2, x, y)); }
      set(32, 14, RP.red[3]); set(33, 14, RP.red[3]); set(38, 14, RP.red[3]);
      for (let y = 0; y <= 8; y++) for (let x = 27; x <= 39; x++) { const dx = (x - 33) / 6.4, dy = (y - 7) / 7.6; if (dx * dx + dy * dy < 1 && y < 8) set(x, y, pick(RP.red, clamp(0.85 - dy * 0.3 - dx * 0.25, 0, 1), x, y)); }
      for (let x = 27; x <= 39; x++) { set(x, 8, RP.red[0]); set(x, 9, [38, 22, 56]); }
    }, [30, 16, 24]);
    RIDER = spr(18, 24, (set) => {
      const cx = 8;
      for (let y = 11; y < 18; y++) for (let x = cx - 3; x <= cx + 3; x++) set(x, y, pick(RP.cloud, clamp(0.95 - (x - cx + 3) * 0.1, 0, 1), x, y));
      for (let x = cx - 3; x <= cx + 3; x++) { set(x, 17, RP.stone[0]); set(x, 18, RP.cloud[2]); }
      for (let y = 6; y < 12; y++) for (let x = cx - 3; x <= cx + 3; x++) set(x, y, pick(RP.red, clamp(0.78 - (x - cx + 3) * 0.1, 0, 1), x, y));
      for (let x = cx - 3; x <= cx + 3; x++) { set(x, 12, [24, 18, 34]); set(x, 13, [24, 18, 34]); }
      for (let y = 6; y >= 2; y--) { set(cx - 4, y + 1, RP.skin[2]); set(cx + 4, y + 1, RP.skin[2]); }
      for (let y = 2; y < 6; y++) for (let x = cx - 2; x <= cx + 2; x++) set(x, y, pick(RP.skin, 0.8 - (x - cx + 2) * 0.08, x, y));
      set(cx - 1, 3, [30, 20, 40]); set(cx + 1, 3, [30, 20, 40]); set(cx, 5, RP.red[3]);
      for (let x = cx - 3; x <= cx + 3; x++) { set(x, 1, RP.red[2]); set(x, 2, RP.red[1]); }
      for (let x = cx - 2; x <= cx + 2; x++) set(x, 0, RP.red[3]);
    }, [26, 14, 30]);
    buildFaces();
  }
  // Capes d'expressió de la cara (9x10 px, origen al sprite del tió a (31,9)): normal, parpelleig, esforç, content, sorprès
  let FACE = null;
  function buildFaces() {
    const D = [30, 20, 40], Wh = [255, 255, 255], M = [60, 20, 30], Tt = [250, 220, 220], Sw = [150, 220, 255];
    const mkf = fn => spr(9, 10, (set) => fn((x, y, c) => set(x, y, c)));
    const eyes = (set, back) => { for (const [ex, pu] of [[2, back ? 2 : 3], [5, back ? 5 : 6]]) { for (let j = 2; j <= 3; j++) for (let i = 0; i < 2; i++) set(ex + i, j, Wh); set(pu, 3, D); set(pu, 2, D); } };
    const smile = set => { set(3, 7, D); set(4, 8, D); set(5, 8, D); set(6, 7, D); set(4, 7, Tt); set(5, 7, Tt); };
    FACE = {
      n: [mkf(set => { eyes(set, false); smile(set); }), mkf(set => { eyes(set, true); smile(set); })],
      b: mkf(set => { for (const x of [2, 3, 5, 6]) set(x, 3, D); smile(set); }),
      e: mkf(set => { set(2, 2, D); set(3, 3, D); set(2, 4, D); set(6, 2, D); set(5, 3, D); set(6, 4, D); for (const x of [3, 4, 5, 6]) set(x, 8, D); set(3, 7, D); set(6, 7, D); set(4, 7, Tt); set(5, 7, Tt); set(8, 1, Sw); set(8, 2, Sw); set(8, 3, Sw); }),
      h: mkf(set => { set(2, 3, D); set(3, 2, D); set(5, 2, D); set(6, 3, D); set(3, 7, D); set(6, 7, D); set(4, 7, Tt); set(5, 7, Tt); set(4, 8, M); set(5, 8, M); set(4, 9, D); set(5, 9, D); set(3, 8, D); set(6, 8, D); }),
      s: mkf(set => { for (let j = 1; j <= 3; j++) for (const ex of [2, 3, 5, 6]) set(ex, j, Wh); set(3, 2, D); set(3, 3, D); set(5, 2, D); set(5, 3, D); set(4, 7, D); set(5, 7, D); set(4, 8, M); set(5, 8, M); set(4, 9, D); set(5, 9, D); set(3, 8, D); set(6, 8, D); }),
    };
  }
  // Substitució opcional per sprites generats amb codixel (art/<nom>.png)
  function loadArt() {
    const tryImg = (name, cb) => { const im = new Image(); im.onload = () => cb(im); im.src = "art/" + name + ".png"; };
    LANDMARKS.forEach(lm => lm.km > 0 && tryImg("lm" + lm.km, im => { im.isPhoto = true; LM[lm.km] = im; }));
        for (const ty of ["oak", "poplar", "olive", "pine", "fir"]) ["s", "m", "l"].forEach((sz, si) => ["summer", "autumn", "snow"].forEach(v => tryImg("trees/" + ty + "-" + sz + "-" + v, im => { TREEART[ty + si + v] = im; })));
    [...new Set(PROPS.map(p => p[1]))].forEach(n => tryImg("prop-" + n, im => { PROPART[n] = im; }));
    tryImg("castell", im => { ANIM.castell = im; }); tryImg("drac-head", im => { ANIM.drac = im; });
    [0, 1, 2].forEach(i => tryImg("gegant" + i, im => { ANIM.gegants[i] = im; }));
  }

  // ───────────────────────── estat ─────────────────────────
  let cv, cx, ctx, bufC, S = 2, W = 200, H = 400, horizonY = 0, heroY = 0, cssW = 390, cssH = 487;
  let cam = 0, camT = 0, camFrom = 0, camDur = 0, nowMs = 0, lastTs = 0, raf = 0, running = false;
  let reached = 1, onLmCb = null, onDistCb = null, lastKm = -1;
  
  const parts = [], queue = [];

  function resize() {
    const r = cv.getBoundingClientRect(), cw = Math.max(200, r.width || 390), ch = Math.max(160, r.height || 487);
    cssW = cw; cssH = ch;
    // resolució interna per alçada: ~216 px sempre; en pantalles amples es veu més món
    S = Math.max(2, Math.min(Math.round(ch / 160), Math.floor(cw / 200))); W = Math.ceil(cw / S); H = Math.ceil(ch / S);
    cv.width = W; cv.height = H; cx = cv.getContext("2d"); cx.imageSmoothingEnabled = false;
    [bufC, ctx] = mk(W, H);                                   // el món es dibuixa en un buffer; el shake retalla (sense vores buides)
    layout();

  }

  const SUNR = R(["#ff7a3c", "#ffa24a", "#ffcf5c", "#fff08a", "#fffbe0"]);
  // ───────────────────────── ESCENA GBA per capes (ronda 3) ─────────────────────────
  // Cel (bandes) → núvols → cims llunyans → turons B → turons A + fites (ancorades al terra) → prat → capa propera (bardisses, marges, oliveres,
  // tanques, pobles) → plaça d'esdeveniments → camí empedrat → heroi → capa de primer pla (parallax 1,4, silueta fosca) → partícules.
  // Cada capa té la seva paleta i el seu desplaçament ENTER. El temps del dia són 5 paletes (alba, dia, hora daurada, capvespre, nit): es canvia a salts.
  const PAR = { far: 0.1, hillB: 0.3, hillA: 0.5, near: 0.75, road: 1, fg: 1.4 };
  let farBase = 0, hillBaseB = 0, hillBaseA = 0, nearY1 = 0, nearY2 = 0, roadTop = 0, roadBot = 0, fgTop = 0;
  function layout() {
    heroY = Math.round(H * 0.8); roadTop = heroY - 5; roadBot = heroY + 9; nearY2 = roadTop - 12; nearY1 = nearY2 - 14; hillBaseA = nearY1 - 12; hillBaseB = hillBaseA - 12;
    horizonY = hillBaseB - 10; farBase = horizonY + 6; fgTop = Math.round(H * 0.9);
  }
  // ─ paletes de temps del dia ─
  const STOPS = [0, 55, 230, 310, 400];
  const SKY5 = [["#5b3f8f", "#ec7a8a", "#ffc482"], ["#2c6ed2", "#6eb4f0", "#c8e6fa"], ["#3c5ab4", "#f0a06e", "#ffcd78"], ["#2c266e", "#be5a78", "#fa9664"], ["#040616", "#101238", "#3c326e"]].map(a => a.map(hex));
  const TF = [{ t: [255, 150, 140], a: 0.22, k: 0.96 }, { t: [255, 255, 255], a: 0, k: 1 }, { t: [255, 176, 84], a: 0.26, k: 1 }, { t: [128, 84, 172], a: 0.32, k: 0.84 }, { t: [30, 48, 128], a: 0.44, k: 0.7 }];
  const BASEC = {
    farD: "#6a82be", farL: "#98b2de", farS: "#f4f8ff", farSs: "#c4d4f0",
    hill0: ["#2c7a3c", "#48a04a", "#78c458", "#a8dc72"], hill1: ["#98682a", "#c29a40", "#e0c060", "#f4de8a"], hill2: ["#256a46", "#3c9460", "#66bc7a", "#96d89c"], hill3: ["#587a68", "#88b298", "#cfe0d6", "#ffffff"], hill4: ["#b0763c", "#d49c52", "#ecc476", "#fbe4a4"],
    gr0: ["#3a8c3c", "#58b048", "#86d060", "#b4e67e"], gr1: ["#a47a30", "#cca648", "#e8c866", "#f8e496"], gr2: ["#2e7a50", "#46a468", "#72c882", "#a0e0a4"], gr3: ["#6a8a78", "#9cc0a8", "#d8e8e0", "#ffffff"], gr4: ["#bc8444", "#dcaa5c", "#f0cc80", "#fce8ac"],
    hedge: ["#1a4e2e", "#287a3a", "#40a048", "#72c860"], wall: ["#544e44", "#857f70", "#b6ae9a", "#e2dac6"], wood: ["#46281e", "#78482e", "#a8683a", "#d49a5a"],
    road: ["#3c2a2a", "#7c5c48", "#a47e5a", "#cca472", "#ecd29c"], roofR: ["#74262a", "#a63c38", "#d46844", "#f29a5c"], walC: ["#9a866c", "#cdb994", "#ecdcb6", "#fff4d6"],
    water: ["#12546a", "#1c8294", "#32b4ae", "#78dccf", "#c4f4eb"], dark: ["#0e2418", "#173222", "#22452e"], rock: ["#3e4658", "#68728a", "#98a4b8", "#c8d2e2"],
  };
  const PALC = new Map();
  function pstate(km) { let i = 0; while (i < 4 && km >= STOPS[i + 1]) i++; if (i === 4) return [4, 0]; const t = (km - STOPS[i]) / (STOPS[i + 1] - STOPS[i]); return t < 0.4 ? [i, 0] : t < 0.6 ? [i, 1] : [i + 1, 0]; }
  function getPal(km) {
    const st = pstate(km), key = st[0] * 2 + st[1]; let P = PALC.get(key); if (P) return P;
    const i = st[0], a = TF[i], b = TF[Math.min(4, i + 1)], tf = st[1] ? { t: mix(a.t, b.t, 0.5), a: (a.a + b.a) / 2, k: (a.k + b.k) / 2 } : a;
    const s5 = st[1] ? [0, 1, 2].map(j => mix(SKY5[i][j], SKY5[i + 1][j], 0.5)) : SKY5[i], N = 9, colAt = u => (u < 0.55 ? mix(s5[0], s5[1], u / 0.55) : mix(s5[1], s5[2], (u - 0.55) / 0.45));
    const tr = c => { const o = [c[0] * tf.k, c[1] * tf.k, c[2] * tf.k]; return mix(o, tf.t, tf.a); };
    const haze = s5[2], P2 = { key, tf, tr, sky: Array.from({ length: N }, (_, j) => css(colAt((j + 0.5) / N))), hazeRgb: haze, haze: css(haze), night: i === 4 ? 1 : i === 3 && st[1] ? 0.5 : 0, c: {}, cl: {}, lm: new Map() };
    for (const [name, v] of Object.entries(BASEC)) P2.c[name] = Array.isArray(v) ? v.map(x => css(tr(hex(x)))) : css(tr(hex(v)));
    for (let r = 0; r < 5; r++) P2.c["hillB" + r] = BASEC["hill" + r].map(x => css(mix(tr(hex(x)), haze, 0.3)));      // turons del fons: perspectiva atmosfèrica
    P2.c.farD2 = css(mix(tr(hex(BASEC.farD)), haze, 0.18)); P2.c.farL2 = css(mix(tr(hex(BASEC.farL)), haze, 0.18));
    P2.c.sunSh = css(mix(tr([20, 30, 20]), tf.t, 0.1));
    PALC.set(key, P2); return P2;
  }
  const region = km => (km >= 175 && km < 235 ? 4 : km < 105 ? 0 : km < 250 ? 1 : km < 345 ? 2 : 3);
  const kmAt = (x, par) => cam + (x - W * A()) / (K * par);
  const offOf = par => Math.round(cam * K * par);
  const hCol = (P, r, par) => P.c[(par === PAR.hillB ? "hillB" : "hill") + r];

  // ─ tipografia de píxels 3x5 (rètols i fites quilomètriques) ─
  const FONT = { A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "110101101101101", O: "010101101101010", P: "110101110100100", Q: "010101101111011", R: "110101110101101", S: "011100010001110", T: "111010010010010", U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101", Y: "101101010010010", Z: "111001010100111", 0: "111101101101111", 1: "010110010010111", 2: "110001010100111", 3: "110001010001110", 4: "101101111001001", 5: "111100110001110", 6: "011100111101111", 7: "111001010010010", 8: "111101111101111", 9: "111101111001110", "-": "000000111000000", " ": "000000000000000", ".": "000000000000010" };
  function textW(t) { return t.length * 4 - 1; }
  function drawText(g, t, x, y, col) { g.fillStyle = col; for (let i = 0; i < t.length; i++) { const f = FONT[t[i]] || FONT[" "]; for (let k = 0; k < 15; k++) if (f[k] === "1") g.fillRect(x + i * 4 + (k % 3), y + ((k / 3) | 0), 1, 1); } }
  const SIGNC = new Map();
  function signCel(text, P) {                                       // rètol de fusta amb el nom del poble (es pinta una vegada per paleta)
    const key = text + P.key; let c = SIGNC.get(key); if (c) return c;
    const w = textW(text) + 7, [cc, g] = mk(w, 20); g.fillStyle = P.c.wood[0]; g.fillRect(w >> 1, 11, 2, 9); g.fillRect(0, 0, w, 11); g.fillStyle = P.c.wood[2]; g.fillRect(1, 1, w - 2, 9); g.fillStyle = P.c.wood[3]; g.fillRect(1, 1, w - 2, 1);
    drawText(g, text, 3, 3, P.c.walC[3]); SIGNC.set(key, cc); return cc;
  }
  const MARKERS = [[0, "BARCELONA"], [25, "SAGRADA"], [60, "MONTSERRAT"], [110, "PARIS"], [150, "ROMA"], [200, "GIZA"], [260, "TAJ MAHAL"], [320, "GRAN MURALLA"], [400, "FUJI"], [480, "NOVA YORK"]];

  // ─ cel, sol, núvols ─
  function drawSky(P) {
    const hh = farBase + 4, bh = hh / 9; for (let b = 0; b < 9; b++) { ctx.fillStyle = P.sky[b]; ctx.fillRect(0, Math.floor(b * bh), W, Math.ceil(bh) + 1); }
    SUN = null;
    if (cam < 345) {                                               // sol: disc pla amb dos anells de halo
      const ang = clamp(cam / 330, 0, 1.05), el = Math.sin(Math.PI * clamp(ang * 0.95 + 0.03, 0, 1)), sx = Math.round(W * (0.14 + 0.72 * ang)), sy = Math.round(horizonY * (0.95 - 0.78 * el)), r = 8, low = el < 0.33;
      SUN = { x: sx, y: sy }; const cols = [low ? "#ff9a4a" : "#ffd860", low ? "#ffb85a" : "#ffe890", "#fff6c8"];
      disc2(sx, sy, r * 2.1, css(mix(hex(low ? "#f08a6a" : "#bcd8f4"), P.hazeRgb, 0.4))); disc2(sx, sy, r * 1.55, css(mix(hex(low ? "#ffa060" : "#e0f0fc"), P.hazeRgb, 0.3)));
      disc2(sx, sy, r, cols[0]); disc2(sx - 1, sy - 1, r - 2, cols[1]); disc2(sx - 2, sy - 2, r - 5, cols[2]);
    }
  }
  const CDES = [[[8, 9, 7, 5], [16, 7, 6, 5], [23, 10, 5, 4]], [[10, 12, 9, 6], [21, 8, 9, 7], [33, 11, 8, 6], [22, 13, 15, 5]], [[12, 16, 11, 8], [26, 10, 11, 9], [40, 12, 10, 8], [52, 16, 9, 6], [30, 17, 24, 6], [18, 9, 7, 6]], [[10, 5, 9, 3], [24, 4, 12, 3], [40, 5, 10, 3], [28, 6, 22, 2]], [[7, 8, 6, 6], [13, 6, 6, 7], [19, 8, 5, 5]]];
  function cloudCel(d, P) {
    if (P.cl[d]) return P.cl[d];
    const des = CDES[d]; let w = 0, h = 0; for (const e of des) { w = Math.max(w, e[0] + e[2] + 1); h = Math.max(h, e[1] + e[3] + 1); }
    const base = h - 2, tones = ["#ffffff", "#d6e0f6", "#a2b0d8"].map(x => css(P.tr(hex(x)))), inside = (x, y) => { if (y > base) return false; for (const e of des) { const dx = (x + 0.5 - e[0]) / e[2], dy = (y + 0.5 - e[1]) / e[3]; if (dx * dx + dy * dy < 1) return true; } return false; };
    const [c, g] = mk(w + 1, h + 1);
    for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) { if (!inside(x, y)) continue; const up = !inside(x, y - 1), left = !inside(x - 1, y), low = y >= base - 1 || !inside(x, y + 2); g.fillStyle = up || (left && y < base * 0.6) ? tones[0] : low ? tones[2] : tones[1]; g.fillRect(x, y, 1, 1); }
    return (P.cl[d] = c);
  }
  function drawClouds(P) {
    const fade = clamp(1.05 - Math.max(0, (cam - 380) / 60), 0.15, 1);
    for (let layer = 0; layer < 2; layer++) {
      const par = 0.04 + layer * 0.06, sp = 150 + layer * 60, off = Math.round(cam * K * par + tt / 1000 * (RM ? 0 : 2 + layer * 2) + windOff * (0.5 + layer * 0.5) + parX * (6 + layer * 8));
      for (let k = Math.floor((off - 70) / sp); k <= Math.floor((off + W + 70) / sp); k++) {
        const r = H1(k * 5.7 + layer * 31), d = (Math.floor(r * 10) + layer * 2) % 5, c = cloudCel(d, P), x = Math.round(k * sp + r * 50 - off), y = Math.round(horizonY * (0.08 + 0.46 * H1(k * 2.3 + layer * 9)) + layer * 6);
        ctx.globalAlpha = fade; ctx.drawImage(c, x, y); ctx.globalAlpha = 1;
      }
    }
  }
  // ─ cims llunyans: silueta amb 2 tons i neu des del km 250 ─
  function drawFar(P) {
    const off = offOf(PAR.far), hs = [], amps = [], hx = W * A();
    for (let x = -1; x <= W; x++) { const km = clamp(kmAt(x, PAR.far), 0, 480), a = regAmp(km), wx = x + off, n = fbm(wx * 0.018 + 11, 4), rg = 1 - Math.abs(2 * fbm(wx * 0.011 + 51, 3) - 1); hs[x + 1] = H * 0.26 * (0.12 + 0.88 * (0.55 * rg + 0.45 * n)) * a * 0.8; amps[x + 1] = km; }
    for (let x = 0; x < W; x++) {
      const h = hs[x + 1], top = Math.floor(farBase - h), sl = hs[x + 2] - hs[x], km = amps[x + 1], snow = sm(clamp((km - 235) / 50, 0, 1)), lit = sl > -0.2;
      ctx.fillStyle = lit ? P.c.farL2 : P.c.farD2; ctx.fillRect(x, top, 1, farBase - top);
      if (snow > 0.1 && h > H * 0.1) { const sh = Math.round((h - H * 0.09) * 0.55 * snow + (H1(x * 0.7 + off) - 0.5) * 2); if (sh > 0) { ctx.fillStyle = lit ? P.c.farS : P.c.farSs; ctx.fillRect(x, top, 1, sh); } }
    }
  }
  // ─ turons: rodons, amb franges tonals, bosquets, vinyes (Penedès), terrasses i masies ─
  function hillTop(wx, base, amp, s) { return base - amp * (0.4 + 0.6 * (0.5 + 0.5 * (0.6 * Math.sin(wx * 0.019 + s) + 0.4 * Math.sin(wx * 0.047 + s * 2.3)))); }
  function clump(x, y, r, P, hc) { const c = hc; ctx.fillStyle = P.c.hedge[0]; disc2(x, y + 1, r + 1, P.c.hedge[0]); disc2(x, y, r, P.c.hedge[1]); disc2(x - 1, y - 1, r - 1.5, P.c.hedge[2]); ctx.fillStyle = P.c.hedge[3]; ctx.fillRect(x - 2, y - r + 1, 2, 1); }
  function houseAt(x, y, w, h, P, wallN, lit, k) {            // masia: parets cremades, teulada vermella, finestres (encesos de nit)
    ctx.fillStyle = P.c.walC[1]; ctx.fillRect(x, y - h, w, h); ctx.fillStyle = P.c.walC[0]; ctx.fillRect(x + w - 2, y - h, 2, h); ctx.fillStyle = P.c.walC[2]; ctx.fillRect(x, y - h, 1, h);
    ctx.fillStyle = P.c.roofR[1]; ctx.fillRect(x - 1, y - h - 1, w + 2, 2); ctx.fillStyle = P.c.roofR[2]; ctx.fillRect(x + 1, y - h - 3, w - 2, 2); ctx.fillStyle = P.c.roofR[3]; ctx.fillRect(x + 2, y - h - 3, w - 5, 1);
    const wc = lit ? "#ffd36a" : P.c.walC[0]; ctx.fillStyle = wc; ctx.fillRect(x + 2, y - h + 2, 2, 2); if (w > 9) ctx.fillRect(x + w - 5, y - h + 2, 2, 2); ctx.fillStyle = P.c.dark[0]; ctx.fillRect(x + (w >> 1) - 1, y - 3, 2, 3);
    if (lit) lights.push([x + 3, y - h + 3, 0, 0, 0.8]);
  }
  function drawHills(P, par, base, amp, seed, isA) {
    const off = offOf(par), B = hillBaseB, tops = [];
    for (let x = 0; x < W; x++) tops[x] = Math.round(hillTop(x + off, base, amp, seed));
    for (let x = 0; x < W; x++) {
      const km = kmAt(x, par), r = region(km), cols = hCol(P, r, par), top = tops[x], bot = base + 4;
      if (r === 1) {                                           // terrasses seques: franges esglaonades amb filet de pedra
        for (let y = top, band = 0; y < bot; y += 6, band++) { ctx.fillStyle = band & 1 ? cols[1] : cols[2]; ctx.fillRect(x, y, 1, Math.min(6, bot - y)); ctx.fillStyle = P.c.wall[2]; if (band > 0 && (x & 3) !== 3) ctx.fillRect(x, y, 1, 1); }
        ctx.fillStyle = cols[3]; ctx.fillRect(x, top, 1, 1);
      } else {
        ctx.fillStyle = cols[2]; ctx.fillRect(x, top, 1, bot - top); ctx.fillStyle = cols[3]; ctx.fillRect(x, top, 1, 2);
        const mid = top + Math.round((bot - top) * 0.45); ctx.fillStyle = cols[1]; ctx.fillRect(x, mid, 1, bot - mid); ctx.fillStyle = cols[0]; ctx.fillRect(x, bot - 4, 1, 4);
      }
    }
    // decoracions per «rajoles» de món (parallax enter)
    const sl = 20, k0 = Math.floor((off - 10) / sl), k1 = Math.floor((off + W + 10) / sl);
    for (let k = k0; k <= k1; k++) {
      const x = k * sl + Math.floor(H1(k * 3.7 + seed) * 8) - off + 4; if (x < -12 || x > W + 12) continue; const km = kmAt(x, par), r = region(km), top = tops[clamp(x, 0, W - 1)], hv = H1(k * 1.9 + seed * 3);
      if (r === 0 && km > 14 && km < 92 && isA && hv < 0.28) {   // vinyes: files paral·leles
        const vw = 26; ctx.fillStyle = P.c.hill0[0]; for (let yy = top + 5; yy < base + 1; yy += 3) ctx.fillRect(x - 2, yy, vw, 1); ctx.fillStyle = P.c.hill0[3]; for (let yy = top + 6; yy < base + 1; yy += 6) ctx.fillRect(x, yy, vw - 4, 1);
      } else if (hv > 0.52 && r !== 1 && !(r === 3 && km > 400)) clump(x, top + 3, 3 + (hv > 0.8 ? 2 : 0), P);
      else if (hv > 0.46 && hv <= 0.52 && isA && km < 90) houseAt(x - 4, top + 8, 9, 6, P, 0, P.night > 0.4 && H1(k * 9.1) < 0.8, k);
    }
  }
  // ─ fites: dempeus SOBRE els turons, amb un mont de terra a la base (contacte amb el terra), recolorides a la paleta actual ─
  function lmTinted(c, P) {
    let t = P.lm.get(c); if (t) return t;
    t = recolor(c, (d) => { for (let o = 0; o < d.length; o += 4) { if (!d[o + 3]) continue; const m = P.tr([d[o], d[o + 1], d[o + 2]]); d[o] = m[0]; d[o + 1] = m[1]; d[o + 2] = m[2]; } });
    P.lm.set(c, t); return t;
  }
  function drawStopFx(km, x, y, w, h) {
    if (RM) return;
    const t = af, px = (a, b, c, s) => { ctx.fillStyle = c; ctx.fillRect(Math.round(a), Math.round(b), s || 1, s || 1); };
    const spark = (a, b, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(a) - 2, Math.round(b), 5, 1); ctx.fillRect(Math.round(a), Math.round(b) - 2, 1, 5); ctx.fillRect(Math.round(a) - 1, Math.round(b) - 1, 3, 3); };
    if (km === 25) for (let i = 0; i < 6; i++) { const u = ((t + i * 11) % 60) / 60; const bx = x + w * (0.25 + 0.1 * i) + Math.sin(u * 7 + i) * 6, by = y + h * 0.4 - u * 34, f = (t >> 1) & 1; ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(bx), Math.round(by), 3, 2); ctx.fillRect(Math.round(bx) - 3, Math.round(by) - f * 2 + 1, 3, 1); ctx.fillRect(Math.round(bx) + 3, Math.round(by) - f * 2 + 1, 3, 1); }   // coloms
    if (km === 110) for (let i = 0; i < 5; i++) { const k = (t >> 2) + i * 7; if (k % 3) spark(x + w * (0.35 + H1(k) * 0.3), y + H1(k + 5) * h * 0.85, "#fff6b0"); }                      // llumets de la torre
    if (km === 150) for (let i = 0; i < 4; i++) { const bx = x + ((t * (1 + i * 0.3) + i * 31) % (w + 30)) - 15, by = y - 6 - i * 3 + Math.sin((t + i * 9) * 0.15) * 2, f = (t >> 2) & 1; for (let d = -3; d <= 3; d++) px(bx + d, by - (f ? 1 : -1) * Math.round(Math.abs(d) / 2), "#2a2040"); }   // ocells
    if (km === 200) for (let i = 0; i < 14; i++) { const u = (t * 2 + i * 23) % (w + 20); px(x - 10 + u, y + h - 3 - (i % 5) * 2 - Math.sin(u * 0.1) * 2, "#fbe4a4"); }                     // sorra que vola
    if (km === 260) for (let i = 0; i < 8; i++) { if (((t >> 3) + i) % 3) px(x + w * 0.1 + i * w * 0.11, y + h + 2 + (i % 3), "#ffffff", 2); }                                              // reflexos
    if (km === 320) for (let i = 0; i < 6; i++) { const u = ((t + i * 19) % 110) / 110, lx = x + w * (0.08 + i * 0.17) + Math.sin(u * 8 + i) * 3, ly = y + h * 0.6 - u * 55; ctx.fillStyle = "#e84a30"; ctx.fillRect(Math.round(lx), Math.round(ly), 3, 4); px(lx + 1, ly + 1, "#ffd860"); }   // fanals que pugen
    if (km === 400) for (let i = 0; i < 18; i++) { const u = (t + i * 29) % 80; px(x - 20 + (i * 17) % (w + 40) + Math.sin(u * 0.2 + i) * 4, y + u, i % 3 ? "#f8a8c4" : "#ffd6e4", i % 4 ? 1 : 2); }   // pètals
    if (km === 480) {                                                                                       // flama de la torxa i focs
      const fx = x + 75, fy = y + 4 - ((t >> 1) & 1); spark(fx, fy, "#ffd040"); px(fx, fy - 2, "#fff6b0");
      for (let i = 0; i < 3; i++) { const u = (t + i * 17) % 36, cx = x + w * (0.15 + i * 0.35), cy = y - 6 - (i % 2) * 10; if (u < 18) for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; px(cx + Math.cos(a) * u, cy + Math.sin(a) * u * 0.8 + u * u * 0.02, ["#ff5d5d", "#ffd040", "#6ad0ff"][i]); } }
    }
  }
  function drawLandmarks(P) {
    const hx = W * A(), base = hillBaseA + 3;
    for (const lm of LANDMARKS) {
      const c = LM[lm.km]; if (!c) continue; const w = c.width, xc = hx + W * (W < 260 ? 0.12 : 0.3) + (lm.km - cam) * K * PAR.hillA, x = Math.round(xc - w / 2); if (x > W + 4 || x + w < -4) continue;
      const r = region(lm.km), cols = P.c["hill" + r];
      {                                                             // mont de terra: la fita no flota
        const mw = Math.min(w + 26, 150), mx = Math.round(xc - mw / 2);
        for (let j = 0; j < 7; j++) { const ins = Math.max(0, 8 - Math.round(j * 1.4)); ctx.fillStyle = j === 0 ? cols[3] : j < 3 ? cols[2] : j < 5 ? cols[1] : cols[0]; ctx.fillRect(mx + ins, base - 3 + j, mw - 2 * ins, 1); }
        clump(mx + 6, base - 2, 3, P); clump(mx + mw - 7, base - 2, 3, P);
      }
      ctx.drawImage(lmTinted(c, P), x, base + 1 - c.height);
      drawStopFx(lm.km, x, base + 1 - c.height, w, c.height);
    }
    drawStartArch();
  }
  // ─ gorja de Mont-rebei: el riu turquesa travessa el terra i el camí passa per un pont penjat (x en coordenades de pantalla) ─
  function gorgeRange() { const hx = W * A(), x1 = Math.round(hx + (254 - cam) * K), x2 = Math.round(hx + (266 - cam) * K); return (x2 < -4 || x1 > W + 4) ? null : [x1, x2]; }
  function drawRiver(P, g) {
    const [x1, x2] = g, wc = P.c.water, y0 = hillBaseA + 6, fr = (af >> 2) % 3;
    for (let x = Math.max(0, x1); x < Math.min(W, x2); x++) {
      const e = Math.min(x - x1, x2 - x), bank = e < 4;
      for (let y = y0; y < H; y += 2) { const d = (y - y0) / (H - y0); let c = bank ? P.c.rock[1 + (e & 1)] : wc[((y >> 2) & 1) ? 1 : 2]; if (!bank) { const seg = ((x + fr * 4 + (y >> 2) * 7) % 16) < 5 && ((y >> 1) & 1) === 0; if (seg) c = wc[3]; else if (d < 0.1) c = wc[4]; } ctx.fillStyle = c; ctx.fillRect(x, y, 1, 2); }
    }
    ctx.fillStyle = P.c.rock[0]; ctx.fillRect(x1, y0, 1, H - y0); ctx.fillRect(x2 - 1, y0, 1, H - y0); ctx.fillStyle = P.c.rock[3]; ctx.fillRect(x1 + 1, y0, 1, H - y0);
  }
  function drawBridge(P, g) {
    const [x1, x2] = g, wd = P.c.wood, top = roadTop - 1, bot = roadBot + 1;
    for (let x = x1 - 4; x < x2 + 4; x++) { if (x < 0 || x >= W) continue; for (let y = top; y <= bot; y++) { ctx.fillStyle = (x - x1) % 5 === 0 ? wd[0] : y === top ? wd[3] : y > bot - 2 ? wd[1] : wd[2]; ctx.fillRect(x, y, 1, 1); } }
    const sag = 7, railY = top - 11;                                           // baranes: cables en catenària amb muntants
    for (let x = x1 - 4; x < x2 + 4; x++) { if (x < 0 || x >= W) continue; const t = (x - x1 + 4) / (x2 - x1 + 8); ctx.fillStyle = wd[3]; ctx.fillRect(x, railY + Math.round((1 - Math.pow(2 * t - 1, 2)) * sag), 1, 1); }
    for (let x = x1 - 4; x < x2 + 4; x += 10) { if (x < 0 || x >= W) continue; const t = (x - x1 + 4) / (x2 - x1 + 8), ry = railY + Math.round((1 - Math.pow(2 * t - 1, 2)) * sag); ctx.fillStyle = wd[1]; ctx.fillRect(x, ry, 2, top - ry); ctx.fillStyle = wd[3]; ctx.fillRect(x, ry, 1, top - ry); }
  }
  // ─ prat base (franges planes per regió, en blocs de 8 px) ─
  function drawGround(P, g) {
    const off = offOf(PAR.near), y0 = hillBaseA + 3;
    for (let x0 = -(off % 8 + 8) % 8 - 8 + 8; x0 < W + 8; x0 += 8) {
      const xx = x0 - 8, km = kmAt(xx + 4, PAR.near), r = region(km), cs = P.c["gr" + r];
      ctx.fillStyle = cs[1]; ctx.fillRect(xx, y0, 8, nearY2 - y0 - 2); ctx.fillStyle = cs[2]; ctx.fillRect(xx, nearY2 - 2, 8, roadTop - nearY2 + 2); ctx.fillStyle = cs[0]; ctx.fillRect(xx, y0, 8, 2);
      ctx.fillStyle = cs[0]; ctx.fillRect(xx, roadBot, 8, H - roadBot);
      if (((xx + off) >> 3) % 3 === 0) { ctx.fillStyle = cs[3]; ctx.fillRect(xx + 2, y0 + 6, 3, 1); ctx.fillRect(xx + 4, nearY2 + 2, 3, 1); }
    }
  }
  function hedge(x, y, w, P) { for (let i = 0; i < w; i++) { const h = 5 + Math.round(1.6 * Math.sin(i * 0.8) + (i % 7 === 3 ? 1 : 0)); ctx.fillStyle = P.c.hedge[1]; ctx.fillRect(x + i, y - h, 1, h); ctx.fillStyle = P.c.hedge[2]; ctx.fillRect(x + i, y - h, 1, 2); if (i % 5 === 2) { ctx.fillStyle = P.c.hedge[3]; ctx.fillRect(x + i, y - h, 1, 1); } ctx.fillStyle = P.c.hedge[0]; ctx.fillRect(x + i, y - 2, 1, 2); } }
  function stoneWall(x, y, w, P) { ctx.fillStyle = P.c.wall[1]; ctx.fillRect(x, y - 6, w, 6); ctx.fillStyle = P.c.wall[3]; ctx.fillRect(x, y - 6, w, 1); ctx.fillStyle = P.c.wall[0]; ctx.fillRect(x, y - 1, w, 1); for (let r = 0; r < 2; r++) for (let i = (r & 1) * 3; i < w; i += 6) { ctx.fillStyle = P.c.wall[2]; ctx.fillRect(x + i, y - 5 + r * 2, 5, 1); ctx.fillStyle = P.c.wall[0]; ctx.fillRect(x + i + 5, y - 5 + r * 2, 1, 2); } }
  function fence(x, y, w, P) { ctx.fillStyle = P.c.wood[1]; for (let i = 0; i < w; i += 8) ctx.fillRect(x + i, y - 8, 2, 8); ctx.fillStyle = P.c.wood[2]; ctx.fillRect(x, y - 6, w, 1); ctx.fillRect(x, y - 3, w, 1); ctx.fillStyle = P.c.wood[3]; for (let i = 0; i < w; i += 8) ctx.fillRect(x + i, y - 8, 1, 1); }
  function village(x, y, P, k) {                                    // poble: cases amb campanar, silueta una mica velada per la distància
    const n = 5 + Math.floor(H1(k * 2.2) * 3), lit = P.night > 0.4;
    for (let j = 0; j < n; j++) { const w = 8 + Math.floor(H1(k + j * 3) * 5), h = 7 + Math.floor(H1(k * 7 + j) * 6); houseAt(x + j * 9, y - (j & 1) * 2, w, h, P, 0, lit && H1(k * 5 + j) < 0.8, k); }
    const tx = x + n * 9 + 2; ctx.fillStyle = P.c.walC[1]; ctx.fillRect(tx, y - 24, 5, 24); ctx.fillStyle = P.c.walC[0]; ctx.fillRect(tx + 3, y - 24, 2, 24); ctx.fillStyle = P.c.roofR[1]; ctx.fillRect(tx - 1, y - 26, 7, 2); ctx.fillRect(tx + 1, y - 29, 3, 3); ctx.fillStyle = lit ? "#ffd36a" : P.c.dark[1]; ctx.fillRect(tx + 1, y - 19, 2, 3);
  }
  function drawNear(P, g) {
    const off = offOf(PAR.near), hx = W * A();
    const slot = 36, k0 = Math.floor((off - 60) / slot), k1 = Math.floor((off + W + 60) / slot);
    for (let k = k0; k <= k1; k++) {                                   // fila del fons (bardisses, pobles, oliveres)
      const x = k * slot - off, km = kmAt(x, PAR.near), r = region(km), v = H1(k * 4.3 + 1.1); if (g && x > g[0] - 14 && x < g[1] + 4) continue;
      if (r === 4) { if (v < 0.2) drawTree("rock", 1, x + 6, nearY1 + 1, k, km); }
      else if (v < 0.07 && km > 5 && km < 90) village(x, nearY1, P, k); else if (v < 0.5) hedge(x, nearY1, 22 + Math.floor(H1(k * 2.1) * 14), P);
      else if (v < 0.7 && r !== 3) drawTree(r === 1 ? "olive" : r === 2 ? "pine" : "oak", 0, x + 8, nearY1 + 2, k, km); else if (v < 0.8) drawTree("bush", 1, x + 6, nearY1 + 1, k, km);
    }
    for (let k = Math.floor((off - 60) / 48); k <= Math.floor((off + W + 60) / 48); k++) {         // fila del davant (marges, tanques, arbres)
      const x = k * 48 - off + Math.floor(H1(k * 1.7) * 8), km = kmAt(x, PAR.near), r = region(km), v = H1(k * 6.7 + 2.3); if (g && x > g[0] - 22 && x < g[1] + 6) continue;
      if (v < 0.3) stoneWall(x, nearY2 + 2, 30 + Math.floor(H1(k * 3.3) * 18), P); else if (v < 0.5 && r !== 3) fence(x, nearY2 + 2, 32, P);
      else if (v < 0.78) drawTree(r === 4 ? (v < 0.6 ? "rock" : "palm") : r === 1 ? (v < 0.6 ? "olive" : "oak") : r === 2 || r === 3 ? "pine" : (v < 0.62 ? "oak" : v < 0.7 ? "cypress" : "oak"), v < 0.64 ? 1 : 0, x + 14, nearY2 + 4, k * 3 + 1, km);
      else if (v < 0.9) drawTree("rock", 1, x + 6, nearY2 + 3, k, km);
    }
  }
  // ─ camí empedrat: filera clara a la vora, rajoles de 8x4 desfasades, filera d'ombra; fites kilomètriques i rètols de poble ─
  function drawRoad(P, g) {
    const off = offOf(PAR.road), rc = P.c.road, h = roadBot - roadTop + 1;
    ctx.fillStyle = rc[2]; ctx.fillRect(0, roadTop, W, h);
    for (let row = 0; row < 3; row++) {
      const y = roadTop + 1 + row * 4, sh = row * 4 + 3; ctx.fillStyle = rc[1]; ctx.fillRect(0, y + 3, W, 1);
      for (let x = -((off + (row & 1) * 4) % 8) - 8; x < W; x += 8) { const kk = Math.floor((x + off + (row & 1) * 4) / 8); ctx.fillStyle = H1(kk * 1.3 + row * 7) > 0.6 ? rc[3] : rc[2]; ctx.fillRect(x, y, 7, 3); ctx.fillStyle = rc[1]; ctx.fillRect(x + 7, y, 1, 3); if (H1(kk * 2.9 + row) > 0.8) { ctx.fillStyle = rc[4]; ctx.fillRect(x + 2, y, 3, 1); } }
    }
    ctx.fillStyle = rc[4]; ctx.fillRect(0, roadTop, W, 1); ctx.fillStyle = rc[0]; ctx.fillRect(0, roadBot, W, 1);
    const hx = W * A(), k0 = Math.floor(cam - 2 - hx / K), k1 = Math.ceil(cam + (W - hx) / K + 2);
    for (let km = Math.max(0, Math.floor(k0 / 10) * 10); km <= k1; km += 10) {                 // fita kilomètrica cada 10 km
      const x = Math.round(hx + (km - cam) * K); if (x < -10 || x > W + 10 || (g && x > g[0] - 6 && x < g[1] + 6)) continue;
      const tw = textW(String(Math.round(km * KM_MON))) + 3; ctx.fillStyle = P.c.wall[0]; ctx.fillRect(x - 3, roadTop - 11, tw + 1, 11); ctx.fillStyle = P.c.wall[3]; ctx.fillRect(x - 3, roadTop - 11, tw, 10); ctx.fillStyle = P.c.wall[2]; ctx.fillRect(x - 3, roadTop - 11, tw, 1); drawText(ctx, String(Math.round(km * KM_MON)), x - 3 + 1, roadTop - 9, P.c.dark[0]);
    }
    for (const m of MARKERS) {                                                                  // rètols amb el nom del poble, 6 km abans de cada fita
      const c = signCel(m[1], P), sx = Math.round(hx + (m[0] - 6 - cam) * K) - (c.width >> 1); if (sx > W + 4 || sx + c.width < -4 || (g && sx > g[0] - 10 && sx < g[1] + 4)) continue;
      ctx.drawImage(c, sx, roadTop - c.height + 2);
    }
  }
  function drawStartArch() {
    const P = getPal(cam), ax = Math.round(W * A() + (-6 - cam) * K); if (ax < -30 || ax > W + 30) return;
    const top = roadTop - 44, bot = roadBot, wd = P.c.wood;
    for (const px of [ax - 14, ax + 14]) { ctx.fillStyle = wd[1]; ctx.fillRect(px, top, 3, bot - top); ctx.fillStyle = wd[3]; ctx.fillRect(px, top, 1, bot - top); ctx.fillStyle = wd[0]; ctx.fillRect(px + 2, top, 1, bot - top); ctx.fillRect(px - 1, bot, 5, 2); }
    for (let i = -14; i <= 16; i++) for (let j = 0; j < 12; j++) { const wv = ((i + (af >> 2)) & 3) < 2 ? 0 : 1; ctx.fillStyle = Math.floor(j / 1.7) % 2 === 0 ? C_GOLD[3] : C_RED[2]; ctx.fillRect(ax + i, top + 2 + j + wv, 1, 1); }
    for (let i = -14; i <= 16; i++) { ctx.fillStyle = wd[0]; ctx.fillRect(ax + i, top + 1, 1, 1); ctx.fillRect(ax + i, top + 14, 1, 1); }
    for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (k + j) % 2 ? "#20182c" : "#fff4e0"; ctx.fillRect(ax - 14 + k * 4, top + 16 + j * 3, 4, 3); }
  }
  // ─ primer pla (parallax 1,4): mates i herba alta en silueta de 2 tons + vora clara d'1 px; rarament (1 cop cada ~3 pantalles) un tronc amb escorça i capçada tallada ─
  function fgBush(x, y, r, dk, rim) { disc2(x, y, r, dk[0]); disc2(x - 1, y - 1, r - 2, dk[1]); ctx.fillStyle = rim; for (let a = 2.4; a < 4.2; a += 0.35) ctx.fillRect(Math.round(x + Math.cos(a) * (r - 0.5)), Math.round(y + Math.sin(a) * (r - 0.5)), 1, 1); ctx.fillRect(x - 2, y - r + 1, 3, 1); }
  const FG_TRUNK = false;
  function drawFg(P, g) {
    const off = offOf(PAR.fg), dk = P.c.dark, rim = P.c.hedge[2], y0 = fgTop;
    ctx.fillStyle = dk[1]; ctx.fillRect(0, y0 + 3, W, H - y0 - 3); ctx.fillStyle = rim; ctx.fillRect(0, y0 + 3, W, 1); ctx.fillStyle = dk[2]; ctx.fillRect(0, y0 + 4, W, 1);
    const sl = 11, k0 = Math.floor((off - 30) / sl), k1 = Math.floor((off + W + 30) / sl);
    for (let k = k0; k <= k1; k++) {
      const x = k * sl - off + Math.floor(H1(k * 3.1) * 6), v = H1(k * 5.9 + 0.7), y = y0 + 4 + Math.floor(H1(k * 8.3) * (H - y0 - 5)); if (g && x > g[0] - 6 && x < g[1] + 6) continue;
      if (v < 0.42) { const tl = v < 0.14 ? 6 : 0; ctx.fillStyle = dk[0]; for (const [dx, hh] of [[0, 5], [2, 8], [4, 6], [6, 9], [8, 5]]) { ctx.fillRect(x + dx, y - hh - tl, 1, hh + tl); ctx.fillStyle = rim; ctx.fillRect(x + dx, y - hh - tl, 1, 1); ctx.fillStyle = dk[0]; } ctx.fillRect(x + 1, y - 3, 8, 3); }
      else if (v < 0.64) fgBush(x + 5, y - 4, 4 + (v > 0.55 ? 2 : 0), dk, rim);
      else if (v < 0.76) { ctx.fillStyle = dk[0]; ctx.fillRect(x + 1, y - 6, 1, 6); ctx.fillRect(x + 4, y - 5, 1, 5); ctx.fillStyle = ["#ffe27a", "#ffffff", "#ff8aa8", "#ff6a5a"][k & 3]; ctx.fillRect(x, y - 8, 3, 2); ctx.fillRect(x + 3, y - 7, 3, 2); ctx.fillStyle = dk[2]; ctx.fillRect(x, y - 2, 6, 2); }
      else if (v < 0.84) { disc2(x + 3, y - 2, 3, dk[0]); ctx.fillStyle = rim; ctx.fillRect(x + 1, y - 4, 3, 1); }
    }
    const ts = Math.round(W * 3.1), t0 = Math.floor((off - 90) / ts), t1 = Math.floor((off + W + 90) / ts);
    if (FG_TRUNK) for (let k = t0; k <= t1; k++) {                                                // objecte gran: tronc (desactivat: tapava el tió)
      if (H1(k * 7.7 + 3) < 0.45) continue; const x = k * ts + 60 + Math.floor(H1(k * 2.3) * (ts - 140)) - off, w = 18; if (x < -50 || x > W + 50 || (g && x > g[0] - 30 && x < g[1] + 30)) continue;
      const ctop = 14;
      for (const [cxx, cyy, r] of [[x + 7, ctop - 4, 22], [x - 14, ctop + 2, 15], [x + 28, ctop, 17], [x + 7, ctop + 14, 14]]) { disc2(cxx, cyy, r, dk[0]); disc2(cxx - 2, cyy - 2, r - 4, dk[1]); }
      for (const [cxx, cyy, r] of [[x + 7, ctop - 4, 22], [x - 14, ctop + 2, 15], [x + 28, ctop, 17]]) { ctx.fillStyle = rim; for (let a = 3.5; a < 5.3; a += 0.18) ctx.fillRect(Math.round(cxx + Math.cos(a) * (r - 1)), Math.round(cyy + Math.sin(a) * (r - 1)), 1, 1); }
      ctx.fillStyle = dk[0]; ctx.fillRect(x, ctop + 16, w, H - ctop - 16);                         // tronc amb textura d'escorça
      for (let yy = ctop + 16; yy < H; yy++) { const jx = Math.round(Math.sin(yy * 0.35 + k) * 1.2); ctx.fillStyle = dk[1]; ctx.fillRect(x + 2 + jx, yy, 1, 1); if (yy % 5 < 3) ctx.fillRect(x + 6 - jx, yy, 1, 1); if (yy % 13 === 4) { ctx.fillStyle = dk[2]; ctx.fillRect(x + 3, yy, 3, 1); } }
      ctx.fillStyle = rim; ctx.fillRect(x, ctop + 16, 1, H - ctop - 16); ctx.fillStyle = dk[0]; ctx.fillRect(x - 4, H - 10, w + 8, 10); ctx.fillRect(x - 2, H - 16, w + 4, 6); ctx.fillStyle = rim; ctx.fillRect(x - 4, H - 10, 1, 10);
    }
  }
  // ─ plaça d'esdeveniments al costat del camí: terra empedrada, garlandes, fila de gent minúscula, gegants / castell ─
  const CROWD = ["#e04a4a", "#4a7ae0", "#f0c040", "#3ab07a", "#e08ad0", "#ffffff"];
  function drawPlazaBack(km, P, wide) {
    const hx = W * A(), cxp = Math.round(hx + (km - cam) * K), hw = wide >> 1; if (cxp + hw < -10 || cxp - hw > W + 10) return;
    const py0 = roadTop - 16, pw = wide;
    ctx.fillStyle = P.c.wall[2]; ctx.fillRect(cxp - hw, py0, pw, roadTop - py0); ctx.fillStyle = P.c.wall[3]; ctx.fillRect(cxp - hw, py0, pw, 1);
    for (let y = py0 + 1; y < roadTop; y += 3) for (let x = cxp - hw + ((y / 3 | 0) & 1) * 4; x < cxp + hw; x += 8) { ctx.fillStyle = P.c.wall[1]; ctx.fillRect(x, y, 1, 3); } ctx.fillStyle = P.c.wall[0]; ctx.fillRect(cxp - hw, py0 + 1, 1, roadTop - py0);
    for (const px of [cxp - hw + 3, cxp + hw - 4]) { ctx.fillStyle = P.c.wood[1]; ctx.fillRect(px, py0 - 52, 2, 52); ctx.fillStyle = P.c.wood[3]; ctx.fillRect(px, py0 - 52, 1, 52); }
    const x0 = cxp - hw + 4, x1 = cxp + hw - 3, FC = ["#ffd24a", "#e04a4a", "#ffffff", "#4a7ae0"];     // garlanda amb banderoles
    for (let x = x0; x <= x1; x++) { const t = (x - x0) / (x1 - x0), y = py0 - 52 + Math.round(10 * (1 - Math.pow(2 * t - 1, 2))); ctx.fillStyle = P.c.wood[0]; ctx.fillRect(x, y, 1, 1); if ((x - x0) % 6 === 3) { ctx.fillStyle = FC[((x - x0) / 6 | 0) & 3]; const sw = ((af >> 2) + ((x - x0) / 6 | 0)) & 1; ctx.fillRect(x - 1, y + 1, 3, 3); ctx.fillRect(x, y + 4 + sw, 1, 1); } }
    for (let i = 0; i < Math.floor(pw / 7); i++) {                                                  // gent
      const x = cxp - hw + 6 + i * 7, bob = RM ? 0 : ((af >> 1) + i * 3) % 6 === 0 ? 1 : 0, y = roadTop - 4 - bob, sk = ["#ffcfa0", "#e8a47c", "#c07858"][i % 3];
      ctx.fillStyle = CROWD[(i * 5 + (km | 0)) % 6]; ctx.fillRect(x, y - 5, 4, 5); ctx.fillStyle = P.c.dark[0]; ctx.fillRect(x, y, 4, 1); ctx.fillStyle = sk; ctx.fillRect(x + 1, y - 8, 2, 3); ctx.fillStyle = P.c.dark[1]; ctx.fillRect(x + 1, y - 9, 2, 1);
      if (bob) { ctx.fillStyle = sk; ctx.fillRect(x - 1, y - 8, 1, 3); }
    }
  }
  // Esdeveniments a la plaça (al costat del camí, no a l'horitzó): castell (~2,2x el tió) i gegants (~1,6x) ballant davant de la gent
  const sxKm = km => Math.round(W * A() + (km - cam) * K);
  const castA = [], PLAZAS = [[22, "castell", 96]];
  // Detalls de cada país al costat del camí (tools/make-props.js): [km de ruta, nom]
  const PROPS = [[96, "paris"], [118, "paris"], [140, "roma"], [163, "roma"], [187, "egipte"], [214, "egipte"], [244, "india"], [274, "india"], [308, "xina"], [334, "xina"],
    [362, "japo"], [386, "japo"], [412, "japo"], [442, "novayork"], [466, "novayork"], [486, "novayork"]];
  const PROPART = {};
  // Vehicles al cel: globus aerostàtics sobre Europa i un avió cap a Nova York (posicions enteres, a 12 fps)
  function drawVehicles() {
    const t = af / 12;
    if (cam > 80 && cam < 180) for (const [o, f, cols] of [[0, 0.24, ["#e04a4a", "#ffd24a"]], [97, 0.4, ["#4a7ae0", "#ffffff"]]]) {
      const span = W + 60, x = Math.round(((o + W * 0.7 - cam * K * 0.12 - t * 3) % span + span) % span - 30), y = Math.round(horizonY * f + Math.sin(t * 0.9 + o) * 3);
      for (let j = -8; j <= 7; j++) { const hw = Math.round(j <= 0 ? Math.sqrt(64 - j * j) : 8 - j * 0.8); for (let i = -hw; i <= hw; i++) { ctx.fillStyle = cols[((i + 9) / 3 | 0) % 2]; ctx.fillRect(x + i, y + j, 1, 1); } }
      ctx.fillStyle = "#5a3a2a"; ctx.fillRect(x - 3, y + 9, 1, 3); ctx.fillRect(x + 2, y + 9, 1, 3); ctx.fillRect(x - 3, y + 12, 6, 4);
    }
    if (cam > 345) {
      const span = W + 120, x = Math.round((t * 16) % span) - 60, y = Math.round(horizonY * 0.22);
      for (let i = 0; i < 34; i += 3) { ctx.globalAlpha = 0.5 * (1 - i / 34); ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 6 - i, y + 1, 2, 1); } ctx.globalAlpha = 1;
      ctx.fillStyle = "#e8ecf8"; ctx.fillRect(x - 4, y, 18, 3); ctx.fillRect(x + 14, y + 1, 2, 1); ctx.fillStyle = "#9aa4c8"; ctx.fillRect(x + 3, y + 3, 5, 2); ctx.fillRect(x + 1, y + 5, 3, 1); ctx.fillStyle = "#e04a4a"; ctx.fillRect(x - 4, y - 3, 3, 3);
      if ((af >> 3) & 1) { ctx.fillStyle = "#ff5040"; ctx.fillRect(x + 5, y + 5, 1, 1); }
    }
  }
  function drawProps(P) {
    for (const [km, n] of PROPS) {
      const im = PROPART[n]; if (!im) continue; const x = sxKm(km) - (im.width >> 1); if (x > W + 4 || x + im.width < -4) continue;
      ctx.drawImage(lmTinted(im, P), x, roadTop - 2 - im.height);
    }
  }
  function drawPlazas(P) {
    for (const pz of PLAZAS) {
      drawPlazaBack(pz[0], P, pz[2]);
      if (pz[1] === "castell") drawCastell(pz[0]); else drawGegants(pz[0]);
    }
  }
  function drawCastell(km) {
    const im = ANIM.castell; if (!im) return;
    const x = sxKm(km) - (im.width >> 1); if (x > W + 4 || x + im.width < -4) return;
    const prog = clamp((cam - (km - 19)) / 9, 0, 1), fy = roadTop - 1, NF = 7, fh = Math.ceil(im.height / NF);
    for (let f = 0; f < NF; f++) {                                  // f = 0 és el pis de baix; cada pis rebota 1 px en 2 cels
      if (prog < (f + 1) / NF * 0.92) { castA[f] = null; continue; }
      if (castA[f] == null) castA[f] = af; const age = af - castA[f], bounce = RM ? 0 : age === 0 ? 1 : age === 1 ? -1 : 0;
      const sy0 = Math.max(0, im.height - (f + 1) * fh), hh = im.height - f * fh - sy0; if (hh <= 0) continue;
      ctx.drawImage(im, 0, sy0, im.width, hh, x, fy - (im.height - sy0) - bounce, im.width, hh);
    }
    if (prog >= 1 && !RM) {
      const topY = fy - im.height, wv = (af >> 1) & 1, mxx = x + (im.width >> 1);
      ctx.fillStyle = css(RP.skin[2]); ctx.fillRect(mxx + 2, topY - 7, 1, 7); ctx.fillRect(mxx + 1 + wv, topY - 9, 3, 3); ctx.fillStyle = css(RP.skin[3]); ctx.fillRect(mxx + 2 + wv, topY - 9, 1, 1);
      const cols = ["#2cc4a0", "#ffffff", "#d93a3a", "#ffe27a"]; for (let k = 0; k < 24; k++) { const p = (af * 0.06 + k / 24) % 1; ctx.fillStyle = cols[k % 4]; ctx.fillRect(Math.round(x - 6 + H1(k * 3.7) * (im.width + 12) + ((k + af) % 3) - 1), Math.round(fy - im.height + p * im.height * 1.05), 2, 1); }
    }
  }
  // Gegants: 3 formes (frontal, 3/4, perfil + miralls) x 2 cels de faldilla, precuinades; el gir és canviar de cel; saltet de 2 px
  const GC = [];
  function giantCels(i) {
    if (GC[i]) return GC[i]; const g = ANIM.gegants[i], w = g.width, h = g.height, set = {};
    const shape = (sc, sk, mir) => {
      const w2 = Math.max(6, Math.round(w * sc)), [c, x] = mk(w2 + 3, h);
      for (let y = 0; y < h; y++) { const low = y / h > 0.55 && sk, ww = w2 + (low ? 2 : 0), dx = (low ? 0 : 1); x.drawImage(g, 0, y, w, 1, dx, y, ww, 1); }
      if (!mir) return c; const [m, mx] = mk(c.width, h); mx.translate(c.width, 0); mx.scale(-1, 1); mx.drawImage(c, 0, 0); return m;
    };
    for (const [n, sc, mir] of [["F", 1, 0], ["Q", 0.7, 0], ["S", 0.42, 0], ["Qm", 0.7, 1], ["Sm", 0.42, 1]]) set[n] = [shape(sc, 0, mir), shape(sc, 1, mir)];
    return (GC[i] = set);
  }
  const TURN = ["F", "F", "Q", "S", "S", "Q", "F", "F", "Qm", "Sm", "Sm", "Qm"], HOP2 = [0, 0, 2, 2, 0, 0, 0, 0];
  function drawGegants(km) {
    const G = ANIM.gegants; for (let i = 0; i < 3; i++) if (!G[i]) return;
    let total = 0; for (let i = 0; i < 3; i++) total += G[i].width + 10;
    const x0 = sxKm(km) - (total >> 1); if (x0 > W + 8 || x0 + total < -8) return;
    const fy = roadTop - 1; let xx = x0; const hop = RM ? 0 : HOP2[af & 7];
    for (let i = 0; i < 3; i++) {
      const gw = G[i].width, gh = G[i].height, set = giantCels(i), step = RM ? 0 : (Math.floor(af / 3) + (i === 1 ? 6 : i * 4)) % TURN.length, c = set[TURN[step]][(af >> 1) & 1];
      ctx.drawImage(c, xx + ((gw - c.width) >> 1), fy - gh - hop); xx += gw + 10;
    }
  }

  function regKind(km, k) {
    const r = H1(k * 5.1);
    if (km >= 175 && km < 235) return r < 0.35 ? "palm" : "rock";
    if (km < 22) return r < 0.1 ? "palm" : r < 0.4 ? "oak" : r < 0.6 ? "cypress" : r < 0.85 ? "bush" : "rock";
    if (km > 270) return r < 0.6 ? "pine" : r < 0.8 ? "rock" : "bush";
    if (km > 130 && km < 260) return r < 0.4 ? "olive" : r < 0.6 ? "cypress" : r < 0.85 ? "bush" : "rock";
    return r < 0.4 ? "oak" : r < 0.55 ? "cypress" : r < 0.7 ? "pine" : r < 0.9 ? "bush" : "rock";
  }
  // Arbres vius: balanceig pel vent (per files), tardor a l'interior i versió nevada al Pirineu
  const VAR = new Map(), TREEART = {};      // arbres de codixel (tools/make-trees.js), amb alternativa procedural
  const ART_OF = { oak: "oak", cypress: "poplar", olive: "olive", pine: "pine" };
  function recolor(src, fn) { const [c, x] = mk(src.width, src.height); x.drawImage(src, 0, 0); const id = x.getImageData(0, 0, c.width, c.height); fn(id.data, c.width, c.height); x.putImageData(id, 0, 0); return c; }
  function variant(kind, sz, v) {
    const key = kind + sz + v; if (VAR.has(key)) return VAR.get(key); const src = TREE[kind][sz];
    VAR.set(key, v === "snow" ? recolor(src, (d, w, h) => { for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { const o = (y * w + xx) * 4; if (!d[o + 3]) continue; const up = y === 0 || !d[((y - 1) * w + xx) * 4 + 3], up2 = y < 2 || !d[((y - 2) * w + xx) * 4 + 3];
        if (up || (up2 && (xx + y) % 2 === 0)) { d[o] = 236; d[o + 1] = 244; d[o + 2] = 255; } else if (d[o + 1] > d[o]) { d[o] = d[o] * 0.8 | 0; d[o + 1] = d[o + 1] * 0.9 | 0; d[o + 2] = Math.min(255, d[o + 2] + 20); } } })
      : recolor(src, (d) => { for (let o = 0; o < d.length; o += 4) { if (!d[o + 3]) continue; if (d[o + 1] > d[o] * 1.05 && d[o + 1] > d[o + 2]) { const l = (d[o] + d[o + 1] + d[o + 2]) / 3; d[o] = Math.min(255, l * 1.5 + 40); d[o + 1] = l * 0.95 + 18; d[o + 2] = l * 0.25; } } }));
    return VAR.get(key);
  }
  function drawTree(kind, sz, x, y, k, km) {
    let c = TREE[kind][sz]; if (!c) return;
    const snowF = clamp((km - 300) / 90, 0, 1), autF = clamp((km - 180) / 40, 0, 1) * (1 - clamp((km - 300) / 40, 0, 1)), r = H1(k * 9.1);
    const at = kind === "pine" && km > 270 ? "fir" : ART_OF[kind], vv = r < snowF ? "snow" : (r < autF * 0.6 && kind !== "pine" && kind !== "palm") ? "autumn" : "summer", art = at && TREEART[at + sz + vv];
    if (art) c = art; else if (r < snowF) c = variant(kind, sz, "snow"); else if (r < autF * 0.6 && kind !== "pine" && kind !== "cypress" && kind !== "palm") c = variant(kind, sz, "autumn");
    const px = x - (c.width >> 1), py = y - c.height;
    if (RM) { ctx.drawImage(c, px, py); return; }
    ctx.drawImage(treeCels(c)[((Math.floor(tt / 250) + k) % 3 + 3) % 3], px, py);       // vent: bucle de 3 cels a 4 fps (el cim es decanta 0/1/0 px)
  }
  const TCELS = new Map();
  function treeCels(c) {
    let a = TCELS.get(c); if (a) return a;
    a = [0, 1, 0].map(o => { const [cc, x] = mk(c.width + 1, c.height), sp = Math.floor(c.height * 0.42); x.drawImage(c, 0, 0, c.width, sp, o, 0, c.width, sp); x.drawImage(c, 0, sp, c.width, c.height - sp, 0, sp, c.width, c.height - sp); return cc; });
    TCELS.set(c, a); return a;
  }
  // Neu amb vent (ràfegues) i dues mides, en 3 capes de parallax
  function drawSnow() {
    const inten = clamp((cam - 285) / 100, 0, 1); if (inten <= 0 || RM) return; const t = tt / 1000, n = Math.round(130 * inten), gust = Math.sin(t * 0.37) * 0.5 + Math.sin(t * 0.91) * 0.3 + 0.35, WW = W + 40;
    for (let k = 0; k < n; k++) {
      const L = k % 3, fall = 12 + L * 10 + (k % 4) * 4, x = (((H1(k * 3.1) * WW - cam * K * (0.2 + L * 0.2) - t * (6 + gust * 22 * (0.5 + L * 0.4)) + Math.sin(t * 0.9 + k) * 5) % WW) + WW) % WW - 20, y = (H1(k * 7.7) * H + t * fall) % H, big = L === 2 && k % 4 !== 1 || k % 9 === 0;
      ctx.fillStyle = L === 0 ? "#c4d4f2" : "#ffffff"; ctx.fillRect(Math.round(x), Math.round(y), big ? 2 : 1, big ? 2 : 1);
    }
  }
  // pluja fina a l'entorn de París (km 85-140): ratlles en diagonal per capes + lleu enfosquiment del cel
  function drawRain() {
    const inten = clamp(1 - Math.abs(cam - 112) / 28, 0, 1); if (inten <= 0 || RM) return;
    ctx.fillStyle = "rgba(38,48,86," + (0.16 * inten).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H);
    const t = tt / 1000, n = Math.round(95 * inten);
    for (let k = 0; k < n; k++) {
      const L = k % 3, sp = 150 + L * 70, x = (((H1(k * 3.7) * (W + 40) - cam * K * (0.15 + L * 0.15) - t * 22) % (W + 40)) + (W + 40)) % (W + 40) - 20, y = ((H1(k * 5.3) * H + t * sp) % (H + 8)) - 4;
      ctx.fillStyle = L === 0 ? "#8fa4d4" : "#cfe0ff"; ctx.fillRect(Math.round(x), Math.round(y), 1, L === 2 ? 5 : 3);
    }
  }
  // calor a Giza (km 180-230): pols càlid i línies d'aire que ondulen; pètals al Taj Mahal (km 232-290)
  function drawRegional() {
    if (RM) return;
    const t = tt / 1000, heat = clamp(1 - Math.abs(cam - 205) / 26, 0, 1), petal = clamp(1 - Math.abs(cam - 262) / 28, 0, 1);
    if (heat > 0) {
      ctx.fillStyle = "rgba(255,170,70," + (0.09 * heat).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H);
      for (let k = 0; k < 9; k++) { const y = horizonY + 2 + k * 3 + Math.sin(t * 2 + k) * 1, x0 = ((H1(k * 6.1) * W + t * 9 * (k % 2 ? 1 : -1)) % W + W) % W; ctx.fillStyle = "rgba(255,238,190," + (0.22 * heat).toFixed(3) + ")"; ctx.fillRect(Math.round(x0), Math.round(y), 14 + (k % 3) * 8, 1); ctx.fillRect(Math.round((x0 + 40) % W), Math.round(y + 1), 10, 1); }
    }
    const lant = clamp(1 - Math.abs(cam - 325) / 30, 0, 1);
    if (lant > 0) {                                                  // fanalets que pugen a la Gran Muralla
      const n = Math.round(14 * lant), WW = W + 20;
      for (let k = 0; k < n; k++) { const x = (((H1(k * 2.9) * WW - cam * K * 0.12 + Math.sin(t * 0.6 + k * 1.7) * 6) % WW) + WW) % WW - 10, y = H * 0.9 - ((H1(k * 6.7) * H * 0.9 + t * (6 + (k % 3) * 3)) % (H * 0.85)), fl = (Math.floor(t * 8 + k) & 3) === 0;
        ctx.fillStyle = "rgba(255,150,50,0.28)"; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 7, 8); ctx.fillStyle = fl ? "#ffe9a0" : "#ff9a3c"; ctx.fillRect(Math.round(x), Math.round(y), 3, 4); ctx.fillStyle = "#c93636"; ctx.fillRect(Math.round(x), Math.round(y) + 4, 3, 1); }
    }
    if (petal > 0) {
      const n = Math.round(45 * petal), WW = W + 30;
      for (let k = 0; k < n; k++) { const sp = 10 + (k % 4) * 5, x = (((H1(k * 4.3) * WW - cam * K * 0.25 - t * 9 + Math.sin(t * 1.3 + k) * 8) % WW) + WW) % WW - 15, y = (H1(k * 8.1) * (H + 10) + t * sp) % (H + 10) - 5; ctx.fillStyle = k % 3 === 0 ? "#ffd1e6" : k % 3 === 1 ? "#ffffff" : "#ff9cc4"; ctx.fillRect(Math.round(x), Math.round(y), 2, (k & 1) ? 1 : 2); }
    }
  }
  function drawFlyers() {
    const t = af / 12;                                                // ocells: poses a 12 fps
    if (cam < 190) for (let g = 0; g < 7; g++) { const gx = ((g * 83 - cam * K * 0.1 - t * (10 + g * 2)) % (W + 40) + (W + 40)) % (W + 40) - 20, gy = horizonY * (0.16 + 0.12 * ((g * 37) % 5) / 4) + Math.sin(t * 2 + g) * 2, fl = Math.floor(t * 5 + g) % 2; ctx.fillStyle = "#fff"; ctx.fillRect(gx - 3, gy + fl, 3, 1); ctx.fillRect(gx, gy, 1, 1); ctx.fillRect(gx + 1, gy + fl, 3, 1); }
    if (cam > 300 && cam < 480 && !ANIM.drac) { const dx = (W + 80) - ((t * 22 + cam * 0.5) % (W + 90)), dy = horizonY * 0.38 + Math.sin(t * 1.6) * 6, fl = Math.floor(t * 6) % 2;
      for (let i = 0; i < 18; i++) { const bx = dx + i * 1.6, by = dy + Math.sin(i * 0.5 + t * 4) * 2; ctx.fillStyle = css(RP.red[i % 3 === 0 ? 3 : 2]); ctx.fillRect(bx, by, 3, 3); ctx.fillStyle = "#2a1020"; ctx.fillRect(bx, by + 3, 3, 1); }
      ctx.fillStyle = css(RP.red[2]); ctx.fillRect(dx - 6, dy - 2, 7, 6); ctx.fillStyle = "#ffe060"; ctx.fillRect(dx - 4, dy - 1, 2, 2); ctx.fillStyle = css(RP.red[1]); ctx.fillRect(dx + 8, dy - 5 - fl * 3, 8, 2); ctx.fillRect(dx + 10, dy - 7 - fl * 3, 4, 2);
      if (Math.floor(t * 8) % 3 === 0) for (let k = 0; k < 6; k++) { ctx.fillStyle = css(RP.gold[2 + (k % 3)]); ctx.fillRect(dx - 12 - k * 3, dy + (k % 2) * 2, 2, 2); } }
  }
  // ───────── animacions catalanes (sprites a art/, vegeu tools/anim-refs) ─────────
  const ANIM = { castell: null, drac: null, gegants: [] };
  function poly(pts, col, c2) {
    const ctx = c2 || ctxMain();                                          // farciment per escombrat, sense antialiàsing
    let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    ctx.fillStyle = col;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const sy = y + 0.5, xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + (sy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) ctx.fillRect(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1, 1); }
  }
  const ctxMain = () => ctx;
  function ln(x0, y0, x1, y1, col, c2) { const c = c2 || ctx; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); c.fillStyle = col; for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); }
  function disc2(cx, cy, r, col) { ctx.fillStyle = col; for (let yy = -Math.ceil(r); yy <= Math.ceil(r); yy++) { const hw = Math.sqrt(Math.max(0, r * r - yy * yy)); ctx.fillRect(Math.round(cx - hw), Math.round(cy + yy), Math.round(2 * hw) + 1, 1); } }
  // Drac de correfoc: cap real + cos imaginat. Ales de 4 cels precuinades (perspectiva de la membrana), cos que fa passos al rellotge d'animació,
  // i alè de foc fet de sprites de 5 fotogrames (blanc → groc → taronja → vermell → gris) llançats a ràfegues.
  const WG = ["#0d1218", "#1a232c", "#2b3a47", "#47596a"], WING = {}, drac = { last: -1 };
  function wingCel(s, k) {
    const key = s * 10 + k; if (WING[key]) return WING[key];
    const [c, g] = mk(150, 96), AX = 124, AY = 74, flap = [-14, 0, 14, 0][k], wy = [1, 0.78, 0.55, 0.78][k], rx = AX, ry = AY, fa = flap * (s > 0 ? 1 : 0.8), sc = s > 0 ? 1 : 0.8;
    const tips = [[-30, -48], [-62, -38], [-86, -12]].map(p => [rx + p[0] * sc, ry + p[1] * sc * wy - fa * (0.6 + Math.abs(p[0]) / 90)]);
    const pts = [[rx, ry]]; for (let q = 0; q < 3; q++) { pts.push(tips[q]); if (q < 2) pts.push([(tips[q][0] + tips[q + 1][0]) / 2 + 3, (tips[q][1] + tips[q + 1][1]) / 2 + 12]); } pts.push([rx - 40, ry + 8]);
    poly(pts, s > 0 ? WG[1] : WG[0], g); for (const tp of tips) ln(rx, ry, tp[0], tp[1], WG[3], g); for (let q = 0; q < pts.length - 1; q++) ln(pts[q][0], pts[q][1], pts[q + 1][0], pts[q + 1][1], WG[2], g);
    return (WING[key] = { c, AX, AY });
  }
  // El drac es dibuixa a mida completa en un canvas fora de pantalla i es copia reduït (DSC) a l'escena.
  const DSC = 0.62, DPAD = 220; let dracC = null, dracO = { x: 0, y: 0 };
  const dmap = (x, y) => [dracO.x + (x - dracO.x) * DSC, dracO.y + (y - dracO.y) * DSC];
  function drawDrac() {
    const hd = ANIM.drac; if (!hd || cam < 296 || cam >= 345) return;
    if (!dracC || dracC.width !== W + DPAD || dracC.height !== H) { dracC = document.createElement("canvas"); dracC.width = W + DPAD; dracC.height = H; }
    const main = ctx, dc = dracC.getContext("2d"); dc.imageSmoothingEnabled = false; dc.setTransform(1, 0, 0, 1, 0, 0); dc.clearRect(0, 0, dracC.width, H); dc.translate(DPAD, 0);
    ctx = dc; try { drawDracBody(hd); } finally { ctx = main; dc.setTransform(1, 0, 0, 1, 0, 0); }
    const s = DSC, ox = dracO.x, oy = dracO.y;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(dracC, 0, 0, dracC.width, H, Math.round(ox - (ox + DPAD) * s), Math.round(oy - oy * s), Math.round(dracC.width * s), Math.round(H * s));
  }
  function drawDracBody(hd) {   // surt aviat: la majoria de partides acaben entre 100 i 250 km
    const ta = RM ? 0 : af / 12, ph = ta * 2.2, sh = hd.height, neckTop = 57 / 98 * sh, neckBot = 88 / 98 * sh, neckR = (neckBot - neckTop) / 2, neckY = (neckBot + neckTop) / 2, k = RM ? 1 : af & 3;
    const hx = Math.round(-20 + ((tt / 1000 * 18 + cam * 0.6) % (W + 300))), hy = Math.round(horizonY * 0.16 + [0, 2, 4, 2][(af >> 1) & 3]), nx = hx, ny = hy + neckY;
    const DG = ["#0f1a0b", "#1b2d12", "#2a451a", "#3c6126", "#5a8238"];
    for (const s of [-1, 1]) { const w = wingCel(s, k), rx = nx - 26 - (s < 0 ? 8 : 0), ry = ny - neckR - 1; ctx.drawImage(w.c, Math.round(rx - w.AX), Math.round(ry - w.AY)); }
    const segs = 44, P2 = [];
    for (let i = 0; i < segs; i++) { const u = i / segs; P2.push([nx + 14 - i * 2.9, ny + Math.round(Math.sin(ph - i * 0.32) * (3 + u * 10) + u * u * 10), Math.max(2.2, neckR * (1 - u * 0.86) + (i < 6 ? 2 : 0))]); }
    for (let i = segs - 1; i >= 0; i--) {
      const [x, y, r] = P2[i]; disc2(x, y, r, DG[1]); disc2(x - 1, y - 1.5, r * 0.78, DG[2]); if (i > 9) disc2(x - 2, y - r * 0.4, r * 0.3, DG[3]);
      for (let q = 0; q < 7; q++) { const a = q * 0.9 + (i % 2) * 0.45 + 3.6, rr = r * (0.35 + 0.3 * ((i + q) % 2)); ctx.fillStyle = DG[4]; ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr), 1, 1); }
    }
    for (let i = 1; i < segs - 4; i += 2) { const [x, y, r] = P2[i], hh = 3 + r * 0.3; poly([[x - 2, y - r + 1], [x + 1, y - r - hh], [x + 3, y - r + 1]], css(RP.red[2])); poly([[x - 2, y - r + 1], [x + 1, y - r - hh], [x, y - r + 1]], css(RP.red[3])); }
    ctx.drawImage(hd, hx, hy); dracO.x = hx; dracO.y = hy;
    const [mx, my] = dmap(hx + hd.width - 8, hy + Math.round(32 / 98 * sh));
    if (!RM && hx < W && hx > -hd.width && af % 6 === 0 && af !== drac.last) {
      drac.last = af;
      for (let q = 0; q < 3; q++) spawn({ kind: "fire", x: mx + q * 6, y: my + (q & 1) * 2, vx: 70 + q * 18, vy: -4 + q * 3, life: 0.5, g: -6 });
      for (let q = 0; q < 3; q++) spawn({ kind: "px", x: mx + 6, y: my, vx: 50 + Math.random() * 60, vy: -6 + Math.random() * 14, g: 150, life: 0.9, col: q ? "#ff9a3a" : "#ffe27a", sz: 1 });
    }
  }
  // ───────────────────────── caga tió + enxaneta: cels precompostes (estil GBA) ─────────────────────────
  // Cada pose es dibuixa UNA vegada en un canvas fora de pantalla (buildCels) i en joc només es fa drawImage de la cel
  // que toca a un rellotge d'animació de 12 fps (af): les poses es mantenen, no s'interpolen. Sense molles, sense cisalla.
  const C_GOLD = RP.gold.map(css), C_RED = RP.red.map(css), C_WOOD = RP.wood.map(css), C_SKIN = RP.skin.map(css);
  const CW = 68, CH = 46, CX = 34, CY = 44;               // cel del tió: contacte amb el terra a (CX,CY)
  const IDLE = 0, ANT = 1, LAUNCH = 2, SPRINT = 3, BRAKE = 4;
  const run = { ph: IDLE, t: 0, dur: 0, tier: 1, e: 0, prog: 0, dim: 0 };
  const hero = { lead: 0, salute: 0, hopAf: -99, sx: 0, lastDust: -1, lastTw: -1 };
  const CEL = { idle: [], walk: [], run: [], ant: null, launch: null, land: null, recover: null };
  const RCEL = { idle: [], wave: [], lean: null }, FLAGC = [];
  const IDLESEQ = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 1, 1, 0, 0, 0, 0, 3, 3];      // respiració; parpelleig a la 4a cel
  const VHOP = [5, 11, 16, 18, 16, 11, 6, 2, 0];                                               // salt de victòria (raresa 3-4) en frenar
  let parX = 0, parT = 0;                                                                          // paral·laxi suau del punter
  let windOff = 0, windV = 0;                                                                      // ràfega de vent als núvols en un encert rar
  let streakLv = 0;                                                                              // ratxa actual (la posa index.html): flames a l'heroi des de 5
  const HOP = [3, 4, 4, 2, 0];                                                                 // saltet del tió en una fita (px per cel)
  const LEG = [[-12, 0, -1], [-6, 0.5, -1], [7, 0.25, 1], [13, 0.75, 1]];                    // x del maluc, fase, costat del genoll

  function gait(ph, S, li, liftMax) {                                                          // peu clavat en suport, aixecat en el pas
    const p = (ph + LEG[li][1]) % 1, be = 0.6;
    if (p < be) return [S * (0.5 - p / be), 0];
    const u = (p - be) / (1 - be); return [-S * 0.5 + S * sm(u), Math.sin(u * Math.PI) * liftMax];
  }
  // pose = { sq, bob, up, fw, ph, S, lift, feet, face, tas:[dx,dy], hm }
  function renderTio(P) {
    const [c, g] = mk(CW, CH), sq = P.sq | 0, bob = P.bob | 0, up = P.up | 0, fw = P.fw | 0;
    const BB = CY - 7 + Math.round(Math.min(0, sq) * 0.7) - bob - up, dh = 24 + sq, dw = 40 - Math.round(sq * 0.7);
    const dx = CX - 21 + ((40 - dw) >> 1) + fw, top = BB - Math.round(20 * dh / 24);
    const mx = sx => dx + Math.floor(sx * dw / 40), my = sy => top + Math.floor(sy * dh / 24);
    for (let li = 0; li < 4; li++) {
      const L = LEG[li], hipx = CX + fw + L[0], hipy = BB - 1;
      let fx, lift; if (P.feet) { fx = hipx + P.feet[li][0]; lift = P.feet[li][1]; } else { const q = gait(P.ph || 0, P.S || 0, li, P.lift || 0); fx = hipx + q[0]; lift = q[1]; }
      fx = Math.round(fx); const fy = CY - Math.round(lift), dxx = fx - hipx, dyy = fy - hipy, d = Math.max(1, Math.min(Math.hypot(dxx, dyy), 11.4)), l = Math.max(5.5, (CY - hipy) * 0.62), hh = Math.sqrt(Math.max(0, l * l - d * d / 4)) * L[2];
      const kx = Math.round((hipx + fx) / 2 + (dyy / d) * hh), ky = Math.round((hipy + fy) / 2 + (-dxx / d) * hh), far = li === 1 || li === 3, c1 = far ? "#2c1428" : "#34182c", c2 = far ? "#42203a" : "#52283e";
      for (let q = 0; q < 2; q++) { ln(hipx + q, hipy, kx + q, ky, c1, g); ln(kx + q, ky, fx + q, fy - 1, c2, g); }
      g.fillStyle = "#58122a"; g.fillRect(fx - 1, fy - 1, 4, 2); g.fillStyle = far ? "#8a1e30" : "#b02a36"; g.fillRect(fx - 1, fy - 1, 4, 1);
    }
    g.drawImage(TIO, 0, 0, 40, 24, dx, top, dw, dh);
    const hm = P.hm | 0;                                                                         // faldilla de la manta, desplaçada una cel enrere
    for (let r = 0; r < 3; r++) for (let sx = 13; sx <= 22; sx++) { if (r === 2 && (sx & 1)) continue; g.fillStyle = Math.floor((sx - 13) / 2) % 2 ? C_GOLD[3 - (r > 0 ? 1 : 0)] : C_RED[2 - (r > 0 ? 1 : 0)]; g.fillRect(mx(sx) + Math.round(hm * (r + 1) / 3), BB + r, 1, 1); }
    const fc = FACE[P.face || "n"]; g.drawImage(Array.isArray(fc) ? fc[0] : fc, mx(31), my(9));
    const tax = mx(28), tay = my(3), ttx = tax + (P.tas[0] | 0), tty = tay + (P.tas[1] | 0);       // borla de la barretina (clau, no molla)
    ln(tax, tay, ttx, tty, C_RED[1], g); ln(tax, tay + 1, ttx, tty + 1, C_RED[0], g); g.fillStyle = C_GOLD[3]; g.fillRect(ttx - 1, tty, 3, 2); g.fillStyle = C_GOLD[4]; g.fillRect(ttx - 1, tty, 1, 1);
    return { c, rx: mx(16), ry: my(5) - 24, id: ++celSeq };
  }
  let celSeq = 0;
  function buildCels() {
    const bobW = [0, 1, 1, 0, 1, 1], bobR = [0, 2, 1, 0, 2, 1];
    [[0, [-2, 5]], [1, [-2, 5]], [1, [-2, 4]], [0, [-2, 5], "b"]].forEach((a, i) => { CEL.idle[i] = renderTio({ bob: a[0], tas: a[1], face: a[2] || "n", ph: 0, S: 0, lift: 0 }); });
    for (let i = 0; i < 6; i++) {
      CEL.walk[i] = renderTio({ bob: bobW[i], ph: i / 6, S: 9, lift: 4, tas: [-3, 5 - bobW[(i + 5) % 6]], hm: -1, face: "n" });
      CEL.run[i] = renderTio({ bob: bobR[i], fw: 1, ph: i / 6, S: 17, lift: 6, tas: [-6, 3 + bobR[(i + 5) % 6]], hm: -2, face: i % 3 === 1 ? "e" : "n" });
    }
    CEL.ant = renderTio({ sq: -3, S: 0, lift: 0, tas: [-1, 5], hm: 0, face: "e" });
    CEL.launch = renderTio({ sq: 4, up: 3, fw: 1, feet: [[-9, 4], [-12, 2], [-6, 5], [-10, 3]], tas: [-7, 2], hm: -3, face: "e" });
    CEL.land = renderTio({ sq: -3, feet: [[3, 0], [2, 0], [5, 0], [6, 0]], tas: [1, 6], hm: 2, face: "e" });
    CEL.recover = renderTio({ sq: 1, S: 0, lift: 0, tas: [-2, 5], hm: 0, face: "h" });
    // enxaneta (18x24 dins d'un canvas de 22x48 amb la perxa): 2 cels de repòs, 3 de saludar, 1 d'inclinada enrere
    const mkR = o => { const [c, g] = mk(22, 48), lean = o.lean || 0; for (let r = 0; r < 24; r++) g.drawImage(RIDER, 0, r, 18, 1, 2 + Math.round(lean * Math.pow(1 - r / 23, 1.3)), 18 + r + (o.sink && r < 12 ? 1 : 0), 18, 1);
      const dxh = Math.round(lean * Math.pow(1 - 8 / 23, 1.3)), tipx = 14 + Math.round(lean * 1.5);
      ln(14 + dxh, 27, tipx, 2, C_WOOD[2], g); g.fillStyle = C_SKIN[2]; g.fillRect(14 + dxh, 25, 1, 3); g.fillStyle = C_GOLD[3]; g.fillRect(tipx - 1, 1, 3, 2);
      if (o.arm != null) { g.fillStyle = C_SKIN[2]; g.fillRect(5 + o.arm, 12, 1, 9); g.fillRect(4 + o.arm, 10, 3, 3); g.fillStyle = C_SKIN[3]; g.fillRect(5 + o.arm, 10, 1, 1); }
      return { c, tipx }; };
    RCEL.idle = [mkR({}), mkR({ sink: 1 })]; RCEL.wave = [-1, 0, 1].map(a => mkR({ arm: a })); RCEL.lean = mkR({ lean: -3 });
    // bandera del món: bucle de 4 cels (ona precuinada), 8 fps en repòs i 16 fps a l'esprint
    for (let k = 0; k < 4; k++) {
      const [c, g] = mk(20, 14), wv = col => Math.round(Math.sin(col * 0.5 + k * Math.PI / 2) * (0.8 + col * 0.05));
      for (let col = 0; col < 20; col++) { const w0 = wv(col), sl = wv(col + 1) - w0; for (let j = 0; j < 10; j++) { const dx = col - 10, dy = j - 4.5, globe = dx * dx + dy * dy <= 17; g.fillStyle = globe ? ((((col * 3 + j * 5) % 11) < 4) ? "#4cb05c" : "#2f7ad0") : sl < 0 ? "#ffffff" : sl > 0 ? "#c8d0e8" : "#eef2ff"; g.fillRect(19 - col, 2 + j + w0, 1, 1); } }
      FLAGC.push(c);
    }
  }
  const SILH = new Map();
  function silh(c, tier) {                                           // silueta opaca tenyida amb el color de la raresa (es crea una sola vegada)
    let a = SILH.get(c); if (!a) { a = []; SILH.set(c, a); }
    if (!a[tier]) { const [cc, g] = mk(c.width, c.height); g.drawImage(c, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = GCOL[tier][0]; g.fillRect(0, 0, c.width, c.height); a[tier] = cc; }
    return a[tier];
  }
  function groundPx() { return camVel * K; }                      // velocitat del camí (parallax 1) en px/s

  // Versions del heroi per a cada paleta (es creen una vegada): de nit més fosc i blau; les parts càlides (galtes, barretina) conserven la calidesa
  function litCel(c, P) {
    const tf = P.tf; if (tf.a === 0 && tf.k === 1) return c;
    let m = P.hl; if (!m) m = P.hl = new Map(); let t = m.get(c); if (t) return t;
    t = recolor(c, (d) => { for (let o = 0; o < d.length; o += 4) { if (!d[o + 3]) continue; const r = d[o], g2 = d[o + 1], b = d[o + 2], warm = r > 150 && r > g2 * 1.45 && r > b * 1.45, st = (warm ? 0.45 : 1) * 0.9, k = 1 - (1 - tf.k) * st, a = tf.a * st; d[o] = clamp(r * k + (tf.t[0] - r * k) * a, 0, 255); d[o + 1] = clamp(g2 * k + (tf.t[1] - g2 * k) * a, 0, 255); d[o + 2] = clamp(b * k + (tf.t[2] - b * k) * a, 0, 255); } });
    m.set(c, t); return t;
  }
  function drawHero(dt) {
    const PL = getPal(cam);
    const h = hero, V = VFX[run.tier], gp = groundPx(), cruise = run.ph === LAUNCH || run.ph === SPRINT;
    let cel, rd = RCEL.idle[Math.floor(af / 6) & 1];
    if (run.ph === ANT) cel = CEL.ant;
    else if (run.ph === LAUNCH) { cel = CEL.launch; rd = RCEL.lean; }
    else if (run.ph === SPRINT) { const sc = cam * K; if (gp > 90) { cel = CEL.run[((Math.floor(sc / 5) % 6) + 6) % 6]; rd = RCEL.lean; } else cel = CEL.walk[((Math.floor(sc / 2.5) % 6) + 6) % 6]; }   // el cicle va lligat al camí recorregut: els peus no llisquen
    else if (run.ph === BRAKE) cel = run.t < 0.17 ? CEL.land : CEL.recover;
    else cel = CEL.idle[IDLESEQ[af % 24]];
    h.salute = Math.max(0, h.salute - dt);
    if (h.salute > 0 && !cruise && run.ph !== ANT) rd = RCEL.wave[af % 3];
    if (dt > 0) { if (cruise) h.lead = Math.min(V.lead, h.lead + Math.ceil(V.lead / 4)); else h.lead = Math.max(0, h.lead - Math.ceil(V.lead / 8)); }   // 6 px endavant en 4 fotogrames; tornada en 8
    const hopI = af - h.hopAf, vI = af - (h.vhopAf === undefined ? -99 : h.vhopAf), hop = Math.max(hopI >= 0 && hopI < HOP.length ? HOP[hopI] : 0, vI >= 0 && vI < VHOP.length ? VHOP[vI] : 0);
    const ox = Math.round(W * A()) + h.lead - CX, oy = heroY - CY - hop;
    h.sx = ox + CX;
    const sw = 34 - hop * 2 + (cel === CEL.ant || cel === CEL.land ? 2 : 0), sx0 = ox + CX - (sw >> 1);
    const shc = getPal(cam).c.road[0]; ctx.fillStyle = shc; ctx.fillRect(sx0 + 4, heroY - 1, sw - 8, 1); ctx.fillRect(sx0, heroY, sw, 2); ctx.fillRect(sx0 + 4, heroY + 2, sw - 8, 1);   // ombra de contacte sòlida
    const rcx = ox + cel.rx - 2, rcy = oy + cel.ry - 18;
    if (cruise && !RM) {                                              // imatges residuals: siluetes opaques que parpellegen en fotogrames alterns (com un sprite de GBA)
      const n = Math.min(3, V.ghosts);
      for (let i = n; i >= 1; i--) if (((rfc + i) & 1) === 0) { ctx.drawImage(silh(cel.c, run.tier), ox - i * 7, oy); ctx.drawImage(silh(rd.c, run.tier), rcx - i * 7, rcy); }
    }
    if (streakLv >= 5 && !RM && af !== h.lastFl) {                      // aura de flames de la ratxa
      h.lastFl = af; const nf = streakLv >= 9 ? 3 : streakLv >= 7 ? 2 : 1;
      for (let k = 0; k < nf; k++) spawn({ kind: "fire", x: ox + CX - 8 + Math.floor(Math.random() * 24), y: oy + CY + 4 - Math.floor(Math.random() * 16), vx: -14 - Math.random() * 10, vy: -22 - Math.random() * 14, g: -8, life: 0.42 + Math.random() * 0.2 });
    }
    ctx.drawImage(litCel(cel.c, PL), ox, oy); ctx.drawImage(litCel(rd.c, PL), rcx, rcy);
    ctx.drawImage(litCel(FLAGC[Math.floor(tt / (cruise ? 62.5 : 125)) & 3], PL), rcx + rd.tipx - 21, rcy + 3);
    if (cruise && !RM) {                                              // pols de les potes i guspires, a cada cel (no cada fotograma)
      if (af !== h.lastDust && af % 2 === 0) { h.lastDust = af; spawn({ kind: "puff", x: ox + CX - 18, y: heroY - 2, life: 0.33, gnd: true }); }
      if (V.trail && af !== h.lastTr) {                              // estela de guspires del color de la raresa, cada cel; creix amb la raresa
        h.lastTr = af; const tc = GCOL[run.tier];
        for (let i = 0; i < V.trail; i++) spawn({ kind: "px", x: ox + CX - 20 - Math.floor(Math.random() * 6), y: heroY - 3 - Math.floor(Math.random() * 16), vx: -(40 + Math.random() * 50), vy: 0, g: 0, life: 0.28 + Math.random() * 0.2, col: tc[i % tc.length], sz: run.tier >= 3 ? 2 : 1 });
      }
      if (V.spark && af !== h.lastTw && af % 3 === 0) { h.lastTw = af; spawn({ kind: "twink", tier: run.tier, x: ox + CX - 22 + Math.floor(Math.random() * 40), y: heroY - 8 - Math.floor(Math.random() * 30), life: 0.33 }); }
    }
  }
  const lights = [];                                                      // llums registrades (finestres, cuques de llum): ja no fan bloom
  // ───────────────────────── l'avanç èpic: anticipació → llançament → esprint → frenada (estil GBA) ─────────────────────────
  const GCOL = [null, ["#7fbf3a", "#c3e88d", "#ffffff"], ["#ff8a3d", "#ffc08a", "#ffd24a"], ["#d6407f", "#ff9cc4", "#ffe27a"], ["#ffd24a", "#fff4a8", "#ff8a4a", "#ffffff"]];
  // Paràmetres per raresa (1..4). hit = fotogrames (60 Hz) d'hit-stop de TOTA l'escena; flash = fotogrames de pantalla blanca
  const VFX = [null,
    { ant: 0.25, launch: 0.10, brake: 0.30, lead: 5, ghosts: 2, lines: 10, flash: 0, hit: 0, shake: 0, spark: 0, trail: 0, wave: 54, land: 1 },
    { ant: 0.25, launch: 0.10, brake: 0.34, lead: 6, ghosts: 2, lines: 16, flash: 0, hit: 0, shake: 2, spark: 1, trail: 2, wave: 66, land: 1 },
    { ant: 0.30, launch: 0.12, brake: 0.40, lead: 7, ghosts: 3, lines: 24, flash: 2, hit: 4, shake: 3, spark: 1, trail: 3, wave: 86, land: 2 },
    { ant: 0.33, launch: 0.15, brake: 0.50, lead: 8, ghosts: 3, lines: 34, flash: 4, hit: 7, shake: 4, spark: 2, trail: 5, wave: 110, land: 2 }];
  const SHAKE = [null, null, [1, -1, 1, 0], [2, -2, 1, -1, 1, 0], [3, -3, 2, -2, 2, -1, 1, -1, 1, 0]];   // desplaçaments enters fixos, un per fotograma
  let camVel = 0, camArmed = false, camStart = 0, gt = 0, tt = 0, af = 0, rfc = 0, hitF = 0, slowMs = 0, flashF = 0, shakeTab = null, shakeI = 0, pend = 0, pendT = 0;
  // camí d'esprint: arrencada ràpida (~0,15 s), velocitat de creuer constant i frenada curta (~0,35 s)
  function easeGBA(u, D) {
    const a = Math.min(0.15 / D, 0.3), b = Math.min(0.35 / D, 0.4), c = 1 - b, tot = 1 - a / 2 - b / 2;
    if (u <= 0) return 0; if (u >= 1) return 1;
    if (u < a) return u * u / (2 * a) / tot; if (u < c) return (a / 2 + (u - a)) / tot;
    const v = u - c; return (a / 2 + (c - a) + v - v * v / (2 * b)) / tot;
  }
  function shakeStart(tier) { if (!RM && SHAKE[tier] && VFX[tier].shake) { shakeTab = SHAKE[tier]; shakeI = 0; } }
  // ─ sprites d'efectes precuinats (una vegada) ─
  const FX = { puff: [], shock: [], impact: [], twink: [], gift: [], fire: [], stamp: [] };
  function buildFx() {
    const dust = [RP.sand[3], RP.sand[4]].map(css), dark = css(RP.ochre[2]);
    const disc = (g, cx, cy, r, col) => { g.fillStyle = col; for (let y = -r; y <= r; y++) { const hw = Math.round(Math.sqrt(r * r - y * y + 0.5)); g.fillRect(cx - hw, cy + y, 2 * hw + 1, 1); } };
    // pols: cercle ple → anell → 2 punts → (res)
    FX.puff = [0, 1, 2].map(i => { const [c, g] = mk(11, 11); if (i === 0) { disc(g, 5, 5, 3, dust[0]); g.fillStyle = dust[1]; g.fillRect(4, 3, 2, 1); } else if (i === 1) { disc(g, 5, 5, 4, dust[0]); g.clearRect(3, 3, 5, 5); } else { g.fillStyle = dust[0]; g.fillRect(1, 2, 2, 2); g.fillRect(8, 7, 2, 2); } return c; });
    // ona expansiva: el·lipse de 5 fotogrames, per raresa
    for (let t = 1; t <= 4; t++) { const R = VFX[t].wave, col = GCOL[t][0], col2 = GCOL[t][2]; FX.shock[t] = [0.22, 0.45, 0.68, 0.88, 1].map((k, i) => { const rx = Math.round(R * k), ry = Math.max(2, Math.round(rx * 0.26)), [c, g] = mk(rx * 2 + 5, ry * 2 + 5); g.fillStyle = i < 3 ? col : col2; const n = Math.max(24, rx * 3); const seen = new Set(); for (let q = 0; q < n; q++) { const an = q / n * Math.PI * 2, x = Math.round(rx + 2 + Math.cos(an) * rx), y = Math.round(ry + 2 + Math.sin(an) * ry), key = x * 999 + y; if (seen.has(key)) continue; seen.add(key); g.fillRect(x, y, 2, i < 3 && Math.sin(an) > 0 ? 2 : 1); } return c; }); }
    // impacte: estrella blanca de 3 fotogrames
    FX.impact = [8, 12, 17].map((L, i) => { const s = L * 2 + 3, [c, g] = mk(s, s); g.fillStyle = "#ffffff"; const m = L + 1; for (let y = -L; y <= L; y++) for (let x = -L; x <= L; x++) { const ax = Math.abs(x), ay = Math.abs(y); if (ax + ay <= L * 0.45 || (ax <= 1 && ay <= L) || (ay <= 1 && ax <= L) || (ax === ay && ax <= L * 0.7)) g.fillRect(m + x, m + y, 1, 1); } if (i === 2) { g.clearRect(m - 1, m - 1, 3, 3); } return c; });
    // espurna: + → x → . → (res), blanca/de color de raresa
    FX.twink = []; for (let t = 1; t <= 4; t++) FX.twink[t] = [0, 1, 2].map(i => { const [c, g] = mk(7, 7); g.fillStyle = i === 2 ? GCOL[t][1] : "#ffffff"; if (i === 0) { g.fillRect(3, 0, 1, 7); g.fillRect(0, 3, 7, 1); } else if (i === 1) { for (let k = 0; k < 7; k++) { g.fillRect(k, k, 1, 1); g.fillRect(6 - k, k, 1, 1); } } else g.fillRect(3, 3, 1, 1); return c; });
    // regals: caixa de 4 cels (0/90/180/270): el llaç gira al voltant
    FX.gift = []; for (let t = 1; t <= 4; t++) { const sz = t === 1 ? 11 : 10; FX.gift[t] = [0, 1, 2, 3].map(rot => { const [c, g] = mk(sz + 2, sz + 2); g.fillStyle = "#2a1432"; g.fillRect(1, 2, sz, sz - 1); g.fillStyle = GCOL[t][rot & 1 ? 0 : 1] === "#ffffff" ? GCOL[t][1] : GCOL[t][0]; g.fillRect(2, 3, sz - 2, sz - 3); g.fillStyle = "#ffe27a"; if (rot % 2 === 0) { g.fillRect(1 + (sz >> 1), 3, 2, sz - 3); } else g.fillRect(2, 3 + ((sz - 3) >> 1), sz - 2, 2);
        const bx = [[1 + (sz >> 1), 0], [sz, 1 + (sz >> 1)], [1 + (sz >> 1), sz], [0, 1 + (sz >> 1)]][rot]; g.fillStyle = "#fff4a8"; g.fillRect(bx[0], bx[1], 2, 2); return c; }); }
    // alè de foc del drac: 5 fotogrames blanc → groc → taronja → vermell → gris
    // segell d'arribada: halo translúcid + contorn de 2 px + fotograma blanc, per raresa
    for (let t = 1; t <= 4; t++) {
      const rx = Math.min(80, Math.round(VFX[t].wave * 0.8)), ry = Math.round(rx * 0.4), pad = 3, cw = rx * 2 + pad * 2, ch = ry * 2 + pad * 2, cx = rx + pad, cy = ry + pad;
      const [halo, hg] = mk(cw, ch), [flash, fg] = mk(cw, ch);
      hg.globalAlpha = 0.2; hg.fillStyle = GCOL[t][0]; hg.beginPath(); hg.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); hg.fill();
      hg.globalAlpha = 1; hg.fillStyle = GCOL[t][2];
      for (let a = 0; a < 360; a += 2) { const r = a * Math.PI / 180; hg.fillRect(Math.round(cx + Math.cos(r) * rx) - 1, Math.round(cy + Math.sin(r) * ry) - 1, 2, 2); }
      fg.fillStyle = "#ffffff"; fg.beginPath(); fg.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2); fg.fill();
      FX.stamp[t] = [halo, flash];
    }
    FX.fire = ["#ffffff", "#ffe27a", "#ffa33a", "#d9482a", "#6a6670"].map((col, i) => { const r = [2, 3, 4, 4, 5][i], [c, g] = mk(r * 2 + 3, r * 2 + 3); g.fillStyle = col; for (let y = -r; y <= r; y++) { const hw = Math.round(Math.sqrt(r * r - y * y + 0.5)); g.fillRect(r + 1 - hw, r + 1 + y, 2 * hw + 1, 1); } return c; });
  }
  function startRun(tier) {
    run.tier = tier; run.ph = ANT; run.t = 0; run.dur = VFX[tier].ant; run.dim = 0; camArmed = false;
    const hx = W * A();
    for (let i = 0; i < 6 + tier * 2; i++) { const a = Math.random() * Math.PI, r = 18 + Math.random() * 16, x0 = hx + Math.cos(a) * r * (Math.random() < 0.5 ? -1 : 1), y0 = heroY - 1 - Math.sin(a) * r * 0.22; spawn({ kind: "px", x: x0, y: y0, vx: (hx - x0) / run.dur, vy: (heroY - y0) / run.dur, life: run.dur * 0.9, col: "#e4c690", sz: 1 }); }
  }
  function enterLaunch() {
    const V = VFX[run.tier], tier = run.tier, hx = W * A() + hero.lead;
    run.ph = LAUNCH; run.t = 0; run.dur = V.launch; camFrom = cam; camArmed = true; camStart = gt;
    if (!RM) { hitF = V.hit; flashF = V.flash; shakeStart(tier); }
    spawn({ kind: "shock", tier, x: hx, y: heroY + 1, life: 0.42, gnd: true });
    spawn({ kind: "impact", x: hx + 4, y: heroY - 14, life: 0.18 });
    for (let i = 0; i < 4 + tier; i++) spawn({ kind: "puff", x: hx - 16 + Math.floor(Math.random() * 36), y: heroY - 1 - Math.floor(Math.random() * 3), vx: (i % 2 ? 1 : -1) * (20 + Math.random() * 40), vy: -5 - Math.random() * 8, life: 0.33, gnd: true });
    gifts(tier); exhaust(tier);
    if (window.Sfx && Sfx.launch) Sfx.launch(tier);
  }
  // espurnes de l'escapament, darrere el tió (x limitada perquè no surtin de pantalla)
  function exhaust(tier) { const bx = Math.max(8, hero.sx - 22 || W * A() - 22); for (let i = 0; i < 4 + tier * 2; i++) spawn({ kind: "twink", tier, x: Math.max(6, bx - Math.floor(Math.random() * 20)), y: heroY - 18 + Math.floor(Math.random() * 14), life: 0.25 + Math.random() * 0.15 }); }
  function enterBrake() {
    if (run.tier >= 3 && !RM) hero.vhopAf = af + 2;
    const V = VFX[run.tier], tier = run.tier, hx = W * A();
    run.ph = BRAKE; run.t = 0; run.dur = V.brake; camArmed = false; shakeStart(tier >= 3 ? 2 : 0);
    for (let i = 0; i < 5; i++) spawn({ kind: "puff", x: hx - 8 + Math.floor(Math.random() * 36), y: heroY - 1, vx: 25 + Math.random() * 45, vy: -4 - Math.random() * 8, life: 0.33, gnd: true });
    for (let k = 0; k < 2; k++) spawn({ kind: "skid", x: hx - 14, y: heroY + 3 + k * 5, life: 1.4, len: 12 + tier * 3, gnd: true });
    if (tier === 4) { if (!RM) slowMs = 400; for (let k = 0; k < 6; k++) queue.push({ t: nowMs + k * 260, fn: () => firework(W * (0.12 + Math.random() * 0.76), horizonY * (0.12 + Math.random() * 0.4), GCOL[4]) }); spawn({ kind: "shock", tier: 4, x: hx, y: heroY + 1, life: 0.5, gnd: true }); }
    if (window.Sfx && Sfx.land) Sfx.land(tier);
  }
  function updateRun(dt) {
    const V = VFX[run.tier];
    run.t += dt;
    if (run.ph === ANT) { run.dim = run.tier === 4 ? 0.12 : 0; if (run.t >= run.dur) enterLaunch(); }
    else if (run.ph === LAUNCH) { if (run.t >= run.dur) { run.ph = SPRINT; run.t = 0; if (window.Sfx && Sfx.trail) Sfx.trail(); } }
    else if (run.ph === BRAKE) { run.dim = 0; if (run.t >= run.dur) run.ph = IDLE; }
    run.e = camArmed && camDur > 0 ? 1 : 0;
  }
  // línies de concentració (anticipació, raresa 3-4) i línies de velocitat: guions sòlids d'1 px de dues llargàries que passen ràpid (sense dither ni alfa)
  function drawSpeed() {
    if (RM) return;
    const V = VFX[run.tier], hx = hero.sx || W * A(), hy = heroY - 18;
    if (run.ph === ANT && run.tier >= 3) {
      const p = clamp(run.t / run.dur, 0, 1), n = run.tier === 4 ? 24 : 14;
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + H1(k) * 0.4, r1 = Math.round(lerp(W * 0.42, 34, p)) + Math.round(H1(k * 3.3) * 10), r0 = r1 + 10 + Math.round(H1(k * 1.9) * 12); ln(hx + Math.cos(a) * r0, hy + Math.sin(a) * r0 * 0.75, hx + Math.cos(a) * r1, hy + Math.sin(a) * r1 * 0.75, "#ffffff"); }
    }
    if (!run.e) return;
    const W2 = W + 60;
    for (let l = 0; l < 2; l++) {
      const n = Math.round(V.lines / 2), len = l ? 28 : 13, step = l ? 19 : 11; ctx.fillStyle = l ? "#ffffff" : GCOL[run.tier][1];
      for (let k = 0; k < n; k++) { const x = ((Math.floor(H1(k * 7.7 + l * 5.1) * W2) - rfc * step) % W2 + W2) % W2 - 30, y = Math.floor(lerp(horizonY * 0.35, H - 2, H1(k * 3.1 + l * 17))); ctx.fillRect(x, y, len, 1); }
    }
  }

  // ───────────────────────── partícules (animacions de sprites, sense alfa) ─────────────────────────
  function spawn(o) { if (parts.length > 600) return; const p = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, col: "#fff", sz: 1, kind: "p", bounce: 0, gnd: false, tier: 1 }, o); p.max = p.max || p.life; parts.push(p); }
  // regals: sortida en font cap amunt i enrere en el LLANÇAMENT; l'x d'aterratge es limita perquè sempre es vegin a pantalla
  function gifts(tier) {
    const n = [0, 8, 12, 16, 24][tier], bx = Math.max(10, (hero.sx || W * A()) - 20), by = heroY - 9, avail = Math.max(8, bx - 8), gG = 380;
    spawn({ kind: "pop", x: bx + 2, y: by + 2, life: 0.05 });                    // espurna blanca d'1 fotograma al cul
    for (let i = 0; i < n; i++) {
      const vy = -(90 + Math.random() * 60), gy = heroY + 2 + Math.random() * 8, T = (-vy + Math.sqrt(vy * vy + 2 * gG * (gy - by))) / gG, vx = -(0.2 + Math.random() * 0.8) * Math.min(avail / T, 120);
      spawn({ kind: "gift", tier, x: bx, y: by, vx, vy, g: gG, life: 2.3 + Math.random() * 0.5, bounce: 1, gy, gnd: false, landed: false, rot: i & 3 });
    }
  }
  // segell d'arribada a una fita: anell + estrella d'impacte sobre l'heroi, escalat per raresa (no bloqueja res, <0,5 s)
  function stamp() {
    const t = clamp(run.tier | 0, 1, 4), sx = hero.sx || W * A(), sy = heroY - 14;
    if (RM) { spawn({ kind: "pop", x: sx, y: sy, life: 0.05 }); return; }
    spawn({ kind: "stamp", tier: t, x: sx, y: heroY, life: 0.6, late: true });
    if (t >= 2) spawn({ kind: "impact", x: sx, y: sy - 12, life: 0.3, late: true });
    const nf = [0, 6, 8, 11, 15][t], sk = ["#f2c9a0", "#d9a273", "#a8734a"], sh = ["#d6407f", "#3d8fd9", "#ffd24a", "#7fbf3a", "#ffffff", "#ff8a3d"];
    for (let k = 0; k < nf; k++) spawn({ kind: "fan", x: sx + 26 + Math.random() * Math.max(10, W - sx - 44), y: heroY + 1 + Math.floor(Math.random() * 9), life: 1.1 + Math.random() * 0.5, ph: Math.random() * 6, skin: sk[k % 3], shirt: sh[k % 6], late: true });   // públic que celebra l'arribada
    if (t >= 3) hitF = Math.max(hitF, 2);
    if (t >= 4) for (let k = 0; k < 2; k++) spawn({ kind: "puff", x: sx - 14 + k * 28, y: sy + 8, life: 0.35 });
  }
  function firework(x, y, col) { spawn({ kind: "rocket", x, y: horizonY * 0.95, vx: 0, vy: -150, g: 60, life: Math.max(0.2, (horizonY * 0.95 - y) / 140), max: 1, col: "#ffe08a", fc: col }); }
  function explode(x, y, cols) { for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, s = 28 + Math.random() * 26; spawn({ kind: "px", x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 38, life: 0.9 + Math.random() * 0.5, col: cols[i % cols.length], sz: 2 }); } }
  function burst(tier) {
    tier = clamp(tier | 0, 1, 4); if (!RM && tier >= 2) windV = Math.max(windV, 35 * tier);
    if (RM) { gifts(tier); return; }                                  // sense moviment: només els regals
    pend = tier; pendT = nowMs;
  }
  // núvol de mala sort sobre l'heroi en fallar (res si RM)
  function meteor() { if (RM) return; const x0 = W * (0.25 + Math.random() * 0.7), y0 = horizonY * (0.08 + Math.random() * 0.3); spawn({ kind: "meteor", x: x0, y: y0, vx: -75 - Math.random() * 40, vy: 30 + Math.random() * 14, life: 0.9, late: true }); }
  // pista: espurnes daurades pugen de l'heroi com una idea (res si RM)
  function idea() { if (RM) return; const x = (hero.sx || W * A()) + 2; for (let k = 0; k < 14; k++) spawn({ kind: "px", x: x + (Math.random() - 0.5) * 8, y: heroY - 30 - Math.random() * 6, vx: (Math.random() - 0.5) * 22, vy: -38 - Math.random() * 40, g: 20, life: 0.8 + Math.random() * 0.4, col: k % 3 ? "#ffd24a" : "#ffffff", sz: 2, late: true }); }
  function fail() { if (RM) return; spawn({ kind: "gloom", x: (hero.sx || W * A()) - 2, y: heroY - 58, life: 1.5, late: true }); }
  function celebrate() { for (let k = 0; k < 14; k++) queue.push({ t: nowMs + k * 220, fn: () => firework(W * (0.1 + Math.random() * 0.8), horizonY * (0.1 + Math.random() * 0.5), GCOL[4]) }); if (!RM) { flashF = 4; shakeStart(3); } }
  function updateParts(dt) {
    const gp = groundPx() * dt;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0) { if (p.kind === "rocket") explode(p.x, p.y, p.fc); parts.splice(i, 1); continue; }
      if (p.gnd || (p.kind === "gift" && p.landed)) p.x -= p.kind === "gift" ? gp * 0.6 : gp;
      if (p.kind === "shock" || p.kind === "skid" || p.kind === "impact" || p.kind === "pop" || p.kind === "twink") continue;
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === "gift") {
        if (p.x < 6) { p.x = 6; p.vx = Math.abs(p.vx) * 0.5; }                   // rebota a la vora esquerra
        if (p.y > p.gy && p.vy > 0) { if (p.bounce > 0) { p.y = p.gy; p.vy *= -0.5; p.vx *= 0.6; p.bounce--; } else { p.y = p.gy; p.vy = 0; p.vx = 0; p.landed = true; } }
      }
      if (p.kind === "rocket" && Math.random() < 0.8) spawn({ kind: "px", x: p.x, y: p.y, vx: (Math.random() - 0.5) * 6, vy: 10, life: 0.3, col: "#ffcf5c", sz: 1 });
    }
  }
  function drawParts(late) {
    for (const p of parts) {
      if (!!p.late !== !!late) continue;                                // les partícules «late» (segell) es dibuixen per damunt de l'estela
      const f = 1 - p.life / p.max, x = Math.round(p.x), y = Math.round(p.y);
      switch (p.kind) {
        case "puff": { const i = Math.min(3, Math.floor(f * 4)); if (i < 3) ctx.drawImage(FX.puff[i], x - 5, y - 5); break; }
        case "fire": { const i = Math.min(4, Math.floor(f * 5)), c = FX.fire[i]; ctx.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); break; }
        case "meteor": { const L = Math.max(0, p.life) / p.max, hx = x, hy = y; for (let k = 0; k < 14; k++) { const tx = Math.round(hx + k * 3), ty = Math.round(hy - k * 1.2); ctx.fillStyle = k < 3 ? "#ffffff" : k < 8 ? "#e4eeff" : "#a9bde8"; ctx.globalAlpha = Math.min(1, L * 2.2) * (1 - k / 17); ctx.fillRect(tx, ty, k < 5 ? 3 : 2, k < 5 ? 2 : 1); } ctx.globalAlpha = 1; break; }
        case "gloom": { const cy = y + Math.round(Math.sin(tt / 1000 * 3) * 1); if (p.life < 0.3 && (rfc & 1)) break; ctx.fillStyle = "#3d3a46"; ctx.fillRect(x - 12, cy + 3, 24, 5); ctx.fillStyle = "#6a6670"; ctx.fillRect(x - 15, cy + 1, 30, 5); ctx.fillRect(x - 9, cy - 2, 16, 4); ctx.fillStyle = "#8a8690"; ctx.fillRect(x - 6, cy - 1, 8, 1); ctx.fillStyle = "#8fa4d4"; for (let k = 0; k < 4; k++) ctx.fillRect(x - 11 + k * 7, cy + 9 + ((Math.floor(tt / 60) * 3 + k * 5) % 15), 1, 3); break; }
        case "fan": { const hop = Math.round(Math.abs(Math.sin(tt / 1000 * 11 + p.ph)) * 3), arms = (af + (p.ph | 0)) & 1, fy = y - hop; if (p.life < 0.25 && (rfc & 1)) break; ctx.fillStyle = p.shirt; ctx.fillRect(x - 1, fy - 4, 3, 4); ctx.fillStyle = p.skin; ctx.fillRect(x - 1, fy - 7, 3, 3); ctx.fillRect(x - 2, fy - (arms ? 8 : 5), 1, 3); ctx.fillRect(x + 2, fy - (arms ? 8 : 5), 1, 3); ctx.fillStyle = "#2a1822"; ctx.fillRect(x - 1, fy, 1, 1); ctx.fillRect(x + 1, fy, 1, 1); break; }
        case "stamp": { const [halo, flash] = FX.stamp[p.tier], dx = x - (halo.width >> 1), dy = y - (halo.height >> 1); if (f < 0.15) ctx.drawImage(flash, dx, dy); ctx.globalAlpha = 1 - f * 0.7; ctx.drawImage(halo, dx, dy); ctx.globalAlpha = 1; break; }
        case "shock": { const i = p.late ? 3 + (f > 0.45 ? 1 : 0) : Math.min(4, Math.floor(f * 5)), c = FX.shock[p.tier][i]; ctx.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); break; }
        case "impact": { const i = Math.min(2, Math.floor(f * 3)), c = FX.impact[i]; ctx.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); break; }
        case "pop": { const c = FX.impact[0]; ctx.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); break; }
        case "twink": { const i = Math.min(3, Math.floor(f * 4)); if (i < 3) ctx.drawImage(FX.twink[p.tier][i], x - 3, y - 3); break; }
        case "gift": { if (p.life < 0.2 && (rfc & 1)) break; const c = FX.gift[p.tier][p.landed ? 0 : Math.floor((p.max - p.life) * 12 + p.rot) & 3]; ctx.drawImage(c, x - (c.width >> 1), y - c.height + 2); break; }
        case "skid": { if (p.life < 0.4 && (rfc & 2)) break; ctx.fillStyle = "#2a1822"; ctx.fillRect(x - p.len, y, p.len, 1); ctx.fillStyle = "#4a3030"; ctx.fillRect(x - p.len + 3, y + 1, p.len - 6, 1); break; }
        case "rocket": ctx.fillStyle = p.col; ctx.fillRect(x, y, 2, 2); break;
        default: if (f > 0.7 && (rfc & 2)) break; ctx.fillStyle = p.cols ? p.cols[Math.min(p.cols.length - 1, Math.floor(f * p.cols.length))] : p.col; ctx.fillRect(x, y, p.sz, p.sz);
      }
    }
  }
  // ───────────────────────── VFX del fons (E) ─────────────────────────
  let SUN = null;
  const dawnK = km => clamp(1 - km / 75, 0, 1), duskK = km => sm(clamp((km - 215) / 40, 0, 1)) * (1 - sm(clamp((km - 345) / 40, 0, 1)));
  const warmK = km => Math.max(dawnK(km), duskK(km));
  // Núvols il·luminats pel sol: vora clara, ventre fosc i tint càlid a l'alba/capvespre (3 graus de tint, a la memòria cau)
  function drawAurora() {
    const a = clamp((cam - 395) / 60, 0, 1); if (a <= 0.02) return;
    const t = RM ? 3 : tt / 1000, off = cam * K * 0.05;
    for (let band = 0; band < 2; band++) {
      for (let x = 0; x < W; x += 2) {
        const wx = x + off, yc = horizonY * (0.26 + band * 0.1) + Math.sin(wx * 0.028 + t * 0.5 + band * 2) * 9 + Math.sin(wx * 0.011 - t * 0.31) * 7, hgt = 16 + 14 * vn(wx * 0.04 + t * 0.4 + band * 9), u = (x / W + band * 0.3 + Math.sin(t * 0.2) * 0.1) % 1;
        const col = u < 0.55 ? mix([60, 240, 150], [120, 255, 190], u / 0.55) : mix([120, 255, 190], [170, 110, 255], (u - 0.55) / 0.45);
        for (let q = 0; q < 3; q++) { ctx.globalAlpha = a * (0.11 + 0.09 * q) * (0.7 + 0.3 * vn(wx * 0.1 + t)); ctx.fillStyle = css(col); const hh = Math.round(hgt * (1 - q * 0.3)) - (((x >> 1) & 1) ? 2 : 0); ctx.fillRect(x, Math.round(yc - hh * (q === 2 ? 0.45 : 1) + (q === 2 ? 0 : 0)), 2, Math.round(hh * (q === 2 ? 0.45 : 1))); }
      }
    }
    ctx.globalAlpha = 1;
    if (!RM) { const ph = (t * 0.22) % 1, id = Math.floor(t * 0.22); if (ph < 0.14) { const p = ph / 0.14, sx0 = W * (0.15 + 0.7 * H1(id * 3.3)), sy0 = horizonY * (0.05 + 0.25 * H1(id * 5.1)), x = sx0 + p * 70, y = sy0 + p * 32; for (let i = 0; i < 8; i++) { ctx.globalAlpha = a * (1 - i / 8) * (1 - p * 0.5); ctx.fillStyle = i < 2 ? "#fff" : "#cfe0ff"; ctx.fillRect(Math.round(x - i * 2.2), Math.round(y - i), 1, 1); } ctx.globalAlpha = 1; } }
  }
  // Partícules ambientals per regió: pètals (primers km), fulles de tardor, cuques de llum
  function drawAmbient() {
    if (RM) return;
    const t = tt / 1000, W2 = W + 40;
    const pet = clamp(1 - (cam - 30) / 40, 0, 1); if (pet > 0.02) for (let k = 0; k < 26; k++) { if (H1(k * 1.3) > pet) continue; const x = (((H1(k * 3.1) * W2 - t * (9 + (k % 5) * 3) - cam * K * 0.25) % W2) + W2) % W2 - 20, y = (H1(k * 7.7) * H + t * (11 + (k % 4) * 4)) % H, sw = Math.sin(t * 1.8 + k) * 3; ctx.fillStyle = k % 3 ? "#ffc4d6" : "#fff0f4"; ctx.fillRect(Math.round(x + sw), Math.round(y), 2, (Math.floor(t * 3 + k) & 1) ? 1 : 2); }
    const lf = sm(clamp((cam - 150) / 30, 0, 1)) * (1 - sm(clamp((cam - 290) / 30, 0, 1))); if (lf > 0.02) for (let k = 0; k < 24; k++) { if (H1(k * 2.9) > lf) continue; const x = (((H1(k * 4.1) * W2 - t * (14 + (k % 4) * 5) - cam * K * 0.3) % W2) + W2) % W2 - 20, y = (H1(k * 6.3) * H * 1.1 + t * (16 + (k % 3) * 6)) % (H + 10) - 5, sw = Math.sin(t * 2.2 + k * 1.7) * 5; ctx.fillStyle = ["#e07a2a", "#c0482a", "#f0b43a", "#9a5a2a"][k % 4]; ctx.fillRect(Math.round(x + sw), Math.round(y), 2, 1); ctx.fillRect(Math.round(x + sw) + (Math.floor(t * 4 + k) & 1), Math.round(y) + 1, 1, 1); }
    const ff = clamp((cam - 255) / 25, 0, 1) * (1 - clamp((cam - 410) / 30, 0, 1)); if (ff > 0.02) for (let k = 0; k < 18; k++) { const x = (H1(k * 5.3) * W + Math.sin(t * 0.6 + k * 2) * 14 - cam * K * 0.2 % W + W) % W, y = horizonY + (H - horizonY) * (0.12 + 0.55 * H1(k * 8.1)) + Math.sin(t * 0.9 + k) * 5, bl = Math.pow(Math.max(0, Math.sin(t * 1.7 + k * 2.3)), 2); if (bl < 0.15) continue; ctx.globalAlpha = bl * ff; ctx.fillStyle = "#e8ff7a"; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); ctx.globalAlpha = 1; lights.push([x, y, 0, 0, 0.55 * bl * ff]); }
  }
  let MOON = null;
  function drawStarsMoon() {
    const a = clamp((cam - 300) / 70, 0, 1); if (a <= 0) return; const t = tt / 1000;
    for (let i = 0; i < 110; i++) { const x = Math.floor(H1(i * 1.7) * W), y = Math.floor(H1(i * 3.1 + 5) * horizonY * 0.82), tw = 0.5 + 0.5 * Math.sin(t * (1 + H1(i) * 2) + i); ctx.globalAlpha = a * (0.3 + 0.7 * tw) * (1 - y / (horizonY * 0.9)); ctx.fillStyle = i % 9 === 0 ? "#ffe8b0" : "#fff"; ctx.fillRect(x, y, 1, 1); if (i % 17 === 0) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } }
    ctx.globalAlpha = 1;
    const ml = clamp((cam - 410) / 70, 0, 1);
    if (ml > 0) for (let y = 0; y < horizonY * 0.7; y++) for (let x = 0; x < W; x++) { const cx = x - (W * 0.2 + y * 0.8), v = Math.max(0, 1 - Math.abs(cx) / 26) * 0.5 * ml; if (v > bay(x, y) * 0.8 && H1(x * 1.3 + y * 7.1) > 0.55) { ctx.fillStyle = H1(x * 0.7 + y) > 0.8 ? "#e0b8ff" : "#8aa0ff"; ctx.fillRect(x, y, 1, 1); } }
    const ma = clamp((cam - 300) / 180, 0, 1), mx = Math.round(W * (0.82 - 0.5 * ma)), my = Math.round(horizonY * (0.42 - 0.2 * Math.sin(Math.PI * (0.1 + 0.8 * ma))));
    if (!MOON) MOON = spr(24, 24, (set) => { disc(set, 12, 12, 9, RP.moon); [[9, 9, 2], [14, 13, 2], [12, 7, 1], [8, 15, 1]].forEach(c => { for (let j = -c[2]; j <= c[2]; j++) for (let i = -c[2]; i <= c[2]; i++) if (i * i + j * j <= c[2] * c[2]) set(c[0] + i, c[1] + j, RP.moon[1]); }); });
    ctx.globalAlpha = a; ctx.drawImage(MOON, mx - 12, my - 12); ctx.globalAlpha = 1; lights.push([mx, my, 2, 1, 0.55 * a]);
  }

  function frame(ts) {
    raf = requestAnimationFrame(frame);
    const rdt = Math.min(0.05, (ts - (lastTs || ts)) / 1000); lastTs = ts; nowMs = ts;
    let dt = rdt;
    if (hitF > 0) { hitF--; dt = 0; } else if (slowMs > 0) { slowMs -= rdt * 1000; dt *= 0.35; }   // hit-stop: tota l'escena congelada N fotogrames
    parX += (parT - parX) * Math.min(1, dt * 4); windV *= Math.pow(0.35, dt); windOff += windV * dt;
    if (!RM && dt > 0 && Math.random() < dt / 7 && getPal(cam).night > 0.4) meteor();                  // estels fugaços a la nit
    gt += dt; tt = gt * 1000; af = Math.floor(gt * 12); if (dt > 0) rfc++;                       // rellotge d'animació a 12 fps
    if (pend && nowMs - pendT > 160) { gifts(pend); pend = 0; }                                // burst sense setDistance
    // càmera: només corre quan la seqüència l'arma (després de l'anticipació); sempre amb posicions enteres al dibuix
    const pc = cam;
    if (camDur > 0 && camArmed) {
      const u = clamp((gt - camStart) / camDur, 0, 1); run.prog = u; cam = lerp(camFrom, camT, easeGBA(u, camDur));
      if (u >= 1) { cam = camT; camDur = 0; camArmed = false; if (run.ph === SPRINT || run.ph === LAUNCH) enterBrake(); }
    }
    if (dt > 0) camVel = lerp(camVel, (cam - pc) / dt, 0.5);
    updateRun(dt);
    while (reached < LANDMARKS.length && cam >= LANDMARKS[reached].km - 0.01) { const lm = LANDMARKS[reached]; reached++; hero.salute = 1.8; if (!RM) hero.hopAf = af; if (onLmCb) onLmCb(lm); stamp(); if (lm.km >= RUTA_MAX) celebrate(); }
    const ki = Math.round(cam); if (ki !== lastKm) { lastKm = ki; if (onDistCb) onDistCb(cam); }
    for (let i = queue.length - 1; i >= 0; i--) if (nowMs >= queue[i].t) { const q = queue.splice(i, 1)[0]; q.fn(); }
    updateParts(dt);
    lights.length = 0;
    const P = getPal(cam), gg = gorgeRange();
    drawSky(P); drawStarsMoon(); drawAurora(); drawClouds(P); drawFar(P); drawHills(P, PAR.hillB, hillBaseB, 15, 3.1, false); drawFlyers(); drawVehicles(); drawHills(P, PAR.hillA, hillBaseA, 19, 7.7, true);
    drawLandmarks(P); drawGround(P, gg); if (gg) drawRiver(P, gg); drawDrac(); drawNear(P, gg); drawProps(P); drawPlazas(P); drawRoad(P, gg); if (gg) drawBridge(P, gg);
    if (run.dim > 0.01) { ctx.globalAlpha = run.dim; ctx.fillStyle = "#0a0620"; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    drawHero(dt); drawFg(P, gg); drawParts(false); drawSpeed(); drawParts(true); drawAmbient(); drawSnow(); drawRain(); drawRegional();
    if (flashF > 0) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H); flashF--; }          // flaix GBA: pantalla blanca N fotogrames exactes
    present();
  }
  // Bolcat del buffer al canvas visible: el shake és una taula fixa de desplaçaments enters (un per fotograma); les vores es repeteixen
  function present() {
    let dx = 0, dy = 0;
    if (shakeTab && !RM) { dx = shakeTab[shakeI]; dy = shakeTab[(shakeI + 2) % shakeTab.length] >> 1; if (++shakeI >= shakeTab.length) shakeTab = null; }
    cx.drawImage(bufC, dx, dy);
    if (dx > 0) cx.drawImage(bufC, 0, 0, 1, H, 0, dy, dx, H); else if (dx < 0) cx.drawImage(bufC, W - 1, 0, 1, H, W + dx, dy, -dx, H);
    if (dy > 0) cx.drawImage(bufC, 0, 0, W, 1, dx, 0, W, dy); else if (dy < 0) cx.drawImage(bufC, 0, H - 1, W, 1, dx, H + dy, W, -dy);
  }
  function start() { if (running) return; running = true; lastTs = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  window.World = {
    distOf,
    landmarks() { return LANDMARKS; },
    init(el) { cv = el; resize(); buildLandmarks(); buildHero(); buildCels(); buildFx(); loadArt(); start(); window.addEventListener("resize", resize); if (window.ResizeObserver) new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (Math.abs(r.width - cssW) > 1 || Math.abs(r.height - cssH) > 1) resize(); }).observe(cv); document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else start(); }); },
    setDistance(km, opt) {
      opt = opt || {}; const dist = Math.max(0, km - camT); camFrom = cam; camT = km;
      if (RM || opt.animate === false || dist < 0.01) { camDur = 0; camArmed = false; cam = km; run.ph = IDLE; run.e = 0; if (pend) { gifts(pend); pend = 0; } return; }
      camDur = clamp(1 + dist * 0.036, 1.5, 3.2); const tier = pend || 1; pend = 0;
      if (run.ph === LAUNCH || run.ph === SPRINT) { camStart = gt; camArmed = true; run.tier = Math.max(run.tier, tier); }
      else if (run.ph === ANT) run.tier = Math.max(run.tier, tier);
      else startRun(tier);
    },
    setRM(v) { RM = !!v; }, fail, meteor, idea, skyTop() { const s = getPal(cam).sky; return s && s[0]; }, setPointer(u) { parT = RM ? 0 : Math.max(-1, Math.min(1, u)); }, setStreak(n) { streakLv = n | 0; }, burst, celebrate,
    onLandmark(cb) { onLmCb = cb; }, onDist(cb) { onDistCb = cb; },
    reset() { cam = 0; camT = 0; camFrom = 0; camDur = 0; camArmed = false; run.ph = IDLE; run.e = 0; run.dim = 0; camVel = 0; pend = 0; hitF = 0; slowMs = 0; flashF = 0; shakeTab = null; hero.lead = 0; reached = 1; lastKm = -1; streakLv = 0; parts.length = 0; queue.length = 0; },
    km() { return cam; },
    cels() { return { CEL, RCEL, FLAGC, FX }; },                       // per a la verificació (full de cels)
    topAt(km) { let r = null; for (const lm of LANDMARKS) if (km >= lm.km - 0.01) r = lm; return r; },
  };
})();
