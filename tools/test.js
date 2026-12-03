/* Proves sense navegador: totes les preguntes accepten les seves respostes i compleixen la regla. Ús: node tools/test.js */
const fs = require("fs"), path = require("path"), vm = require("vm"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["lexic.js", "regles.js", "sinonims.js", "mon.js"]) vm.runInContext(read(f), ctx);
const code = read("index.html").match(/<script>\n([\s\S]*?)<\/script>\n<\/body>/)[1];
new vm.Script(code);
vm.runInContext(code.slice(0, code.indexOf("const LIMIT=30")) + ";globalThis.P=POOL;globalThis.pk=pick;", ctx);
let n = 0; const bad = [];
for (const q of ctx.P) {
  if (!q.alt) for (const t of [1, 2, 3, 4]) for (const w of q.L[t].slice(0, 200)) { n++; if (!q.resolve(w)) bad.push(q.q + " → " + w); const m = q.q.match(/amagui «(\w+)»/); if (m && w.startsWith(m[1])) bad.push("comença així: " + w); }
  if (q.resolve("xqzt")) bad.push(q.q + " accepta brossa");
}
for (let s = 0; s < 2000; s++) { const qs = ctx.pk(s).map(q => q.q), many = (re, max) => qs.filter(x => re.test(x)).length > max;
  if (many(/amagui/, 1) || many(/lletres de «/, 1) || many(/composta/, 1) || many(/anagrama/, 1) || many(/sinònim|manera de dir|vulgui dir/, 2)) { bad.push("família repetida, llavor " + s); break; } }
for (let s = 0; s < 500; s++) { const g = ctx.pk(s); if (g.length !== 10 || new Set(g).size !== 10 || g.filter(q => q.mon).length !== 2 || g.filter(q => q.regla).length !== 4) { bad.push("partida mal formada, llavor " + s); break; } }
console.log(`preguntes ${ctx.P.length}, respostes ${n}, errors ${bad.length}`); if (bad.length) { console.log(bad.slice(0, 20).join("\n")); process.exit(1); }
