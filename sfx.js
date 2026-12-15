/* sfx.js — so chiptune generat amb WebAudio (quadrada / triangular / soroll).
   Sense fitxers d'àudio. Silenciat per defecte fins al primer gest de l'usuari
   (norma dels navegadors); l'estat de silenci es guarda a localStorage. */
(function () {
  "use strict";

  const Sfx = {};
  let ctx = null, master = null;
  let muted = false;
  try { muted = localStorage.getItem("rarendic-muted") === "1"; } catch (e) {}

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.3;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(f0, f1, dur, type, vol, delay) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(Math.max(1, f0), t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.03);
  }

  function noise(dur, vol, delay, type, freq) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const t = c.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type || "lowpass"; f.frequency.value = freq || 2200;
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.03);
  }

  // pip mentre s'escriu
  Sfx.blip = () => tone(720, 940, 0.05, "square", 0.1);

  // brunzit en paraula invàlida
  Sfx.buzz = () => { tone(150, 85, 0.22, "sawtooth", 0.2); noise(0.14, 0.1, 0, "highpass", 3000); };

  // arpegis ascendent per raresa (més llarg i brillant com més rara)
  Sfx.burst = t => {
    if (t >= 4) {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, null, 0.16, "square", 0.17, i * 0.09));
      tone(1319, null, 0.5, "triangle", 0.13, 0.55);
      for (let i = 0; i < 6; i++) noise(0.3, 0.14, 0.38 + i * 0.12, "lowpass", 1600);
    } else if (t >= 3) {
      [392, 494, 587, 784].forEach((f, i) => tone(f, null, 0.14, "square", 0.15, i * 0.07));
    } else if (t >= 2) {
      [330, 415, 494].forEach((f, i) => tone(f, null, 0.12, "square", 0.14, i * 0.06));
    } else {
      tone(262, null, 0.08, "square", 0.11); tone(330, null, 0.08, "square", 0.11, 0.06);
    }
  };

  // tic suau dels últims 5 segons
  Sfx.streak = n => { const k = Math.min(4, n - 2); for (let j = 0; j < k; j++) tone(520 * Math.pow(1.26, j + (n > 5 ? 2 : 0)), 520 * Math.pow(1.26, j + 1 + (n > 5 ? 2 : 0)), 0.09, "square", 0.07, j * 0.07); };
  Sfx.drain = () => { tone(420, 300, 0.12, "triangle", 0.08, 0); tone(300, 180, 0.16, "triangle", 0.08, 0.1); };
  const lastAt = {}; const gate = (k, ms) => { const n = performance.now(); if (n - (lastAt[k] || 0) < ms) return false; lastAt[k] = n; return true; };   // evita que els sons s'apilin
  Sfx.trail = () => { if (gate("trail", 300)) tone(260, 520, 0.18, "triangle", 0.04); };
  // Llit musical per capes que creix amb la ratxa: arpegi (2+), baix (4+), címbal (6+). Para en trencar-se la ratxa.
  const ARP = [262, 330, 392, 523, 392, 330, 262, 196];
  let bedT = null, bedStep = 0, bedLevel = 0;
  function bedTick() {
    if (muted || (typeof document !== "undefined" && document.hidden)) return;
    const s = bedStep++ % 8;
    if (bedLevel >= 1) tone(ARP[s], ARP[s], 0.2, "triangle", 0.035);
    if (bedLevel >= 2 && s % 2 === 0) tone(ARP[0] / 2, ARP[0] / 2, 0.22, "sine", 0.06);
    if (bedLevel >= 3) noise(0.04, 0.03, 0, "highpass", 6000);
  }
  Sfx.bed = n => {
    bedLevel = n >= 6 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0;
    if (bedLevel && !bedT) { bedStep = 0; bedT = setInterval(bedTick, 250); }
    else if (!bedLevel && bedT) { clearInterval(bedT); bedT = null; }
  };
  Sfx.debug = () => ({ level: bedLevel, running: !!bedT, step: bedStep, muted });
  // tic d'urgència: puja de to com menys temps queda (left = 5..1); a l'últim segon, doble cop
  Sfx.tick = left => { const f = left ? 1250 + (5 - left) * 90 : 1250; tone(f, f, 0.03, "square", 0.07); if (left === 1) tone(f, f, 0.03, "square", 0.07, 0.12); };

  // xiuxiueig en ascendir
  Sfx.whoosh = () => { noise(0.5, 0.11, 0, "bandpass", 900); tone(170, 620, 0.5, "triangle", 0.045); };

  // llançament del tió: cop greu + xiulet d'aire que puja (més fort com més rara)
  Sfx.launch = t => { tone(120, 45, 0.18, "sine", 0.1 + t * 0.03); noise(0.35 + t * 0.06, 0.1 + t * 0.02, 0, "bandpass", 700 + t * 250); tone(200, 900 + t * 200, 0.4, "sawtooth", 0.03); };
  // frenada i arribada: derrapada + cop sec
  Sfx.land = t => { noise(0.22, 0.1, 0, "highpass", 2500); tone(140, 60, 0.14, "sine", 0.12 + t * 0.02, 0.08); };

  // campaneta en creuar una fita
  Sfx.stamp = () => { noise(0.08, 0.12, 0, "lowpass", 600); tone(330, 220, 0.12, "square", 0.08); };
  // un motiu propi per a cada fita (0 = Barcelona ... 9 = Nova York); sense índex, el motiu d'abans
  const MOTIUS = [[880, 1175], [523, 659, 784], [587, 740, 880, 1175], [392, 523, 659, 784], [659, 784, 988], [440, 554, 659, 880], [330, 415, 494, 659], [523, 622, 784, 1047], [392, 494, 587, 784], [784, 988, 1175, 1568]];
  Sfx.landmark = idx => { const m = MOTIUS[idx] || MOTIUS[0]; m.forEach((f, j) => tone(f, null, j === m.length - 1 ? 0.2 : 0.1, "triangle", 0.13, j * 0.085)); };

  // fanfàrria final
  Sfx.celebrate = () => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, null, 0.2, "square", 0.15, i * 0.12));
    for (let i = 0; i < 8; i++) noise(0.25, 0.11, 0.6 + i * 0.1, "lowpass", 1800);
  };

  // desbloqueja l'àudio en el primer gest
  Sfx.unlock = () => { if (!muted) ac(); };

  Sfx.toggle = () => {
    muted = !muted;
    try { localStorage.setItem("rarendic-muted", muted ? "1" : "0"); } catch (e) {}
    if (!muted) ac();
    return muted;
  };
  Sfx.isMuted = () => muted;

  window.Sfx = Sfx;
})();
