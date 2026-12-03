/* tools/make-mon.js — preguntes de món (mon.js): països i capitals en català des de Wikidata (CC0).
   La raresa és relativa a cada llista: com menys idiomes de la Viquipèdia en parlen, més rar (quarts).
   Ús: node tools/make-mon.js <carpeta amb paisos.csv>
   paisos.csv = resultat CSV de la consulta SPARQL (c,ca,cont,cap,capca,n,m): estats sobirans (Q3624078) amb continent (P30),
   capital (P36), etiquetes en català i nombre de sitelinks. */
const fs = require("fs"), path = require("path"), D = process.argv[2];
if (!D) throw new Error("falta la carpeta de dades");
const rows = fs.readFileSync(path.join(D, "paisos.csv"), "utf8").trim().split(/\r?\n/).slice(1).map(l => l.split(","));
const NOM = { "República Popular de la Xina": "Xina", "Regne de Dinamarca": "Dinamarca", "Regne dels Països Baixos": "Països Baixos", "Estat de Palestina": "Palestina", "illes Salomó": "Illes Salomó" };
const SITELINKS = { Dinamarca: 390, "Països Baixos": 400 };          // les entrades «Regne de…» tenen molts menys enllaços que el país
const ALIAS = { "Països Baixos": ["Holanda"], Belarús: ["Bielorússia"], "Estats Units": ["Estats Units d’Amèrica", "EUA"], Eswatini: ["Swazilàndia"], Myanmar: ["Birmània"], Txèquia: ["República Txeca"],
  "Ciutat del Vaticà": ["Vaticà"], "Regne Unit": ["Gran Bretanya"], "Cap Verd": ["Cabo Verde"], "el Caire": ["Caire"], "l'Havana": ["Havana"], "Washington DC": ["Washington"], Kíiv: ["Kíev", "Kiev"], Pequín: ["Beijing"],
  "Nova Delhi": ["Delhi"], "Ciutat de Mèxic": ["Mèxic DF"], "Ramal·lah": ["Ramallah"], Yerevan: ["Erevan"], Ulaanbaatar: ["Ulan Bator"], Chisinau: ["Chișinău"], "La Valletta": ["Valletta"] };
const CONT = { Q15: "africa", Q46: "europa", Q48: "asia", Q49: "america", Q18: "america", Q55643: "oceania", Q538: "oceania" };
const paisos = {}, capitals = {};
const add = (o, c, name, n) => { (o[c] = o[c] || new Map()).set(name, Math.max(n, o[c].get(name) || 0)); };
for (const [, ca, cont, , capca, n, m] of rows) {
  const c = CONT[cont.split("/").pop()]; if (!c) continue; const name = NOM[ca] || ca;
  add(paisos, c, name, SITELINKS[name] || +n);
  if (capca) add(capitals, c, capca, +m);
}
add(capitals, "africa", "Abuja", 200);                                // Nigèria no té la capital a la consulta
const Q = [["Un país d’Europa", paisos.europa], ["Un país d’Àfrica", paisos.africa], ["Un país d’Àsia", paisos.asia], ["Un país d’Amèrica", paisos.america],
  ["Una capital d’Europa", capitals.europa], ["Una capital d’Àfrica", capitals.africa], ["Una capital d’Àsia", capitals.asia], ["Una capital d’Amèrica", capitals.america]];
const out = Q.map(([q, m]) => {
  const list = [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ca")), lv = { 1: [], 2: [], 3: [], 4: [] }, ex = { 1: [], 2: [], 3: [], 4: [] };
  list.forEach(([name], i) => { const t = 1 + Math.floor(i * 4 / list.length); lv[t].push(name); ex[t].push(...(ALIAS[name] || [])); });
  const j = o => ({ 1: o[1].join(", "), 2: o[2].join(", "), 3: o[3].join(", "), 4: o[4].join(", ") });
  console.log("##", q, list.length, "\n 1:", lv[1].join(", "), "\n 4:", lv[4].join(", "));
  return { q, lv: j(lv), ex: j(ex), mon: 1 };
});
fs.writeFileSync(path.join(__dirname, "..", "mon.js"), "/* Generat per tools/make-mon.js a partir de Wikidata (CC0). */\nwindow.MON=" + JSON.stringify(out, null, 1) + ";\n");
