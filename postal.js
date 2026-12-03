// Postal del viatge: un PNG en píxel amb el recorregut, per desar o enviar. Tot es dibuixa al navegador.
(() => {
  const W = 240, H = 160, ESC = 4;
  const img = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  async function draw({ km, fin, rank, total, tiers, colors, daily }) {
    const marks = World.landmarks(), last = marks.filter(m => m.km <= fin).pop() || marks[0];
    // la fita més llunyana amb imatge; Barcelona no en té
    const art = marks.filter(m => m.km <= fin && m.km > 0).pop();
    const pic = art ? await img("art/lm" + art.km + ".png") : null;
    try { await document.fonts.load('8px "Press Start 2P"'); } catch (e) {}
    const s = document.createElement("canvas"); s.width = W; s.height = H;
    const c = s.getContext("2d"); c.imageSmoothingEnabled = false;
    const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const text = (t, x, y, col, size = 8, align = "left") => { c.font = size + 'px "Press Start 2P", monospace'; c.textAlign = align; c.textBaseline = "top"; c.fillStyle = col; c.fillText(t, x, y); };
    box(0, 0, W, H, "#3a1c10"); box(3, 3, W - 6, H - 6, "#f2e0b6");
    box(7, 7, W - 14, 84, "#6eb4f0"); box(7, 47, W - 14, 22, "#c8e6fa"); box(7, 69, W - 14, 22, "#58b048"); box(7, 83, W - 14, 8, "#a47e5a");
    if (pic) { const k = Math.min(1, 150 / pic.width, 76 / pic.height), w = Math.round(pic.width * k), h = Math.round(pic.height * k); c.drawImage(pic, W - 14 - w, 83 - h, w, h); }
    text("RARÈNDIC", 12, 13, "#b3262e", 8);
    text(daily ? "REPTE " + new Date().toLocaleDateString("ca") : "LA VOLTA AL MÓN", 12, 25, "#3a1c10", 6);
    c.font = "8px \"Press Start 2P\", monospace"; box(9, 69, Math.ceil(c.measureText(rank.toUpperCase()).width) + 6, 13, "#3a1c10");
    text(rank.toUpperCase(), 12, 72, "#fff4d6", 8);
    // ruta: una línia amb una parada per fita; les assolides, plenes
    const x0 = 14, x1 = W - 14, X = d => Math.round(x0 + (x1 - x0) * d / marks[marks.length - 1].km);
    box(x0, 101, x1 - x0, 1, "#b6a888"); box(x0, 100, X(fin) - x0, 3, "#b3262e");
    marks.forEach(m => { box(X(m.km) - 2, 99, 5, 5, "#3a1c10"); box(X(m.km) - 1, 100, 3, 3, m.km <= fin ? "#f2c94e" : "#f2e0b6"); });
    text(km.toLocaleString("ca") + " km", W / 2, 111, "#3a1c10", 8, "center");
    text(last.s + " · " + total + " punts", W / 2, 124, "#2c5a9e", 6, "center");
    tiers.forEach((t, n) => { const x = W / 2 - tiers.length * 7 + n * 14; box(x, 138, 11, 11, "#3a1c10"); box(x + 1, 139, 9, 9, t ? colors[t] : "#6b5a44"); });
    const out = document.createElement("canvas"); out.width = W * ESC; out.height = H * ESC;
    const o = out.getContext("2d"); o.imageSmoothingEnabled = false; o.drawImage(s, 0, 0, out.width, out.height);
    return out;
  }
  // al mòbil obre el menú de compartir; si no n'hi ha, desa el fitxer
  async function share(data) {
    const canvas = await draw(data);
    const blob = await new Promise(ok => canvas.toBlob(ok, "image/png"));
    const file = new File([blob], "rarendic.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return "Compartida"; } catch (e) { if (e.name === "AbortError") return "Postal"; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "rarendic.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return "Desada";
  }
  window.Postal = { draw, share };
})();
