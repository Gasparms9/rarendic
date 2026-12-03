/* tools/make-lexicon.js — lèxic per a les preguntes de regla (lexic.js).
   Dades de Softcatalà (https://github.com/Softcatala/catalan-dict-tools, GPL 2+ / LGPL 2.1+):
     resultats/lt/diccionari.txt  (forma lema categoria)   i   frequencies/frequencies-dict-lemmas.txt  (lema, freqüència)
   Només lemes (noms comuns, adjectius, infinitius, adverbis): sense noms propis ni formes flexionades.
   La raresa surt de la freqüència real al corpus.  Ús: node tools/make-lexicon.js <carpeta amb diccionari.txt i lemmas.txt> */
const fs = require("fs"), path = require("path"), D = process.argv[2];
if (!D) throw new Error("falta la carpeta de dades");
const freq = new Map(fs.readFileSync(path.join(D, "lemmas.txt"), "utf8").split("\n").map(l => { const [w, n] = l.split(","); return [w, +n || 0]; }));
const seen = new Set();
for (const l of fs.readFileSync(path.join(D, "diccionari.txt"), "utf8").split("\n")) {
  const [form, lemma, tag] = l.split(" ");
  if (form && form === lemma && /^(NC|AQ|VMN|VSN|RG)/.test(tag || "") && /^[a-zàèéíòóúïüç·]{3,}$/.test(form)) seen.add(form);
}
const tier = n => (n >= 1500 ? 0 : n >= 100 ? 1 : n >= 6 ? 2 : 3), out = [[], [], [], []];
[...seen].sort((a, b) => (freq.get(b) || 0) - (freq.get(a) || 0) || a.localeCompare(b, "ca")).forEach(w => out[tier(freq.get(w) || 0)].push(w));
fs.writeFileSync(path.join(__dirname, "..", "lexic.js"),
  "/* Generat per tools/make-lexicon.js a partir de les dades de Softcatalà (GPL 2+ / LGPL 2.1+). No l'editis a mà.\n   Quatre llistes per freqüència (de més comuna a més rara). */\nwindow.LEXIC=[\n" +
  out.map(a => JSON.stringify(a.join(" "))).join(",\n") + "\n];\n");
console.log(out.map(a => a.length));
