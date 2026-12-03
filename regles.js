/* regles.js — preguntes de regla: la resposta es comprova per codi contra el lèxic (lexic.js), i la raresa surt de la freqüència real. */
(function () {
  const plain = w => w.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/·/g, "");
  const count = s => { const m = {}; for (const c of s) m[c] = (m[c] || 0) + 1; return m; };
  const nomes = base => { const have = count(base); return w => w.length >= 5 && w !== base && Object.entries(count(w)).every(([c, n]) => (have[c] || 0) >= n); };
  const amaga = sub => w => w.length > sub.length + 1 && !w.startsWith(sub) && w.includes(sub);
  const R = [
    ["Una paraula que tingui les cinc vocals", w => "aeiou".split("").every(v => w.includes(v))],
    ["Una paraula de 9 lletres o més sense cap lletra repetida", w => w.length >= 9 && new Set(w).size === w.length],
    ["Una paraula de 6 lletres o més que comenci i acabi amb la mateixa lletra", w => w.length >= 6 && w[0] === w[w.length - 1]],
    ["Una paraula que només faci servir una vocal, 3 cops o més", w => { const v = w.match(/[aeiou]/g) || []; return v.length >= 3 && new Set(v).size === 1; }],
    ["Una paraula que amagui «roma» (però no comenci així)", amaga("roma")],
    ["Una paraula que amagui «mar» (però no comenci així)", amaga("mar")],
    ["Una paraula que amagui «sol» (però no comenci així)", amaga("sol")],
    ["Una paraula que amagui «nil», com el riu (però no comenci així)", amaga("nil")],
    ["Una paraula de 5 lletres o més feta només amb lletres de «BARCELONA»", nomes("barcelona")],
    ["Una paraula de 5 lletres o més feta només amb lletres de «CONTINENT»", nomes("continent")],
    ["Una paraula de 5 lletres o més feta només amb lletres de «PASSAPORT»", nomes("passaport")],
    ["Una paraula que tingui «rr» i també «ss»", w => w.includes("rr") && w.includes("ss"), 1],
    ["Una paraula de 8 lletres o més que acabi en «-aire»", w => w.length >= 8 && w.endsWith("aire")],
    ["Una paraula amb tres consonants iguals (p. ex. tres «t»)", w => /([bcdfghjklmnpqrstvwxz]).*\1.*\1/.test(w)],
  ];
  let ALL = null;                                                  // [forma sense accents, paraula, nivell]
  const lexic = () => ALL || (ALL = window.LEXIC.flatMap((s, i) => s.split(" ").map(w => [plain(w), w, i + 1])));
  let SET = null;                                                  // per dir si una paraula rebutjada existeix
  window.EXISTEIX = k => (SET || (SET = new Set(lexic().map(e => e[0])))).has(k.replace(/·/g, ""));
  window.REGLES = R.map(([q, ok]) => {
    let M = null, L = null;
    const build = () => {
      if (M) return;
      M = new Map(); L = { 1: [], 2: [], 3: [], 4: [] };
      for (const [k, w, t] of lexic()) if (ok(k)) { L[t].push(w); const old = M.get(k); if (!old || t < old[0]) M.set(k, [t, w]); }
    };
    return { q, regla: true, build, get L() { build(); return L; },
      lookup(k) { build(); return M.get(k.replace(/·/g, "")); } };
  });
})();
