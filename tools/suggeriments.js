/* tools/suggeriments.js — llista de suggeriments per revisar les respostes (no canvia el joc).
   Ús: node tools/suggeriments.js <carpeta-dades> <sortida.md>
   Dades de Softcatalà: diccionari.txt, diccionari-dnv.txt, catalan.dic, catalan-valencia.dic, lemmas.txt. */
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, "..");
const [D, OUT] = process.argv.slice(2); if (!D || !OUT) throw new Error("ús: node tools/suggeriments.js <dades> <sortida.md>");
const read = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n"), rd = f => read(path.join(root, f));
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["lexic.js", "regles.js", "sinonims.js", "mon.js"]) vm.runInContext(rd(f), ctx);
const code = rd("index.html").match(/<script>\n([\s\S]*?)<\/script>\n<\/body>/)[1];
vm.runInContext(code.slice(0, code.indexOf("const LIMIT=30")) + ";globalThis.P=POOL;globalThis.ALTM=ALT;", ctx);
const low = s => s.toLowerCase(), plain = s => low(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");
const forms = f => new Set(read(path.join(D, f)).split("\n").map(l => low(l.split(/[ \/\t]/)[0])).filter(Boolean));
const MAIN = forms("diccionari.txt"), VAR = [["DNV (valencià)", forms("diccionari-dnv.txt")], ["ortogràfic hunspell", forms("catalan.dic")], ["ortogràfic hunspell valencià", forms("catalan-valencia.dic")]];
const LEMES = read(path.join(root, "lexic.js")).match(/"[^"]*"/g).flatMap(s => JSON.parse(s).split(" "));     // ordenats per freqüència
const byPlain = new Map(); for (const w of MAIN) { const k = plain(w); if (!byPlain.has(k)) byPlain.set(k, w); }
const lemmaSet = new Set(LEMES);
// 1) paraules acceptades que no surten al diccionari principal
const dubt = new Map();
for (const q of ctx.P) { if (q.mon) continue; const ws = q.alt ? [...ctx.ALTM.values()] : [1, 2, 3, 4].flatMap(t => q.L[t]); for (const w of ws) if (!/[\s’'-]/.test(w) && !MAIN.has(low(w))) dubt.set(w, q.q); }
let md = "# Rarèndic — suggeriments per revisar\n\nGenerat amb `tools/suggeriments.js`. Són propostes: el joc no ha canviat.\n\n## 1. Paraules acceptades que no surten al diccionari principal\n\n| Paraula | Pregunta | Suggeriment |\n|---|---|---|\n";
for (const [w, q] of dubt) {
  const on = VAR.filter(([, s]) => s.has(low(w))).map(v => v[0]), near = byPlain.get(plain(w));
  md += `| ${w} | ${q} | ${on.length ? "Mantenir: és a " + on.join(", ") : near ? "Mirar la grafia: el diccionari té «" + near + "»" : "Revisar o treure: no l'he trobada en cap variant"} |\n`;
}
// 2) respostes que falten a les preguntes amb regla comprovable
const pal = w => plain(w) === [...plain(w)].reverse().join(""), sorted = w => [...plain(w)].sort().join("");
const R = [[/palíndrom/, w => w.length >= 3 && pal(w)], [/ordre alfabètic/, w => { const k = plain(w); return k.length >= 4 && [...k].every((c, i) => !i || k[i - 1] <= c); }],
  [/comenci per “k”/, w => w.startsWith("k")], [/dues “x”/, w => w.split("x").length >= 3], [/comenci per “ny”/, w => w.startsWith("ny")], [/acabi en “ny”/, w => w.endsWith("ny")],
  [/anagrama de “(\w+)”/, (w, m) => sorted(w) === sorted(m[1]) && plain(w) !== m[1]],
  [/composta que comenci per “(\w+)”/, (w, m) => w.startsWith(m[1]) && w.length - m[1].length >= 4 && lemmaSet.has(w.slice(m[1].length).replace(/^-/, ""))]];
md += "\n## 2. Respostes que el diccionari té i el joc no accepta\n\nOrdenades de més a menys freqüents. A les compostes pot colar-se alguna paraula que no ho és: cal mirar-les.\n";
for (const q of ctx.P) {
  const hit = R.map(([re, fn]) => [q.q.match(re), fn]).find(x => x[0]); if (!hit || q.regla) continue;
  const falten = LEMES.filter(w => hit[1](w, hit[0]) && !q.resolve(w));
  if (falten.length) md += `\n### ${q.q} (falten ${falten.length})\n${falten.slice(0, 60).join(", ")}${falten.length > 60 ? "…" : ""}\n`;
}
fs.writeFileSync(OUT, md); console.log(md.slice(0, 7000)); console.log("… total caràcters", md.length);
