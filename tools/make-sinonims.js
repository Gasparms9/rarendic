/* tools/make-sinonims.js — preguntes de sinònims (sinonims.js) a partir del diccionari de sinònims de Softcatalà
   (https://github.com/Softcatala/sinonims-cat, dades CC BY 4.0). La raresa surt de la freqüència del lema.
   Ús: node tools/make-sinonims.js <carpeta amb sinonims.txt i lemmas.txt> */
const fs = require("fs"), path = require("path"), D = process.argv[2];
if (!D) throw new Error("falta la carpeta de dades");
const read = f => fs.readFileSync(path.join(D, f), "utf8").split(/\r?\n/);
const freq = new Map(read("lemmas.txt").map(l => { const [w, n] = l.split(","); return [w, +n || 0]; }));
// [enunciat, paraula, categoria, mots que identifiquen els grups del sentit correcte]
const Q = [
  ["Un sinònim de “viatge” (el que fas per anar lluny)", "viatge", "n", ["periple"]],
  ["Un sinònim de “camí” (per on es passa)", "camí", "n", ["corriol"]],
  ["Una altra manera de dir “diners”", "diners", "n", ["calés", "dineral"]],
  ["Un sinònim de “menjar” (el nom)", "menjar", "n", ["queviures", "pitança"]],
  ["Un sinònim de “content”", "content", "adj", ["joiós"]],
  ["Un sinònim d’“enfadat”", "enfadat", "adj", ["empipat", "enrabiat"]],
  ["Un sinònim de “feina”", "feina", "n", ["guanyapà", "comesa"]],
  ["Un sinònim de “ràpid”", "ràpid", "adj", ["rabent", "velocíssim"]],
  ["Un sinònim de “caminar” (el verb)", "caminar", "v", ["camejar"]],
  ["Un sinònim de “xivarri”", "xivarri", "n", ["xilladissa"]],
];
const NO = new Set(["gestionar", "procurar", "resoldre", "tramitar", "cursar", "agenciar", "diligenciar"]);  // altres sentits de «caminar»
// descartats a mà: el diccionari els agrupa, però són d’un altre sentit que el de l’enunciat
const NOQ = { viatge: ["línia"], content: ["tou"], enfadat: ["delirant", "volat"], menjar: ["refresc", "ambigú"], feina: ["art", "llosa"], "ràpid": ["momentani", "urgent"], caminar: ["garrejar"] };
const lines = read("sinonims.txt"), tier = n => (n >= 1500 ? 1 : n >= 100 ? 2 : n >= 6 ? 3 : 4);
const out = Q.map(([q, head, cat, anchors]) => {
  const words = new Set();
  for (const l of lines) {
    const m = l.match(/^-([a-z]+)(?: \([^)]*\))?: (.*?)(?: #.*)?$/); if (!m || m[1] !== cat) continue;
    const items = m[2].split(", "); if (!items.some(x => anchors.includes(x.replace(/ \(.*\)$/, "")))) continue;
    for (const it of items) {
      if (/antònim|NOFEM|antic|pre-2017|infantil/.test(it)) continue;
      const w = it.replace(/ \(col·loquial[^)]*\)$/, "").trim();
      if (/^[a-zàèéíòóúïüç·]{2,}$/.test(w) && w !== head && !NO.has(w) && !(NOQ[head] || []).includes(w)) words.add(w);
    }
  }
  const lv = { 1: [], 2: [], 3: [], 4: [] };
  [...words].sort((a, b) => a.localeCompare(b, "ca")).forEach(w => lv[tier(freq.get(w) || 0)].push(w));
  console.log("##", q, "\n" + [1, 2, 3, 4].map(t => t + ": " + lv[t].join(", ")).join("\n"));
  return { q, lv: { 1: lv[1].join(", "), 2: lv[2].join(", "), 3: lv[3].join(", "), 4: lv[4].join(", ") }, lex: 1 };
});
fs.writeFileSync(path.join(__dirname, "..", "sinonims.js"), "/* Generat per tools/make-sinonims.js (Softcatalà, sinonims-cat, CC BY 4.0). */\nwindow.SINONIMS=" + JSON.stringify(out, null, 1) + ";\n");
