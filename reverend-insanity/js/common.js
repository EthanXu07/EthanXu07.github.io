// Shared helpers for the landing page and the chapter viewer.
(function () {
  const S = window.RI_STORY, T = window.RI_TITLES;
  const TOTAL = T.length;   // 2334
  const BOOK_URL = 'https://www.webnovel.com/book/7996858406002505';
  const KEY = 'ri-motion-v1';

  const MARKS = window.RI_MARKS || {};
  const MARK_NS = Object.keys(MARKS).map(Number).sort((a, b) => a - b);
  // The latest key moment at or before chapter n inside the same arc (so it never leaks the previous arc), and the next one after n
  function markFor(n) {
    const arc = arcOf(n);
    let at = 0;
    for (const m of MARK_NS) { if (m > n) break; if (m >= arc.from) at = m; }
    const next = MARK_NS.find((m) => m > n) || 0;
    return { at, text: at ? MARKS[at] : '', next };
  }
  const volumeOf = (n) => S.volumes.find((v) => n >= v.from && n <= v.to) || S.volumes[0];
  const arcOf = (n) => S.arcs.find((a) => n >= a.from && n <= a.to) || S.arcs[0];
  const clamp = (n) => Math.max(1, Math.min(TOTAL, n | 0));
  const roman = (n) => ['', 'I', 'II', 'III', 'IV', 'V', 'VI'][n] || String(n);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // Scene for a chapter: hand-picked beats first, then a keyword in the title, then the arc's motif
  function sceneOf(n) {
    const b = S.beats[n], arc = arcOf(n), vol = volumeOf(n);
    if (b && b.scene) return { motif: b.scene, fx: b.fx || arc.fx || vol.fx };
    const title = T[n - 1];
    let motif = window.RI_MOTIFS.pick(title);
    if (motif === 'worm') motif = arc.motif || vol.motif;
    let fx = arc.fx || vol.fx;
    if (/snow|ice|frost|winter|blizzard/i.test(title)) fx = 'snow';
    else if (/rain/i.test(title)) fx = 'rain';
    else if (/blood/i.test(title)) fx = 'blood';
    else if (/star|dream|night sky/i.test(title)) fx = 'stars';
    else if (/fire|flame|burn|blazing/i.test(title)) fx = 'embers';
    else if (/lightning|thunder|tribulation/i.test(title)) fx = 'lightning';
    return { motif, fx };
  }

  // Volume palette, with each arc nudged a little lighter/darker so arcs feel distinct
  function themeFor(n) {
    const v = volumeOf(n), arc = arcOf(n);
    const idx = S.arcs.filter((a) => a.from >= v.from && a.to <= v.to).indexOf(arc);
    const shift = [0, 6, -5, 10, -8, 4, -3, 8, -6, 2][Math.max(0, idx) % 10];
    return { bg: mix(v.bg, shift), ink: v.ink, paper: v.paper, accent: v.accent };
  }
  function mix(hex, pct) {
    const h = hex.replace('#', ''), n = parseInt(h, 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = pct > 0 ? 255 : 0, p = Math.abs(pct) / 100;
    r = Math.round(r + (t - r) * p); g = Math.round(g + (t - g) * p); b = Math.round(b + (t - b) * p);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function applyTheme(th, el = document.documentElement) {
    el.style.setProperty('--bg', th.bg); el.style.setProperty('--ink', th.ink);
    el.style.setProperty('--paper', th.paper); el.style.setProperty('--accent', th.accent);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = th.bg;
  }

  // Reading progress: which chapters were opened, and the last one. Only lives in this browser.
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { seen: '', last: 0 }; } catch { return { seen: '', last: 0 }; } }
  function save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* private mode */ } }
  // seen = a bitset of 2334 bits, base64-ish in a string of hex nibbles
  function seenSet(st) {
    const set = new Uint8Array(TOTAL + 1); const s = st.seen || '';
    for (let i = 0; i < s.length; i++) { const v = parseInt(s[i], 16); for (let b = 0; b < 4; b++) if (v & (1 << b)) set[i * 4 + b + 1] = 1; }
    return set;
  }
  function markSeen(n) {
    const st = load(), set = seenSet(st); set[n] = 1;
    let out = '';
    for (let i = 0; i * 4 < TOTAL; i++) { let v = 0; for (let b = 0; b < 4; b++) if (set[i * 4 + b + 1]) v |= 1 << b; out += v.toString(16); }
    st.seen = out.replace(/0+$/, ''); st.last = n; save(st);
  }
  const progress = () => { const st = load(), set = seenSet(st); let c = 0; for (let i = 1; i <= TOTAL; i++) c += set[i]; return { set, count: c, last: st.last || 0 }; };

  const chapterUrl = (n) => `/reverend-insanity/chapter/?n=${n}`;

  // Custom cursor: a white disc with a small trailing dot (after the reference video), labels on hover, a ring for holds
  function cursor() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return { label() {}, hold() {} };
    document.documentElement.classList.add('has-cursor');
    const c = document.createElement('div'); c.className = 'ri-cursor'; c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<span></span><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47"/></svg>';
    const d = document.createElement('div'); d.className = 'ri-cursor-dot'; d.setAttribute('aria-hidden', 'true');
    document.body.append(c, d);
    const lab = c.querySelector('span'), ring = c.querySelector('circle');
    let x = -100, y = -100, cx = x, cy = y;
    addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    const loop = () => {
      cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
      c.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; d.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor], a, button, input, canvas.lp-grid');
      const label = t ? (t.dataset.cursor ?? (t.matches('canvas') ? 'open' : '')) : '';
      lab.textContent = label; c.classList.toggle('is-big', !!t && !!label);
    });
    return {
      label(s) { lab.textContent = s; c.classList.toggle('is-big', !!s); },
      hold(p) { ring.style.strokeDasharray = `${p * 296} 400`; c.classList.toggle('is-hold', p > 0); },
    };
  }

  window.RI = { S, T, TOTAL, MARKS, markFor, BOOK_URL, volumeOf, arcOf, clamp, roman, esc, sceneOf, themeFor, applyTheme, markSeen, progress, chapterUrl, cursor };
})();
