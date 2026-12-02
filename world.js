/* world.js — «Rarèndic · La Travessa»
   Renderitzador píxel-art: parallax, sòl en pseudo-3D, il·luminació per hora del dia,
   caga tió + enxaneta, partícules. Els sprites (fites, heroi) es dibuixen per codi
   i, si existeixen, es substitueixen per art/<nom>.png (generat amb codixel, MIT). */
(function () {
  "use strict";
  const RM = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
  const RUTA_MAX = 480, K = 6, ANCHOR = 0.34;
  window.RUTA_MAX = RUTA_MAX;   // l'usa index.html (barra de ruta)
  // Posició horitzontal de l'heroi: surt de l'esquerra (línia de sortida) i s'acomoda al 34 % en els primers ~20 km
  function A() { return lerp(0.14, ANCHOR, sm(clamp(cam / 20, 0, 1))); }

  const LANDMARKS = [
    { km: 0,   n: "Barcelona", s: "Barcelona", l: "aquí comença la travessa" },
    { km: 25,  n: "Sagrada Família", s: "Sagrada Família", l: "Gaudí encara no ha acabat" },
    { km: 60,  n: "Montserrat", s: "Montserrat", l: "la Moreneta saluda" },
    { km: 110, n: "Poblet", s: "Poblet", l: "el monestir cistercenc" },
    { km: 150, n: "Siurana", s: "Siurana", l: "el salt de la reina mora" },
    { km: 200, n: "Seu Vella de Lleida", s: "Seu Vella", l: "el turó vigila la plana" },
    { km: 260, n: "Congost de Mont-rebei", s: "Mont-rebei", l: "el penya-segat sobre el riu" },
    { km: 320, n: "Aigüestortes", s: "Aigüestortes", l: "l'aigua que s'enrosca" },
    { km: 400, n: "Pica d'Estats", s: "Pica d'Estats", l: "el sostre de Catalunya" },
    { km: 480, n: "Vall d'Aran", s: "Vall d'Aran", l: "l'última frontera, sota les estrelles" },
  ];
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
  function mkPica() {
    return terrain(150, 118, (x) => { const c = 68, hw = 76, d = Math.abs(x - c) / hw; return Math.max(0, 110 * Math.pow(Math.max(0, 1 - d), 1.05) + (fbm(x * 0.16, 3) - 0.5) * 22 * (1 - d)); },
      RP.rock, { slope: 0.28, snow: 56, outline: RP.rock[0], after: (set, hs) => { let px = 0, bh = 0; hs.forEach((v, i) => { if (v > bh) { bh = v; px = i; } }); const ty = 118 - bh; for (let j = 0; j < 12; j++) set(px, ty - j, RP.wood[1]); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) set(px + 1 + i, ty - 12 + j + Math.round(Math.sin(i) * 0.6), j % 2 ? RP.red[2] : RP.gold[3]); } });
  }
  function mkSeu() {
    return spr(148, 110, (set, has, w, h) => {
      const t = terrain(148, 52, (x) => 36 * Math.pow(Math.max(0, 1 - Math.pow((x - 74) / 74, 2)), 0.7) + 3, RP.sand, { slope: 0.1 }).getContext("2d").getImageData(0, 0, 148, 52).data;
      for (let j = 0; j < 52; j++) for (let i = 0; i < 148; i++) { const o = (j * 148 + i) * 4; if (t[o + 3]) set(i, h - 52 + j, [t[o], t[o + 1], t[o + 2]]); }
      const gy = h - 36; shadeRect(set, 36, gy - 22, 76, 22, RP.sand, 1); merlons(set, 36, gy - 22, 76, RP.sand);
      for (let i = 0; i < 18; i++) { set(42 + i * 4, gy - 12, RP.stone[0]); set(42 + i * 4, gy - 11, RP.stone[0]); }
      shadeRect(set, 54, gy - 46, 34, 24, RP.sand, 5); shadeRect(set, 92, gy - 70, 14, 48, RP.sand, 7); merlons(set, 92, gy - 70, 14, RP.sand);
      for (let j = 0; j < 4; j++) { set(98, gy - 62 + j * 9, RP.stone[0]); set(99, gy - 62 + j * 9, RP.stone[0]); }
      spire(set, 99, gy - 70, 10, 12, RP.roof, 0, false); spire(set, 66, gy - 46, 8, 10, RP.roof, 0, false);
    }, RP.sand[0]);
  }
  function mkPoblet() {
    return spr(150, 76, (set, has, w, h) => {
      const b = h - 1; shadeRect(set, 8, b - 24, 134, 24, RP.stone, 2); merlons(set, 8, b - 24, 134, RP.stone);
      [[8, 38], [60, 44], [128, 36]].forEach((t, k) => { shadeRect(set, t[0], b - t[1], 14, t[1], RP.stone, k); merlons(set, t[0], b - t[1], 14, RP.stone); for (let j = 0; j < 3; j++) set(t[0] + 6, b - t[1] + 8 + j * 9, RP.stone[0]); });
      shadeRect(set, 74, b - 50, 40, 26, RP.sand, 4); for (let i = 0; i < 40; i++) { const hh = Math.round(14 * (1 - Math.abs(i - 20) / 22)); for (let j = 0; j < hh; j++) set(74 + i, b - 50 - j, pick(RP.roof, 0.75 - (i / 40) * 0.5, i, j)); }
      for (let r = 0; r < 4; r++) for (let i = 0; i < 150; i++) if ((i + r * 3) % 4 < 2) set(i, b - r * 2 - 1, pick(RP.green, 0.35 + r * 0.1, i, r));
    }, RP.stone[0]);
  }
  function mkSiurana() {
    return terrain(150, 112, (x) => { const edge = x < 70 ? 1 : Math.max(0, 1 - (x - 70) / 12), plat = 66 + 4 * fbm(x * 0.1, 2), cl = x < 70 ? plat : plat * edge + 16 * (1 - edge); return Math.max(14, cl); },
      RP.rock, { slope: 0.08, outline: RP.rock[0], after: (set) => { const top = 112 - 66; for (let k = 0; k < 7; k++) { const x = 8 + k * 9 + (k % 2) * 2, w = 7 + (k % 3), hh = 6 + (k % 3) * 2; shadeRect(set, x, top - hh, w, hh, RP.sand, k); for (let i = 0; i < w; i++) { const rh = Math.round(3 * (1 - Math.abs(i - w / 2) / (w / 2 + 1))); for (let j = 0; j < rh + 1; j++) set(x + i, top - hh - j, pick(RP.roof, 0.7 - i * 0.04, i, j)); } } shadeRect(set, 74, top - 20, 6, 20, RP.sand, 2); spire(set, 77, top - 20, 6, 8, RP.roof, 0, false); } });
  }
  function mkMontrebei() {
    return spr(170, 120, (set) => {
      const L = terrain(64, 120, (x) => 112 - x * 0.12 + (fbm(x * 0.2 + 3, 3) - 0.5) * 8, RP.rock, { slope: 0.1, outline: RP.rock[0] }).getContext("2d").getImageData(0, 0, 64, 120).data;
      const Rr = terrain(64, 120, (x) => 100 + x * 0.1 + (fbm(x * 0.2 + 9, 3) - 0.5) * 8, RP.rock, { slope: 0.1, outline: RP.rock[0] }).getContext("2d").getImageData(0, 0, 64, 120).data;
      for (let j = 0; j < 120; j++) for (let i = 0; i < 64; i++) { const o = (j * 64 + i) * 4; if (L[o + 3]) set(i, j, [L[o], L[o + 1], L[o + 2]]); if (Rr[o + 3]) set(106 + i, j, [Rr[o], Rr[o + 1], Rr[o + 2]]); }
      for (let i = 64; i < 106; i++) for (let j = 100; j < 120; j++) set(i, j, pick(RP.sea, 0.55 + (H1(i * 3 + j) - 0.5) * 0.3, i, j));
      for (let i = 56; i < 114; i++) { const dy = Math.round(Math.sin((i - 56) / 58 * Math.PI) * 5); set(i, 40 + dy, RP.wood[2]); set(i, 41 + dy, RP.wood[0]); }
    });
  }
  function mkAigues() {
    return spr(160, 80, (set) => {
      const mt = terrain(160, 56, (x) => 10 + 38 * Math.pow(fbm(x * 0.045 + 5, 3), 1.2), RP.rock, { slope: 0.25, snow: 36 }).getContext("2d").getImageData(0, 0, 160, 56).data;
      for (let j = 0; j < 56; j++) for (let i = 0; i < 160; i++) { const o = (j * 160 + i) * 4; if (mt[o + 3]) set(i, j, [mt[o], mt[o + 1], mt[o + 2]]); }
      for (let j = 50; j < 80; j++) for (let i = 0; i < 160; i++) { const k = (i - 80) / 78, jj = (j - 66) / 14; if (k * k + jj * jj < 1) set(i, j, pick(RP.sea, clamp(0.7 - jj * 0.2 + (H1(i * 0.5 + j * 9) - 0.5) * 0.2 + ((i + j) % 6 === 0 ? 0.2 : 0), 0, 1), i, j)); }
      for (let t = 0; t < 22; t++) { const px = 4 + t * 7 + (t % 3) * 2, py = 58 + (t % 5) * 2; for (let yy = 0; yy < 12; yy++) { const half = (12 - yy) / 5; for (let i = -Math.floor(half); i <= Math.floor(half); i++) set(px + i, py - yy + 8, pick(RP.green, 0.7 - (i + half) * 0.12, i, yy)); } }
    });
  }
  function mkAran() {
    return spr(120, 104, (set, has, w, h) => {
      const b = h - 1; shadeRect(set, 8, b - 84, 7, 84, RP.wood, 1); shadeRect(set, 105, b - 84, 7, 84, RP.wood, 2);
      for (let j = 0; j < 30; j++) for (let i = 14; i < 106; i++) { const y = b - 82 + j + Math.round(Math.sin(i * 0.12) * 2), stripe = Math.floor(j / 3.4); set(i, y, stripe % 2 === 0 ? pick(RP.gold, 0.8, i, y) : pick(RP.red, 0.55, i, y)); }
      for (let i = 0; i < 120; i += 6) { set(i, b - 3, RP.wood[1]); set(i + 1, b - 3, RP.wood[1]); }
    }, RP.wood[0]);
  }
  function buildLandmarks() { LM[25] = mkSagrada(); LM[60] = mkMontserrat(); LM[110] = mkPoblet(); LM[150] = mkSiurana(); LM[200] = mkSeu(); LM[260] = mkMontrebei(); LM[320] = mkAigues(); LM[400] = mkPica(); LM[480] = mkAran(); }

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
    LANDMARKS.forEach(lm => [25, 60, 110, 150, 200, 260, 320, 400].includes(lm.km) && tryImg("lm" + lm.km, im => { im.isPhoto = true; LM[lm.km] = im; }));
        for (const ty of ["oak", "poplar", "olive", "pine", "fir"]) ["s", "m", "l"].forEach((sz, si) => ["summer", "autumn", "snow"].forEach(v => tryImg("trees/" + ty + "-" + sz + "-" + v, im => { TREEART[ty + si + v] = im; })));
    tryImg("castell", im => { ANIM.castell = im; }); tryImg("drac-head", im => { ANIM.drac = im; });
    [0, 1, 2].forEach(i => tryImg("gegant" + i, im => { ANIM.gegants[i] = im; }));
  }

  // ───────────────────────── estat ─────────────────────────
  let cv, cx, ctx, bufC, S = 2, W = 200, H = 400, horizonY = 0, heroY = 0, cssW = 390, cssH = 487;
  let topImg = null, grdImg = null;
  let cam = 0, camT = 0, camFrom = 0, camDur = 0, nowMs = 0, lastTs = 0, raf = 0, running = false;
  let reached = 1, onLmCb = null, onDistCb = null, lastKm = -1;
  
  const parts = [], queue = [];

  function resize() {
    const r = cv.getBoundingClientRect(), cw = Math.max(200, r.width || 390), ch = Math.max(160, r.height || 487);
    cssW = cw; cssH = ch;
    // resolució interna per alçada: ~216 px sempre; en pantalles amples es veu més món
    S = Math.max(2, Math.round(ch / 216)); W = Math.ceil(cw / S); H = Math.ceil(ch / S);
    cv.width = W; cv.height = H; cx = cv.getContext("2d"); cx.imageSmoothingEnabled = false;
    [bufC, ctx] = mk(W, H);                                   // el món es dibuixa en un buffer; el shake retalla (sense vores buides)
    horizonY = Math.round(H * 0.5); heroY = Math.round(H * 0.8);

    topImg = ctx.createImageData(W, horizonY); grdImg = ctx.createImageData(W, H - horizonY);
  }

  const SUNR = R(["#ff7a3c", "#ffa24a", "#ffcf5c", "#fff08a", "#fffbe0"]);
  function renderTop(T) {
    const d = topImg.data, N = 9;                                     // cel en 9 bandes planes (estil HDMA de la GBA)
    const colAt = u => (u < 0.55 ? mix(T[0], T[1], u / 0.55) : mix(T[1], T[2], (u - 0.55) / 0.45));
    for (let y = 0; y < horizonY; y++) {
      const k = Math.min(N - 1, Math.floor(y / horizonY * N)), c = colAt((k + 0.5) / N);
      for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
    }
    const ang = clamp(cam / 330, 0, 1.05), el = Math.sin(Math.PI * clamp(ang * 0.95 + 0.03, 0, 1));
    SUN = null;
    if (cam < 345) {
      const sx = W * (0.14 + 0.72 * ang), sy = horizonY * (0.95 - 0.78 * el), r = 11, low = 1 - clamp(el * 3, 0, 1), GL = r * 3.6;
      SUN = { x: Math.round(sx), y: Math.round(sy) }; lights.push([sx, sy, 2, 0, 0.5 + 0.3 * low]);
      for (let y = Math.max(0, Math.floor(sy - GL)); y < Math.min(horizonY, Math.ceil(sy + GL)); y++) for (let x = Math.max(0, Math.floor(sx - GL)); x < Math.min(W, Math.ceil(sx + GL)); x++) {
        const dd = Math.hypot(x - sx, y - sy); if (dd > GL) continue; const o = (y * W + x) * 4;
        if (dd <= r) { const l = clamp(1 - dd / r * 0.55 + (x < sx ? 0.08 : -0.08) - low * 0.25, 0, 1), c = pick(SUNR, l, x, y); d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; }
        else { const ring = dd < r * 1.45 ? 0.5 : dd < r * 2.1 ? 0.26 : 0; if (ring) { const g = mix([d[o], d[o + 1], d[o + 2]], SUNR[low > 0.4 ? 1 : 2], ring); d[o] = g[0]; d[o + 1] = g[1]; d[o + 2] = g[2]; } }
      }
    }
    const far = R(["#7480b8", "#8e9cc8", "#aab8da", "#c8d4ee"]), mid = R(["#3e5a86", "#587ca6", "#7a9ec2", "#a0bcd8"]), near = R(["#1d4a46", "#2e6c52", "#468e5c", "#6cb26a"]);
    ridge(d, T, 0.07, horizonY, horizonY * 0.5, 0.02, 11, far, 0.7, false);
    ridge(d, T, 0.16, horizonY, horizonY * 0.4, 0.034, 47, mid, 0.5, false);
    ridge(d, T, 0.34, horizonY, horizonY * 0.26, 0.05, 93, near, 0.32, true);
    drawMist(d, T);
  }
  function ridge(d, T, par, base, ampPx, freq, seed, ramp, hazeA, trees) {
    const off = Math.round(cam * K * par), hs = [], hx = W * A();
    for (let x = -1; x <= W; x++) { const km = clamp(cam + (x - hx) / (K * par), 0, 480), a = regAmp(km), n = fbm((x + off) * freq + seed, 4), rg = 1 - Math.abs(2 * fbm((x + off) * freq * 0.7 + seed + 40, 3) - 1); hs[x + 1] = ampPx * (0.12 + 0.88 * (0.55 * rg + 0.45 * n)) * a * 0.72; }
    for (let x = 0; x < W; x++) {
      const h = hs[x + 1], top = Math.floor(base - h), sl = hs[x + 2] - hs[x], km = clamp(cam + (x - hx) / (K * par), 0, 480), snow = regSnow(km), snowH = ampPx * 0.42;
      for (let y = Math.max(0, top); y < base; y++) {
        const dep = (y - top) / Math.max(1, h); let l = 0.55 + sl * 0.2 - dep * 0.1 + (H1(x * 2.1 + y * 0.7) - 0.5) * 0.06; if (y < top + 1) l += 0.2;
        let c = (snow > 0.05 && h > snowH && y < top + (h - snowH) * 0.6 * snow + (H1(x * 1.9) - 0.5) * 3) ? pick(RP.snow, clamp(l + 0.05, 0, 1), x, y) : pick(ramp, clamp(l, 0, 1), x, y);
        if (hazeA * dep * dep * 1.4 > 0.45) c = mix(c, T[2], 0.5);
        const o = (y * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2];
      }
      if (trees && H1(Math.floor((x + off) / 3) * 5.3) > 0.52 && h > 4 && regAmp(km) < 1.15) {
        const th = 5 + Math.floor(H1(Math.floor((x + off) / 3)) * 4);
        for (let r = 0; r < th; r++) { const hw = Math.floor((th - r) / 3), y = top - r + 1; if (y < 0) continue; for (let i = -hw; i <= hw; i++) { const xx = x + i; if (xx < 0 || xx >= W) continue; const c = RP.green[i <= 0 ? 2 : 0], o = (y * W + xx) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; } }
      }
    }
  }
  function renderGround(T) {
    const d = grdImg.data, GH = H - horizonY, hx = W * A(), ramps = [];
    for (let x = 0; x < W; x += 4) ramps.push(groundRamp(clamp(cam + (x - hx) / K, 0, 480)));
    const roadTop = heroY - 3 - horizonY, roadBot = heroY + 11 - horizonY, wt = tt / 1000, wk = [], wcol = [];
    for (let x = 0; x < W; x += 4) { const kk = clamp(cam + (x - hx) / K, 0, 480); wk.push(waterK(kk)); wcol.push(kk < 296 ? 0 : 1); }
    for (let yy = 0; yy < GH; yy++) {
      const dd = (yy + 1) / GH, sp = 0.18 + 1.65 * dd, cell = Math.max(2, Math.round(2 + dd * 8)), off = Math.round(cam * K * sp), y = yy + horizonY, inRoad = yy >= roadTop && yy <= roadBot;
      for (let x = 0; x < W; x++) {
        const wx = x + off, cxn = Math.floor(wx / cell), cyn = Math.floor(yy / (cell * 0.6)), tv = H1(cxn * 7.13 + cyn * 3.71), ramp = ramps[x >> 2]; let c;
        let wat = false;
        const wkv = wk[x >> 2];
        if (wkv > 0.08 && dd > 0.03 && dd < 0.42) { const cyc = 0.16 + 0.05 * Math.sin(wx * 0.0042 + 1.3) + 0.02 * Math.sin(wx * 0.013), hh = 0.1 * Math.sqrt(wkv) * (0.8 + 0.4 * vn(wx * 0.006)); wat = Math.abs(dd - cyc) < hh; if (wat) { const edge = Math.abs(dd - cyc) > hh - 0.012; const wv = Math.sin(wx * 0.2 / Math.max(1, cell * 0.4) + yy * 1.9 + wt * 1.6 + Math.sin(wx * 0.05) * 2) * 0.5 + 0.5; let l = 0.5 + wv * 0.22 - Math.abs(dd - cyc) / hh * 0.18; if (H1(Math.floor(wx / 3) * 5.1 + yy * 2.3 + Math.floor(wt * 2)) > 0.955) l += 0.3; c = pick(wcol[x >> 2] ? RP.sea : TURQ, clamp(edge ? 0.96 : l, 0, 1), x, y); c = mix(c, T[1], 0.28); } }
        if (wat) { /* aigua */ } else if (inRoad) { const edge = yy - roadTop < 2 || roadBot - yy < 2, rut = (yy - roadTop === 4 || yy - roadTop === 8) ? 0.12 : 0; let l = 0.52 + (H1(Math.floor(wx / 2) * 3.3 + yy * 1.7) - 0.5) * 0.28 - rut + (edge ? -0.2 : 0); if (H1(Math.floor(wx / 3) * 9.7 + yy) > 0.93) l += 0.3; c = pick(ROAD, clamp(l, 0, 1), x, y); }
        else {
          // retalls de camps a gran escala + solcs en perspectiva + flors escadusseres (píxels petits, no ratlles)
          const patch = fbm(wx / (cell * 8) + yy * 0.07 + 3.1, 3), furrow = (dd > 0.12 && yy % Math.max(3, Math.round(2 + dd * 6)) === 0) ? 0.75 : 0;
          const v = 2 + (patch - 0.5) * 3.4 + (tv - 0.5) * 0.8 - furrow;
          c = pick(ramp, clamp(v / 4, 0, 1), x, y);
          if (dd > 0.3 && tv > 0.985 && (Math.floor(wx) % cell === (cell >> 1)) && yy % 2 === 0) c = tv > 0.993 ? RP.red[3] : RP.gold[3];
          if (dd < 0.16) { c = mix(c, T[2], dd < 0.07 ? 0.55 : 0.3); } else if (dd > 0.8) c = mix(c, [0, 0, 20], (dd - 0.8) * 0.5);
        }
        const o = (yy * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      }
    }
  }
  function drawLandmarks() {
    const hx = W * A(), base = horizonY + Math.round((H - horizonY) * 0.24);
    for (const lm of LANDMARKS) { const c = LM[lm.km]; if (!c) continue; const x = Math.round(hx + W * 0.3 + (lm.km - cam) * K * 0.7 - c.width / 2); if (x > W + 4 || x + c.width < -4) continue; ctx.drawImage(c, x, base - c.height); }
    drawStartArch();
  }
  // Arc de sortida damunt el camí: dos pals de fusta, tela de senyera i banderes a quadres
  function drawStartArch() {
    const ax = Math.round(W * A() + (-6 - cam) * K); if (ax < -30 || ax > W + 30) return;
    const top = heroY - 46, bot = heroY + 10;
    for (const px of [ax - 14, ax + 14]) { for (let y = top; y < bot; y++) { ctx.fillStyle = css(RP.wood[y % 7 === 0 ? 1 : 2]); ctx.fillRect(px, y, 3, 1); ctx.fillStyle = css(RP.wood[3]); ctx.fillRect(px, y, 1, 1); ctx.fillStyle = css(RP.wood[0]); ctx.fillRect(px + 2, y, 1, 1); } ctx.fillStyle = css(RP.wood[0]); ctx.fillRect(px - 1, bot, 5, 2); }
    for (let i = -14; i <= 16; i++) for (let j = 0; j < 12; j++) { const wv = Math.round(Math.sin(i * 0.3 + tt / 300) * 1); ctx.fillStyle = Math.floor(j / 1.7) % 2 === 0 ? css(RP.gold[3]) : css(RP.red[2]); ctx.fillRect(ax + i, top + 2 + j + wv, 1, 1); }
    for (let i = -14; i <= 16; i++) { ctx.fillStyle = css(RP.wood[0]); ctx.fillRect(ax + i, top + 1, 1, 1); ctx.fillRect(ax + i, top + 14, 1, 1); }
    for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (k + j) % 2 ? "#20182c" : "#fff4e0"; ctx.fillRect(ax - 14 + k * 4, top + 16 + j * 3, 4, 3); }
  }
  function regKind(km, k) {
    const r = H1(k * 5.1);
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
  function lane(dd, sz, spacing, seed, skip) {
    const sp = 0.18 + 1.65 * dd, y = Math.round(horizonY + (H - horizonY) * dd), off = Math.round(cam * K * sp), hx = W * A(), k0 = Math.floor((off - 40) / spacing), k1 = Math.floor((off + W + 40) / spacing);
    for (let k = k0; k <= k1; k++) { if (H1(k * 3.3 + seed) < skip) continue; const wx = k * spacing + H1(k * 1.7 + seed) * spacing * 0.6, x = Math.round(wx - off), km = clamp(cam + (x - hx) / K, 0, 480); drawTree(regKind(km, k * 7 + seed), sz, x, y, k, km); }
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
  const sxKm = km => Math.round(W * A() + (km - cam) * K);          // x de pantalla d'un punt de la ruta, a la velocitat del terra
  function poly(pts, col, c2) {
    const ctx = c2 || ctxMain();                                          // farciment per escombrat, sense antialiàsing
    let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    ctx.fillStyle = col;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const sy = y + 0.5, xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + (sy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) ctx.fillRect(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1, 1); }
  }
  const ctxMain = () => ctx;
  function ln(x0, y0, x1, y1, col, c2) { const c = c2 || ctx; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); c.fillStyle = col; for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); }
  function disc2(cx, cy, r, col) { ctx.fillStyle = col; for (let yy = -Math.ceil(r); yy <= Math.ceil(r); yy++) { const hw = Math.sqrt(Math.max(0, r * r - yy * yy)); ctx.fillRect(Math.round(cx - hw), Math.round(cy + yy), Math.round(2 * hw) + 1, 1); } }
  // El castell es munta pis a pis (un pis per pas, cada un amb un rebot d'1 px de 2 cels); l'enxaneta saluda a dalt de tot (2 cels) i hi cau confeti
  const castA = [];
  function drawCastell() {
    const im = ANIM.castell; if (!im) return;
    const x = sxKm(16) - (im.width >> 1); if (x > W + 4 || x + im.width < -4) return;
    const prog = clamp((cam - 3) / 9, 0, 1), fy = heroY - 3, NF = 7, fh = Math.ceil(im.height / NF);
    for (let f = 0; f < NF; f++) {                                  // f = 0 és el pis de baix
      if (prog < (f + 1) / NF * 0.92) { castA[f] = null; continue; }
      if (castA[f] == null) castA[f] = af; const age = af - castA[f], bounce = RM ? 0 : age === 0 ? 1 : age === 1 ? -1 : 0;
      const sy0 = Math.max(0, im.height - (f + 1) * fh), hh = im.height - f * fh - sy0; if (hh <= 0) continue;
      ctx.drawImage(im, 0, sy0, im.width, hh, x, fy - (im.height - sy0) - bounce, im.width, hh);
    }
    if (prog >= 1 && !RM) {
      const topY = fy - im.height, wv = (af >> 1) & 1, mxx = x + (im.width >> 1);
      ctx.fillStyle = css(RP.skin[2]); ctx.fillRect(mxx + 2, topY - 7, 1, 7); ctx.fillRect(mxx + 1 + wv, topY - 9, 3, 3); ctx.fillStyle = css(RP.skin[3]); ctx.fillRect(mxx + 2 + wv, topY - 9, 1, 1);
      const cols = ["#2cc4a0", "#ffffff", "#d93a3a", "#ffe27a"]; for (let k = 0; k < 30; k++) { const p = (af * 0.06 + k / 30) % 1; ctx.fillStyle = cols[k % 4]; ctx.fillRect(Math.round(x - 6 + H1(k * 3.7) * (im.width + 12) + ((k + af) % 3) - 1), Math.round(fy - im.height + p * im.height * 1.05), 2, 1); }
    }
  }
  // Gegants: 3 formes per gegant (frontal, 3/4, de perfil; la resta en mirall) x 2 cels de faldilla, precuinades una vegada.
  // El gir és canviar de cel (cada 3 cels d'animació); el saltet és de 2 px, 2 cels amunt i 2 avall.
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
  function drawGegants() {
    const G = ANIM.gegants; for (let i = 0; i < 3; i++) if (!G[i]) return;
    let total = 0; for (let i = 0; i < 3; i++) total += G[i].width + 6;
    for (const km of [104, 196]) {
      const x0 = sxKm(km) - (total >> 1); if (x0 > W + 8 || x0 + total < -8) continue;
      const fy = heroY - 2; let xx = x0;
      const hop = RM ? 0 : HOP2[af & 7];
      for (let i = 0; i < 3; i++) {
        const gw = G[i].width, gh = G[i].height, set = giantCels(i), step = RM ? 0 : (Math.floor(af / 3) + (i === 1 ? 6 : i * 4)) % TURN.length, c = set[TURN[step]][(af >> 1) & 1];
        ctx.drawImage(c, xx + ((gw - c.width) >> 1), fy - gh - hop);
        xx += gw + 6;
      }
    }
  }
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
  function drawDrac() {
    const hd = ANIM.drac; if (!hd || cam < 330 || cam >= 480) return;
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
    ctx.drawImage(hd, hx, hy);
    const mx = hx + hd.width - 8, my = hy + Math.round(32 / 98 * sh);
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
    // senyera: bucle de 4 cels (ona precuinada), 8 fps en repòs i 16 fps a l'esprint
    for (let k = 0; k < 4; k++) { const [c, g] = mk(26, 18); for (let col = 0; col < 26; col++) { const w0 = Math.round(Math.sin(col * 0.45 + k * Math.PI / 2) * (1 + col * 0.07)), w1 = Math.round(Math.sin((col + 1) * 0.45 + k * Math.PI / 2) * (1 + (col + 1) * 0.07)), sl = w1 - w0;
        for (let j = 0; j < 14; j++) { g.fillStyle = Math.floor(j / 1.56) % 2 === 0 ? C_GOLD[sl < 0 || col < 2 ? 4 : 3] : C_RED[sl > 0 ? 1 : 2]; g.fillRect(25 - col, 2 + j + w0, 1, 1); } } FLAGC.push(c); }
  }
  const SILH = new Map();
  function silh(c, tier) {                                           // silueta opaca tenyida amb el color de la raresa (es crea una sola vegada)
    let a = SILH.get(c); if (!a) { a = []; SILH.set(c, a); }
    if (!a[tier]) { const [cc, g] = mk(c.width, c.height); g.drawImage(c, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = GCOL[tier][0]; g.fillRect(0, 0, c.width, c.height); a[tier] = cc; }
    return a[tier];
  }
  function groundPx() { const dd = (heroY - horizonY) / (H - horizonY); return camVel * K * (0.18 + 1.65 * dd); }

  function drawHero(dt) {
    const h = hero, V = VFX[run.tier], gp = groundPx(), cruise = run.ph === LAUNCH || run.ph === SPRINT;
    let cel, rd = RCEL.idle[Math.floor(af / 6) & 1];
    if (run.ph === ANT) cel = CEL.ant;
    else if (run.ph === LAUNCH) { cel = CEL.launch; rd = RCEL.lean; }
    else if (run.ph === SPRINT) { if (gp > 90) { cel = CEL.run[Math.floor(tt / 55) % 6]; rd = RCEL.lean; } else cel = CEL.walk[af % 6]; }
    else if (run.ph === BRAKE) cel = run.t < 0.17 ? CEL.land : CEL.recover;
    else cel = CEL.idle[IDLESEQ[af % 24]];
    h.salute = Math.max(0, h.salute - dt);
    if (h.salute > 0 && !cruise && run.ph !== ANT) rd = RCEL.wave[af % 3];
    if (dt > 0) { if (cruise) h.lead = Math.min(V.lead, h.lead + Math.ceil(V.lead / 4)); else h.lead = Math.max(0, h.lead - Math.ceil(V.lead / 8)); }   // 6 px endavant en 4 fotogrames; tornada en 8
    const hopI = af - h.hopAf, hop = hopI >= 0 && hopI < HOP.length ? HOP[hopI] : 0;
    const ox = Math.round(W * A()) + h.lead - CX, oy = heroY - CY - hop;
    h.sx = ox + CX;
    const sw = 34 - hop * 2 + (cel === CEL.ant || cel === CEL.land ? 2 : 0), sx0 = ox + CX - (sw >> 1);
    ctx.fillStyle = "rgba(10,8,30,.35)"; ctx.fillRect(sx0, heroY + 1, sw, 2); ctx.fillRect(sx0 + 3, heroY + 3, sw - 6, 1);
    const rcx = ox + cel.rx - 2, rcy = oy + cel.ry - 18;
    if (cruise && !RM) {                                              // imatges residuals: siluetes opaques que parpellegen en fotogrames alterns (com un sprite de GBA)
      const n = Math.min(3, V.ghosts);
      for (let i = n; i >= 1; i--) if (((rfc + i) & 1) === 0) { ctx.drawImage(silh(cel.c, run.tier), ox - i * 7, oy); ctx.drawImage(silh(rd.c, run.tier), rcx - i * 7, rcy); }
    }
    ctx.drawImage(cel.c, ox, oy); ctx.drawImage(rd.c, rcx, rcy);
    ctx.drawImage(FLAGC[Math.floor(tt / (cruise ? 62.5 : 125)) & 3], rcx + rd.tipx - 26, rcy + 2);
    if (cruise && !RM) {                                              // pols de les potes i guspires, a cada cel (no cada fotograma)
      if (af !== h.lastDust && af % 2 === 0) { h.lastDust = af; spawn({ kind: "puff", x: ox + CX - 18, y: heroY - 2, life: 0.33, gnd: true }); }
      if (V.spark && af !== h.lastTw && af % 3 === 0) { h.lastTw = af; spawn({ kind: "twink", tier: run.tier, x: ox + CX - 22 + Math.floor(Math.random() * 40), y: heroY - 8 - Math.floor(Math.random() * 30), life: 0.33 }); }
    }
  }
  const lights = [];                                                      // llums registrades (finestres, cuques de llum): ja no fan bloom
  // ───────────────────────── l'avanç èpic: anticipació → llançament → esprint → frenada (estil GBA) ─────────────────────────
  const GCOL = [null, ["#4fa3ff", "#9ad0ff", "#ffffff"], ["#ff5d5d", "#ffb08a", "#ffd24a"], ["#b58cff", "#e0c8ff", "#ffe27a"], ["#ffd24a", "#fff4a8", "#ff8a4a", "#ffffff"]];
  // Paràmetres per raresa (1..4). hit = fotogrames (60 Hz) d'hit-stop de TOTA l'escena; flash = fotogrames de pantalla blanca
  const VFX = [null,
    { ant: 0.25, launch: 0.10, brake: 0.30, lead: 5, ghosts: 2, lines: 10, flash: 0, hit: 0, shake: 0, spark: 0, wave: 54, land: 1 },
    { ant: 0.25, launch: 0.10, brake: 0.34, lead: 6, ghosts: 2, lines: 16, flash: 0, hit: 0, shake: 2, spark: 1, wave: 66, land: 1 },
    { ant: 0.30, launch: 0.12, brake: 0.40, lead: 7, ghosts: 3, lines: 24, flash: 2, hit: 4, shake: 3, spark: 1, wave: 86, land: 2 },
    { ant: 0.33, launch: 0.15, brake: 0.50, lead: 8, ghosts: 3, lines: 34, flash: 4, hit: 7, shake: 4, spark: 2, wave: 110, land: 2 }];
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
  const FX = { puff: [], shock: [], impact: [], twink: [], gift: [], fire: [] };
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
    else if (run.ph === LAUNCH) { if (run.t >= run.dur) { run.ph = SPRINT; run.t = 0; } }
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
  function firework(x, y, col) { spawn({ kind: "rocket", x, y: horizonY * 0.95, vx: 0, vy: -150, g: 60, life: Math.max(0.2, (horizonY * 0.95 - y) / 140), max: 1, col: "#ffe08a", fc: col }); }
  function explode(x, y, cols) { for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, s = 28 + Math.random() * 26; spawn({ kind: "px", x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 38, life: 0.9 + Math.random() * 0.5, col: cols[i % cols.length], sz: 2 }); } }
  function burst(tier) {
    tier = clamp(tier | 0, 1, 4);
    if (RM) { gifts(tier); return; }                                  // sense moviment: només els regals
    pend = tier; pendT = nowMs;
  }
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
  function drawParts() {
    for (const p of parts) {
      const f = 1 - p.life / p.max, x = Math.round(p.x), y = Math.round(p.y);
      switch (p.kind) {
        case "puff": { const i = Math.min(3, Math.floor(f * 4)); if (i < 3) ctx.drawImage(FX.puff[i], x - 5, y - 5); break; }
        case "fire": { const i = Math.min(4, Math.floor(f * 5)), c = FX.fire[i]; ctx.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); break; }
        case "shock": { const i = Math.min(4, Math.floor(f * 5)), c = FX.shock[p.tier][i]; ctx.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); break; }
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
  const CTINT = new Map();
  function cloudTint(src, idx, lvl) {
    const key = idx * 4 + lvl; if (CTINT.has(key)) return CTINT.get(key);
    const warm = lvl / 3, out = recolor(src, (d, w, h) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4; if (!d[o + 3]) continue; const l = (d[o] + d[o + 1] + d[o + 2]) / 765, up = y < h * 0.45, belly = y > h * 0.62;
        let r = d[o], g = d[o + 1], b = d[o + 2];
        if (belly) { r *= 0.8; g *= 0.74; b *= 0.82; }                    // ventre fosc
        if (up && l > 0.8) { r = Math.min(255, r + 10 * warm); g = Math.min(255, g + 6); }
        if (warm > 0) { r = r + (255 - r) * 0.28 * warm * l + 20 * warm; g = g * (1 - 0.18 * warm) + 40 * warm * l; b = b * (1 - 0.32 * warm); }
        d[o] = clamp(r, 0, 255); d[o + 1] = clamp(g, 0, 255); d[o + 2] = clamp(b, 0, 255);
      }
    });
    CTINT.set(key, out); return out;
  }
  // Boira animada a les valls: bandes de soroll que es desplacen, amb dither (substitueix l'estàtica)
  let MISTN = null;
  function mistAt(km) { return Math.max(clamp(1 - km / 45, 0, 1) * 0.8, 0.55 * Math.exp(-Math.pow((km - 290) / 40, 2)), 0.5 * Math.exp(-Math.pow((km - 118) / 20, 2)), 0.4 * Math.exp(-Math.pow((km - 340) / 25, 2))); }
  function drawMist(d, T) {
    const mist = mistAt(cam); if (mist < 0.03) return;
    if (!MISTN || MISTN.length < W + 400) { MISTN = new Float32Array(W + 400); for (let i = 0; i < MISTN.length; i++) MISTN[i] = fbm(i * 0.035 + 7, 3); }
    const t = RM ? 0 : tt / 1000, hgt = 30, y0 = Math.max(0, horizonY - hgt), sh = Math.floor(t * 7);
    for (let y = y0; y < horizonY; y++) {
      const u = (y - y0) / hgt, base = mist * (0.25 + 0.75 * Math.pow(u, 1.2)), band = 0.75 + 0.5 * Math.sin(y * 0.9 + t * 0.35);
      for (let x = 0; x < W; x++) {
        const n = MISTN[(x + sh + y * 7 + 400) % (W + 400)], fa = base * band * (0.35 + n * 0.9); if (fa > 0.42) { const o = (y * W + x) * 4, g = mix([d[o], d[o + 1], d[o + 2]], T[2], 0.72); d[o] = g[0]; d[o + 1] = g[1]; d[o + 2] = g[2]; }
      }
    }
  }
  // Pobles llunyans a l'horitzó: masies i campanars; de nit s'encenen finestres que parpellegen (i fan bloom)
  function drawVillages(T) {
    const par = 0.3, off = Math.round(cam * K * par), sp = 170, night = clamp((cam - 290) / 60, 0, 1), t = tt / 1000, hz = horizonY, hx = W * A();
    for (let k = Math.floor((off - 60) / sp); k <= Math.floor((off + W + 60) / sp); k++) {
      if (H1(k * 4.1 + 3) < 0.42) continue;
      const x0 = Math.round(k * sp + H1(k * 1.7) * 70 - off), km = clamp(cam + (x0 - hx) / (K * par), 0, 480); if (km > 395 || km < 3) continue;
      const nH = 4 + Math.floor(H1(k * 2.2) * 4), hz2 = 0.5;
      for (let j = 0; j < nH; j++) {
        const bx = x0 + j * 7 + Math.floor(H1(k * 5 + j) * 3), w = 5 + Math.floor(H1(k + j * 3) * 3), h = 4 + Math.floor(H1(k * 7 + j) * 3), by = hz - 1 - (j % 2);
        const wall = mix(RP.sand[2], T[2], 0.42), wallS = mix(RP.sand[1], T[2], 0.42), roof = mix(RP.roof[j % 2 ? 2 : 1], T[2], 0.35);
        ctx.fillStyle = css(wall); ctx.fillRect(bx, by - h, w, h); ctx.fillStyle = css(wallS); ctx.fillRect(bx + w - 1, by - h, 1, h);
        ctx.fillStyle = css(roof); ctx.fillRect(bx - 1, by - h - 1, w + 2, 1); ctx.fillRect(bx, by - h - 2, w, 1);
        if (night > 0.15 && H1(k * 9 + j * 13) < 0.8) { const on = H1(Math.floor(t * 1.3 + j * 7 + k) * 3.1 + j) < 0.88; if (on) { ctx.fillStyle = "#ffd36a"; ctx.fillRect(bx + 1 + (j & 1), by - h + 2, 1, 1); if (w > 6) ctx.fillRect(bx + w - 3, by - h + 2, 1, 1); lights.push([bx + 1.5, by - h + 2.5, 0, 0, 0.8 * night]); } }
      }
      const tx = x0 + nH * 7 + 4;                                           // campanar
      ctx.fillStyle = css(mix(RP.sand[2], T[2], 0.4)); ctx.fillRect(tx, hz - 15, 3, 14); ctx.fillStyle = css(mix(RP.roof[1], T[2], 0.35)); ctx.fillRect(tx, hz - 17, 3, 2); ctx.fillRect(tx + 1, hz - 19, 1, 2);
      if (night > 0.15) { ctx.fillStyle = "#ffd36a"; ctx.fillRect(tx + 1, hz - 12, 1, 2); lights.push([tx + 1.5, hz - 11, 0, 0, 0.8 * night]); }
    }
  }
  // Aigua a Mont-rebei (riu turquesa) i Aigüestortes (estanys): franja al terra amb reflex del cel i ones
  const TURQ = R(["#0e4a5a", "#1a7a84", "#2aa6a4", "#62cfc0", "#b0f0e0"]);
  function waterK(km) { return Math.max(Math.exp(-Math.pow((km - 272) / 22, 2)), Math.exp(-Math.pow((km - 330) / 26, 2))); }
  // Aurora al tram final: cintes ondulants verdes/violetes (columnes de 2 px amb alçades alternes = dither) + estels fugaços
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
  function drawClouds() {
    for (let layer = 0; layer < 3; layer++) {
      const par = 0.1 + layer * 0.08, sp = 70 + layer * 40, off = Math.round(cam * K * par + tt / 1000 * (RM ? 0 : 2 + layer));
      for (let k = Math.floor((off - 60) / sp); k <= Math.floor((off + W + 60) / sp); k++) {
        const r = H1(k * 5.7 + layer * 31), c = CLOUDS[(Math.floor(r * 10) + layer) % CLOUDS.length], x = Math.round(k * sp + r * 30 - off), y = Math.round(horizonY * (0.1 + 0.4 * H1(k * 2.3 + layer * 9)) + layer * 8);
        const ci = (Math.floor(r * 10) + layer) % CLOUDS.length, wl = Math.round(warmK(cam) * 3); ctx.globalAlpha = clamp(1.05 - Math.max(0, (cam - 380) / 60), 0.15, 1); ctx.drawImage(cloudTint(c, ci, wl), x, y); ctx.globalAlpha = 1;
      }
    }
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
    while (reached < LANDMARKS.length && cam >= LANDMARKS[reached].km - 0.01) { const lm = LANDMARKS[reached]; reached++; hero.salute = 1.8; if (!RM) hero.hopAf = af; if (onLmCb) onLmCb(lm); if (lm.km >= RUTA_MAX) celebrate(); }
    const ki = Math.round(cam); if (ki !== lastKm) { lastKm = ki; if (onDistCb) onDistCb(cam); }
    for (let i = queue.length - 1; i >= 0; i--) if (nowMs >= queue[i].t) { const q = queue.splice(i, 1)[0]; q.fn(); }
    updateParts(dt);
    lights.length = 0;
    const T = tod(cam);
    renderTop(T); ctx.putImageData(topImg, 0, 0); drawVillages(T); renderGround(T); ctx.putImageData(grdImg, 0, horizonY);
    drawClouds(); drawLandmarks(); lane(0.2, 0, 46, 11, 0.35); lane(0.36, 1, 58, 23, 0.4); drawCastell(); drawGegants(); drawFlyers(); drawDrac();
    ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = css(T[3]); ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over";
    if (run.dim > 0.01) { ctx.globalAlpha = run.dim; ctx.fillStyle = "#0a0620"; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    drawStarsMoon(); drawAurora(); drawHero(dt); lane(0.93, 2, 90, 37, 0.6); drawParts(); drawSpeed(); drawAmbient(); drawSnow();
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
    burst, celebrate,
    onLandmark(cb) { onLmCb = cb; }, onDist(cb) { onDistCb = cb; },
    reset() { cam = 0; camT = 0; camFrom = 0; camDur = 0; camArmed = false; run.ph = IDLE; run.e = 0; run.dim = 0; camVel = 0; pend = 0; hitF = 0; slowMs = 0; flashF = 0; shakeTab = null; hero.lead = 0; reached = 1; lastKm = -1; parts.length = 0; queue.length = 0; },
    km() { return cam; },
    cels() { return { CEL, RCEL, FLAGC, FX }; },                       // per a la verificació (full de cels)
    topAt(km) { let r = null; for (const lm of LANDMARKS) if (km >= lm.km - 0.01) r = lm; return r; },
  };
})();
