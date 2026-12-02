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
    { km: 0,   n: "Platja de la Barceloneta", s: "Barceloneta", l: "aquí comença la travessa" },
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
  const R = a => a.map(hex);
  // Tria el to d'una rampa (fosc→clar). Bandes planes; només una franja fina de dither on es troben (estil codixel)
  function pick(ramp, l, x, y) {
    const n = ramp.length, v = clamp(l, 0, 0.9999) * (n - 1), k = Math.floor(v), f = v - k;
    const strip = 0.28, t = clamp((f - (0.5 - strip / 2)) / strip, 0, 1);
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
    const coast = 1 - sm(clamp((km - 8) / 22, 0, 1));
    const dry = sm(clamp((km - 120) / 40, 0, 1)) * (1 - sm(clamp((km - 250) / 40, 0, 1)));
    const alp = sm(clamp((km - 270) / 50, 0, 1)), sn = sm(clamp((km - 385) / 40, 0, 1)) * 0.85;
    const out = [];
    for (let k = 0; k < 5; k++) { let c = GR.grass[k]; c = mix(c, GR.dry[k], dry); c = mix(c, GR.alpine[k], alp); c = mix(c, GR.snow[k], sn); c = mix(c, GR.sand[k], coast); out.push(c); }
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
  function mkBarceloneta() {
    // Ancorat perquè la fila 30 del sprite caigui EXACTAMENT a la línia de l'horitzó:
    // el mar sempre queda per sota de l'horitzó (mai tapa el sol) i només el veler sobresurt.
    const Y0 = 30;
    return spr(170, 90, (set) => {
      // (el mar i la sorra els pinta renderGround a tot l'ample; aquí només el veler i les para-sols)
      for (let j = 0; j < 22; j++) { const hw = Math.round(j * 0.35); for (let i = 0; i <= hw; i++) set(40 + i, Y0 + 14 - j, pick(RP.cloud, 0.95 - i * 0.07, i, j)); }
      for (let j = 0; j < 24; j++) set(39, Y0 - 8 + j, RP.wood[1]); for (let i = 0; i < 14; i++) set(34 + i, Y0 + 15, RP.wood[1 + (i % 2)]);
      for (let k = 0; k < 3; k++) { const ux = 96 + k * 22, uy = Y0 + 34 + (k % 2) * 3; for (let i = -9; i <= 9; i++) { const hh = Math.round(5 * (1 - Math.abs(i) / 10)); for (let j = 0; j <= hh; j++) set(ux + i, uy - j, Math.floor((i + 9) / 3) % 2 ? RP.red[2 + (j > 2 ? 1 : 0)] : RP.cloud[3]); } for (let j = 0; j < 9; j++) set(ux, uy + j, RP.wood[2]); }
    }, RP.sea[0]);
  }
  function buildLandmarks() { LM[0] = mkBarceloneta(); LM[25] = mkSagrada(); LM[60] = mkMontserrat(); LM[110] = mkPoblet(); LM[150] = mkSiurana(); LM[200] = mkSeu(); LM[260] = mkMontrebei(); LM[320] = mkAigues(); LM[400] = mkPica(); LM[480] = mkAran(); }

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
      [33, 34, 36, 37].forEach(x => set(x, 11, [255, 255, 255])); set(34, 12, [30, 20, 40]); set(37, 12, [30, 20, 40]);
      set(32, 14, RP.red[3]); set(33, 14, RP.red[3]); set(38, 14, RP.red[3]);
      set(34, 16, [60, 20, 30]); set(35, 17, [60, 20, 30]); set(36, 17, [60, 20, 30]); set(37, 16, [60, 20, 30]); set(35, 16, [250, 220, 220]); set(36, 16, [250, 220, 220]);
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
  }
  // Substitució opcional per sprites generats amb codixel (art/<nom>.png)
  function loadArt() {
    const tryImg = (name, cb) => { const im = new Image(); im.onload = () => cb(im); im.src = "art/" + name + ".png"; };
    LANDMARKS.forEach(lm => tryImg("lm" + lm.km, im => { im.isPhoto = true; LM[lm.km] = im; }));
    tryImg("tio", im => { TIO = im; }); tryImg("rider", im => { RIDER = im; });
    tryImg("castell", im => { ANIM.castell = im; }); tryImg("drac-head", im => { ANIM.drac = im; });
    [0, 1, 2].forEach(i => tryImg("gegant" + i, im => { ANIM.gegants[i] = im; }));
  }

  // ───────────────────────── estat ─────────────────────────
  let cv, cx, ctx, bufC, S = 2, W = 200, H = 400, horizonY = 0, heroY = 0, cssW = 390, cssH = 487;
  let topImg = null, grdImg = null;
  let cam = 0, camT = 0, camFrom = 0, camT0 = 0, camDur = 0, sprinting = false, nowMs = 0, lastTs = 0, raf = 0, running = false;
  let reached = 1, onLmCb = null, onDistCb = null, lastKm = -1, legT = 0, flagT = 0, idleT = 0;
  let shakeA = 0, shakeD = 0, shakeT0 = 0, flash = { c: "#fff", a: 0 }, slow = 0;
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
    const d = topImg.data, N = 14;
    const colAt = u => (u < 0.55 ? mix(T[0], T[1], u / 0.55) : mix(T[1], T[2], (u - 0.55) / 0.45));
    for (let y = 0; y < horizonY; y++) {
      const u = (y / horizonY) * N, k = Math.floor(u), f = u - k, c0 = colAt(k / N), c1 = colAt(Math.min(1, (k + 1) / N));
      for (let x = 0; x < W; x++) { const strip = clamp((f - 0.7) / 0.3, 0, 1), c = strip > bay(x, y) ? c1 : c0, o = (y * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
    }
    const ang = clamp(cam / 330, 0, 1.05), el = Math.sin(Math.PI * clamp(ang * 0.95 + 0.03, 0, 1));
    if (cam < 345) {
      const sx = W * (0.14 + 0.72 * ang), sy = horizonY * (0.95 - 0.78 * el), r = 11, low = 1 - clamp(el * 3, 0, 1), GL = r * 3.6;
      for (let y = Math.max(0, Math.floor(sy - GL)); y < Math.min(horizonY, Math.ceil(sy + GL)); y++) for (let x = Math.max(0, Math.floor(sx - GL)); x < Math.min(W, Math.ceil(sx + GL)); x++) {
        const dd = Math.hypot(x - sx, y - sy); if (dd > GL) continue; const o = (y * W + x) * 4;
        if (dd <= r) { const l = clamp(1 - dd / r * 0.55 + (x < sx ? 0.08 : -0.08) - low * 0.25, 0, 1), c = pick(SUNR, l, x, y); d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; }
        else { const a = Math.pow(1 - (dd - r) / (GL - r), 2) * 0.62; if (a > bay(x, y)) { const g = mix([d[o], d[o + 1], d[o + 2]], SUNR[low > 0.4 ? 1 : 2], 0.55); d[o] = g[0]; d[o + 1] = g[1]; d[o + 2] = g[2]; } }
      }
    }
    const far = R(["#7480b8", "#8e9cc8", "#aab8da", "#c8d4ee"]), mid = R(["#3e5a86", "#587ca6", "#7a9ec2", "#a0bcd8"]), near = R(["#1d4a46", "#2e6c52", "#468e5c", "#6cb26a"]);
    ridge(d, T, 0.07, horizonY, horizonY * 0.5, 0.02, 11, far, 0.7, false);
    ridge(d, T, 0.16, horizonY, horizonY * 0.4, 0.034, 47, mid, 0.5, false);
    ridge(d, T, 0.34, horizonY, horizonY * 0.26, 0.05, 93, near, 0.32, true);
    // boira: alba (0-45 km), riu de Poblet i congost (~290 km)
    const mist = Math.max(clamp(1 - cam / 45, 0, 1) * 0.8, 0.5 * Math.exp(-Math.pow((cam - 290) / 40, 2)), 0.45 * Math.exp(-Math.pow((cam - 118) / 18, 2)));
    if (mist > 0.02) for (let y = Math.max(0, horizonY - 26); y < horizonY; y++) { const fa = mist * Math.pow((y - (horizonY - 26)) / 26, 1.3); for (let x = 0; x < W; x++) if (bay(x, y) < fa * 0.9) { const o = (y * W + x) * 4, g = mix([d[o], d[o + 1], d[o + 2]], T[2], 0.75); d[o] = g[0]; d[o + 1] = g[1]; d[o + 2] = g[2]; } }
  }
  function ridge(d, T, par, base, ampPx, freq, seed, ramp, hazeA, trees) {
    const off = cam * K * par, hs = [], hx = W * A();
    for (let x = -1; x <= W; x++) { const km = clamp(cam + (x - hx) / (K * par), 0, 480), a = regAmp(km), n = fbm((x + off) * freq + seed, 4), rg = 1 - Math.abs(2 * fbm((x + off) * freq * 0.7 + seed + 40, 3) - 1); hs[x + 1] = ampPx * (0.12 + 0.88 * (0.55 * rg + 0.45 * n)) * a * 0.72; }
    for (let x = 0; x < W; x++) {
      const h = hs[x + 1], top = Math.floor(base - h), sl = hs[x + 2] - hs[x], km = clamp(cam + (x - hx) / (K * par), 0, 480), snow = regSnow(km), snowH = ampPx * 0.42;
      for (let y = Math.max(0, top); y < base; y++) {
        const dep = (y - top) / Math.max(1, h); let l = 0.55 + sl * 0.2 - dep * 0.1 + (H1(x * 2.1 + y * 0.7) - 0.5) * 0.06; if (y < top + 1) l += 0.2;
        let c = (snow > 0.05 && h > snowH && y < top + (h - snowH) * 0.6 * snow + (H1(x * 1.9) - 0.5) * 3) ? pick(RP.snow, clamp(l + 0.05, 0, 1), x, y) : pick(ramp, clamp(l, 0, 1), x, y);
        if (bay(x, y) < hazeA * dep * dep * 1.4) c = mix(c, T[2], 0.7);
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
    const roadTop = heroY - 3 - horizonY, roadBot = heroY + 11 - horizonY;
    // mar de la Barceloneta: franja just sota l'horitzó, a tot l'ample, mentre estem a la costa
    const seaRows = Math.round(GH * 0.15), coast = [];
    for (let x = 0; x < W; x += 4) coast.push(1 - sm(clamp((clamp(cam + (x - hx) / K, 0, 480) - 8) / 22, 0, 1)));
    const wt = nowMs / 700;
    for (let yy = 0; yy < GH; yy++) {
      const dd = (yy + 1) / GH, sp = 0.18 + 1.65 * dd, cell = Math.max(2, Math.round(2 + dd * 8)), off = cam * K * sp, y = yy + horizonY, inRoad = yy >= roadTop && yy <= roadBot;
      for (let x = 0; x < W; x++) {
        const wx = x + off, cxn = Math.floor(wx / cell), cyn = Math.floor(yy / (cell * 0.6)), tv = H1(cxn * 7.13 + cyn * 3.71), ramp = ramps[x >> 2]; let c;
        if (yy < seaRows && coast[x >> 2] > 0.5) {
          const dsea = yy / seaRows, wave = Math.sin(wx * 0.11 + yy * 1.7 + wt + Math.sin(wx * 0.04) * 2) * 0.5 + 0.5;
          let l = 0.62 - dsea * 0.28 + wave * 0.16 - 0.06; if (H1(Math.floor(wx / 3) * 5.1 + yy * 2.3) > 0.93 - dsea * 0.04) l += 0.28;
          if (yy === seaRows - 1) l = 0.97;                       // escuma a la vora
          c = pick(RP.sea, clamp(l, 0, 1), x, y);
        } else if (inRoad) { const edge = yy - roadTop < 2 || roadBot - yy < 2, rut = (yy - roadTop === 4 || yy - roadTop === 8) ? 0.12 : 0; let l = 0.52 + (H1(Math.floor(wx / 2) * 3.3 + yy * 1.7) - 0.5) * 0.28 - rut + (edge ? -0.2 : 0); if (H1(Math.floor(wx / 3) * 9.7 + yy) > 0.93) l += 0.3; c = pick(ROAD, clamp(l, 0, 1), x, y); }
        else {
          // retalls de camps a gran escala + solcs en perspectiva + flors escadusseres (píxels petits, no ratlles)
          const patch = fbm(wx / (cell * 8) + yy * 0.07 + 3.1, 3), furrow = (dd > 0.12 && yy % Math.max(3, Math.round(2 + dd * 6)) === 0) ? 0.75 : 0;
          const v = 2 + (patch - 0.5) * 3.4 + (tv - 0.5) * 0.8 - furrow;
          c = pick(ramp, clamp(v / 4, 0, 1), x, y);
          if (dd > 0.3 && tv > 0.985 && (Math.floor(wx) % cell === (cell >> 1)) && yy % 2 === 0) c = tv > 0.993 ? RP.red[3] : RP.gold[3];
          if (dd < 0.4) { const hz = 1 - dd / 0.4; if (bay(x, y) < hz * hz * 0.85) c = mix(c, T[2], 0.55); } else if (dd > 0.8) c = mix(c, [0, 0, 20], (dd - 0.8) * 0.5);
        }
        const o = (yy * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      }
    }
  }
  function drawLandmarks() {
    const hx = W * A(), base = horizonY + Math.round((H - horizonY) * 0.24);
    for (const lm of LANDMARKS) { const c = LM[lm.km]; if (!c) continue; const x = Math.round(hx + W * 0.3 + (lm.km - cam) * K * 0.7 - c.width / 2); if (x > W + 4 || x + c.width < -4) continue; ctx.drawImage(c, x, lm.km === 0 && !c.isPhoto ? horizonY - 30 : base - c.height); }
    drawStartArch();
  }
  // Arc de sortida damunt el camí: dos pals de fusta, tela de senyera i banderes a quadres
  function drawStartArch() {
    const ax = Math.round(W * A() + (-6 - cam) * K); if (ax < -30 || ax > W + 30) return;
    const top = heroY - 46, bot = heroY + 10;
    for (const px of [ax - 14, ax + 14]) { for (let y = top; y < bot; y++) { ctx.fillStyle = css(RP.wood[y % 7 === 0 ? 1 : 2]); ctx.fillRect(px, y, 3, 1); ctx.fillStyle = css(RP.wood[3]); ctx.fillRect(px, y, 1, 1); ctx.fillStyle = css(RP.wood[0]); ctx.fillRect(px + 2, y, 1, 1); } ctx.fillStyle = css(RP.wood[0]); ctx.fillRect(px - 1, bot, 5, 2); }
    for (let i = -14; i <= 16; i++) for (let j = 0; j < 12; j++) { const wv = Math.round(Math.sin(i * 0.3 + nowMs / 300) * 1); ctx.fillStyle = Math.floor(j / 1.7) % 2 === 0 ? css(RP.gold[3]) : css(RP.red[2]); ctx.fillRect(ax + i, top + 2 + j + wv, 1, 1); }
    for (let i = -14; i <= 16; i++) { ctx.fillStyle = css(RP.wood[0]); ctx.fillRect(ax + i, top + 1, 1, 1); ctx.fillRect(ax + i, top + 14, 1, 1); }
    for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (k + j) % 2 ? "#20182c" : "#fff4e0"; ctx.fillRect(ax - 14 + k * 4, top + 16 + j * 3, 4, 3); }
  }
  function regKind(km, k) {
    const r = H1(k * 5.1);
    if (km < 22) return r < 0.5 ? "palm" : r < 0.8 ? "bush" : "rock";
    if (km > 270) return r < 0.6 ? "pine" : r < 0.8 ? "rock" : "bush";
    if (km > 130 && km < 260) return r < 0.4 ? "olive" : r < 0.6 ? "cypress" : r < 0.85 ? "bush" : "rock";
    return r < 0.4 ? "oak" : r < 0.55 ? "cypress" : r < 0.7 ? "pine" : r < 0.9 ? "bush" : "rock";
  }
  // Arbres vius: balanceig pel vent (per files), tardor a l'interior i versió nevada al Pirineu
  const VAR = new Map();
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
    if (r < snowF) c = variant(kind, sz, "snow"); else if (r < autF * 0.6 && kind !== "pine" && kind !== "cypress" && kind !== "palm") c = variant(kind, sz, "autumn");
    const px = x - (c.width >> 1), py = y - c.height;
    if (RM) { ctx.drawImage(c, px, py); return; }
    const amp = (kind === "pine" ? 0.8 : 1.8) * (0.55 + 0.45 * Math.sin(nowMs / 2300 + k)), ph = nowMs / 420 + k * 1.7;
    for (let ry = 0; ry < c.height; ry += 2) ctx.drawImage(c, 0, ry, c.width, 2, px + Math.round(amp * Math.pow(1 - ry / c.height, 1.4) * Math.sin(ph + ry * 0.05)), py + ry, c.width, 2);
  }
  // Neu que cau a partir del Pirineu (més intensa com més s'hi apropa el final)
  function drawSnow() {
    const inten = clamp((cam - 285) / 100, 0, 1); if (inten <= 0 || RM) return; const t = nowMs / 1000, n = Math.round(110 * inten);
    for (let k = 0; k < n; k++) { const fall = 14 + (k % 4) * 9, x = ((H1(k * 3.1) * (W + 40) - cam * K * (0.25 + (k % 3) * 0.2) + Math.sin(t * 0.9 + k) * 7) % (W + 40) + (W + 40)) % (W + 40) - 20, y = (H1(k * 7.7) * H + t * fall) % H; ctx.fillStyle = k % 5 === 0 ? "#ffffff" : "rgba(235,243,255,.85)"; ctx.fillRect(Math.round(x), Math.round(y), k % 6 === 0 ? 2 : 1, k % 6 === 0 ? 2 : 1); }
  }
  function lane(dd, sz, spacing, seed, skip) {
    const sp = 0.18 + 1.65 * dd, y = Math.round(horizonY + (H - horizonY) * dd), off = cam * K * sp, hx = W * A(), k0 = Math.floor((off - 40) / spacing), k1 = Math.floor((off + W + 40) / spacing);
    for (let k = k0; k <= k1; k++) { if (H1(k * 3.3 + seed) < skip) continue; const wx = k * spacing + H1(k * 1.7 + seed) * spacing * 0.6, x = Math.round(wx - off), km = clamp(cam + (x - hx) / K, 0, 480); drawTree(regKind(km, k * 7 + seed), sz, x, y, k, km); }
  }
  function drawFlyers() {
    const t = nowMs / 1000;
    if (cam < 190) for (let g = 0; g < 7; g++) { const gx = ((g * 83 - cam * K * 0.1 - t * (10 + g * 2)) % (W + 40) + (W + 40)) % (W + 40) - 20, gy = horizonY * (0.16 + 0.12 * ((g * 37) % 5) / 4) + Math.sin(t * 2 + g) * 2, fl = Math.floor(t * 5 + g) % 2; ctx.fillStyle = "#fff"; ctx.fillRect(gx - 3, gy + fl, 3, 1); ctx.fillRect(gx, gy, 1, 1); ctx.fillRect(gx + 1, gy + fl, 3, 1); }
    if (cam > 300 && cam < 480 && !ANIM.drac) { const dx = (W + 80) - ((t * 22 + cam * 0.5) % (W + 90)), dy = horizonY * 0.38 + Math.sin(t * 1.6) * 6, fl = Math.floor(t * 6) % 2;
      for (let i = 0; i < 18; i++) { const bx = dx + i * 1.6, by = dy + Math.sin(i * 0.5 + t * 4) * 2; ctx.fillStyle = css(RP.red[i % 3 === 0 ? 3 : 2]); ctx.fillRect(bx, by, 3, 3); ctx.fillStyle = "#2a1020"; ctx.fillRect(bx, by + 3, 3, 1); }
      ctx.fillStyle = css(RP.red[2]); ctx.fillRect(dx - 6, dy - 2, 7, 6); ctx.fillStyle = "#ffe060"; ctx.fillRect(dx - 4, dy - 1, 2, 2); ctx.fillStyle = css(RP.red[1]); ctx.fillRect(dx + 8, dy - 5 - fl * 3, 8, 2); ctx.fillRect(dx + 10, dy - 7 - fl * 3, 4, 2);
      if (Math.floor(t * 8) % 3 === 0) for (let k = 0; k < 6; k++) { ctx.fillStyle = css(RP.gold[2 + (k % 3)]); ctx.fillRect(dx - 12 - k * 3, dy + (k % 2) * 2, 2, 2); } }
  }
  // ───────── animacions catalanes (sprites a art/, vegeu tools/anim-refs) ─────────
  const ANIM = { castell: null, drac: null, gegants: [] };
  const sxKm = km => Math.round(W * A() + (km - cam) * K);          // x de pantalla d'un punt de la ruta, a la velocitat del terra
  function poly(pts, col) {                                          // farciment per escombrat, sense antialiàsing
    let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    ctx.fillStyle = col;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const sy = y + 0.5, xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + (sy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) ctx.fillRect(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1, 1); }
  }
  function ln(x0, y0, x1, y1, col) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); ctx.fillStyle = col; for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); }
  function disc2(cx, cy, r, col) { ctx.fillStyle = col; for (let yy = -Math.ceil(r); yy <= Math.ceil(r); yy++) { const hw = Math.sqrt(Math.max(0, r * r - yy * yy)); ctx.fillRect(Math.round(cx - hw), Math.round(cy + yy), Math.round(2 * hw) + 1, 1); } }
  // El castell es va muntant pis a pis quan hi passes (km 16) i acaba amb confeti
  function drawCastell() {
    const im = ANIM.castell; if (!im) return;
    const x = sxKm(16) - (im.width >> 1); if (x > W + 4 || x + im.width < -4) return;
    const prog = clamp((cam - 3) / 9, 0, 1), rows = Math.round(im.height * sm(prog)), fy = heroY - 3;
    if (rows > 0) ctx.drawImage(im, 0, im.height - rows, im.width, rows, x, fy - rows, im.width, rows);
    if (prog >= 1 && !RM) { const t = nowMs / 1000, cols = ["#2cc4a0", "#ffffff", "#d93a3a", "#ffe27a"]; for (let k = 0; k < 30; k++) { const p = (t * 0.5 + k / 30) % 1; ctx.fillStyle = cols[k % 4]; ctx.fillRect(Math.round(x - 6 + H1(k * 3.7) * (im.width + 12) + Math.sin(p * 9 + k) * 3), Math.round(fy - im.height + p * im.height * 1.05), 2, 1); } }
  }
  // Tres gegants ballant (balanceig per files) a prop de Poblet i de la Seu Vella
  function drawGegants() {
    const G = ANIM.gegants; for (let i = 0; i < 3; i++) if (!G[i]) return;
    const t = nowMs / 1000; let total = 0; for (let i = 0; i < 3; i++) total += G[i].width;
    for (const km of [104, 196]) {
      const x0 = sxKm(km) - (total >> 1); if (x0 > W + 8 || x0 + total < -8) continue;
      const fy = heroY - 2; let xx = x0;
      for (let i = 0; i < 3; i++) { const g = G[i], ph = RM ? 0 : t * 2.4 + i * 0.3, bob = RM ? 0 : Math.max(0, Math.sin(t * 4.8 + i * 1.7)) * 2.2;
        for (let y = 0; y < g.height; y++) { const dx = Math.round(5 * Math.pow(1 - y / g.height, 1.25) * Math.sin(ph)); ctx.drawImage(g, 0, y, g.width, 1, xx + dx, Math.round(fy - g.height + y - bob), g.width, 1); }
        xx += g.width; }
    }
  }
  // Drac de correfoc: cap real passat a píxels + cos imaginat (escates, espines, ales, cua) i guspires de bengala
  function drawDrac() {
    const hd = ANIM.drac; if (!hd || cam < 330 || cam >= 480) return;
    const t = nowMs / 1000, ph = RM ? 0 : t * 2.2, sh = hd.height, neckTop = 57 / 98 * sh, neckBot = 88 / 98 * sh, neckR = (neckBot - neckTop) / 2, neckY = (neckBot + neckTop) / 2;
    const hx = Math.round(-20 + ((t * 18 + cam * 0.6) % (W + 300))), hy = Math.round(horizonY * 0.16 + Math.sin(t * 1.1) * 4), nx = hx, ny = hy + neckY;
    const DG = ["#0f1a0b", "#1b2d12", "#2a451a", "#3c6126", "#5a8238"], WG = ["#0d1218", "#1a232c", "#2b3a47", "#47596a"], flap = Math.sin(ph) * 14;
    for (const s of [-1, 1]) { const rx = nx - 26 - (s < 0 ? 8 : 0), ry = ny - neckR - 1, fa = flap * (s > 0 ? 1 : 0.8), sc = s > 0 ? 1 : 0.8;
      const tips = [[-30, -48], [-62, -38], [-86, -12]].map(p => [rx + p[0] * sc, ry + p[1] * sc - fa * (0.6 + Math.abs(p[0]) / 90)]);
      const pts = [[rx, ry]]; for (let k = 0; k < 3; k++) { pts.push(tips[k]); if (k < 2) pts.push([(tips[k][0] + tips[k + 1][0]) / 2 + 3, (tips[k][1] + tips[k + 1][1]) / 2 + 12]); } pts.push([rx - 40, ry + 8]);
      poly(pts, s > 0 ? WG[1] : WG[0]); for (const tp of tips) ln(rx, ry, tp[0], tp[1], WG[3]); for (let k = 0; k < pts.length - 1; k++) ln(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], WG[2]); }
    const segs = 44, P2 = [];
    for (let i = 0; i < segs; i++) { const u = i / segs; P2.push([nx + 14 - i * 2.9, ny + Math.sin(ph - i * 0.32) * (3 + u * 10) + u * u * 10, Math.max(2.2, neckR * (1 - u * 0.86) + (i < 6 ? 2 : 0))]); }
    for (let i = segs - 1; i >= 0; i--) { const [x, y, r] = P2[i]; disc2(x, y, r, DG[1]); disc2(x - 1, y - 1.5, r * 0.78, DG[2]); if (i > 9) disc2(x - 2, y - r * 0.4, r * 0.3, DG[3]);
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + (i % 2) * 0.45 + 3.6, rr = r * (0.35 + 0.3 * ((i + k) % 2)); ctx.fillStyle = DG[4]; ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr), 1, 1); } }
    for (let i = 1; i < segs - 4; i += 2) { const [x, y, r] = P2[i], hh = 3 + r * 0.3; poly([[x - 2, y - r + 1], [x + 1, y - r - hh], [x + 3, y - r + 1]], css(RP.red[2])); poly([[x - 2, y - r + 1], [x + 1, y - r - hh], [x, y - r + 1]], css(RP.red[3])); }
    ctx.drawImage(hd, hx, hy);
    const mx = hx + hd.width - 8, my = hy + Math.round(32 / 98 * sh);
    if (!RM) for (let k = 0; k < 70; k++) { const p = (t * 1.1 + k / 70) % 1, ang = -0.35 - H1(k * 3.1) * 0.9, v = 40 + H1(k * 7.7) * 90; ctx.fillStyle = p < 0.25 ? "#ffffff" : p < 0.55 ? "#ffe27a" : "#ff9a3a"; ctx.fillRect(Math.round(mx + Math.cos(ang) * v * p), Math.round(my + Math.sin(ang) * v * p + 60 * p * p), 1, 1); }
  }
  // ── Caga tió + enxaneta: cames amb genoll, cos que bota i es cabeja, esforç en «cagar», parpelleig
  let tioPush = 0;                                                    // segons que queden de l'esforç
  function drawHero(dt) {
    const hx = Math.round(W * A()), moving = sprinting, t = nowMs / 1000;
    legT += dt * (moving ? 26 : 3.4); flagT += dt * (moving ? 14 : 4); idleT += dt; tioPush = Math.max(0, tioPush - dt);
    const push = tioPush > 0 ? tioPush / 0.8 : 0;
    const bob = moving ? Math.round(Math.abs(Math.sin(legT * 0.5)) * 4) : Math.round(Math.sin(idleT * 3) * 0.6 + 0.6);
    const pitch = (moving ? Math.sin(legT * 0.5 + 1.2) * 2.6 : Math.sin(idleT * 1.7) * 0.9), pp = push ? 3.6 * Math.min(1, push * 3) : 0, tilt = pp - pitch;
    const jit = push ? Math.round(Math.sin(t * 60) * 1.4 * push) : 0, baseY = heroY - bob - 7, bx = hx + jit;   // -7: el tronc s'eleva perquè es vegin les cames
    ctx.fillStyle = "rgba(10,8,30,.35)"; ctx.fillRect(bx - 17, heroY + 1, 36, 2); ctx.fillRect(bx - 14, heroY + 3, 30, 1);
    const colDy = cx => Math.round(tilt * (cx - 20) / 20);
    const leg = (px, ph) => {
      const hipx = bx + px, hipy = baseY - 3 + colDy(px + 21), s = Math.sin(legT + ph), c = Math.cos(legT + ph), swing = moving ? 6.5 : 1.3, lift = moving ? Math.max(0, c) * 5.5 : 0;
      const fx = hipx + Math.round(s * swing), fy = heroY - Math.round(lift), kx = Math.round((hipx + fx) / 2 + (moving ? 2 + lift * 0.35 : 0)), ky = Math.round((hipy + fy) / 2 - (moving ? 1 : 0));
      for (let d = 0; d < 2; d++) { ln(hipx + d, hipy, kx + d, ky, "#2a1822"); ln(kx + d, ky, fx + d, fy - 1, "#3a2230"); }
      ctx.fillStyle = "#58122a"; ctx.fillRect(fx - 1, fy - 1, 4, 2); ctx.fillStyle = "#98222e"; ctx.fillRect(fx - 1, fy - 1, 4, 1);
    };
    leg(-12, 0); leg(-6, Math.PI); leg(7, Math.PI * 0.5); leg(13, Math.PI * 1.5);
    for (let cx = 0; cx < TIO.width; cx++) ctx.drawImage(TIO, cx, 0, 1, TIO.height, bx - 21 + cx, baseY - 18 + colDy(cx), 1, TIO.height);
    const fyOff = colDy(33);                                         // cara i barretina segueixen la inclinació del cos
    if (!RM && Math.floor(t * 10) % 31 === 0) { ctx.fillStyle = css(RP.skin[2]); ctx.fillRect(bx - 21 + 33, baseY - 18 + 11 + fyOff, 2, 2); ctx.fillRect(bx - 21 + 36, baseY - 18 + 11 + fyOff, 2, 2); }
    if (push) { ctx.fillStyle = "#ff4a4a"; ctx.fillRect(bx - 21 + 32, baseY - 18 + 14 + fyOff, 2, 2); ctx.fillRect(bx - 21 + 37, baseY - 18 + 14 + fyOff, 2, 2); }
    const sway = Math.sin(flagT * 0.8 - 1) * (moving ? 4 : 2) + (push ? Math.sin(t * 50) * 2 : 0);
    ctx.fillStyle = css(RP.red[1]); ctx.fillRect(Math.round(bx + 10 + sway * 0.3), baseY - 22 + fyOff, 3, 2); ctx.fillRect(Math.round(bx + 12 + sway * 0.6), baseY - 20 + fyOff, 3, 2); ctx.fillStyle = css(RP.red[3]); ctx.fillRect(Math.round(bx + 14 + sway), baseY - 19 + fyOff, 2, 2);
    const rbob = moving ? Math.round(Math.sin(legT * 0.5 - 0.7) * 1.4) : 0, rx = bx - 5, ry = baseY - 36 + rbob + colDy(14);
    ctx.drawImage(RIDER, rx, ry);
    const px = rx + 12, py = ry - 16; ctx.fillStyle = css(RP.wood[2]); ctx.fillRect(px, py, 1, 22); ctx.fillStyle = css(RP.gold[3]); ctx.fillRect(px - 1, py - 1, 3, 2); ctx.fillStyle = css(RP.skin[2]); ctx.fillRect(rx + 12, ry + 7, 1, 3);
    for (let i = 0; i < 26; i++) { const wv = Math.round(Math.sin(flagT + i * 0.45) * (1 + i * 0.07)); for (let j = 0; j < 14; j++) { ctx.fillStyle = Math.floor(j / 1.56) % 2 === 0 ? css(RP.gold[i < 3 ? 4 : 3]) : css(RP.red[j > 9 ? 1 : 2]); ctx.fillRect(px - i - 1, py + 2 + j + wv, 1, 1); } }
    if (moving) for (let k = 0; k < 4; k++) { ctx.fillStyle = "rgba(240,220,180," + (0.6 - k * 0.14) + ")"; ctx.fillRect(Math.round(hx - 22 - k * 6 - Math.random() * 3), heroY - 1 - k, 4 - (k > 2 ? 1 : 0), 3 - (k > 1 ? 1 : 0)); }
  }
  function drawHeroOld(dt) {
    const hx = Math.round(W * A()), moving = sprinting;
    legT += dt * (moving ? 22 : 3.2); flagT += dt * (moving ? 12 : 4); idleT += dt;
    const bob = moving ? Math.round(Math.abs(Math.sin(legT * 0.5)) * 2) : Math.round(Math.sin(idleT * 3) * 0.6 + 0.4), baseY = heroY - bob;
    ctx.fillStyle = "rgba(10,8,30,.35)"; ctx.fillRect(hx - 16, heroY + 1, 34, 2); ctx.fillRect(hx - 13, heroY + 3, 28, 1);
    const leg = (px, ph) => { const sw = Math.sin(legT + ph) * (moving ? 4 : 1.2), lift = moving ? Math.max(0, Math.cos(legT + ph)) * 3 : 0, fx = px + Math.round(sw), fy = heroY - Math.round(lift);
      ctx.fillStyle = "#2a1822"; ctx.fillRect(px, baseY - 5, 2, 3); ctx.fillRect(Math.round((px + fx) / 2), Math.round((baseY - 2 + fy - 1) / 2), 2, 3); ctx.fillRect(fx, fy - 2, 2, 2); ctx.fillStyle = "#58122a"; ctx.fillRect(fx - 1, fy, 4, 1); };
    leg(hx - 12, 0); leg(hx - 6, Math.PI); leg(hx + 7, Math.PI * 0.5); leg(hx + 13, Math.PI * 1.5);
    ctx.drawImage(TIO, hx - 21, baseY - 18);
    const sway = Math.sin(flagT * 0.8) * 2; ctx.fillStyle = css(RP.red[1]); ctx.fillRect(hx + 10 + sway * 0.3, baseY - 22, 3, 2); ctx.fillRect(hx + 12 + sway * 0.6, baseY - 20, 3, 2); ctx.fillStyle = css(RP.red[3]); ctx.fillRect(hx + 14 + sway, baseY - 19, 2, 2);
    const rx = hx - 5, ry = baseY - 36; ctx.drawImage(RIDER, rx, ry);
    const px = rx + 12, py = ry - 16; ctx.fillStyle = css(RP.wood[2]); ctx.fillRect(px, py, 1, 22); ctx.fillStyle = css(RP.gold[3]); ctx.fillRect(px - 1, py - 1, 3, 2); ctx.fillStyle = css(RP.skin[2]); ctx.fillRect(rx + 12, ry + 7, 1, 3);
    for (let i = 0; i < 26; i++) { const wv = Math.round(Math.sin(flagT + i * 0.45) * (1 + i * 0.07)); for (let j = 0; j < 14; j++) { ctx.fillStyle = Math.floor(j / 1.56) % 2 === 0 ? css(RP.gold[i < 3 ? 4 : 3]) : css(RP.red[j > 9 ? 1 : 2]); ctx.fillRect(px - i - 1, py + 2 + j + wv, 1, 1); } }
    if (moving) for (let k = 0; k < 3; k++) { ctx.fillStyle = "rgba(240,220,180," + (0.55 - k * 0.15) + ")"; ctx.fillRect(hx - 22 - k * 6 - Math.random() * 3, heroY - 1 - k, 4 - k, 3 - (k > 1 ? 1 : 0)); }
  }
  function drawSpeed() { if (!sprinting || RM) return; ctx.fillStyle = "rgba(255,255,255,.35)"; for (let k = 0; k < 14; k++) { const y = Math.floor(horizonY * 0.3 + H1(k * 3.1 + Math.floor(nowMs / 60)) * (H - horizonY * 0.4)), x = Math.floor(H1(k * 7.7 + Math.floor(nowMs / 40)) * W); ctx.fillRect(x, y, 6 + (k % 4) * 4, 1); } }

  const GCOL = [null, ["#4fa3ff", "#9ad0ff", "#ffffff"], ["#ff5d5d", "#ffb08a", "#ffd24a"], ["#b58cff", "#e0c8ff", "#ffe27a"], ["#ffd24a", "#fff4a8", "#ff8a4a", "#ffffff"]];
  function spawn(o) { parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, max: 1, col: "#fff", sz: 1, kind: "p", bounce: 0 }, o)); }
  function gifts(tier) { const n = [0, 4, 7, 11, 18][tier], hx = W * A() - 20, hy = heroY - 8; for (let i = 0; i < n; i++) spawn({ kind: "gift", x: hx, y: hy, vx: -(14 + Math.random() * 46), vy: -(40 + Math.random() * 60), g: 220, life: 1.5 + Math.random() * 0.6, max: 2, col: GCOL[tier][i % GCOL[tier].length], sz: 5, bounce: 2, gy: heroY + 2 + Math.random() * 7 }); }
  function firework(x, y, col) { spawn({ kind: "rocket", x, y: horizonY * 0.95, vx: 0, vy: -150, g: 60, life: Math.max(0.2, (horizonY * 0.95 - y) / 140), max: 1, col: "#ffe08a", fc: col }); }
  function explode(x, y, cols) { for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, s = 28 + Math.random() * 26; spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 38, life: 0.9 + Math.random() * 0.5, max: 1.4, col: cols[i % cols.length], sz: 2 }); } }
  function burst(tier) {
    tier = clamp(tier | 0, 1, 4); gifts(tier); if (!RM) tioPush = 0.8;
    const hx = W * A(), hy = heroY - 16;
    if (tier === 1) for (let i = 0; i < 10; i++) spawn({ x: hx, y: hy, vx: (Math.random() - 0.5) * 40, vy: -Math.random() * 34, g: 40, life: 0.6, max: 0.6, col: GCOL[1][i % 3], sz: 2 });
    if (tier >= 2) for (let i = 0; i < 18 + tier * 6; i++) spawn({ x: hx, y: hy, vx: (Math.random() - 0.5) * 80, vy: -30 - Math.random() * 70, g: 120, life: 0.8 + Math.random() * 0.4, max: 1.2, col: GCOL[tier][i % GCOL[tier].length], sz: 1 + (i % 2) });
    if (tier === 3) spawn({ kind: "ring", x: hx, y: hy, life: 0.7, max: 0.7, col: "#e0c8ff", sz: 40 });
    if (tier === 4) { for (let k = 0; k < 6; k++) queue.push({ t: nowMs + k * 260, fn: () => firework(W * (0.12 + Math.random() * 0.76), horizonY * (0.12 + Math.random() * 0.4), GCOL[4]) }); spawn({ kind: "ring", x: hx, y: hy, life: 0.9, max: 0.9, col: "#ffe27a", sz: 70 }); }
    if (!RM) { shakeA = [0, 0, 1, 2, 3.5][tier]; shakeD = [0, 0, 260, 420, 800][tier]; shakeT0 = nowMs; flash = { c: ["", "", "#ff5d5d", "#b58cff", "#ffe27a"][tier], a: [0, 0, 0.28, 0.4, 0.7][tier] }; if (tier === 4) slow = 0.4; }
  }
  function celebrate() { for (let k = 0; k < 14; k++) queue.push({ t: nowMs + k * 220, fn: () => firework(W * (0.1 + Math.random() * 0.8), horizonY * (0.1 + Math.random() * 0.5), GCOL[4]) }); if (!RM) { flash = { c: "#fff", a: 0.6 }; shakeA = 2; shakeD = 500; shakeT0 = nowMs; } }
  function updateParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0) { if (p.kind === "rocket") explode(p.x, p.y, p.fc); parts.splice(i, 1); continue; }
      if (p.kind === "ring") continue;
      p.vy += p.g * dt; p.x += p.vx * dt - (sprinting ? 90 * dt : 0); p.y += p.vy * dt;
      if (p.kind === "gift" && p.y > p.gy && p.vy > 0) { if (p.bounce > 0) { p.y = p.gy; p.vy *= -0.45; p.vx *= 0.6; p.bounce--; } else { p.y = p.gy; p.vy = 0; p.vx = 0; } }
      if (p.kind === "rocket" && Math.random() < 0.8) spawn({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 6, vy: 10, g: 0, life: 0.3, max: 0.3, col: "#ffcf5c", sz: 1 });
    }
  }
  function drawParts() {
    for (const p of parts) {
      const a = clamp(p.life / (p.max * 0.5), 0, 1);
      if (p.kind === "ring") { const t = 1 - p.life / p.max, r = p.sz * t; ctx.globalAlpha = 1 - t; ctx.fillStyle = p.col; for (let a2 = 0; a2 < 48; a2++) { const an = a2 / 48 * Math.PI * 2; ctx.fillRect(Math.round(p.x + Math.cos(an) * r), Math.round(p.y + Math.sin(an) * r * 0.55), 2, 1); } ctx.globalAlpha = 1; continue; }
      ctx.globalAlpha = a;
      if (p.kind === "gift") { const x = Math.round(p.x), y = Math.round(p.y); ctx.fillStyle = "#2a1432"; ctx.fillRect(x - 1, y - 6, 7, 7); ctx.fillStyle = p.col; ctx.fillRect(x, y - 5, 5, 5); ctx.fillStyle = "#ffe27a"; ctx.fillRect(x + 2, y - 5, 1, 5); ctx.fillRect(x, y - 3, 5, 1); ctx.fillRect(x + 1, y - 7, 1, 2); ctx.fillRect(x + 3, y - 7, 1, 2); }
      else { ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz); }
      ctx.globalAlpha = 1;
    }
  }
  function drawClouds() {
    for (let layer = 0; layer < 3; layer++) {
      const par = 0.1 + layer * 0.08, sp = 70 + layer * 40, off = cam * K * par + nowMs / 1000 * (RM ? 0 : 2 + layer);
      for (let k = Math.floor((off - 60) / sp); k <= Math.floor((off + W + 60) / sp); k++) {
        const r = H1(k * 5.7 + layer * 31), c = CLOUDS[(Math.floor(r * 10) + layer) % CLOUDS.length], x = Math.round(k * sp + r * 30 - off), y = Math.round(horizonY * (0.1 + 0.4 * H1(k * 2.3 + layer * 9)) + layer * 8);
        ctx.globalAlpha = clamp(1.05 - Math.max(0, (cam - 380) / 60), 0.15, 1); ctx.drawImage(c, x, y); ctx.globalAlpha = 1;
      }
    }
  }
  let MOON = null;
  function drawStarsMoon() {
    const a = clamp((cam - 300) / 70, 0, 1); if (a <= 0) return; const t = nowMs / 1000;
    for (let i = 0; i < 110; i++) { const x = Math.floor(H1(i * 1.7) * W), y = Math.floor(H1(i * 3.1 + 5) * horizonY * 0.82), tw = 0.5 + 0.5 * Math.sin(t * (1 + H1(i) * 2) + i); ctx.globalAlpha = a * (0.3 + 0.7 * tw) * (1 - y / (horizonY * 0.9)); ctx.fillStyle = i % 9 === 0 ? "#ffe8b0" : "#fff"; ctx.fillRect(x, y, 1, 1); if (i % 17 === 0) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } }
    ctx.globalAlpha = 1;
    const ml = clamp((cam - 410) / 70, 0, 1);
    if (ml > 0) for (let y = 0; y < horizonY * 0.7; y++) for (let x = 0; x < W; x++) { const cx = x - (W * 0.2 + y * 0.8), v = Math.max(0, 1 - Math.abs(cx) / 26) * 0.5 * ml; if (v > bay(x, y) * 0.8 && H1(x * 1.3 + y * 7.1) > 0.55) { ctx.fillStyle = H1(x * 0.7 + y) > 0.8 ? "#e0b8ff" : "#8aa0ff"; ctx.fillRect(x, y, 1, 1); } }
    const ma = clamp((cam - 300) / 180, 0, 1), mx = Math.round(W * (0.82 - 0.5 * ma)), my = Math.round(horizonY * (0.42 - 0.2 * Math.sin(Math.PI * (0.1 + 0.8 * ma))));
    if (!MOON) MOON = spr(24, 24, (set) => { disc(set, 12, 12, 9, RP.moon); [[9, 9, 2], [14, 13, 2], [12, 7, 1], [8, 15, 1]].forEach(c => { for (let j = -c[2]; j <= c[2]; j++) for (let i = -c[2]; i <= c[2]; i++) if (i * i + j * j <= c[2] * c[2]) set(c[0] + i, c[1] + j, RP.moon[1]); }); });
    ctx.globalAlpha = a; ctx.drawImage(MOON, mx - 12, my - 12); ctx.globalAlpha = 1;
  }

  function frame(ts) {
    raf = requestAnimationFrame(frame);
    let dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000); lastTs = ts; nowMs = ts;
    if (slow > 0) { slow = Math.max(0, slow - dt); dt *= 0.45; }
    if (camDur > 0) { const t = clamp((nowMs - camT0) / camDur, 0, 1); cam = lerp(camFrom, camT, ease(t)); if (t >= 1) { cam = camT; camDur = 0; sprinting = false; } }
    while (reached < LANDMARKS.length && cam >= LANDMARKS[reached].km - 0.01) { const lm = LANDMARKS[reached]; reached++; if (onLmCb) onLmCb(lm); if (lm.km >= RUTA_MAX) celebrate(); }
    const ki = Math.round(cam); if (ki !== lastKm) { lastKm = ki; if (onDistCb) onDistCb(cam); }
    for (let i = queue.length - 1; i >= 0; i--) if (nowMs >= queue[i].t) { const q = queue.splice(i, 1)[0]; q.fn(); }
    updateParts(dt);
    const T = tod(cam);
    renderTop(T); ctx.putImageData(topImg, 0, 0); renderGround(T); ctx.putImageData(grdImg, 0, horizonY);
    drawClouds(); drawLandmarks(); lane(0.2, 0, 46, 11, 0.35); lane(0.36, 1, 58, 23, 0.4); drawCastell(); drawGegants(); drawFlyers(); drawDrac();
    ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = css(T[3]); ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over";
    drawStarsMoon(); drawHero(dt); lane(0.93, 2, 90, 37, 0.6); drawParts(); drawSpeed(); drawSnow();
    if (flash.a > 0.01) { ctx.globalAlpha = flash.a; ctx.fillStyle = flash.c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; flash.a *= Math.pow(0.002, dt); }
    present();
  }
  // Bolcat del buffer al canvas visible: el shake és un desplaçament enter retallat; les vores es repeteixen (mai buides)
  function present() {
    let dx = 0, dy = 0;
    if (shakeA > 0 && !RM) { const t = (nowMs - shakeT0) / shakeD; if (t >= 1) shakeA = 0; else { const m = shakeA * (1 - t); dx = Math.round((Math.random() - 0.5) * 2 * m); dy = Math.round((Math.random() - 0.5) * 2 * m); } }
    cx.drawImage(bufC, dx, dy);
    if (dx > 0) cx.drawImage(bufC, 0, 0, 1, H, 0, dy, dx, H); else if (dx < 0) cx.drawImage(bufC, W - 1, 0, 1, H, W + dx, dy, -dx, H);
    if (dy > 0) cx.drawImage(bufC, 0, 0, W, 1, dx, 0, W, dy); else if (dy < 0) cx.drawImage(bufC, 0, H - 1, W, 1, dx, H + dy, W, -dy);
  }
  function start() { if (running) return; running = true; lastTs = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  window.World = {
    distOf,
    landmarks() { return LANDMARKS; },
    init(el) { cv = el; resize(); buildLandmarks(); buildHero(); loadArt(); start(); window.addEventListener("resize", resize); if (window.ResizeObserver) new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (Math.abs(r.width - cssW) > 1 || Math.abs(r.height - cssH) > 1) resize(); }).observe(cv); document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else start(); }); },
    setDistance(km, opt) { opt = opt || {}; const dist = Math.max(0, km - camT); camFrom = cam; camT = km; camT0 = nowMs; if (RM || opt.animate === false || dist < 0.01) { camDur = 0; cam = km; sprinting = false; } else { camDur = clamp(1000 + dist * 36, 1500, 3200); sprinting = true; } },
    burst, celebrate,
    onLandmark(cb) { onLmCb = cb; }, onDist(cb) { onDistCb = cb; },
    reset() { cam = 0; camT = 0; camFrom = 0; camDur = 0; sprinting = false; reached = 1; lastKm = -1; parts.length = 0; queue.length = 0; shakeA = 0; flash.a = 0; slow = 0;  },
    km() { return cam; },
    topAt(km) { let r = null; for (const lm of LANDMARKS) if (km >= lm.km - 0.01) r = lm; return r; },
  };
})();
