/* assoliments.js — assoliments, passaport de segells i rècords. Tot es desa al navegador (localStorage). */
(function () {
  const KEY = "rarendic.v1";
  const base = () => ({ got: {}, stamps: {}, games: 0, words: [], km: 0, best: 0, daily: {}, rares: [] });
  let S = base();
  try { S = Object.assign(base(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* sense emmagatzematge o dades malmeses: es comença de zero */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn("Rarèndic: no es pot desar el progrés", e); } };
  const $ = id => document.getElementById(id);
  // [id, icona, nom, com s'aconsegueix, progrés opcional → [fet, total]]
  const A = [
    ["primer", "👣", "Primer pas", "Encerta la primera paraula"],
    ["safra", "🌟", "Rarèndic!", "Troba una paraula Rarèndic"],
    ["triple", "💎", "Joier", "3 paraules Rarèndic en una partida"],
    ["arc", "🌈", "Ventall complet", "Les quatre rareses en una partida"],
    ["llampec", "⚡", "Llampec", "Encerta amb 25 segons o més de marge"],
    ["pels", "😅", "Pels pèls", "Encerta amb 3 segons o menys"],
    ["ratxa5", "🔥", "En ratxa", "5 encerts seguits"],
    ["ple", "🎯", "Ple al deu", "10 de 10 en una partida"],
    ["regles", "🧩", "Trencaclosques", "Encerta les 4 preguntes de regla d’una partida"],
    ["llarga", "📏", "Quilomètrica", "Una paraula de 14 lletres o més"],
    ["mirall", "🪞", "Mirall", "Respon amb un palíndrom de 5 lletres o més"],
    ["paris", "🗼", "Bonjour", "Arriba a París"],
    ["giza", "🐪", "Faraó", "Arriba a les piràmides"],
    ["fuji", "🌸", "Hanami", "Arriba al Fuji"],
    ["ny", "🗽", "Rodamón", "Arriba a Nova York"],
    ["diari", "📅", "Cita diària", "Acaba un Repte del dia"],
    ["mil", "🏆", "Quatre xifres", "1.000 punts en una partida"],
    ["veterà", "🎒", "Veterà", "Juga 5 partides", () => [S.games, 5]],
    ["colleccio", "📚", "Col·leccionista", "100 paraules diferents", () => [S.words.length, 100]],
    ["dues", "🌍", "Dues voltes", "Acumula 80.000 km", () => [Math.round(S.km), 80000]],
    ["net", "🧠", "Sense ajuda", "800 punts o més sense cap comodí"],
    ["tresor", "👑", "Tresor", "25 paraules Rarèndic diferents", () => [S.rares.length, 25]],
  ];
  const queue = []; let showing = false;
  function pop() {
    if (showing || !queue.length) return;
    showing = true; const a = queue.shift(), el = $("ach");
    el.innerHTML = `<i>${a[1]}</i><div><small>Assoliment desbloquejat</small><b>${a[2]}</b></div>`;
    el.classList.remove("hide"); if (window.Sfx && Sfx.landmark) Sfx.landmark();
    setTimeout(() => { el.classList.add("hide"); showing = false; setTimeout(pop, 250); }, 2200);
  }
  function unlock(id) { if (S.got[id]) return; const a = A.find(x => x[0] === id); S.got[id] = Date.now(); save(); queue.push(a); pop(); }
  const progress = () => { for (const a of A) if (a[4]) { const [n, of] = a[4](); if (n >= of) unlock(a[0]); } };
  const letters = w => w.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
  let game = null;
  function start() { game = { safra: 0, tiers: new Set(), streak: 0, regla: 0, jokers: 0 }; stamp(0); }
  function round(r) {                                               // {tier, word, left, regla}
    if (!game) start();
    if (!r.tier) { game.streak = 0; return; }
    const w = letters(r.word); game.streak++; game.tiers.add(r.tier);
    if (r.tier === 4) { game.safra++; unlock("safra"); if (!S.rares.includes(r.word)) { S.rares.push(r.word); save(); } }
    if (r.regla) game.regla++;
    if (!S.words.includes(w)) { S.words.push(w); save(); }
    unlock("primer");
    if (game.safra >= 3) unlock("triple");
    if (game.tiers.size === 4) unlock("arc");
    if (r.left >= 25) unlock("llampec");
    if (r.left <= 3) unlock("pels");
    if (game.streak >= 5) unlock("ratxa5");
    if (game.regla >= 4) unlock("regles");
    if (w.length >= 14) unlock("llarga");
    if (w.length >= 5 && w === [...w].reverse().join("")) unlock("mirall");
    progress();
  }
  const STAMP_ACH = { 110: "paris", 200: "giza", 400: "fuji", 480: "ny" };
  function stamp(km) { if (!S.stamps[km]) { S.stamps[km] = Date.now(); save(); } if (STAMP_ACH[km]) unlock(STAMP_ACH[km]); }
  function end(r) {                                                 // {tiers, total, km, routeKm, daily}
    for (const lm of World.landmarks()) if (r.routeKm >= lm.km - 0.01) stamp(lm.km);
    const record = r.total > S.best; if (record) S.best = r.total;
    S.games++; S.km += r.km;
    if (r.daily) { if (S.daily[r.daily] === undefined) S.daily[r.daily] = r.total; unlock("diari"); }
    save();
    if (r.tiers.length === 10 && r.tiers.every(t => t)) unlock("ple");
    if (r.total >= 1000) unlock("mil");
    if (r.total >= 800 && game && !game.jokers) unlock("net");
    progress();
    return { record, best: S.best };
  }
  function render() {
    const lms = World.landmarks(), n = lms.filter(l => S.stamps[l.km]).length, m = A.filter(a => S.got[a[0]]).length;
    const ART = { 25: "lm25", 60: "lm60", 110: "lm110", 150: "lm150", 200: "lm200", 260: "lm260", 320: "lm320", 400: "lm400", 480: "lm480" };
    $("passbody").innerHTML =
      `<div class="stats"><span><b>${S.games}</b>partides</span><span><b>${S.best}</b>rècord</span><span><b>${S.words.length}</b>paraules</span><span><b>${Math.round(S.km).toLocaleString("ca")}</b>km</span></div>` +
      (S.rares.length ? `<h3>Les teves Rarèndic (${S.rares.length})</h3><p class="rares">${S.rares.slice(-40).reverse().map(w => `<span>${w.replace(/[&<>"]/g, "")}</span>`).join(" ")}</p>` : "") +
      `<h3>Segells ${n}/${lms.length}</h3><div class="pbar"><i style="--w:${Math.round(100 * n / lms.length)}%"></i></div><div class="stamps">` +
      lms.map((l, ix) => `<figure style="--i:${ix}" class="${S.stamps[l.km] ? "on" : ""}">${ART[l.km] ? `<img src="art/${ART[l.km]}.png" alt="">` : "<img src=\"art/castell.png\" alt=\"\">"}<figcaption>${S.stamps[l.km] ? l.s : "?"}</figcaption></figure>`).join("") +
      `</div><h3>Assoliments ${m}/${A.length}</h3><div class="pbar"><i style="--w:${Math.round(100 * m / A.length)}%"></i></div><div class="achs">` +
      A.map(a => { const on = !!S.got[a[0]], p = !on && a[4] ? a[4]() : null; return `<div class="${on ? "on" : ""}"><i>${on ? a[1] : "🔒"}</i><span><b>${a[2]}</b><small>${a[3]}${p ? ` · ${p[0].toLocaleString("ca")}/${p[1].toLocaleString("ca")}` : ""}</small></span></div>`; }).join("") + "</div>";
  }
  let opener = null;
  // teclat: Esc tanca i el tabulador no surt del passaport
  document.addEventListener("keydown", e => {
    if ($("pass").classList.contains("hide")) return;
    if (e.key === "Escape") { e.preventDefault(); window.Ach.close(); }
    else if (e.key === "Tab") { e.preventDefault(); (document.activeElement === $("closepass") ? $("passbody") : $("closepass")).focus(); }
  });
  window.Ach = {
    start, round, stamp, end,
    joker() { if (game) game.jokers++; },
    daily: day => S.daily[day],
    // dies seguits amb el repte del dia fet (si avui encara no s'ha fet, compta des d'ahir)
    dailyStreak() {
      const key = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
      const d = new Date(); let n = 0;
      if (S.daily[key(d)] === undefined) d.setDate(d.getDate() - 1);
      while (S.daily[key(d)] !== undefined) { n++; d.setDate(d.getDate() - 1); }
      return n;
    },
    open() {
      queue.length = 0; $("ach").classList.add("hide");          // al passaport ja hi surten tots: els avisos no el tapen
      opener = document.activeElement; render(); $("pass").classList.remove("hide"); $("closepass").focus();
    },
    close() { $("pass").classList.add("hide"); if (opener && opener.focus) opener.focus(); opener = null; },
  };
})();
