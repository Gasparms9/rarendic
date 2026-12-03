/* tools/valida.js — validació INDEPENDENT de cada resposta: (1) existeix al diccionari de Softcatalà i (2) compleix l'enunciat.
   Ús: node tools/valida.js [carpeta-dades] [informe.txt]. Carpeta amb diccionari.txt, sinonims.txt i paisos.csv. */
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const D = process.argv[2] || process.env.DADES || path.join(root, "..", "rarendic-eines", "dades"), OUT = process.argv[3];
const read = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n"), rd = f => read(path.join(root, f));
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["lexic.js", "regles.js", "sinonims.js", "mon.js"]) vm.runInContext(rd(f), ctx);
const code = rd("index.html").match(/<script>\n([\s\S]*?)<\/script>\n<\/body>/)[1];
vm.runInContext(code.slice(0, code.indexOf("const LIMIT=30")) + ";globalThis.P=POOL;globalThis.ALTM=ALT;", ctx);
const low = s => s.toLowerCase().replace(/ŀ/g, "l·").replace(/[.•∙]/g, "·");
const plain = s => low(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
// diccionari: forma → lemes
const DIC = new Map();
for (const l of read(path.join(D, "diccionari.txt")).split("\n")) { const [f, lem] = l.split(" "); if (!f) continue; const k = low(f); if (!DIC.has(k)) DIC.set(k, new Set()); DIC.get(k).add(low(lem || f)); }
const inDic = w => { const k = low(w); if (DIC.has(k)) return true; const parts = k.split(/[\s’'-]+/).filter(Boolean); return parts.length > 1 && parts.every(p => DIC.has(p) || p.length <= 2); };
// sinònims: paraula → conjunt de paraules que comparteixen algun grup
const GRUPS = read(path.join(D, "sinonims.txt")).split("\n").map(l => { const m = l.match(/^-[^:]*: (.*?)(?: #.*)?$/); return m ? m[1].split(", ").map(x => low(x.replace(/\s*\(.*$/, ""))) : []; });
const sinonimsDe = heads => new Set(GRUPS.filter(g => g.some(x => heads.includes(x))).flat());
const vocal = c => "aeiou".includes(c), nomes = base => w => { const have = {}; for (const c of base) have[c] = (have[c] || 0) + 1; return [...w].every(c => have[c]-- > 0); };
const anagram = base => w => [...w].sort().join("") === [...base].sort().join("") && w !== base;
// [patró de l'enunciat, comprovació sobre la paraula sense accents (k) i literal (w)]
const REGLA = [
  [/al·le/, k => k.startsWith("alle")], [/palíndrom/, k => k === [...k].reverse().join("")],
  [/ordre alfabètic/, k => k.length >= 4 && [...k].every((c, i) => !i || k[i - 1] <= c)],
  [/composta que comenci per “(\w+)”/, (k, w, m) => k.startsWith(m[1]) && k.length > m[1].length],
  [/composta que contingui “guarda”/, k => k.includes("guarda")], [/comenci per “k”/, k => k.startsWith("k")],
  [/dues “x”/, k => k.split("x").length >= 3], [/comenci per “ny”/, k => k.startsWith("ny")], [/acabi en “ny”/, k => k.endsWith("ny")],
  [/anagrama de “(\w+)”/, (k, w, m) => anagram(m[1])(k)],
  [/cinc vocals/, k => [..."aeiou"].every(v => k.includes(v))], [/sense cap lletra repetida/, k => k.length >= 9 && new Set(k).size === k.length],
  [/comenci i acabi amb la mateixa lletra/, k => k.length >= 6 && k[0] === k.at(-1)],
  [/només faci servir una vocal/, k => { const v = [...k].filter(vocal); return v.length >= 3 && new Set(v).size === 1; }],
  [/amagui «(\w+)»/, (k, w, m) => k.includes(m[1]) && !k.startsWith(m[1])],
  [/lletres de «(\w+)»/, (k, w, m) => k.length >= 5 && nomes(m[1].toLowerCase())(k)],
  [/«rr» i també «ss»/, k => k.includes("rr") && k.includes("ss")], [/acabi en «-aire»/, k => k.length >= 8 && k.endsWith("aire")],
  [/tres consonants iguals/, k => [..."bcdfghjklmnpqrstvwxz"].some(c => k.split(c).length >= 4)],
];
// preguntes de sinònims → paraules de referència al diccionari de sinònims
const SIN = [[/anar-se/, ["anar-se'n", "anar-se’n", "marxar", "partir", "fugir"]], [/“mirar”/, ["mirar"]], [/“bonic”/, ["bonic"]], [/borratxo/, ["borratxo"]], [/cansat/, ["cansat"]], [/“parlar”/, ["parlar"]],
  [/viatge/, ["viatge"]], [/“camí”/, ["camí"]], [/diners/, ["diners"]], [/“menjar”/, ["menjar"]], [/content/, ["content"]], [/enfadat/, ["enfadat"]], [/“feina”/, ["feina"]], [/“ràpid”/, ["ràpid"]], [/“caminar”/, ["caminar"]], [/xivarri/, ["xivarri"]]];
const paisos = new Set(), capitals = new Set();
for (const l of read(path.join(D, "paisos.csv")).split("\n").slice(1)) { const c = l.split(","); if (c[1]) paisos.add(plain(c[1])); if (c[4]) capitals.add(plain(c[4])); }
["Xina", "Dinamarca", "Països Baixos", "Palestina", "Illes Salomó"].forEach(x => paisos.add(plain(x))); capitals.add("abuja");

const report = [], totals = {};
for (const q of ctx.P) {
  const words = q.alt ? [...ctx.ALTM.values()] : [1, 2, 3, 4].flatMap(t => q.L[t]);
  const rule = REGLA.map(([re, fn]) => [q.q.match(re), fn]).find(x => x[0]), sin = SIN.find(([re]) => re.test(q.q));
  const tipus = q.mon ? "món" : q.alt ? "alternança" : q.regla ? "regla" : /sinònim|manera de dir|vulgui dir/.test(q.q) ? "sinònim" : rule ? "estructura" : "llista oberta";
  const bad = { "no és al diccionari": [], "no compleix l'enunciat": [], "no confirmat com a sinònim": [] };
  const syn = tipus === "sinònim" && sin ? sinonimsDe(sin[1]) : null;
  for (const w of words) {
    const k = plain(w), lw = low(w);
    if (q.mon) { if (!(/capital/.test(q.q) ? capitals : paisos).has(k)) bad["no compleix l'enunciat"].push(w); continue; }
    if (!inDic(w)) bad["no és al diccionari"].push(w);
    if (q.alt) { if (!(k.length >= 6 && [...k].every((c, i) => !i || vocal(c) !== vocal(k[i - 1])))) bad["no compleix l'enunciat"].push(w); continue; }
    if (rule && !rule[1](k, lw, rule[0])) bad["no compleix l'enunciat"].push(w);
    if (syn && !syn.has(lw) && ![...(DIC.get(lw) || [])].some(l => syn.has(l))) bad["no confirmat com a sinònim"].push(w);
  }
  const t = totals[tipus] || (totals[tipus] = { preguntes: 0, respostes: 0, fora_diccionari: 0, incompleix: 0, sin_no_confirmat: 0, sense_comprovacio_de_sentit: 0 });
  t.preguntes++; t.respostes += words.length; t.fora_diccionari += bad["no és al diccionari"].length; t.incompleix += bad["no compleix l'enunciat"].length; t.sin_no_confirmat += bad["no confirmat com a sinònim"].length;
  if (tipus === "llista oberta" || (tipus === "sinònim" && !syn)) t.sense_comprovacio_de_sentit += words.length;
  const issues = Object.entries(bad).filter(e => e[1].length);
  if (issues.length) report.push(`\n## ${q.q}  [${tipus}, ${words.length} respostes]\n` + issues.map(([n, a]) => `  ${n} (${a.length}): ${a.join(", ")}`).join("\n"));
}
const text = "TOTALS PER TIPUS\n" + Object.entries(totals).map(([k, v]) => k.padEnd(14) + " " + Object.entries(v).map(([a, b]) => a + "=" + b).join(" ")).join("\n") + "\n" + report.join("\n") + "\n";
if (OUT) fs.writeFileSync(OUT, text);
console.log(text.length > 9000 ? text.slice(0, 9000) + "\n… (informe complet al fitxer)" : text);
