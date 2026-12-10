// The Gu Collection: /reverend-insanity/gu/
// Part one is a scrolling manhwa of Fang Yuan's collecting, in chapter order: a splash per volume, a spread per arc
// (that arc's Gu cards fly in from depth and land as you scroll), and a showcase per great Gu (a heavy 3D coin that
// turns with the scroll; drag to spin, click to strike). A yellow stream runs down the strip and a jar in the corner
// fills as the collection grows. Part two is the binder: every card, with filters, search and a timeline.
(function () {
  const { S, T, TOTAL, volumeOf, arcOf, roman, esc, applyTheme, chapterUrl } = window.RI;
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  applyTheme({ bg: '#e20a0a', ink: '#111111', paper: '#fffdf7', accent: '#ffd21f' });
  window.RI.cursor();
  const NOTES = window.RI_NOTES || {};
  const SND = window.RI_SOUND || { pluck() {}, gong() {}, thud() {}, flick() {}, on: false, set() {}, wanted: () => false };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // the path's character for the medallion
  const HAN = { strength: '力', transformation: '变', wisdom: '智', enslavement: '奴', soul: '魂', bone: '骨', time: '宙', wood: '木', theft: '盗', human: '人', metal: '金', information: '信', rule: '律',
    light: '光', water: '水', food: '食', heaven: '天', space: '宇', star: '星', earth: '土', lightning: '雷', luck: '运', fire: '炎', blood: '血', sound: '音', sword: '剑', restriction: '禁',
    poison: '毒', refinement: '炼', dark: '暗', blade: '刃', wind: '风', qi: '气', cloud: '云', snow: '雪', dream: '梦', formation: '阵', ice: '冰', storage: '藏', shadow: '影' };
  // normalise a row: some wiki rows (secluded domains) carry the path in the rank column
  const GU = (window.RI_FY || { gu: [] }).gu.map(([ch, name, rank, path], i) => {
    let r = String(rank || ''), p = String(path || '');
    const num = r.match(/^(\d)/);
    let rk = num ? +num[1] : /immortal/i.test(r) ? 6.5 : /mortal/i.test(r) ? 0 : -1;
    if (!num && !/mortal|\?/i.test(r) && r) { p = p || r; rk = -1; }
    p = p.replace(/\s*Path$/i, '').replace(/^N\/A$/, '').replace(/ Gu$/, '').trim();
    const key = (p.split(/[/ ]/)[0] || '').toLowerCase();
    const tier = rk >= 9 ? 'nine' : rk >= 6 ? 'immortal' : rk >= 0 ? 'mortal' : 'unknown';
    return { i, ch, name, rk, rankLabel: rk >= 1 && rk === Math.floor(rk) ? `Rank ${rk}` : rk === 0 ? 'Mortal' : rk === 6.5 ? 'Immortal' : 'Unranked', path: p || 'Unrecorded', key, han: HAN[key] || '蛊', tier };
  }).sort((a, b) => a.ch - b.ch || a.i - b.i);
  const paths = Object.entries(GU.reduce((m, g) => { if (g.path !== 'Unrecorded') m[g.path] = (m[g.path] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const kinds = new Set(GU.map((g) => g.name.toLowerCase())).size;
  $('stats').innerHTML = `<b>${GU.length}</b> Gu obtained · <b>${kinds}</b> kinds · <b>${GU.filter((g) => g.tier === 'immortal' || g.tier === 'nine').length}</b> Immortal · <b>${paths.length}</b> paths`;

  // ---------------------------------------------------------------- one card (shared by the journey and the binder)
  const trim = (s, n) => s.length > n ? s.slice(0, s.lastIndexOf(' ', n - 2)) + '…' : s;
  const card = (g, k, tag = 'li', extra = '') => {
    const note = NOTES[g.ch];
    return `<${tag} class="gc-card t-${g.tier}${extra}" style="--k:${k % 12}" ${tag === 'li' ? `id="gu-${g.i}"` : ''}>
      <button type="button" class="gc-flip" aria-label="${esc(g.name)}: turn the card over" aria-pressed="false" data-cursor="flip">
        <span class="gc-face">
          <span class="gc-rank">${esc(g.rankLabel)}</span>
          <span class="gc-med" aria-hidden="true"><b>${g.han}</b></span>
          <span class="gc-name">${esc(g.name)}</span>
          <span class="gc-path">${esc(g.path)}${g.path === 'Unrecorded' ? '' : ' path'}</span>
          <span class="gc-ch">ch. ${g.ch}</span>
          <span class="gc-sheen" aria-hidden="true"></span>
        </span>
        <span class="gc-back">
          <span class="gc-k">Obtained in chapter ${g.ch}</span>
          <span class="gc-bt">${esc(T[g.ch - 1])}</span>
          <span class="gc-note">${note ? esc(trim(note, 230)) : `Volume ${volumeOf(g.ch).n} · ${esc(volumeOf(g.ch).short)}`}</span>
        </span>
      </button>
      <a class="gc-go" href="${chapterUrl(g.ch)}" data-cursor="enter">Read ch. ${g.ch} →</a>
    </${tag}>`;
  };

  // ---------------------------------------------------------------- part one: the journey
  // which Gu get a showcase: everything rank 8 or 9, and the first Immortal Gu he ever holds
  const firstImm = GU.find((g) => g.rk >= 6);
  const isShow = (g) => g.rk >= 8 || g === firstImm;
  let ticks = '';
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, r0 = i % 6 ? 88 : 82; ticks += `M${(100 + Math.cos(a) * r0).toFixed(1)},${(100 + Math.sin(a) * r0).toFixed(1)}L${(100 + Math.cos(a) * 93).toFixed(1)},${(100 + Math.sin(a) * 93).toFixed(1)}`; }
  const coinFace = (inner) => `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" class="cf-disc"/><path d="${ticks}" class="cf-ticks"/><circle cx="100" cy="100" r="76" class="cf-ring"/><circle cx="100" cy="100" r="70" class="cf-ring thin"/></svg>${inner}`;
  const coin = (g) => `<div class="coin t-${g.tier}" data-coin aria-hidden="true">
      ${Array.from({ length: 12 }, (_, k) => `<i class="coin-edge" style="--z:${(k - 5.5) * 2.2}px"></i>`).join('')}
      <div class="coin-face front">${coinFace(`<b class="cf-han">${g.han}</b>`)}</div>
      <div class="coin-face back">${coinFace(`<b class="cf-rank">${g.rk >= 1 ? Math.floor(g.rk) : '仙'}</b><small class="cf-lbl">${g.rk >= 1 ? 'rank' : ''}</small>`)}</div>
    </div>`;

  const panels = [];   // {html, upto}
  let collected = 0, side = 0;
  S.volumes.forEach((v) => {
    const inVol = GU.filter((g) => g.ch >= v.from && g.ch <= v.to);
    if (!inVol.length) return;
    panels.push({ upto: collected, html: `<section class="gj-p gj-vol" data-ax=".5" data-upto="${collected}" data-ch="${v.from}">
      <div class="pn-in"><div class="pn-tilt">
        <div class="gj-vol-art" aria-hidden="true">${window.RI_MOTIFS.svg(v.motif, v.n * 31, reduced ? '' : 'ri-scrub')}</div>
        <p class="vol-k">Volume</p><p class="vol-n x3d">${roman(v.n)}</p><p class="vol-t">${esc(v.title)}</p>
        <p class="gj-vol-c"><b>${inVol.length}</b> Gu in chapters ${v.from}–${v.to}${inVol.some((g) => g.rk >= 6) ? ` · <b>${inVol.filter((g) => g.rk >= 6).length}</b> Immortal` : ''}</p>
      </div></div></section>` });
    S.arcs.filter((a) => a.from >= v.from && a.to <= v.to).forEach((a) => {
      const all = inVol.filter((g) => g.ch >= a.from && g.ch <= a.to);
      if (!all.length) return;
      const shows = all.filter(isShow), rest = all.filter((g) => !isShow(g));
      if (rest.length) {
        const deal = rest.slice(0, 14), more = rest.length - deal.length, R = rng(a.from * 97 + 5);
        const upto = collected + rest.length;
        panels.push({ html: `<section class="gj-p gj-arc" data-ax="${side++ % 2 ? '.08' : '.92'}" data-upto="${upto}" data-ch="${a.to}" data-hit="deal">
          <div class="pn-in"><div class="pn-tilt">
            <p class="arc-k">${esc(a.name)} · chapters ${a.from}–${a.to}</p>
            <h2 class="gj-arc-h">${rest.length === 1 ? 'One Gu' : `${rest.length} Gu`}</h2>
            <div class="gj-deal">${deal.map((g, k) => `<div class="gj-slot" style="--i:${k};--n:${deal.length};--ox:${((R() - 0.5) * 140).toFixed(0)}vw;--oy:${(40 + R() * 60).toFixed(0)}vh;--oz:${(-300 - R() * 700).toFixed(0)}px;--or:${((R() - 0.5) * 120).toFixed(0)}deg">${card(g, k, 'div', ' in')}</div>`).join('')}
              ${more > 0 ? `<a class="gj-more" href="#binder" data-arc="${a.from}">+${more} more in the binder</a>` : ''}</div>
          </div></div></section>` });
        collected = upto;
      }
      shows.forEach((g) => {
        collected++;
        const note = NOTES[g.ch];
        panels.push({ html: `<section class="gj-p gj-show t-${g.tier}" data-ax="${side++ % 2 ? '.1' : '.9'}" data-upto="${collected}" data-ch="${g.ch}" data-hit="show">
          <div class="pn-in"><div class="pn-tilt">
            <p class="nb-k shout-k">${g === firstImm ? 'His first Immortal Gu' : g.rk >= 9 ? 'Rank nine' : `Rank ${Math.floor(g.rk)} Immortal Gu`} · chapter ${g.ch}</p>
            <div class="coin-stage">${coin(g)}<button type="button" class="coin-hit" data-coinhit aria-label="Strike the ${esc(g.name)} coin (drag to spin it)" data-cursor="drag"></button></div>
            <h2 class="gj-show-h x3d">${esc(g.name)}</h2>
            <p class="gj-show-p">${esc(g.path)}${g.path === 'Unrecorded' ? '' : ' path'} · ${esc(g.rankLabel)}</p>
            <div class="nb gj-show-nb"><p class="nb-k"><a href="${chapterUrl(g.ch)}">Chapter ${g.ch}</a> · ${esc(T[g.ch - 1])}</p>${note ? `<p class="nb-t">${esc(trim(note, 300))}</p>` : ''}</div>
          </div></div></section>` });
      });
    });
  });
  panels.push({ html: `<section class="gj-p gj-end" data-ax=".5" data-upto="${GU.length}" data-ch="${TOTAL}">
    <div class="pn-in"><div class="pn-tilt">
      <p class="nb-k shout-k">The collection</p>
      <p class="gj-end-n x3d">${GU.length}</p>
      <p class="gj-end-t">Gu, from a Moonlight Gu picked in a clan storehouse to the Venerable’s own.</p>
      <a class="ri-pill" href="#binder" data-cursor="open">Open the binder ↓</a>
    </div></div></section>` });

  const journey = $('journey');
  journey.innerHTML = `<svg class="ep-pour gj-pour" aria-hidden="true"><path class="pour-ink" pathLength="1"/><path class="pour-fill" pathLength="1"/><path class="pour-shine" pathLength="1"/><circle class="pour-drop" r="9"/></svg>` + panels.map((p) => p.html).join('');
  window.RI_MOTIFS.animate(journey);
  const gjs = [...journey.querySelectorAll('.gj-p')];

  // the stream weaves past every panel
  let pour = null;
  function layoutPour() {
    const svg = journey.querySelector('.gj-pour'), W = journey.clientWidth, H = journey.offsetHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
    const pts = gjs.map((p) => [W * +p.dataset.ax, p.offsetTop + p.offsetHeight * 0.5]);
    let d = `M${(W / 2).toFixed(1)},0 L${(W / 2).toFixed(1)},${(pts[0][1] * 0.5).toFixed(1)}`;
    let prev = [W / 2, pts[0][1] * 0.5];
    for (const [x, y] of pts) { const dy = (y - prev[1]) * 0.55; d += ` C${prev[0].toFixed(1)},${(prev[1] + dy).toFixed(1)} ${x.toFixed(1)},${(y - dy).toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`; prev = [x, y]; }
    svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
    const path = svg.querySelector('.pour-fill');
    pour = { path, len: path.getTotalLength(), y1: prev[1], drop: svg.querySelector('.pour-drop') };
  }

  // ---------------------------------------------------------------- the jar: fills as the collection grows
  const jar = $('jar'), jarFill = $('jar-fill'), jarN = $('jar-n'), jarC = $('jar-c');
  let shownN = -1;
  function setJar(nGu, ch) {
    if (nGu !== shownN) {
      if (nGu > shownN && shownN >= 0 && !reduced) { jar.classList.remove('bump'); void jar.offsetWidth; jar.classList.add('bump'); }
      shownN = nGu; jarN.textContent = nGu;
      jarFill.style.transform = `translateY(${((1 - nGu / GU.length) * 112).toFixed(1)}px)`;   // user units: full at the neck, empty at the base
    }
    jarC.textContent = ch ? `ch. ${ch}` : '';
  }

  // ---------------------------------------------------------------- the frame loop
  let raf = 0, px = innerWidth / 2, py = innerHeight / 2, lastMove = 0, lastY = scrollY, vel = 0;
  addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; lastMove = performance.now(); kick(); }, { passive: true });
  function frame() {
    raf = 0;
    const vh = innerHeight, vw = innerWidth;
    const dy = scrollY - lastY; lastY = scrollY; vel += (Math.max(-60, Math.min(60, dy)) - vel) * 0.18;
    journey.style.setProperty('--vel', reduced ? 0 : vel.toFixed(2));
    let upto = 0, ch = 0, moving = Math.abs(vel) > 0.05 || performance.now() - lastMove < 1500;
    for (const p of gjs) {
      const r = p.getBoundingClientRect();
      if (r.top < vh * 0.55) { upto = +p.dataset.upto; ch = +p.dataset.ch; }
      if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) continue;
      const st = p.style;
      const e = reduced ? 1 : clamp01((vh - r.top) / (vh * 0.62));
      const x = reduced ? 0 : clamp01((vh * 0.18 - r.bottom) / (vh * 0.5));
      const d = reduced ? 1 : clamp01((vh * 1.02 - r.top) / (vh * 0.85));
      const t = reduced ? 1 : clamp01((vh * 0.92 - r.top) / (Math.min(r.height, vh) * 0.62));
      const v = clamp01((vh - r.top) / (vh + r.height));
      st.setProperty('--e', e.toFixed(3)); st.setProperty('--x', x.toFixed(3)); st.setProperty('--d', d.toFixed(3)); st.setProperty('--t', t.toFixed(3)); st.setProperty('--v', v.toFixed(3));
      const tl = p._tl || (p._tl = { rx: 0, ry: 0, spin: 0, sv: 0 });
      let tx = 0, ty = 0;
      if (fine && !reduced) { tx = Math.max(-1, Math.min(1, (px - vw / 2) / (vw / 2))); ty = Math.max(-1, Math.min(1, (py - (r.top + r.height / 2)) / vh)); }
      tl.ry += (tx * 8 - tl.ry) * 0.08; tl.rx += (-ty * 5 - tl.rx) * 0.08;
      if (!tl.drag) { tl.spin += tl.sv; tl.sv *= 0.94; if (Math.abs(tl.sv) > 0.05) moving = true; }
      st.setProperty('--ry', tl.ry.toFixed(2) + 'deg'); st.setProperty('--rx', tl.rx.toFixed(2) + 'deg');
      st.setProperty('--px', (tl.ry / 8).toFixed(3));
      // the coin turns with the scroll, plus any spin you give it
      st.setProperty('--spin', (reduced ? 0 : (v - 0.5) * 420 + tl.spin).toFixed(1) + 'deg');   // face-on when centred
      if (p.dataset.hit && !p._hit && t > 0.55) { p._hit = true; hit(p); }
    }
    setJar(upto, ch);
    if (pour) {
      const jr = journey.getBoundingClientRect();
      const f = reduced ? 1 : clamp01((vh * 0.6 - jr.top) / Math.max(1, pour.y1));
      journey.style.setProperty('--pour', f.toFixed(4));
      const pt = pour.path.getPointAtLength(f * pour.len);
      pour.drop.setAttribute('cx', pt.x.toFixed(1)); pour.drop.setAttribute('cy', pt.y.toFixed(1));
      jar.classList.toggle('on', jr.top < vh * 0.5 && jr.bottom > vh * 0.3);
    }
    if (moving) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { layoutPour(); kick(); });
  function hit(p) {
    if (p.dataset.hit === 'deal') p.querySelectorAll('.gj-slot').forEach((_, i) => SND.flick && SND.flick(i * 0.06));
    else { SND.gong && SND.gong(); }
  }

  // drag a coin to spin it; a click strikes it (a ring of ink, a hard spin, a gong)
  let drag = null;
  journey.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('[data-coinhit]'); if (!h || e.button !== 0) return;
    const p = h.closest('.gj-p'); p._tl = p._tl || { rx: 0, ry: 0, spin: 0, sv: 0 };
    drag = { p, x0: e.clientX, x: e.clientX, moved: false, id: e.pointerId }; p._tl.drag = true; h.setPointerCapture(e.pointerId);
  });
  journey.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; drag.x = e.clientX; if (Math.abs(e.clientX - drag.x0) > 4) drag.moved = true;
    drag.p._tl.spin += dx * 0.8; drag.p._tl.sv = dx * 0.8; kick();
  });
  const endDrag = (e) => {
    if (!drag) return;
    const { p, moved } = drag; p._tl.drag = false; drag = null;
    if (!moved) {
      p._tl.sv = 42; SND.thud && SND.thud(0.8);
      if (!reduced) {
        const ring = document.createElement('div'); ring.className = 'cv-shock'; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px';
        document.body.append(ring); setTimeout(() => ring.remove(), 1100);
      }
    }
    kick();
  };
  journey.addEventListener('pointerup', endDrag); journey.addEventListener('pointercancel', endDrag);

  // ---------------------------------------------------------------- part two: the binder
  $('vols').innerHTML = S.volumes.map((v) => `<span style="flex:${v.to - v.from + 1}" title="Volume ${v.n}: ${esc(v.title)}">${v.n}</span>`).join('');
  $('axis').innerHTML = GU.map((g) => `<button type="button" class="gc-tick t-${g.tier}" style="left:${((g.ch - 1) / (TOTAL - 1)) * 100}%" data-i="${g.i}" title="${esc(g.name)} · chapter ${g.ch}" aria-label="${esc(g.name)}, chapter ${g.ch}"></button>`).join('');
  let tier = 'all', path = 'all', sort = 'chapter', q = '', arcFrom = 0;
  const chip = (group, val, label, cur) => `<button type="button" class="gc-chip" data-${group}="${val}" aria-pressed="${val === cur}">${label}</button>`;
  const paintChips = () => {
    $('tiers').innerHTML = [['all', 'All'], ['mortal', 'Mortal'], ['immortal', 'Immortal'], ['nine', 'Rank 9']].map(([v, l]) => chip('tier', v, l, tier)).join('');
    $('sorts').innerHTML = [['chapter', 'Chapter'], ['rank', 'Rank'], ['name', 'Name']].map(([v, l]) => chip('sort', v, l, sort)).join('');
    $('paths').innerHTML = chip('path', 'all', 'Every path', path) + paths.map(([p, k]) => chip('path', p, `<b>${HAN[p.split(/[/ ]/)[0].toLowerCase()] || '蛊'}</b>${esc(p)} <i>${k}</i>`, path)).join('');
  };
  document.querySelector('.gc-tools').addEventListener('click', (e) => {
    const b = e.target.closest('.gc-chip'); if (!b) return;
    if (b.dataset.tier) tier = b.dataset.tier; if (b.dataset.path) path = b.dataset.path; if (b.dataset.sort) sort = b.dataset.sort;
    arcFrom = 0; paintChips(); draw();
  });
  $('q').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); arcFrom = 0; draw(); });
  const RANKSORT = (g) => (g.rk < 0 ? -2 : g.rk);
  let shown = [];
  function draw() {
    const arc = arcFrom ? S.arcs.find((a) => a.from === arcFrom) : null;
    shown = GU.filter((g) => (tier === 'all' || g.tier === tier) && (path === 'all' || g.path === path) && (!q || g.name.toLowerCase().includes(q) || g.path.toLowerCase().includes(q)) && (!arc || (g.ch >= arc.from && g.ch <= arc.to)));
    if (sort === 'rank') shown.sort((a, b) => RANKSORT(b) - RANKSORT(a) || a.ch - b.ch);
    else if (sort === 'name') shown.sort((a, b) => a.name.localeCompare(b.name));
    else shown.sort((a, b) => a.ch - b.ch || a.i - b.i);
    $('grid').innerHTML = shown.length ? shown.map((g, k) => card(g, k)).join('') : '<li class="gc-none">No Gu matches.</li>';
    $('count').textContent = `${shown.length} of ${GU.length}${arc ? ` · ${arc.name}` : ''}`;
    const on = new Set(shown.map((g) => g.i));
    document.querySelectorAll('.gc-tick').forEach((t) => t.classList.toggle('off', !on.has(+t.dataset.i)));
    observe();
  }
  let io = null;
  function observe() {
    if (io) io.disconnect();
    if (reduced || !('IntersectionObserver' in window)) { document.querySelectorAll('#grid .gc-card').forEach((c) => c.classList.add('in')); return; }
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('#grid .gc-card').forEach((c) => io.observe(c));
  }
  // flipping works for every card on the page; "+N more" opens the binder on that arc
  document.addEventListener('click', (e) => {
    if (e.target.closest('.gc-go')) return;
    const more = e.target.closest('[data-arc]');
    if (more) { e.preventDefault(); tier = 'all'; path = 'all'; q = ''; $('q').value = ''; arcFrom = +more.dataset.arc; paintChips(); draw(); $('binder').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); return; }
    const f = e.target.closest('.gc-flip'); if (!f) return;
    const on = f.getAttribute('aria-pressed') !== 'true';
    f.setAttribute('aria-pressed', on); f.closest('.gc-card').classList.toggle('is-flipped', on);
    SND.flick && SND.flick();
  });
  if (!reduced && fine) {
    document.addEventListener('pointermove', (e) => {
      const c = e.target.closest && e.target.closest('.gc-card'); if (!c) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', ((x - 0.5) * 22).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((0.5 - y) * 18).toFixed(1) + 'deg');
      c.style.setProperty('--sx', (x * 100).toFixed(0) + '%'); c.style.setProperty('--sy', (y * 100).toFixed(0) + '%');
    }, { passive: true });
    document.addEventListener('pointerout', (e) => { const c = e.target.closest && e.target.closest('.gc-card'); if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg'); } });
  }
  $('axis').addEventListener('click', (e) => {
    const t = e.target.closest('.gc-tick'); if (!t) return;
    const i = +t.dataset.i;
    if (!shown.some((g) => g.i === i)) { tier = 'all'; path = 'all'; q = ''; arcFrom = 0; $('q').value = ''; paintChips(); draw(); }
    const c = $('gu-' + i); c.classList.add('in');
    c.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    c.classList.remove('ping'); void c.offsetWidth; c.classList.add('ping');
  });
  jar.addEventListener('click', () => $('binder').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));

  // sound toggle
  const sBtn = $('sound');
  if (sBtn && window.RI_SOUND) {
    const paint = () => { sBtn.setAttribute('aria-pressed', SND.on); sBtn.textContent = SND.on ? 'Sound on' : 'Sound off'; };
    sBtn.addEventListener('click', () => { SND.set(!SND.on); paint(); });
    if (SND.wanted()) { sBtn.textContent = 'Sound · tap'; const first = () => { if (!SND.on) { SND.set(true); paint(); } removeEventListener('pointerdown', first, true); }; addEventListener('pointerdown', first, true); }
  }

  paintChips(); draw();
  layoutPour();
  document.fonts && document.fonts.ready.then(() => { layoutPour(); kick(); });
  kick();
})();
