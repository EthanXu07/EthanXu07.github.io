// Landing page: a scroll-scrubbed opening, one pinned panel per volume, and the atlas of all chapters.
(function () {
  const { S, T, TOTAL, MARKS, volumeOf, arcOf, roman, esc, themeFor, applyTheme, progress, chapterUrl } = window.RI;
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.RI.cursor();
  const prog = progress();
  const DARK = { bg: '#0c0b0a', ink: '#0c0b0a', paper: '#f3e9d2', accent: '#ffd34a' };
  // the reference video's palette, shared with the chapter strip: every volume is the same flat red
  const RED = { bg: '#e20a0a', ink: '#111111', paper: '#fffdf7', accent: '#ffd21f' };
  applyTheme(DARK);

  // ---------------------------------------------------------------- loader: 500 counts down to the present
  (function loader() {
    const el = $('loader'), num = $('loader-num');
    if (reduced) { el.remove(); return; }
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 1300);
      num.textContent = Math.round(500 * (1 - (1 - (1 - p) ** 3)));
      if (p < 1) requestAnimationFrame(tick); else { el.classList.add('done'); setTimeout(() => el.remove(), 1000); }
    };
    requestAnimationFrame(tick);
  })();

  // continue reading
  if (prog.last > 1) {
    const c = $('cta-continue'); c.hidden = false; c.href = chapterUrl(prog.last); c.textContent = `Continue · ch. ${prog.last}`;
    $('experience').href = chapterUrl(prog.last);
  }

  // ---------------------------------------------------------------- volume panels
  const volHost = $('volumes');
  volHost.innerHTML = S.volumes.map((v) => {
    const arcs = S.arcs.filter((a) => a.from >= v.from && a.to <= v.to);
    const shielded = v.n > 1 && prog.last < v.from;
    return `<section class="lp-vol" id="vol-${v.n}" data-vol="${v.n}" aria-labelledby="vol-${v.n}-h">
      <div class="lp-vol-pin">
        <div class="lp-vol-num x3d" aria-hidden="true">${roman(v.n)}</div>
        <div class="lp-vol-text">
          <div class="lp-vol-k reveal"><span class="cv-tag solid">Volume ${roman(v.n)}</span><span class="cv-tag">Chapters ${v.from}–${v.to}</span><span class="cv-tag">${arcs.length} arcs</span></div>
          <h2 class="reveal" id="vol-${v.n}-h">${esc(v.title)}</h2>
          <p class="line reveal">“${esc(v.line)}”</p>
          <p class="blurb reveal${shielded ? ' shield' : ''}" ${shielded ? 'data-cursor="reveal" title="Spoilers: click to reveal"' : ''}>${esc(v.blurb)}</p>
          ${shielded ? '<button class="ri-pill ghost shield-btn reveal" type="button" data-cursor="reveal">Spoilers · reveal</button>' : ''}
          <div class="lp-arcs reveal">${arcs.map((a) => `<a href="${chapterUrl(a.from)}" title="Chapters ${a.from}–${a.to}: ${esc(a.blurb)}">${esc(a.name)}</a>`).join('')}</div>
          <div class="cv-links reveal"><a class="ri-pill" href="${chapterUrl(v.from)}" data-cursor="enter">Enter volume ${roman(v.n)} →</a></div>
        </div>
        <div class="lp-vol-art"><div class="lp-vol-plate" aria-hidden="true"></div>${window.RI_MOTIFS.svg(v.motif, v.n * 31)}</div>
      </div>
    </section>`;
  }).join('');
  volHost.addEventListener('click', (e) => {
    const sec = e.target.closest('.lp-vol');
    if (sec && e.target.closest('.shield, .shield-btn')) {
      sec.querySelector('.blurb').classList.remove('shield');
      sec.querySelector('.shield-btn')?.remove();
    }
  });
  window.RI_MOTIFS.animate(volHost);

  // side dots
  const sections = [['intro', 'Opening'], ...S.volumes.map((v) => [`vol-${v.n}`, `Vol. ${roman(v.n)}`]), ['world', 'The world'], ['climb', 'The climb'], ['cast', 'Cast'], ['atlas', 'Every chapter']];
  $('dots').innerHTML = sections.map(([id, label]) => `<a href="#${id}" data-for="${id}" aria-label="${label}"><span>${label}</span></a>`).join('');

  // ---------------------------------------------------------------- the hero, drawn on a canvas and scrubbed by scroll
  const hero = $('intro'), cv = $('hero-canvas'), g = cv.getContext('2d');
  const cic = $('hero-cicada'); cic.innerHTML = window.RI_MOTIFS.svg('cicada', 1);
  const lines = [...document.querySelectorAll('.lp-hero-line')];
  const years = $('years'), titleWrap = $('title-wrap'), hint = $('scroll-hint');
  let W = 0, H = 0;
  const torches = Array.from({ length: 150 }, (_, i) => ({ a: (i / 150) * Math.PI * 2 + Math.random() * 0.03, r: 0.9 + Math.random() * 0.5, ph: Math.random() * 6, s: 1 + Math.random() * 2 }));
  const drops = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), v: 0.6 + Math.random() * 0.8, l: 8 + Math.random() * 16 }));
  const stars = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random() * 0.7, r: Math.random() * 1.4 + 0.3, ph: Math.random() * 6 }));
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', size); size();
  const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
  const ease = (t) => 1 - (1 - t) ** 3;

  function peak(cx, base, w, h) {
    g.beginPath(); g.moveTo(cx - w, base); g.lineTo(cx - w * 0.55, base - h * 0.42); g.lineTo(cx - w * 0.32, base - h * 0.36);
    g.lineTo(cx - 10, base - h); g.lineTo(cx + 12, base - h * 0.98); g.lineTo(cx + w * 0.3, base - h * 0.5); g.lineTo(cx + w * 0.5, base - h * 0.56); g.lineTo(cx + w, base); g.closePath();
  }
  function drawHero(p, t) {
    g.clearRect(0, 0, W, H);
    const red = ease(seg(p, 0.74, 0.86));
    g.fillStyle = '#0c0b0a'; g.fillRect(0, 0, W, H);
    // stars
    for (const s of stars) { g.globalAlpha = (0.3 + 0.5 * Math.abs(Math.sin(t * 0.001 + s.ph))) * (1 - seg(p, 0.44, 0.5)); g.fillStyle = '#f3e9d2'; g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    // the mountain and the man on it
    const mtn = 1 - seg(p, 0.44, 0.5);
    if (mtn > 0) {
      const cx = W / 2, base = H + 10, mw = Math.max(W * 0.55, 420), mh = H * 0.5;
      g.save(); g.globalAlpha = mtn;
      peak(cx, base, mw, mh); g.fillStyle = '#0c0b0a'; g.fill(); g.clip();
      g.strokeStyle = '#f3e9d2'; g.lineWidth = 1;
      for (let x = cx - mw - H; x < cx + mw + H; x += 7) { g.globalAlpha = mtn * (0.16 + 0.24 * Math.max(0, (x - cx) / mw)); g.beginPath(); g.moveTo(x, base - mh); g.lineTo(x - H * 0.7, base); g.stroke(); }
      g.restore(); g.save(); g.globalAlpha = mtn;
      peak(cx, base, mw, mh); g.strokeStyle = '#f3e9d2'; g.lineWidth = 2; g.stroke();
      const fx = cx, fy = base - mh - 2;
      g.fillStyle = '#0c0b0a'; g.strokeStyle = '#f3e9d2'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(fx - 9, fy); g.lineTo(fx - 5, fy - 26); g.lineTo(fx + 5, fy - 26); g.lineTo(fx + 11, fy); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.arc(fx, fy - 31, 5, 0, 7); g.fill(); g.stroke();
      // robe flutter
      g.beginPath(); g.moveTo(fx + 8, fy - 10); g.quadraticCurveTo(fx + 22, fy - 14 + Math.sin(t * 0.006) * 4, fx + 30, fy - 8); g.stroke();
      // the ring of torches closing in
      const close = ease(seg(p, 0.06, 0.32));
      for (const q of torches) {
        const R = (1.25 - close * 0.95) * q.r * Math.max(W, H) * 0.62 + 40;
        const x = fx + Math.cos(q.a) * R, y = fy + Math.sin(q.a) * R * 0.42;
        const fl = 0.6 + 0.4 * Math.sin(t * 0.012 + q.ph);
        g.globalAlpha = mtn * fl * seg(p, 0.04, 0.1); g.fillStyle = '#ff8a2a';
        const sc = 0.45 + 0.55 * close;
        g.beginPath(); g.arc(x, y, q.s * 1.3 * sc, 0, 7); g.fill();
        g.globalAlpha *= 0.22; g.beginPath(); g.arc(x, y, q.s * 4.5 * sc, 0, 7); g.fill();
      }
      g.restore();
    }
    // the cicada's light
    const glowP = seg(p, 0.32, 0.47);
    if (glowP > 0 && p < 0.52) {
      const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * (0.2 + glowP * 0.9));
      gr.addColorStop(0, `rgba(255,211,74,${0.55 * glowP})`); gr.addColorStop(1, 'rgba(255,211,74,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    // white flash
    const flash = seg(p, 0.45, 0.48) * (1 - seg(p, 0.5, 0.56));
    if (flash > 0) { g.fillStyle = `rgba(255,250,235,${flash})`; g.fillRect(0, 0, W, H); }
    // time tunnel: rings rushing outward while the years rewind
    const tun = seg(p, 0.5, 0.76);
    if (tun > 0 && tun < 1) {
      g.strokeStyle = '#f3e9d2';
      for (let i = 0; i < 16; i++) {
        const k = ((i / 16) + t * 0.0004 + tun * 2) % 1;
        g.globalAlpha = (1 - k) * 0.5 * Math.sin(tun * Math.PI);
        g.lineWidth = 1 + k * 3; g.setLineDash([2 + k * 20, 6 + k * 14]);
        g.beginPath(); g.arc(W / 2, H / 2, k * Math.max(W, H) * 0.8, -t * 0.0006 * (i % 2 ? 1 : -1), Math.PI * 2 - t * 0.0006); g.stroke();
      }
      g.setLineDash([]); g.globalAlpha = 1;
    }
    // Qing Mao Mountain's red rain, five hundred years earlier
    if (red > 0) {
      g.fillStyle = RED.bg;
      g.beginPath(); g.arc(W / 2, H / 2, red * Math.hypot(W, H) * 0.6, 0, 7); g.fill();
      g.strokeStyle = '#fff3dc'; g.lineWidth = 1.2;
      for (const d of drops) {
        d.y += d.v * 0.012; if (d.y > 1.05) { d.y = -0.05; d.x = Math.random(); }
        g.globalAlpha = 0.45 * red; g.beginPath(); g.moveTo(d.x * W, d.y * H); g.lineTo(d.x * W - 2, d.y * H + d.l); g.stroke();
      }
      g.globalAlpha = 1;
    }
  }
  function heroFrame(p, t) {
    drawHero(p, t);
    for (const el of lines) {
      const a = +el.dataset.in, b = +el.dataset.out, k = seg(p, a, a + 0.025) * (1 - seg(p, b - 0.025, b));
      el.style.opacity = k; el.style.transform = `translate(-50%, calc(-50% + ${(1 - k) * 16}px))`; el.style.filter = `blur(${(1 - k) * 6}px)`;
    }
    const cp = seg(p, 0.3, 0.42) * (1 - seg(p, 0.5, 0.58));
    cic.style.opacity = cp; cic.style.transform = `translate(-50%, -50%) scale(${0.7 + seg(p, 0.3, 0.5) * 0.5 + seg(p, 0.5, 0.58) * 1.6}) rotate(${seg(p, 0.42, 0.58) * -40}deg)`;
    cic.querySelector('svg').classList.toggle('is-act', p > 0.44 && p < 0.56);
    if (cp > 0.02) cic.querySelector('svg').classList.add('ri-draw');
    const yp = seg(p, 0.52, 0.74), yv = yp * (1 - seg(p, 0.74, 0.79));
    years.style.opacity = yv; years.firstChild.nodeValue = Math.round(ease(yp) * 500);
    years.style.transform = `translate(-50%, -50%) scale(${0.9 + yp * 0.2})`;
    const tp = ease(seg(p, 0.8, 0.92));
    titleWrap.style.opacity = tp; titleWrap.style.transform = `scale(${1.12 - tp * 0.12})`;
    titleWrap.style.pointerEvents = tp > 0.6 ? 'auto' : 'none';
    hint.style.opacity = 1 - seg(p, 0.02, 0.06) + seg(p, 0.93, 0.97);
    hint.style.color = p > 0.8 ? '#160404' : '#f3e9d2';
    document.querySelector('.ri-bar').style.color = p > 0.8 ? '#160404' : '#f3e9d2';
  }

  // ---------------------------------------------------------------- volume scrubbing
  const vols = [...document.querySelectorAll('.lp-vol')];
  function scrubVolume(sec, p) {
    const v = +sec.dataset.vol, svg = sec.querySelector('.ri-motif'), art = sec.querySelector('.lp-vol-art');
    if (!svg) return;
    const k = Math.max(0, Math.min(1, p));
    art.style.setProperty('--k', k.toFixed(3)); art.style.setProperty('--lift', '0px');
    if (v === 1) {   // the cup fills as you scroll (after the pour in the reference video)
      const f = svg.querySelector('.ri-fill'); f.style.animation = 'none'; f.style.transform = `translateY(${54 - k * 52}px)`;
    } else if (v === 2) {
      const r = svg.querySelector('.ri-bob'); r.style.translate = `${(k - 0.5) * 180}px 0`;
    } else if (v === 3) {
      const rays = svg.querySelector('.ri-spin-slow'); rays.style.animation = 'none'; rays.style.transform = `rotate(${k * 120}deg)`;
      art.style.setProperty('--lift', ((1 - k) * 90).toFixed(1) + 'px');
    } else if (v === 4) {
      svg.querySelectorAll('.ri-cline').forEach((l, i, all) => { l.style.animation = 'none'; l.style.strokeDashoffset = 400 * (1 - Math.max(0, Math.min(1, k * all.length * 1.2 - i))); });
    } else if (v === 5) {
      svg.querySelectorAll('[class^="ri-flow"]').forEach((w, i) => { w.style.animation = 'none'; w.style.transform = `translateX(${-((k * 400 * (i + 1)) % 100)}px)`; });
    } else if (v === 6) {
      svg.querySelectorAll('.ri-tier').forEach((tr, i) => { tr.style.animation = 'none'; const on = Math.max(0, Math.min(1, k * 11 - i)); tr.style.opacity = on; tr.style.transform = `translateY(${(1 - on) * 30}px)`; });
    }
  }

  // the volume art turns toward the pointer (eased), like the chapter strip's panels
  let ptx = 0, pty = 0, tiltX = 0, tiltY = 0;
  if (!reduced && matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { ptx = e.clientX / innerWidth * 2 - 1; pty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  // ---------------------------------------------------------------- the scroll loop
  let lastTheme = '';
  const dots = [...document.querySelectorAll('#dots a')];
  function loop(t) {
    const vh = innerHeight;
    const hr = hero.getBoundingClientRect();
    const hp = Math.max(0, Math.min(1, -hr.top / (hr.height - vh)));
    if (hr.bottom > 0) heroFrame(reduced ? Math.max(hp, 0.9) : hp, t);
    let theme = hp < 0.8 ? 'dark' : 'v1', active = 'intro';
    for (const sec of vols) {
      const r = sec.getBoundingClientRect();
      if (r.top < vh * 0.55 && r.bottom > vh * 0.45) { theme = 'v' + sec.dataset.vol; active = sec.id; }
      if (r.top < vh * 0.6 && r.bottom > vh * 0.3 && !sec.classList.contains('in')) { sec.classList.add('in'); sec.querySelector('.ri-motif')?.classList.add('ri-draw'); }
      if (r.bottom > 0 && r.top < vh) scrubVolume(sec, -r.top / (r.height - vh));
    }
    for (const id of ['world', 'climb', 'cast', 'atlas']) if ($(id).getBoundingClientRect().top < vh * 0.55) { theme = 'atlas'; active = id; }
    if (theme !== lastTheme) {
      lastTheme = theme;
      if (theme === 'dark') applyTheme(DARK);
      else if (theme === 'atlas') applyTheme({ bg: '#fffdf7', ink: '#111111', paper: '#ffffff', accent: '#e20a0a' });
      else applyTheme(RED);
      if (theme !== 'dark') document.querySelector('.ri-bar').style.color = '';
      drawGrid();
    }
    tiltX += (ptx - tiltX) * 0.07; tiltY += (pty - tiltY) * 0.07;
    document.documentElement.style.setProperty('--tx', tiltX.toFixed(3)); document.documentElement.style.setProperty('--ty', tiltY.toFixed(3));
    dots.forEach((d) => d.setAttribute('aria-current', d.dataset.for === active));
    document.querySelector('.ri-bar').classList.toggle('solid', hr.bottom < 0 && theme === 'atlas');
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ---------------------------------------------------------------- the world: an interactive map of the five regions
  (function world() {
    const map = $('world-map'), info = $('world-info');
    map.innerHTML = window.RI_MOTIFS.svg('regions', 5);
    const svg = map.querySelector('svg');
    window.RI_MOTIFS.animate(map);
    const show = (key) => {
      const r = S.regions.find((x) => x.key === key); if (!r) return;
      const hits = []; T.forEach((t, i) => { if (r.match.test(t)) hits.push(i + 1); });
      const arcs = r.arcs.map((f) => S.arcs.find((a) => a.from === f)).filter(Boolean);
      info.innerHTML = `<p class="lp-world-han">${esc(r.han)}</p><h3>${esc(r.name)}</h3><p>${esc(r.blurb)}</p>` +
        (arcs.length ? `<p class="lp-world-k">Arcs set here</p><div class="lp-arcs">${arcs.map((a) => `<a href="${chapterUrl(a.from)}">${esc(a.name)}</a>`).join('')}</div>` : '') +
        `<p class="lp-world-k">${hits.length} chapter title${hits.length === 1 ? '' : 's'} name it</p><ul class="lp-world-list">${hits.slice(0, 14).map((c) => `<li><a href="${chapterUrl(c)}"><b>${c}</b> ${esc(T[c - 1])}</a></li>`).join('')}${hits.length > 14 ? `<li>…and ${hits.length - 14} more (search the atlas)</li>` : ''}</ul>`;
      svg.querySelectorAll('.ri-region').forEach((g) => g.classList.toggle('on', g.dataset.r === key));
      info.classList.remove('flip'); void info.offsetWidth; info.classList.add('flip');
    };
    let cur = 'south';
    svg.querySelectorAll('.ri-region').forEach((g) => {
      g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
      const r = S.regions.find((x) => x.key === g.dataset.r); g.setAttribute('aria-label', r ? r.name : g.dataset.r);
      g.addEventListener('pointerenter', () => { if (g.dataset.r !== cur) { cur = g.dataset.r; show(cur); } });
      g.addEventListener('click', () => { cur = g.dataset.r; show(cur); svg.classList.remove('is-act'); void svg.getBoundingClientRect(); svg.classList.add('is-act'); });
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cur = g.dataset.r; show(cur); } });
    });
    show(cur);
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { svg.classList.add('ri-draw'); o.disconnect(); } }, { threshold: 0.3 }).observe(map);
  })();

  // ---------------------------------------------------------------- the climb: Fang Yuan's rank over the whole novel
  (function climb() {
    const VW = 1000, VH = 430, L = 64, R = 984, TOP = 34, BOT = 392;
    const X = (n) => L + ((n - 1) / (TOTAL - 1)) * (R - L), Y = (r) => BOT - (r / 9) * (BOT - TOP);
    let svg = `<svg class="lp-chart" id="climb-svg" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Fang Yuan's cultivation rank by chapter">`;
    // volume bands
    S.volumes.forEach((v) => {
      svg += `<rect x="${X(v.from)}" y="${TOP - 8}" width="${X(v.to) - X(v.from)}" height="${BOT - TOP + 8}" fill="${v.n === 6 ? v.accent : v.bg}" opacity="${v.n === 6 ? '.07' : '.16'}"/>`;
      svg += `<text class="band-label" x="${(X(v.from) + X(v.to)) / 2}" y="${VH - 14}" text-anchor="middle">${roman(v.n)}</text>`;
    });
    svg += '<g class="grid">' + Array.from({ length: 10 }, (_, r) => `<line x1="${L}" x2="${R}" y1="${Y(r)}" y2="${Y(r)}"/>`).join('') + '</g>';
    svg += '<g class="axis">' + Array.from({ length: 9 }, (_, r) => `<text x="${L - 10}" y="${Y(r + 1) + 4}" text-anchor="end">R${r + 1}</text>`).join('') + '</g>';
    // step line, split into solid and dashed (unknown) pieces
    const pts = S.climb; let solid = '', dashed = '';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], prev = pts[i - 1];
      if (!prev) { solid += `M${X(1)},${Y(0)} L${X(p.n)},${Y(0)} L${X(p.n)},${Y(p.rank)}`; continue; }
      if (p.gap) { dashed += `M${X(prev.n)},${Y(prev.rank)} L${X(p.n)},${Y(p.rank)}`; solid += ` M${X(p.n)},${Y(p.rank)}`; }
      else solid += ` L${X(p.n)},${Y(prev.rank)} L${X(p.n)},${Y(p.rank)}`;
    }
    solid += ` L${X(TOTAL)},${Y(pts[pts.length - 1].rank)}`;
    svg += `<path class="line draw" d="${solid}"/><path class="line gap draw" d="${dashed}"/>`;
    // rebirths
    S.rebirths.forEach((r, i) => {
      const x = X(r.n);
      svg += `<a class="reb" href="${chapterUrl(r.n)}" aria-label="Chapter ${r.n}: ${esc(r.label)}"><line x1="${x}" x2="${x}" y1="${TOP}" y2="${BOT}"/>` +
        `<path d="M${x},${TOP - 14} c-8,-2 -16,4 -16,12 c6,0 12,-4 16,-8 c4,4 10,8 16,8 c0,-8 -8,-14 -16,-12 Z"/>` +
        `<text x="${x + 8}" y="${TOP + 16 + i * 17}">${esc(r.label)}</text></a>`;
    });
    // points
    pts.forEach((p, i) => {
      const x = X(p.n), y = Y(p.rank), right = x > VW * 0.7;
      svg += `<a class="pt${[0, 8, 10, 23, 26].includes(i) ? ' key' : ''}" style="--d:${(i / pts.length) * 2.4}" href="${chapterUrl(p.n)}" aria-label="Chapter ${p.n}: ${esc(p.label)}">` +
        `<circle cx="${x}" cy="${y}" r="6"/><text x="${right ? x - 12 : x + 12}" y="${y - 10}" text-anchor="${right ? 'end' : 'start'}">Ch. ${p.n} · ${esc(p.label)}</text></a>`;
    });
    svg += '</svg>';
    $('climb-chart').innerHTML = svg;
    const el = $('climb-svg');
    el.querySelectorAll('.draw').forEach((p) => p.style.setProperty('--len', Math.ceil(p.getTotalLength() + 2)));
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { el.classList.add('on'); o.disconnect(); } }, { threshold: 0.35 }).observe(el);
  })();

  // ---------------------------------------------------------------- cast: chapters whose titles name someone
  // Volume VI's colour is paper-pale, so on light backgrounds it is drawn in its accent instead
  const tickColor = (n) => { const v = volumeOf(n); return v.n === 6 ? v.accent : v.bg; };
  (function cast() {
    const VW = 1000;
    $('cast-list').innerHTML = S.cast.map((c) => {
      const re = new RegExp('\\b' + (c.match || c.name).replace(/\s+/g, '\\s+') + '\\b', 'i');
      const hits = []; T.forEach((t, i) => { if (re.test(t)) hits.push(i + 1); });
      let strip = `<svg viewBox="0 0 ${VW} 34" preserveAspectRatio="none" aria-label="${hits.length} chapter titles name ${esc(c.name)}">`;
      strip += `<line x1="0" x2="${VW}" y1="17" y2="17" stroke="var(--ink)" stroke-opacity=".25" stroke-width="1"/>`;
      S.volumes.forEach((v) => { strip += `<line x1="${((v.from - 1) / (TOTAL - 1)) * VW}" x2="${((v.from - 1) / (TOTAL - 1)) * VW}" y1="4" y2="30" stroke="var(--ink)" stroke-opacity=".3"/>`; });
      hits.forEach((n) => { strip += `<rect class="tk" data-n="${n}" x="${((n - 1) / (TOTAL - 1)) * VW - 2.5}" y="4" width="5" height="26" fill="${tickColor(n)}"><title>Ch. ${n} · ${esc(T[n - 1])}</title></rect>`; });
      strip += '</svg>';
      return `<div class="lp-cast-row"><div><h3>${esc(c.name)}</h3><p>${esc(c.role)}</p></div>${strip}<div class="cnt" title="chapter titles">${hits.length}</div></div>`;
    }).join('');
    $('cast-list').addEventListener('click', (e) => { const t = e.target.closest('rect.tk'); if (t) location.href = chapterUrl(+t.dataset.n); });
  })();

  // ---------------------------------------------------------------- the atlas
  const grid = $('grid'), gg = grid.getContext('2d'), gtip = $('gtip'), search = $('search'), results = $('results');
  const beatSet = new Set(Object.keys(S.beats).map(Number));
  let filter = 'all', query = '', cells = [], matches = null;
  const markSet = new Set(Object.keys(MARKS).map(Number));
  const CX = window.RI_CODEX || {};
  const codexLine = (c) => { const e = CX[c]; if (!e) return ''; const parts = []; if (e.f) parts.push(`${e.f.length} first seen`); if (e.d) parts.push(`${e.d.length} ${e.d.length === 1 ? 'death' : 'deaths'}`); if (e.m) parts.push(`${e.m.length} killer move${e.m.length > 1 ? 's' : ''}`); return `<br><small>Codex: ${parts.join(' · ')}</small>`; };
  const FILTERS = [['all', 'All'], ['beats', '★ Has beats'], ['marks', '◆ Key moments'], ['unread', 'Unread'], ...S.volumes.map((v) => ['v' + v.n, 'Vol. ' + roman(v.n)])];
  $('chips').innerHTML = FILTERS.map(([k, l]) => `<button class="lp-chip" type="button" data-f="${k}" aria-pressed="${k === 'all'}">${l}</button>`).join('');
  $('chips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    filter = b.dataset.f; document.querySelectorAll('.lp-chip').forEach((c) => c.setAttribute('aria-pressed', c === b)); drawGrid(); listResults();
  });
  const pct = Math.round((prog.count / TOTAL) * 1000) / 10;
  $('stats').innerHTML = `<span><b>${TOTAL.toLocaleString()}</b>chapters</span><span><b>${S.arcs.length}</b>arcs</span><span><b>${beatSet.size}</b>with beats</span><span><b>${markSet.size}</b>key moments</span><span><b>${Object.keys(CX).length}</b>codex chapters</span><span><b>${prog.count}</b>opened by you (${pct}%)</span>`;

  function layout() {
    const w = grid.parentElement.clientWidth - 20;
    const cols = w < 520 ? 30 : w < 900 ? 45 : 60;
    const size = w / cols, gapRow = size * 0.9;
    cells = []; let y = 0;
    for (const v of S.volumes) {
      let i = 0;
      for (let c = v.from; c <= v.to; c++, i++) cells[c] = { x: (i % cols) * size, y: y + Math.floor(i / cols) * size, s: size };
      y += Math.ceil((v.to - v.from + 1) / cols) * size + gapRow;
    }
    const dpr = Math.min(devicePixelRatio || 1, 2), h = y - gapRow;
    grid.width = w * dpr; grid.height = h * dpr; grid.style.height = h + 'px'; gg.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const passes = (c) => {
    if (matches && !matches.has(c)) return false;
    if (filter === 'beats') return beatSet.has(c);
    if (filter === 'marks') return markSet.has(c);
    if (filter === 'unread') return !prog.set[c];
    if (filter[0] === 'v') return volumeOf(c).n === +filter.slice(1);
    return true;
  };
  let hoverC = 0;
  function drawGrid() {
    if (!cells.length) layout();
    const w = grid.width, h = grid.height; gg.clearRect(0, 0, w, h);
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#111';
    for (let c = 1; c <= TOTAL; c++) {
      const q = cells[c], on = passes(c), pad = Math.max(0.6, q.s * 0.08);
      gg.globalAlpha = on ? 1 : 0.12;
      gg.fillStyle = themeFor(c).bg; gg.fillRect(q.x + pad, q.y + pad, q.s - pad * 2, q.s - pad * 2);
      if (volumeOf(c).n === 6) { gg.strokeStyle = ink; gg.lineWidth = 1; gg.strokeRect(q.x + pad + 0.5, q.y + pad + 0.5, q.s - pad * 2 - 1, q.s - pad * 2 - 1); }
      if (on && prog.set[c]) { gg.fillStyle = ink; gg.beginPath(); gg.arc(q.x + q.s / 2, q.y + q.s / 2, q.s * 0.16, 0, 7); gg.fill(); }
      if (on && beatSet.has(c)) { gg.fillStyle = volumeOf(c).accent; gg.fillRect(q.x + q.s * 0.62, q.y + pad, q.s * 0.3, q.s * 0.3); }
      if (on && markSet.has(c) && !beatSet.has(c)) { gg.fillStyle = ink; gg.beginPath(); gg.moveTo(q.x + pad, q.y + q.s - pad); gg.lineTo(q.x + pad + q.s * 0.34, q.y + q.s - pad); gg.lineTo(q.x + pad, q.y + q.s - pad - q.s * 0.34); gg.fill(); }
      if (c === hoverC) { gg.globalAlpha = 1; gg.strokeStyle = ink; gg.lineWidth = 2; gg.strokeRect(q.x + 1, q.y + 1, q.s - 2, q.s - 2); }
      if (c === prog.last) { gg.globalAlpha = 1; gg.strokeStyle = ink; gg.lineWidth = 2.5; gg.strokeRect(q.x + 0.5, q.y + 0.5, q.s - 1, q.s - 1); }
    }
    gg.globalAlpha = 1;
  }
  function cellAt(e) {
    const r = grid.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (let c = 1; c <= TOTAL; c++) { const q = cells[c]; if (x >= q.x && x < q.x + q.s && y >= q.y && y < q.y + q.s) return c; }
    return 0;
  }
  grid.addEventListener('pointermove', (e) => {
    const c = cellAt(e);
    if (c !== hoverC) { hoverC = c; drawGrid(); }
    if (!c) { gtip.style.opacity = 0; return; }
    const r = grid.getBoundingClientRect(), wr = grid.parentElement.getBoundingClientRect();
    gtip.innerHTML = `<b>Ch. ${c} · ${esc(arcOf(c).name)}</b>${esc(T[c - 1])}${beatSet.has(c) ? ' ★' : ''}${markSet.has(c) && !beatSet.has(c) ? `<br><i>◆ ${esc(MARKS[c])}</i>` : ''}${codexLine(c)}`;
    gtip.style.left = Math.max(120, Math.min(wr.width - 120, e.clientX - wr.left)) + 'px';
    gtip.style.top = (e.clientY - wr.top) + 'px'; gtip.style.opacity = 1;
    void r;
  });
  grid.addEventListener('pointerleave', () => { hoverC = 0; gtip.style.opacity = 0; drawGrid(); });
  grid.addEventListener('click', (e) => { const c = cellAt(e); if (c && passes(c)) location.href = chapterUrl(c); });
  addEventListener('resize', () => { layout(); drawGrid(); });

  function listResults() {
    if (!query) { results.innerHTML = ''; return; }
    const list = [...matches].filter(passes).slice(0, 80);
    results.innerHTML = list.length ? list.map((c) => `<li><a href="${chapterUrl(c)}"><b>Ch. ${c}</b><span>${esc(T[c - 1])}${beatSet.has(c) ? ' ★' : ''}</span></a></li>`).join('') +
      (matches.size > 80 ? `<li style="opacity:.7">…and ${matches.size - 80} more</li>` : '') : '<li>No chapter titles match.</li>';
  }
  let qT = 0;
  search.addEventListener('input', () => {
    clearTimeout(qT);
    qT = setTimeout(() => {
      query = search.value.trim().toLowerCase();
      matches = query ? new Set(T.map((t, i) => (t.toLowerCase().includes(query) ? i + 1 : 0)).filter(Boolean)) : null;
      drawGrid(); listResults();
    }, 120);
  });
  $('random').addEventListener('click', () => { location.href = chapterUrl(1 + Math.floor(Math.random() * TOTAL)); });
  layout(); drawGrid();
})();
