const fs = require("fs"), path = require("path");
const OUTD = path.join(process.env.REFS || path.join(__dirname, "ref"), "places");
const PLACES = {
  barceloneta: "Platja de la Barceloneta",
  sagrada: "Sagrada Familia Passion facade",
  montserrat: "Montserrat mountain monastery",
  poblet: "Monestir de Poblet",
  siurana: "Siurana",
  seuvella: "Seu Vella de Lleida",
  montrebei: "Congost de Mont-rebei",
  aiguestortes: "Aig\u00fcestortes Estany de Sant Maurici",
  pica: "Pica d\x27Estats",
  aran: "Val d\x27Aran Vielha valley",
};
const UA = { "User-Agent": "pixel-art-reference-fetch/1.0 (generic client)" };
const rank = l => { l = (l || "").toLowerCase(); if (/cc0|public domain|pd/.test(l)) return 0; if (/cc by [0-9]/.test(l) && !/sa/.test(l)) return 1; if (/cc by-sa/.test(l)) return 2; return 9; };
(async () => {
  const report = {};
  for (const [slug, term] of Object.entries(PLACES)) {
    const url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=40&gsrsearch=" + encodeURIComponent(term + " filetype:bitmap") + "&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=520";
    let j; try { j = await (await fetch(url, { headers: UA })).json(); } catch (e) { console.log(slug, "ERR", e.message); continue; }
    const pages = Object.values((j.query && j.query.pages) || {});
    const c = pages.map(p => { const ii = p.imageinfo && p.imageinfo[0]; if (!ii || ii.mime !== "image/jpeg" || ii.width < 900) return null; const m = ii.extmetadata || {}; const lic = (m.LicenseShortName && m.LicenseShortName.value) || ""; const asp = ii.width / ii.height; return { title: p.title, lic, artist: ((m.Artist && m.Artist.value) || "").replace(/<[^>]+>/g, "").trim().slice(0, 50), thumb: ii.thumburl, page: ii.descriptionurl, w: ii.width, h: ii.height, asp, r: rank(lic) }; }).filter(x => x && x.r < 9 && x.asp > 1.0 && x.asp < 2.2).sort((a, b) => a.r - b.r || b.w - a.w).slice(0, 6);
    report[slug] = c;
    for (let i = 0; i < c.length; i++) { try { const b = Buffer.from(await (await fetch(c[i].thumb, { headers: UA })).arrayBuffer()); fs.writeFileSync(path.join(OUTD, slug + "-" + i + ".jpg"), b); } catch (e) { c[i].err = e.message; } }
    console.log(slug, c.length, c.map(x => x.lic).join(" | "));
  }
  fs.writeFileSync(path.join(OUTD, "candidates.json"), JSON.stringify(report, null, 1));
})();
