// Optional sound, all synthesized with the Web Audio API (no audio files): an ambient bed that follows the
// scene's weather, a plucked pentatonic note per beat, a whoosh between chapters, a gong when the art wakes,
// a falling tape-stop while rewinding, and hits for the strip's event panels (thud, flick, drum, tick). Off until the reader turns it on; the choice is remembered.
(function () {
  const KEY = 'ri-sound';
  let ctx = null, master = null, bed = null, on = false;
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
  let root = 146.83;   // D3

  function boot() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    // a short reverb made from decaying noise
    const len = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
    const verb = ctx.createConvolver(); verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.32;
    verb.connect(wet).connect(master);
    master.verb = verb;
  }
  function noiseBuffer() {
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    return b;
  }
  const out = (node, send = 0.5) => { node.connect(master); if (send) { const s = ctx.createGain(); s.gain.value = send; node.connect(s).connect(master.verb); } };

  // ambient bed per weather
  const BEDS = {
    rain: { f: 1400, q: 0.6, g: 0.16, drone: 0.05 }, lightning: { f: 900, q: 0.5, g: 0.2, drone: 0.07 },
    snow: { f: 3200, q: 0.4, g: 0.05, drone: 0.06 }, stars: { f: 5200, q: 0.8, g: 0.03, drone: 0.08 },
    embers: { f: 500, q: 0.7, g: 0.09, drone: 0.06 }, ash: { f: 700, q: 0.4, g: 0.06, drone: 0.06 },
    bubbles: { f: 380, q: 1.2, g: 0.1, drone: 0.05 }, motes: { f: 2400, q: 0.6, g: 0.025, drone: 0.08 },
    petals: { f: 2800, q: 0.5, g: 0.03, drone: 0.07 }, leaves: { f: 1800, q: 0.5, g: 0.05, drone: 0.06 },
    blood: { f: 300, q: 0.9, g: 0.06, drone: 0.09 },
  };
  let last = null;
  function mood(fx, rootHz) {
    last = [fx, rootHz];
    if (!on) return;
    if (rootHz) root = rootHz;
    const B = BEDS[fx] || BEDS.motes, t = ctx.currentTime;
    if (bed) { const old = bed; old.g.gain.setTargetAtTime(0, t, 0.6); setTimeout(() => old.stop(), 3000); }
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = B.f; bp.Q.value = B.q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(bp).connect(g); out(g, 0.2);
    const oscs = [root / 2, root / 2 * 1.5, root / 2 * 1.003].map((f, i) => {
      const o = ctx.createOscillator(); o.type = i === 1 ? 'triangle' : 'sine'; o.frequency.value = f;
      const og = ctx.createGain(); og.gain.value = B.drone * (i === 1 ? 0.35 : 0.6);
      o.connect(og).connect(g); o.start(); return o;
    });
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = B.g * 0.4; lfo.connect(lg).connect(g.gain); lfo.start();
    src.start();
    g.gain.setTargetAtTime(B.g, t, 1.2);
    bed = { g, stop() { try { src.stop(); lfo.stop(); oscs.forEach((o) => o.stop()); } catch { /* already stopped */ } } };
  }
  function pluck(i = 0) {
    if (!on) return;
    const t = ctx.currentTime, f = root * 2 ** (PENTA[i % PENTA.length] / 12);
    [1, 2, 3.01].forEach((h, k) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = k ? 'sine' : 'triangle'; o.frequency.setValueAtTime(f * h * 1.012, t); o.frequency.exponentialRampToValueAtTime(f * h, t + 0.08);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22 / (k + 1), t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8 / (k + 1));
      o.connect(g); out(g, 0.6); o.start(t); o.stop(t + 2);
    });
  }
  function whoosh() {
    if (!on) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = noiseBuffer();
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(220, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 0.45);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.2); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    src.connect(bp).connect(g); out(g, 0.3); src.start(t); src.stop(t + 0.8);
  }
  function gong() {
    if (!on) return;
    const t = ctx.currentTime;
    [[root / 2, 0.5], [root / 2 * 2.76, 0.18], [root / 2 * 5.4, 0.08], [root / 2 * 1.01, 0.3]].forEach(([f, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * 0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      o.connect(g); out(g, 0.8); o.start(t); o.stop(t + 3.3);
    });
  }
  // a stamp landing: a sine that drops fast, plus a click of noise
  function thud(depth = 1) {
    if (!on) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150 * depth, t); o.frequency.exponentialRampToValueAtTime(42 * depth, t + 0.22);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(g); out(g, 0.25); o.start(t); o.stop(t + 0.55);
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.35, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    n.connect(hp).connect(ng); out(ng, 0.1); n.start(t); n.stop(t + 0.08);
  }
  // a card turning over: a short sweep of filtered noise
  function flick(delay = 0) {
    if (!on) return;
    const t = ctx.currentTime + delay, n = ctx.createBufferSource(); n.buffer = noiseBuffer();
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.5;
    bp.frequency.setValueAtTime(1200, t); bp.frequency.exponentialRampToValueAtTime(4200, t + 0.09);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.45, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    n.connect(bp).connect(g); out(g, 0.2); n.start(t); n.stop(t + 0.15);
  }
  // a low frame drum
  function drum() {
    if (!on) return;
    const t = ctx.currentTime;
    [[62, 0.9, 1.4], [93, 0.35, 0.8]].forEach(([f, a, d]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * 1.4, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); out(g, 0.6); o.start(t); o.stop(t + d + 0.05);
    });
  }
  // a clock tick (the Spring Autumn Cicada)
  function tick(hi) {
    if (!on) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = hi ? 2600 : 1900;
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    o.connect(g); out(g, 0.5); o.start(t); o.stop(t + 0.05);
  }
  let tape = null;
  function rewind(start) {
    if (!on) return;
    const t = ctx.currentTime;
    if (start && !tape) {
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(root * 2, t); o.frequency.exponentialRampToValueAtTime(root / 4, t + 1.1);
      lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.1);
      o.connect(lp).connect(g); out(g, 0.4); o.start(); tape = { o, g };
    } else if (!start && tape) { tape.g.gain.setTargetAtTime(0, t, 0.05); const o = tape.o; setTimeout(() => o.stop(), 300); tape = null; }
  }
  function set(v) {
    on = v;
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* private mode */ }
    if (v) {
      boot(); ctx.resume();
      master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.3);
      if (last) mood(...last);
    } else if (ctx) { master.gain.setTargetAtTime(0, ctx.currentTime, 0.2); if (bed) { const b = bed; bed = null; setTimeout(() => b.stop(), 800); } }
  }
  const wanted = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };

  window.RI_SOUND = { set, wanted, get on() { return on; }, mood, pluck, whoosh, gong, rewind, thud, flick, drum, tick };
})();
