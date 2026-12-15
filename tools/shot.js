/* tools/shot.js — captura real del joc amb Chrome headless i silenciat (DevTools Protocol), sense obrir cap finestra.
   Ús: [SHOT_NOWAIT=1] [SHOT_SEQ=n:ms] [SHOT_PERF=1] node tools/shot.js sortida.png ["codi JS a executar a la pàgina"] [amplada] [alçada]
   El codi pot fer servir await; el seu valor de retorn s'imprimeix. */
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), { spawn } = require("child_process");
const [out, code = "", W = "390", H = "800"] = process.argv.slice(2);
if (!out) throw new Error("ús: node tools/shot.js sortida.png [codi] [amplada] [alçada]");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const root = path.join(__dirname, ".."), TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const server = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/^\/$/, "/index.html"));
    if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": (TYPES[path.extname(f)] || "application/octet-stream") + "; charset=utf-8" }); r.end(d); });
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "rarendic-shot-"));
  const chrome = spawn(CHROME, ["--headless=new", "--mute-audio", "--remote-debugging-port=0", "--user-data-dir=" + prof, "--no-first-run", "about:blank"], { stdio: "ignore" });
  let ws;
  try {
    const portFile = path.join(prof, "DevToolsActivePort");
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
    await sleep(200);
    const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
    const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === "page");
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const wait = new Map(), errors = [];
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); }
      if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && /error|warning/.test(m.params.type)) errors.push(m.params.args.map(a => a.value || a.description).join(" "));
    };
    const send = (method, params = {}) => new Promise((res, rej) => { const n = ++id; wait.set(n, m => (m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id: n, method, params })); });
    await send("Runtime.enable"); await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: 1, mobile: +W < 700 });
    await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/${process.env.SHOT_QUERY || ""}` });
    await sleep(2500);
    if (process.env.SHOT_PERF) await send("Runtime.evaluate", { expression: `window.__ft=[];(function t(p){requestAnimationFrame(n=>{if(p)__ft.push(n-p);t(n)})})(0)` });
    if (code) {
      const r = await send("Runtime.evaluate", { expression: `(async()=>{for(const k of Object.keys(Sfx))if(typeof Sfx[k]==="function")Sfx[k]=()=>{};const $=s=>document.querySelector(s),z=ms=>new Promise(r=>setTimeout(r,ms));${code}})()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) errors.push(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      else if (r.result.value !== undefined) console.log(JSON.stringify(r.result.value));
      if (!process.env.SHOT_NOWAIT) await sleep(500);
    }
    const shotOne = async f => fs.writeFileSync(f, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    const [seqN, seqMs] = (process.env.SHOT_SEQ || "").split(":").map(Number);   // SHOT_SEQ="4:80" -> out-1.png .. out-4.png cada 80 ms
    if (seqN) { for (let k = 1; k <= seqN; k++) { await shotOne(out.replace(/\.png$/, `-${k}.png`)); if (k < seqN) await sleep(seqMs || 80); } }
    else await shotOne(out);
    if (process.env.SHOT_PERF) {
      const ft = (await send("Runtime.evaluate", { expression: "JSON.stringify(window.__ft)", returnByValue: true })).result.value, a = JSON.parse(ft).sort((x, y) => x - y);
      const q = p => a[Math.min(a.length - 1, Math.floor(a.length * p))] || 0;
      console.log(`fotogrames ${a.length} · p50 ${q(0.5).toFixed(1)} ms · p95 ${q(0.95).toFixed(1)} ms · max ${(a[a.length - 1] || 0).toFixed(1)} ms`);
    }
    console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "sense errors");
    await send("Browser.close").catch(() => {});
    process.exitCode = errors.length ? 1 : 0;
  } finally {
    if (ws) ws.close(); chrome.kill(); server.close();
  }
})();
