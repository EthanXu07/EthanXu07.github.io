// The chapter viewer: /reverend-insanity/chapter/?n=1 … ?n=2334
// A vertical webtoon strip in the reference video's look: flat red, engraved black-and-white art, a yellow pour.
// Each chapter is an <article class="ep"> of panels; the next chapter is appended as you reach the end, so the
// strip never stops. Scroll drives everything: panels fly in from depth (--e), engrave themselves (--d), raise
// their words (--t) and recede (--x). A yellow stream runs down each chapter and fills a glass at its end.
(function () {
  const { S, T, TOTAL, MARKS, markFor, BOOK_URL, volumeOf, arcOf, clamp, roman, esc, sceneOf, applyTheme, markSeen, progress, chapterUrl } = window.RI;
  const $ = (id) => document.getElementById(id);
  const stage = $('stage');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const RED = { bg: '#e20a0a', ink: '#111111', paper: '#fffdf7', accent: '#ffd21f' };
  applyTheme(RED);
  const fx = new window.RI_FX($('fx'));
  fx.set('none', { ink: RED.ink, paper: RED.paper, accent: RED.accent });
  const cur = window.RI.cursor();
  const SND = window.RI_SOUND;
  const SCRIPT = window.RI_BEATS || {};
  const NOTES = window.RI_NOTES || {}, PEOPLE = window.RI_PEOPLE || [], WHO = window.RI_WHO || {};
  const FY = window.RI_FY || { cult: [], gu: [], fights: [], moves: [], clones: [] };
  const FIGHT = { Fi: 'fight', Fled: 'fled', Sp: 'spar', C: 'contest', T: 'trick', A: 'assassination' };
  const fyAt = (c) => ({
    cult: FY.cult.filter((x) => x[0] === c), gu: FY.gu.filter((x) => x[0] === c), fights: FY.fights.filter((x) => x[0] === c), moves: FY.moves.filter((x) => x[0] === c),
    born: FY.clones.filter((x) => x[1] === c), died: FY.clones.filter((x) => x[2] === c),
  });
  const ROOTS = [146.83, 174.61, 196, 220, 130.81, 164.81];   // one key per volume for the synth
  const VIOLENT = new Set(['blade', 'skull', 'lightning', 'wolf', 'dragon', 'demon', 'swarm', 'beast', 'fire', 'heaven']);
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // 2334 → 二千三百三十四
  function hanNum(v) {
    const D = '零一二三四五六七八九', U = ['', '十', '百', '千'];
    if (v < 20 && v >= 10) return '十' + (v % 10 ? D[v % 10] : '');
    const ds = String(v).split('').map(Number), L = ds.length;
    let out = '', zero = false;
    ds.forEach((d, i) => {
      const u = U[L - 1 - i];
      if (d === 0) { zero = true; return; }
      if (zero && out) out += '零';
      zero = false; out += D[d] + u;
    });
    return out;
  }

  let n = clamp(+(new URLSearchParams(location.search).get('n') || location.hash.slice(1) || 1));
  let busy = false;

  // ---------------------------------------------------------------- what a chapter says, beat by beat
  // Hand-written beats where they exist; otherwise the arc's story so far (only for the chapter you open on),
  // this chapter's key moment, a sentence of codex facts and the wiki note. Each beat names the scene it shows.
  function beatsFor(c, opening) {
    const data = S.beats[c], sc = sceneOf(c), arc = arcOf(c);
    const link = (k) => `<a href="${chapterUrl(k)}" data-n="${k}">ch. ${k}</a>`;
    let beats = [];
    const sb = SCRIPT[c];
    if (sb) {
      // the panel script written from my reading of the chapter; the wiki's event panels slot in before the last beat
      beats = sb.b.map(([t, m], i) => ({ kind: 'scene', k: i === 0 ? sb.w : '', t: t.replace(/^!/, ''), shout: t[0] === '!', shot: m }));
      const ev = eventsFor(c);
      if (ev.length) beats.splice(Math.max(1, beats.length - 1), 0, ...ev);
    } else if (data) {
      beats = data.beats.map((t, i) => ({ kind: 'hand', k: 'This chapter', t, shot: S.shots[c] ? S.shots[c][i] || S.shots[c][S.shots[c].length - 1] : sc.motif }));
      beats.push(...eventsFor(c));
      if (NOTES[c]) beats.push({ kind: 'wiki', k: 'From the wiki', t: NOTES[c], shot: beats[0].shot });
    } else {
      const pm = c > arc.from ? markFor(c - 1) : null;
      const prevAt = pm && pm.at >= arc.from ? pm.at : 0;
      if (opening && prevAt) beats.push({ kind: 'prev', k: `Previously · ${link(prevAt)}`, t: MARKS[prevAt], shot: sceneOf(prevAt).motif });
      if (MARKS[c]) beats.push({ kind: 'key', k: 'Key moment', t: MARKS[c], shot: sc.motif });
      const ev = eventsFor(c);
      beats.push(...ev);
      const fl = factsLine(c, new Set(ev.map((b) => b.lay)));
      if (fl) beats.push({ kind: 'facts', k: 'In this chapter · from the codex', t: fl.text, shot: fl.shot || sc.motif });
      if (NOTES[c]) beats.push({ kind: 'wiki', k: 'From the wiki', t: NOTES[c], shot: sc.motif });
      if (!beats.length || (beats.length === 1 && beats[0].kind === 'prev')) beats.push({ kind: 'key', k: 'This chapter', t: T[c - 1] + '.', shot: sc.motif });
    }
    // layouts: short key lines become full-width "shouts"; recaps sit in frames; the rest bleed off alternate edges
    const R = rng(c * 7919 + 13);
    let side = R() < 0.5 ? 'L' : 'R', since = 0;
    let sceneN = 0;
    beats.forEach((b, i) => {
      if (b.kind === 'event') return;
      if (b.kind === 'scene') {
        if (b.shout) { b.lay = 'shout'; sceneN++; return; }
        b.lay = sceneN % 3 === 2 ? 'frame' : 'bleed';
        if (b.lay === 'bleed') { b.side = side; side = side === 'L' ? 'R' : 'L'; }
        sceneN++;
        b.focal = [[38, 42], [58, 46], [50, 34], [44, 58], [62, 60]][Math.floor(R() * 5)];
        b.tilt = (R() - 0.5) * 4;
        return;
      }
      if (b.kind === 'prev') b.lay = 'frame';
      else if ((b.kind === 'key' || b.kind === 'hand') && b.t.length <= 96 && i > 0 && since >= 1) { b.lay = 'shout'; since = -1; }
      else if (b.kind === 'facts' || (b.kind === 'hand' && i % 3 === 2)) b.lay = 'frame';
      else { b.lay = 'bleed'; b.side = side; side = side === 'L' ? 'R' : 'L'; }
      since++;
      b.focal = [[38, 42], [58, 46], [50, 34], [44, 58], [62, 60]][Math.floor(R() * 5)];
      b.tilt = (R() - 0.5) * 4;
    });
    return beats;
  }

  // ---------------------------------------------------------------- event panels: what the wiki's logs record for a chapter
  // At most three per chapter, in this order: Fang Yuan ranks up · a fight · Gu obtained · deaths · new faces.
  function eventsFor(c) {
    const f = fyAt(c), e = (window.RI_CODEX || {})[c] || {}, out = [];
    if (f.cult.length) out.push({ kind: 'event', lay: 'rank', cult: f.cult[f.cult.length - 1] });
    const fights = f.fights.filter((x) => x[1] && !/^\{\{|^tab\d/.test(x[1]));
    if (fights.length) out.push({ kind: 'event', lay: 'vs', fights });
    const gus = f.gu.filter((x) => x[1]);
    if (gus.length) out.push({ kind: 'event', lay: 'gu', gus, moves: f.moves });
    else if (f.moves.length) out.push({ kind: 'event', lay: 'gu', gus: [], moves: f.moves });
    if (e.d && e.d.length) out.push({ kind: 'event', lay: 'dead', dead: e.d });
    const faces = (e.f || []).filter((x) => x[1] === '' && !x[2] && personIdx.has(x[0]) && x[0] !== 'Fang Yuan');
    if (faces.length) out.push({ kind: 'event', lay: 'faces', faces: faces.map((x) => PEOPLE[personIdx.get(x[0])]) });
    return out.slice(0, 3);
  }
  const RESULT = { win: 'Win', lose: 'Loss', draw: 'Draw', fled: 'Fled', interrupted: 'Interrupted', transaction: 'Deal', stalemate: 'Stalemate', slaughter: 'Slaughter' };
  function resultOf(r) { const k = Object.keys(RESULT).find((w) => new RegExp('^' + w, 'i').test(r || '')); return k ? RESULT[k] : (r || '').split(/[\s/(]/)[0] || '—'; }
  function rankPanel(b, seed) {
    const m = b.cult[1].match(/Rank (\d)/), rk = m ? m[1] : '?';
    const stage = (b.cult[1].match(/· ([a-z]+) stage/) || [])[1] || '';
    const rest = b.cult[1].replace(/^Rank \d( Gu Master)?( · [a-z]+ stage)?/, '').replace(/^ · /, '');
    let ticks = '';
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, r0 = i % 6 ? 176 : 164; ticks += `M${(200 + Math.cos(a) * r0).toFixed(1)},${(200 + Math.sin(a) * r0).toFixed(1)}L${(200 + Math.cos(a) * 186).toFixed(1)},${(200 + Math.sin(a) * 186).toFixed(1)}`; }
    const stages = ['initial', 'middle', 'upper', 'peak'], si = stages.indexOf(stage);
    return `<section class="pn pn-rank" data-hit="rank" data-ax="${seed % 2 ? '.1' : '.9'}">
      <div class="pn-in"><div class="pn-tilt">
        <svg class="rk-ring" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="150" class="rk-disc"/><path d="${ticks}" class="rk-ticks"/>
          <circle cx="200" cy="200" r="150" class="rk-fill" pathLength="1"/>${stages.map((st, i) => `<circle cx="${200 + Math.cos(-Math.PI / 2 + i * Math.PI / 2) * 150}" cy="${200 + Math.sin(-Math.PI / 2 + i * Math.PI / 2) * 150}" r="11" class="rk-pip${i <= si ? ' on' : ''}"/>`).join('')}</svg>
        <p class="nb-k shout-k">Fang Yuan breaks through</p>
        <p class="rk-n x3d"><small>Rank</small>${rk}</p>
        <p class="rk-stage">${esc(stage ? stage + ' stage' : rest || 'Gu Master')}${stage && rest ? ` · ${esc(rest)}` : ''}</p>
      </div></div></section>`;
  }
  const sealOf = (name) => { const p = PEOPLE[personIdx.get(name)]; return seal(p || [name, '', '', '', '']); };
  function vsPanel(b, seed) {
    const [main, ...more] = b.fights, res = resultOf(main[2]);
    const opp = main[1].replace(/\s*\+\s*/g, ' & ');
    return `<section class="pn pn-vs" data-hit="vs" data-ax="${seed % 2 ? '.1' : '.9'}">
      <div class="pn-in"><div class="pn-tilt">
        ${speed(seed, 'vs-speed')}
        <div class="vs-side vs-l"><b class="pp-seal">方</b><span>Fang Yuan</span></div>
        <p class="vs-x x3d" aria-hidden="true">VS</p>
        <div class="vs-side vs-r">${sealOf(opp.split(/,| & /)[0].trim())}<span>${esc(opp)}</span></div>
        <p class="vs-stamp is-${res.toLowerCase()}">${esc(res)}</p>
        <p class="vs-meta">${esc([FIGHT[main[3].split('/')[0]] || main[3], main[4]].filter(Boolean).join(' · '))}</p>
        ${more.length ? `<ul class="vs-more">${more.slice(0, 3).map((x) => `<li><b>${esc(resultOf(x[2]))}</b> vs ${esc(x[1])}</li>`).join('')}</ul>` : ''}
      </div></div></section>`;
  }
  function guPanel(b, seed) {
    const cards = b.gus.slice(0, 6), extra = b.gus.length - cards.length;
    const pips = (r) => { const k = parseInt(r, 10); return k ? '◆'.repeat(Math.min(9, k)) : 'mortal'; };
    const card = (g, i) => `<button type="button" class="gu-card" style="--i:${i}" data-flip aria-label="${esc(g[1])}: flip the card">
        <span class="gu-face"><b class="gu-han" aria-hidden="true">蛊</b><span class="gu-name">${esc(g[1])}</span><span class="gu-pips">${pips(g[2])}</span></span>
        <span class="gu-back"><span class="gu-k">Rank</span><span class="gu-rank">${esc(String(g[2]).replace(/\?\(?Mortal\)?/i, 'Mortal') || '?')}</span><span class="gu-k">Path</span><span class="gu-path">${esc(g[3] && g[3] !== 'N/A' ? g[3] : 'unrecorded')}</span><span class="gu-k">Obtained</span><span class="gu-path">chapter ${g[0]}</span></span>
      </button>`;
    const moves = b.moves.slice(0, 3);
    return `<section class="pn pn-gu" data-hit="gu" data-ax="${seed % 2 ? '.1' : '.9'}">
      <div class="pn-in"><div class="pn-tilt">
        <p class="nb-k shout-k">${cards.length ? `Fang Yuan obtains ${cards.length + Math.max(0, extra)} Gu` : 'Killer move'}</p>
        ${cards.length ? `<div class="gu-row">${cards.map(card).join('')}${extra > 0 ? `<span class="gu-more">+${extra}</span>` : ''}</div>` : ''}
        ${moves.length ? `<p class="gu-moves">${moves.map((m) => `<span><b>招</b>${esc(m[1])}</span>`).join('')}</p>` : ''}
        ${cards.length ? '<p class="gu-hint">Click a card to turn it over · <a href="/reverend-insanity/gu/">all 446 in the Gu collection →</a></p>' : ''}
      </div></div></section>`;
  }
  function deadPanel(b, seed) {
    const list = b.dead.slice(0, 6);
    return `<section class="pn pn-dead" data-hit="dead" data-ax="${seed % 2 ? '.1' : '.9'}">
      <div class="pn-in"><div class="pn-tilt">
        <p class="dead-han x3d" aria-hidden="true">死</p>
        <ul class="dead-list">${list.map(([who, by], i) => `<li style="--i:${i}"><span class="dead-name">${esc(who)}</span>${by ? `<small>${/^himself$/i.test(by) ? 'by their own hand' : 'by ' + esc(by)}</small>` : ''}</li>`).join('')}</ul>
        ${b.dead.length > list.length ? `<p class="gu-hint">and ${b.dead.length - list.length} more</p>` : ''}
      </div></div></section>`;
  }
  function facesPanel(b, seed) {
    const list = b.faces.slice(0, 6);
    return `<section class="pn pn-faces" data-hit="faces" data-ax="${seed % 2 ? '.1' : '.9'}">
      <div class="pn-in"><div class="pn-tilt">
        <p class="nb-k shout-k">First seen in this chapter</p>
        <ul class="face-row">${list.map((p, i) => `<li class="face" style="--i:${i}">${seal(p)}<span class="face-name">${esc(p[0])}</span>${p[1] ? `<span class="face-zh">${esc(p[1])}</span>` : ''}${p[2] || p[3] ? `<small>${esc([p[2], p[3]].filter(Boolean).join(' · '))}</small>` : ''}</li>`).join('')}</ul>
        ${b.faces.length > list.length ? `<p class="gu-hint">and ${b.faces.length - list.length} more in the dossier</p>` : ''}
      </div></div></section>`;
  }

  // ---------------------------------------------------------------- panel markup
  const words = (txt) => {
    const ws = String(txt).split(/\s+/).filter(Boolean);
    return ws.map((w, i) => `<span class="sw" style="--wi:${i};--wn:${ws.length}"><span>${esc(w)}</span></span>`).join(' ');
  };
  // kicker text may contain our own chapter links
  const kick = (k) => k;
  const art = (motif, seed) => window.RI_MOTIFS.svg(motif, seed, reduced ? '' : 'ri-scrub');
  function speed(seed, cls = '') {
    const R = rng(seed * 31 + 7);
    let d = '';
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2 + R() * 0.05, w = 0.004 + R() * 0.012, r0 = 120 + R() * 140;
      const p = (ang, r) => `${(500 + Math.cos(ang) * r).toFixed(1)},${(500 + Math.sin(ang) * r).toFixed(1)}`;
      d += `M${p(a - w, 760)}L${p(a, r0)}L${p(a + w, 760)}Z`;
    }
    return `<svg class="pn-speed ${cls}" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  // an engraved cocktail glass that the chapter's pour fills
  function glass(c) {
    const id = 'gl' + c;
    let hatch = '';
    for (let x = 52; x <= 348; x += 4.2) hatch += `M${x.toFixed(1)},40V210`;
    let stem = '';
    for (let x = 188; x <= 212; x += 3) stem += `M${x},196V318`;
    return `<svg class="ep-glass" viewBox="0 0 400 380" aria-hidden="true">
      <defs><clipPath id="${id}b"><path d="M48,44 L352,44 L200,206 Z"/></clipPath><clipPath id="${id}s"><path d="M190,198 L210,198 L208,320 L192,320 Z"/></clipPath></defs>
      <path d="M48,44 L352,44 L200,206 Z" fill="var(--paper)"/>
      <g clip-path="url(#${id}b)"><rect class="ep-glass-fill" x="40" y="40" width="320" height="170" fill="var(--accent)"/>
        <path d="${hatch}" stroke="var(--ink)" stroke-width=".7" opacity=".55"/><path class="ep-glass-shade" d="M48,44 L120,44 L200,206 Z" fill="var(--ink)" opacity=".12"/></g>
      <path d="M48,44 L352,44 L200,206 Z" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="200" cy="44" rx="152" ry="10" fill="none" stroke="var(--ink)" stroke-width="2.4"/>
      <path d="M190,198 L210,198 L208,320 L192,320 Z" fill="var(--paper)"/><g clip-path="url(#${id}s)"><path d="${stem}" stroke="var(--ink)" stroke-width=".8"/></g>
      <path d="M190,198 L192,320 M210,198 L208,320" stroke="var(--ink)" stroke-width="2.4" fill="none"/>
      <ellipse cx="200" cy="330" rx="74" ry="14" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.6"/>
      <path d="M134,334 Q200,352 266,334" fill="none" stroke="var(--ink)" stroke-width="1.2"/>
    </svg>`;
  }
  const wakeBtn = '<button type="button" class="pn-wake" data-wake aria-label="Wake the illustration (drag to turn it)" data-cursor="drag"></button>';

  // ---------------------------------------------------------------- full-screen pages, colour-graded per scene
  // Every illustration is a whole screen, like a manhwa page: a painted sky, the engraving filling the frame in that
  // scene's colours, glows on, and the words in a caption box or as a giant sound-effect shout. Palettes are picked
  // by motif (the mood of what is shown), two per motif, alternated by a per-page seed so a chapter never repeats one.
  //            sky top    sky bottom  glow       paper      ink        accent
  const PAL = {
    ember:  ['#ff4a1c', '#6d0020', '#ffd84a', '#fff0d9', '#2a0610', '#ffd21f'],
    storm:  ['#3b2bff', '#0a0430', '#7af6ff', '#eaf4ff', '#0b0a2a', '#7af6ff'],
    night:  ['#24168a', '#5a0f78', '#ffe46e', '#f3ecff', '#140a33', '#ffe46e'],
    tide:   ['#00c6d6', '#063f73', '#f6ff8f', '#e8fffb', '#04243a', '#ff6b6b'],
    dawn:   ['#ff4fa3', '#ff9a2e', '#fff27a', '#fff5ec', '#3a0b2e', '#fff27a'],
    jade:   ['#00c27f', '#06463d', '#dcff5a', '#effff3', '#062a22', '#dcff5a'],
    gold:   ['#ffbe0b', '#e0382a', '#fff8c8', '#fffaf0', '#3b1600', '#fffbe6'],
    orchid: ['#9b2cf0', '#ff2e86', '#ffd6ff', '#fff0fb', '#26062e', '#ffe14d'],
    frost:  ['#5fc4ff', '#1d3fbf', '#ffffff', '#f4fbff', '#0b2340', '#ff3b5c'],
  };
  const MOOD = {
    fire: ['ember', 'gold'], blood: ['ember', 'orchid'], demon: ['ember', 'night'], skull: ['ember', 'night'], blade: ['ember', 'storm'],
    lightning: ['storm', 'orchid'], dragon: ['storm', 'jade'], heaven: ['gold', 'storm'], swarm: ['jade', 'ember'],
    moon: ['night', 'frost'], stars: ['night', 'storm'], eye: ['orchid', 'night'], mask: ['night', 'orchid'], door: ['night', 'gold'],
    river: ['tide', 'dawn'], raft: ['tide', 'dawn'], reverse: ['tide', 'storm'], toad: ['tide', 'jade'],
    mountain: ['dawn', 'frost'], snow: ['frost', 'night'], crane: ['dawn', 'tide'], lotus: ['dawn', 'tide'], sun: ['gold', 'dawn'], wine: ['dawn', 'gold'],
    figure: ['dawn', 'night'], wolf: ['frost', 'night'], tree: ['jade', 'dawn'], worm: ['jade', 'orchid'], formation: ['jade', 'storm'], cicada: ['jade', 'gold'],
    coins: ['gold', 'jade'], throne: ['gold', 'orchid'], banner: ['ember', 'gold'], regions: ['gold', 'tide'], chess: ['frost', 'gold'],
    threads: ['orchid', 'dawn'], hand: ['orchid', 'ember'], scroll: ['gold', 'orchid'],
  };
  function paletteFor(motif, seed) {
    const ms = MOOD[motif] || ['dawn', 'orchid'];
    const [a, b, g, paper, ink, accent] = PAL[ms[seed % 2]];
    return `--pg-a:${a};--pg-b:${b};--pg-g:${g};--paper:${paper};--ink:${ink};--accent:${accent}`;
  }
  // motifs whose drawing sits small in its square are blown up so they still fill the screen (measured by the frame audit)
  const ZOOM = { worm: 1.55, lightning: 1.3, fire: 1.25, dragon: 1.35 };
  function pageArt(b, seed, motif) {
    const R = rng(seed * 101 + 5);
    const [fx, fy] = b.focal || [50, 46];
    const ang = Math.round(150 + R() * 60);
    return `<div class="pg-sky" style="--ang:${ang}deg;--gx:${fx}%;--gy:${Math.max(20, fy - 14)}%" aria-hidden="true"></div>
      ${VIOLENT.has(motif) || b.lay === 'shout' ? speed(seed, 'pg-speed') : ''}
      <div class="pg-art" style="--fx:${fx};--fy:${fy};--k:${ZOOM[motif] || 1}">${art(motif, seed)}</div>
      <div class="pg-tone" aria-hidden="true"></div>${wakeBtn}`;
  }

  // the frames that are not story beats (events, arc and volume openers, rebirths, the end card) get a painted,
  // interactive illustration behind them too, so no frame of the strip is a bare colour field
  const EVENT_ART = { rank: 'throne', vs: 'blade', gu: 'swarm', dead: 'skull', faces: 'mask', arc: '', rebirth: 'reverse', vol: '', end: 'wine' };
  function withBg(html, motif, seed) {
    if (!html) return html;
    const bg = `<div class="pg-bg">${pageArt({ focal: [50, 48] }, seed, motif)}</div>`;
    return html.replace(/<section class="pn ([^"]*)"([^>]*)>/, (_, cls, rest) => `<section class="pn ${cls} has-bg" style="${paletteFor(motif, seed + 1)}"${rest}>${bg}`);
  }

  function panelHtml(b, i, c) {
    const seed = c * 13 + i;
    if (b.kind === 'event') return withBg({ rank: rankPanel, vs: vsPanel, gu: guPanel, dead: deadPanel, faces: facesPanel }[b.lay](b, seed), EVENT_ART[b.lay], seed);
    const pal = paletteFor(b.shot, seed);
    if (b.lay === 'shout') {
      return `<section class="pn pn-page is-shout" data-ax=".5" data-shot="${b.shot}" style="${pal}">
        ${pageArt(b, seed, b.shot)}
        <div class="pg-sfx" style="--rot:${(b.tilt || 0).toFixed(2)}deg">${b.k ? `<p class="pg-k">${kick(b.k)}</p>` : ''}<p class="pg-shout">${words(b.t)}</p></div>
      </section>`;
    }
    // captions alternate top-left / bottom-right like narration boxes on a long-strip page
    const pos = i % 2 ? 'is-top' : 'is-bot';
    const box = `<div class="nb pg-cap ${pos}${b.kind === 'wiki' ? ' is-long' : ''}${b.kind === 'key' ? ' is-key' : ''}">${b.k ? `<p class="nb-k">${kick(b.k)}</p>` : ''}<p class="nb-t">${words(b.t)}</p></div>`;
    return `<section class="pn pn-page" data-ax=".5" data-shot="${b.shot}" style="${pal}">
      ${pageArt(b, seed, b.shot)}${i === 1 ? '<p class="pg-hint" aria-hidden="true">Tap to wake<br>drag to turn</p>' : ''}
      ${box}
    </section>`;
  }

  function splashHtml(c, first) {
    const vol = volumeOf(c), arc = arcOf(c), sc = sceneOf(c);
    const H = first ? 'h1' : 'h2';
    const volOpen = c === vol.from;
    const volHtml = volOpen ? withBg(`<section class="pn pn-vol" data-ax=".5" data-shot="${vol.motif}">
        <div class="pn-in"><div class="pn-tilt">
          <p class="vol-k">Volume</p><p class="vol-n x3d">${roman(vol.n)}</p><p class="vol-t">${esc(vol.title)}</p><p class="vol-h">${esc(vol.han || '')}</p>
        </div></div></section>`, vol.motif, c * 7) : '';
    return `${volHtml}
      <section class="pn pn-page pn-splash" data-ax=".5" data-shot="${sc.motif}" style="${paletteFor(sc.motif, c)}">
        ${pageArt({ focal: [50, 44] }, c, sc.motif)}
        <p class="splash-num x3d" aria-hidden="true">${c}</p>
        <header class="ep-head">
          <p class="ep-k"><a href="/reverend-insanity/#vol-${vol.n}">Vol. ${roman(vol.n)} · ${esc(vol.short)}</a><span>Chapter ${c} of ${TOTAL}</span></p>
          <${H} class="ep-title">${words(T[c - 1])}</${H}>
          <p class="ep-seal"><span class="cv-seal">第${hanNum(c)}章</span>${c === arc.from ? `<b>New arc · ${esc(arc.name)}</b>` : `<i>${esc(arc.name)}</i>`}</p>
        </header>
      </section>`;
  }

  // the first chapter of an arc: a title card with the arc's synopsis and its cast dealt like a hand of cards
  function arcHtml2(c) {
    const arc = arcOf(c), k = S.arcs.indexOf(arc) + 1;
    const cast = (arc.cast || []).slice(0, 6).map((nm) => PEOPLE[personIdx.get(nm)] || [nm, '', '', '', '']);
    const story = arc.story || arc.blurb || '';
    return `<section class="pn pn-arc" data-ax="${c % 2 ? '.08' : '.92'}" data-hit="arc">
      <div class="pn-in"><div class="pn-tilt">
        <div class="arc-art" aria-hidden="true">${art(arc.motif || sceneOf(c).motif, c * 3 + 1)}</div>
        <p class="arc-k">Arc ${k} of ${S.arcs.length} · chapters ${arc.from}–${arc.to}</p>
        <h2 class="arc-name x3d">${words(arc.name)}</h2>
        <div class="nb arc-story"><p class="nb-k">The arc in brief</p><p class="nb-t">${esc(story.length > 520 ? story.slice(0, story.lastIndexOf('.', 520) + 1) : story)}</p></div>
        ${cast.length ? `<ul class="arc-hand" aria-label="Central to this arc">${cast.map((p, i) => `<li class="arc-card" style="--i:${i};--n:${cast.length}">${seal(p)}<b>${esc(p[0])}</b>${p[1] ? `<i>${esc(p[1])}</i>` : ''}<small>${esc([p[2], p[3]].filter(Boolean).join(' · '))}</small></li>`).join('')}</ul>` : ''}
      </div></div></section>`;
  }
  // a rebirth: the Spring Autumn Cicada turns, the clock runs backwards as you scroll
  function rebirthHtml(c) {
    const rb = S.rebirths.find((r) => r.n === c);
    let ticks = '';
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, r0 = i % 5 ? 182 : 166; ticks += `M${(200 + Math.cos(a) * r0).toFixed(1)},${(200 + Math.sin(a) * r0).toFixed(1)}L${(200 + Math.cos(a) * 194).toFixed(1)},${(200 + Math.sin(a) * 194).toFixed(1)}`; }
    const nth = S.rebirths.indexOf(rb);
    return `<section class="pn pn-rebirth" data-ax="${c % 2 ? '.92' : '.08'}" data-hit="rebirth">
      <div class="pn-in"><div class="pn-tilt">
        <svg class="rb-clock" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="196" class="rb-face"/><path d="${ticks}" class="rb-ticks"/>
          <circle cx="200" cy="200" r="150" class="rb-ring" pathLength="1"/><g class="rb-hands"><path d="M200,200 L200,64" class="rb-hand"/><path d="M200,200 L292,200" class="rb-hand short"/></g><circle cx="200" cy="200" r="9" class="rb-pin"/></svg>
        <div class="rb-cicada" aria-hidden="true">${art('cicada', c + 7)}</div>
        <p class="nb-k shout-k">${nth === 0 ? 'The Spring Autumn Cicada' : `Rebirth ${nth}`}</p>
        <p class="rb-t x3d">${words(rb.label)}</p>
        <p class="rb-sub">Time runs backwards. Keep scrolling.</p>
      </div></div></section>`;
  }

  function endHtml(c) {
    const nextN = Math.min(TOTAL, c + 1);
    return `<section class="pn ep-end" data-ax=".5">
      <div class="ep-end-in">
        <div class="ep-glass-box">${glass(c)}</div>
        <p class="ep-fin">End of chapter ${c}</p>
        ${summaryHtml(c)}
        <details class="sc-more">
          <summary data-cursor="open">Everything about chapter ${c}</summary>
          <section class="dx" aria-label="About chapter ${c}">
            <div class="dx-tabs" role="tablist">${dossierTabs(c)}</div>
            <div class="dx-panel" role="tabpanel"></div>
          </section>
        </details>
        ${c < TOTAL ? `<p class="ep-next">Keep scrolling · <a href="${chapterUrl(nextN)}" data-n="${nextN}">Chapter ${nextN}: ${esc(T[nextN - 1])}</a> <i aria-hidden="true">↓</i></p>` : '<p class="ep-next">The end of the translated novel.</p>'}
        <div class="cv-links">
          <a class="ri-pill" href="${BOOK_URL}" target="_blank" rel="noopener" data-cursor="read">Read it on Webnovel ↗</a>
          <button class="ri-pill ghost" type="button" data-random data-cursor="dice">Random chapter</button>
        </div>
      </div>
    </section>`;
  }

  function epHtml(c, first) {
    const beats = beatsFor(c, first);
    // on a rebirth chapter the clock runs backwards right after the panel where the Cicada fires
    const isRb = S.rebirths.some((r) => r.n === c);
    const rbAt = isRb ? beats.findIndex((b) => b.kind === 'scene' && b.shot === 'cicada') : -1;
    return `<article class="ep${first ? ' is-first' : ''}" data-n="${c}" aria-label="Chapter ${c}">
      <svg class="ep-pour" aria-hidden="true"><path class="pour-ink" pathLength="1"/><path class="pour-fill" pathLength="1"/><path class="pour-shine" pathLength="1"/><circle class="pour-drop" r="9"/></svg>
      ${splashHtml(c, first)}
      ${rbAt < 0 && isRb ? withBg(rebirthHtml(c), 'reverse', c) : ''}
      ${c === arcOf(c).from ? withBg(arcHtml2(c), arcOf(c).motif || sceneOf(c).motif, c * 3) : ''}
      ${beats.map((b, i) => panelHtml(b, i + 1, c) + (i === rbAt ? withBg(rebirthHtml(c), 'reverse', c) : '')).join('')}
      ${withBg(endHtml(c), 'wine', c * 5)}
    </article>`;
  }

  // ---------------------------------------------------------------- the closing card: concise facts, full dossier on demand
  function summaryHtml(c) {
    const arc = arcOf(c), pos = c - arc.from + 1, len = arc.to - arc.from + 1;
    const scriptCast = SCRIPT[c] ? SCRIPT[c].p.map((nm) => PEOPLE[personIdx.get(nm)] || [nm, '', '', '', '']) : [];
    const here = scriptCast.length ? scriptCast : (WHO[c] || []).map((i) => PEOPLE[i]).filter(Boolean);
    const people = (here.length ? here : (arc.cast || []).map((nm) => PEOPLE[personIdx.get(nm)] || [nm, '', '', '', ''])).slice(0, 6);
    const cu = FY.cult.filter((x) => x[0] <= c).pop();
    const e = (window.RI_CODEX || {})[c] || {};
    const chips = [];
    if (e.d) chips.push(`<span class="sm-chip d"><b>死</b>${e.d.length} ${e.d.length > 1 ? 'deaths' : 'death'}</span>`);
    if (e.f) chips.push(`<span class="sm-chip"><b>新</b>${e.f.length} first seen</span>`);
    const f = fyAt(c);
    if (f.gu.length) chips.push(`<span class="sm-chip"><b>蛊</b>${f.gu.length} Gu gained</span>`);
    if (f.fights.length) chips.push(`<span class="sm-chip"><b>战</b>${f.fights.length} ${f.fights.length > 1 ? 'fights' : 'fight'}</span>`);
    return `<div class="sm">
      <p class="sm-k">${esc(arc.name)} · ${pos} of ${len}</p>
      <div class="dx-meter"><span style="width:${Math.round((pos / len) * 100)}%"></span></div>
      <p class="sm-story">${esc(arc.blurb)}</p>
      <ul class="sm-seals" aria-label="${here.length ? 'Linked to this chapter' : 'Central to this arc'}">${people.map((p) => `<li title="${esc([p[0], p[1], p[2], p[3]].filter(Boolean).join(' · '))}">${seal(p)}<span>${esc(p[0])}</span></li>`).join('')}</ul>
      <p class="sm-fy"><b>Fang Yuan</b> ${esc(cu ? cu[1].replace(/ · passes .*/, '').replace(/ · /g, ', ') : c < 5 ? 'not yet a Gu Master' : 'Rank 1')}${chips.length ? ` <span class="sm-chips">${chips.join('')}</span>` : ''}</p>
    </div>`;
  }

  // ---------------------------------------------------------------- codex & facts (names and facts only, nothing invented)
  const KIND = { gu: ['Gu', '蛊'], move: ['killer move', '招'], place: ['place', '地'], calamity: ['calamity', '劫'], plant: ['plant', '草'], race: ['race', '族'], '': ['', '新'] };
  function codexHtml(c) {
    const e = (window.RI_CODEX || {})[c];
    if (!e) return '';
    let i = 0;
    const chip = (cls, mark, label, sub) => `<li class="cx ${cls} rv" style="--i:${i++}"><b aria-hidden="true">${mark}</b>${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</li>`;
    let out = '';
    if (e.f) out += `<div class="cx-row"><span class="cx-k">First seen</span><ul>${e.f.map(([name, kind, mention]) => chip('cx-f', KIND[kind] ? KIND[kind][1] : '新', name, [KIND[kind] && KIND[kind][0], mention ? 'mentioned' : ''].filter(Boolean).join(' · '))).join('')}</ul></div>`;
    if (e.d) out += `<div class="cx-row"><span class="cx-k">Dies</span><ul>${e.d.map(([who, by]) => chip('cx-d', '死', who, by && !/^himself$/i.test(by) ? `by ${by}` : by ? 'by own hand' : '')).join('')}</ul></div>`;
    if (e.m) out += `<div class="cx-row"><span class="cx-k">Killer move</span><ul>${e.m.map(([mv]) => chip('cx-m', '招', mv, '')).join('')}</ul></div>`;
    return out + `<p class="dx-src rv" style="--i:${i}">Facts from the Reverend Insanity fandom wiki’s infoboxes.</p>`;
  }
  const listJoin = (a) => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  function factsLine(c, skip = new Set()) {
    const e = (window.RI_CODEX || {})[c] || {}, parts = [];
    let shot = '';
    const dead = new Set();
    if (e.d && e.d.length && !skip.has('dead')) {
      const byGroups = new Map();
      e.d.forEach(([who, by]) => { dead.add(who); const k = /^himself$/i.test(by) ? 'self' : by || ''; byGroups.set(k, [...(byGroups.get(k) || []), who]); });
      for (const [by, whos] of byGroups) parts.push(`${listJoin(whos)} ${whos.length > 1 ? 'die' : 'dies'}${by === 'self' ? ' by their own hand' : by ? ` at ${by}’s hand` : ''}.`);
      shot = 'skull';
    }
    if (e.f && e.f.length) {
      const named = e.f.filter((x) => !x[2]).map((x) => x[0]), mentioned = e.f.filter((x) => x[2]).map((x) => x[0]);
      if (skip.has('faces')) named.splice(0, named.length, ...named.filter((nm) => !personIdx.has(nm)));
      if (named.length) parts.push(`First seen here: ${listJoin(named.slice(0, 6))}${named.length > 6 ? ` and ${named.length - 6} more` : ''}.`);
      if (mentioned.length) parts.push(`First mentioned: ${listJoin(mentioned.slice(0, 4))}.`);
      if (!shot) shot = e.f.some((x) => x[1] === 'gu') ? 'swarm' : e.f.some((x) => x[1] === 'place') ? 'regions' : 'mask';
    }
    if (e.m && e.m.length) { parts.push(`Killer move named: ${listJoin(e.m.map((x) => x[0]).slice(0, 4))}.`); if (!shot) shot = 'blade'; }
    const fy = fyAt(c);
    if (fy.cult.length && !skip.has('rank')) { parts.unshift(`Fang Yuan reaches ${fy.cult[fy.cult.length - 1][1].replace(/ · passes /, ', passing ').replace(/ · /g, ', ')}.`); shot = shot || 'throne'; }
    if (fy.gu.length && !skip.has('gu')) { parts.push(`Fang Yuan obtains ${listJoin(fy.gu.slice(0, 4).map((g) => g[1] + (g[2] && g[2] !== 'N/A' ? ` (Rank ${g[2]})` : '')))}${fy.gu.length > 4 ? ` and ${fy.gu.length - 4} more` : ''}.`); shot = shot || 'swarm'; }
    if (fy.moves.length) { parts.push(`He ${fy.moves.some((m) => /self/i.test(m[4])) ? 'creates' : 'gains'} the killer move ${listJoin(fy.moves.slice(0, 3).map((m) => m[1]))}.`); shot = shot || 'blade'; }
    if (fy.fights.length && !skip.has('vs')) { parts.push(fy.fights.slice(0, 3).map((f) => `Against ${f[1].replace(/^(Nearly|About|Around|Several|Many|Over|Two|Three|Four|Five)\b/, (w) => w.toLowerCase())}: ${f[2].toLowerCase()}${f[4] ? ` (${f[4].toLowerCase()})` : ''}.`).join(' ')); shot = shot || 'blade'; }
    fy.born.forEach((x) => parts.push(`His split soul ${x[0]} is born (${x[3].toLowerCase()}).`));
    fy.died.forEach((x) => parts.push(`His split soul ${x[0]} dies.`));
    const fyMentioned = parts.some((x) => /Fang Yuan|^He |His split soul|^Against /.test(x)) || e.d && e.d.some((x) => x[1] === 'Fang Yuan');
    const people = (WHO[c] || []).map((i) => PEOPLE[i] && PEOPLE[i][0]).filter((nm) => nm && !dead.has(nm) && !(e.f || []).some((x) => x[0] === nm) && !(nm === 'Fang Yuan' && fyMentioned));
    if (people.length) { parts.push(`Also in the chapter: ${listJoin(people.slice(0, 5))}.`); if (!shot) shot = 'figure'; }
    if (!parts.length || (parts.length === 1 && people.length === 1 && people[0] === 'Fang Yuan')) return null;
    return { text: parts.join(' '), shot };
  }

  // ---------------------------------------------------------------- the dossier (per chapter, inside its end card)
  let lastTab = 'arc';
  const personIdx = new Map(PEOPLE.map((p, i) => [p[0], i]));
  function seal(p) {
    const zh = p[1] || '', init = zh ? zh[0] : p[0].split(/\s+/).map((w) => w[0]).join('').slice(0, 2);
    return `<b class="pp-seal${zh ? '' : ' latin'}" aria-hidden="true">${esc(init)}</b>`;
  }
  function personChip(p, i, muted) {
    const sub = [p[2], p[3]].filter(Boolean).join(' · ');
    return `<li class="pp rv${muted ? ' muted' : ''}" style="--i:${i}" title="${esc([p[0], p[1], sub, p[4]].filter(Boolean).join(' · '))}">${seal(p)}<span><em>${esc(p[0])}${p[1] ? ` <i>${esc(p[1])}</i>` : ''}</em>${sub ? `<small>${esc(sub)}</small>` : ''}</span></li>`;
  }
  function whoHtml(c) {
    const arc = arcOf(c);
    const here = (WHO[c] || []).map((i) => PEOPLE[i]).filter(Boolean);
    const hereSet = new Set(here.map((p) => p[0]));
    const cast = (arc.cast || []).filter((nm) => !hereSet.has(nm)).map((nm) => PEOPLE[personIdx.get(nm)] || [nm, '', '', '', '']);
    let i = 0, out = '';
    if (here.length) out += `<p class="dx-k rv" style="--i:${i++}">Linked to this chapter</p><ul class="pp-list">${here.map((p) => personChip(p, i++, false)).join('')}</ul>`;
    if (cast.length) out += `<p class="dx-k rv" style="--i:${i++}">${here.length ? 'Also central to' : 'Central to'} ${esc(arc.name)}</p><ul class="pp-list">${cast.map((p) => personChip(p, i++, true)).join('')}</ul>`;
    return out + `<p class="dx-src rv" style="--i:${i}">Linked when named in the chapter’s title, key moment, codex or a wiki citation. Faction and rank from the wiki’s infoboxes, as of their latest entry.</p>`;
  }
  function arcHtml(c) {
    const arc = arcOf(c), vol = volumeOf(c), arcLen = arc.to - arc.from + 1, pos = c - arc.from + 1, seen = progress().set;
    let bar = '';
    if (arcLen <= 140) for (let k = arc.from; k <= arc.to; k++) bar += `<a href="${chapterUrl(k)}" data-n="${k}" class="${seen[k] ? 'read' : ''}" ${k === c ? 'aria-current="page"' : ''} aria-label="Chapter ${k}" title="${k} · ${esc(T[k - 1])}${MARKS[k] ? ' — ' + esc(MARKS[k]) : ''}"></a>`;
    const pct = Math.round((pos / arcLen) * 100);
    return `<p class="dx-k rv" style="--i:0">Volume ${roman(vol.n)} · ${esc(vol.title)}</p>` +
      `<h3 class="dx-h rv" style="--i:1">${esc(arc.name)} <small>chapters ${arc.from}–${arc.to} · this is ${pos} of ${arcLen}</small></h3>` +
      `<div class="dx-meter rv" style="--i:2"><span style="width:${pct}%"></span></div>` +
      `<p class="dx-story rv" style="--i:3">${esc(arc.story || arc.blurb)}</p>` +
      (bar ? `<div class="cv-arc-bar rv" style="--i:4" aria-label="Chapters in this arc">${bar}</div>` : '') +
      `<p class="dx-src rv" style="--i:5">Arc and chapter lines are my own retellings, built from the official chapter titles and the <a href="https://reverend-insanity.fandom.com/" target="_blank" rel="noopener">Reverend Insanity fandom wiki</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA</a>). Facts, names and logs come from the wiki; no wording is copied. Only some chapters have hand-written beats.</p>`;
  }
  function countUp(el, to) {
    if (reduced) { el.textContent = to; return; }
    const t0 = performance.now();
    const tick = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / 900)); el.textContent = Math.round(to * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  function rankSpark(c) {
    const W = 320, H = 70, X = (k) => 4 + ((k - 1) / (TOTAL - 1)) * (W - 8), Y = (r) => H - 6 - (r / 9) * (H - 12);
    let d = `M${X(1)},${Y(0)}`, last = 0;
    S.climb.forEach((p) => { d += ` L${X(p.n).toFixed(1)},${Y(last).toFixed(1)} L${X(p.n).toFixed(1)},${Y(p.rank).toFixed(1)}`; last = p.rank; });
    d += ` L${X(TOTAL)},${Y(last).toFixed(1)}`;
    const cu = S.climb.filter((p) => p.n <= c).pop(), r = cu ? cu.rank : 0;
    return `<svg class="fy-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="fy-line" d="${d}" pathLength="1"/>` +
      `<line x1="${X(c)}" x2="${X(c)}" y1="2" y2="${H - 2}" class="fy-now" vector-effect="non-scaling-stroke"/></svg><span class="fy-dot-wrap" style="left:${(X(c) / W) * 100}%;top:${(Y(r) / H) * 100}%"><i class="fy-dot"></i></span>`;
  }
  function fyHtml(c) {
    const cu = FY.cult.filter((x) => x[0] <= c).pop();
    const cnt = (arr) => arr.filter((x) => x[0] <= c).length;
    const clones = FY.clones.filter((x) => x[1] <= c && (!x[2] || x[2] > c)).length;
    const f = fyAt(c);
    let i = 0;
    const stat = (label, v) => `<div class="fy-stat rv" style="--i:${i++}"><b data-count="${v}">0</b><span>${label}</span></div>`;
    let out = `<p class="dx-k rv" style="--i:${i++}">Fang Yuan at chapter ${c}</p>` +
      `<h3 class="dx-h rv" style="--i:${i++}">${esc(cu ? cu[1].replace(/ · passes .*/, '') : c < 5 ? 'Not yet a Gu Master' : 'Rank one')}<small>${cu ? `as of chapter ${cu[0]}` : 'before the Awakening Ceremony'}</small></h3>` +
      `<div class="fy-spark-box rv" style="--i:${i++}">${rankSpark(c)}</div>` +
      `<div class="fy-stats">${stat('Gu acquired', cnt(FY.gu))}${stat('killer moves', cnt(FY.moves))}${stat('fights logged', cnt(FY.fights))}${stat('split souls', clones)}</div>`;
    const ev = [];
    f.cult.forEach((x) => ev.push(['境', `Reaches ${x[1]}`]));
    f.gu.forEach((x) => ev.push(['蛊', `Obtains ${x[1]}`, [x[2] && x[2] !== 'N/A' ? `Rank ${x[2]}` : '', x[3] && x[3] !== 'N/A' ? x[3] : ''].filter(Boolean).join(' · ')]));
    f.moves.forEach((x) => ev.push(['招', `Killer move: ${x[1]}`, [x[2], x[3], x[4]].filter(Boolean).join(' · ')]));
    f.fights.forEach((x) => ev.push(['战', `Against ${x[1]}`, [x[2], FIGHT[x[3]] || x[3], x[4]].filter(Boolean).join(' · ')]));
    f.born.forEach((x) => ev.push(['魂', `Split soul ${x[0]} is born`, x[3]]));
    f.died.forEach((x) => ev.push(['死', `Split soul ${x[0]} dies`, '']));
    out += ev.length ? `<p class="dx-k rv" style="--i:${i++}">In this chapter</p><ul class="fy-ev">${ev.map(([m, t, sub]) => `<li class="rv" style="--i:${i++}"><b>${m}</b><span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></li>`).join('')}</ul>`
      : `<p class="dx-src rv" style="--i:${i++}">Nothing in the wiki’s logs changes for Fang Yuan in this chapter.</p>`;
    return out + `<p class="dx-src rv" style="--i:${i}">From the fandom wiki’s Fang Yuan logs (cultivation, Gu, fights, techniques, split souls). Totals count every logged entry up to this chapter, across rebirths.</p>`;
  }
  function dossierTabs(c) {
    const e = (window.RI_CODEX || {})[c];
    const whoN = (WHO[c] || []).length;
    const cxN = e ? (e.f || []).length + (e.d || []).length + (e.m || []).length : 0;
    const f = fyAt(c), fyN = f.cult.length + f.gu.length + f.fights.length + f.moves.length + f.born.length + f.died.length;
    return `<button role="tab" type="button" data-t="arc">Story so far</button>` +
      `<button role="tab" type="button" data-t="who">Who’s here${whoN ? ` <i>${whoN}</i>` : ''}</button>` +
      `<button role="tab" type="button" data-t="fy">Fang Yuan${fyN ? ` <i>${fyN}</i>` : ''}</button>` +
      (cxN ? `<button role="tab" type="button" data-t="cx">Codex <i>${cxN}</i></button>` : '');
  }
  function showTab(ep, t, animate = true) {
    const c = +ep.dataset.n, panel = ep.querySelector('.dx-panel'), tabs = ep.querySelector('.dx-tabs');
    if (!panel) return;
    if (!tabs.querySelector(`[data-t="${t}"]`)) t = 'arc';
    lastTab = t;
    tabs.querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === t));
    panel.innerHTML = t === 'who' ? whoHtml(c) : t === 'cx' ? codexHtml(c) : t === 'fy' ? fyHtml(c) : arcHtml(c);
    panel.querySelectorAll('[data-count]').forEach((el) => countUp(el, +el.dataset.count));
    panel.classList.remove('swap'); void panel.offsetWidth; if (animate) panel.classList.add('swap');
  }

  // ---------------------------------------------------------------- the strip: mount, append, trim
  let eps = [], panels = [], stops = new Map();
  function collect() { eps = [...stage.querySelectorAll('.ep')]; panels = [...stage.querySelectorAll('.pn')]; }
  function mount(ep) {
    stops.set(ep, window.RI_MOTIFS.animate(ep));
    ep.querySelector('.sc-more').addEventListener('toggle', (e) => { if (e.target.open) showTab(ep, lastTab, false); });
    layoutPour(ep);
  }
  function render(c) {
    stops.forEach((s) => s()); stops.clear();
    stage.innerHTML = epHtml(c, true);
    collect(); mount(eps[0]);
    current = null; setCurrent(eps[0]);
    requestAnimationFrame(frame);
  }
  function appendNext() {
    const last = eps[eps.length - 1], c = +last.dataset.n;
    if (c >= TOTAL) return;
    last.insertAdjacentHTML('afterend', epHtml(c + 1, false));
    collect(); mount(eps[eps.length - 1]);
    // keep the page light: drop chapters far above, without moving what you are looking at
    while (eps.length > 4 && eps[0].getBoundingClientRect().bottom < -innerHeight) {
      const h = eps[1].getBoundingClientRect().top - eps[0].getBoundingClientRect().top;
      const s = stops.get(eps[0]); if (s) s(); stops.delete(eps[0]);
      eps[0].remove(); collect();
      scrollBy(0, -h);
    }
  }

  // the yellow stream: from the splash, weaving past every panel, into the glass
  function layoutPour(ep) {
    const svg = ep.querySelector('.ep-pour'), W = ep.clientWidth, H = ep.offsetHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
    const pts = [];
    ep.querySelectorAll('.pn').forEach((p) => {
      const top = p.offsetTop, h = p.offsetHeight;
      if (p.classList.contains('ep-end')) {
        const g = p.querySelector('.ep-glass'), gb = g.getBoundingClientRect(), eb = ep.getBoundingClientRect();
        pts.push([gb.left - eb.left + gb.width / 2, gb.top - eb.top + gb.height * 0.2]);
      } else if (p.classList.contains('pn-splash')) {
        // the stream starts under the title, so it never runs through the words
        const hd = p.querySelector('.ep-head'), hb = hd.getBoundingClientRect(), eb = ep.getBoundingClientRect();
        pts.push([hb.left - eb.left + hb.width * 0.5, hb.bottom - eb.top + 24]);
      } else if (!p.classList.contains('pn-vol')) pts.push([W * +p.dataset.ax, top + h * 0.5]);
    });
    if (pts.length < 2) return;
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], dy = (y1 - y0) * 0.55;
      d += ` C${x0.toFixed(1)},${(y0 + dy).toFixed(1)} ${x1.toFixed(1)},${(y1 - dy).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
    }
    svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
    const path = svg.querySelector('.pour-fill');
    ep._pour = { path, len: path.getTotalLength(), y0: pts[0][1], y1: pts[pts.length - 1][1], drop: svg.querySelector('.pour-drop') };
  }
  let relayT = 0;
  const relayout = () => { clearTimeout(relayT); relayT = setTimeout(() => { eps.forEach(layoutPour); frame(); }, 120); };
  addEventListener('resize', relayout);
  document.fonts && document.fonts.ready.then(relayout);

  // ---------------------------------------------------------------- the frame loop: scroll, pointer and inertia
  let current = null, activePn = null, lastY = scrollY, vel = 0, raf = 0;
  let px = innerWidth / 2, py = innerHeight / 2;
  let lastMove = 0;
  addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; lastMove = performance.now(); }, { passive: true });
  function setCurrent(ep) {
    if (ep === current) return;
    current = ep;
    const c = +ep.dataset.n;
    if (c !== n || !history.state) { n = c; history.replaceState({ n }, '', chapterUrl(n)); }
    document.title = `Ch. ${n} · ${T[n - 1]} · Reverend Insanity in motion`;
    $('hud-n').textContent = `第${hanNum(n)}章`;
    $('hud-c').textContent = `${n} / ${TOTAL}`;
    $('hud-t').textContent = T[n - 1];
    const v = volumeOf(n);
    SND.mood(sceneOf(n).fx, ROOTS[v.n - 1]);
    markSeen(n);
  }
  function frame() {
    raf = 0;
    const vh = innerHeight, vw = innerWidth;
    // scroll velocity → the whole strip leans a little (eased)
    const dy = scrollY - lastY; lastY = scrollY;
    vel += (Math.max(-60, Math.min(60, dy)) - vel) * 0.18;
    if (!reduced) stage.style.setProperty('--vel', vel.toFixed(2));
    let best = null, bestD = 1e9, rbOn = false;
    for (const p of panels) {
      const r = p.getBoundingClientRect();
      if (r.bottom < -vh * 0.6 || r.top > vh * 1.6) { if (p._on) { p._on = false; p.classList.remove('on'); } continue; }
      if (!p._on) { p._on = true; p.classList.add('on'); }
      const st = p.style;
      const e = reduced ? 1 : clamp01((vh - r.top) / (vh * 0.62));                       // flies in from depth
      const x = reduced ? 0 : clamp01((vh * 0.18 - r.bottom) / (vh * 0.5));                // recedes past the top
      const d = reduced ? 1 : clamp01((vh * 1.02 - r.top) / (vh * 0.85));                 // engraving draws
      const t = reduced ? 1 : clamp01((vh * 0.86 - r.top) / (Math.min(r.height, vh) * 0.55)); // words rise
      const v = clamp01((vh - r.top) / (vh + r.height));                                  // passage, for parallax
      st.setProperty('--e', e.toFixed(3)); st.setProperty('--x', x.toFixed(3));
      st.setProperty('--d', d.toFixed(3)); st.setProperty('--t', t.toFixed(3)); st.setProperty('--v', v.toFixed(3));
      // pointer → each visible panel turns toward the cursor (eased), plus any drag spin with inertia
      const tl = p._tl || (p._tl = { rx: 0, ry: 0, spin: 0, sv: 0 });
      let tx = 0, ty = 0;
      if (fine && !reduced) {
        tx = Math.max(-1, Math.min(1, (px - vw / 2) / (vw / 2)));
        ty = Math.max(-1, Math.min(1, (py - (r.top + r.height / 2)) / vh));
      }
      tl.ry += (tx * 9 - tl.ry) * 0.08; tl.rx += (-ty * 6 - tl.rx) * 0.08;
      if (!tl.drag) { tl.spin += tl.sv; tl.sv *= 0.9; if (Math.abs(tl.sv) < 4) tl.spin += (Math.round(tl.spin / 360) * 360 - tl.spin) * 0.08; }   // a flick settles on a whole turn
      st.setProperty('--ry', tl.ry.toFixed(2) + 'deg'); st.setProperty('--spin', (tl.spin % 360).toFixed(2) + 'deg'); st.setProperty('--rx', tl.rx.toFixed(2) + 'deg');
      st.setProperty('--px', (tl.ry / 9).toFixed(3)); st.setProperty('--py', (tl.rx / 6).toFixed(3));
      if (p.dataset.hit && !p._hit && t > (p.dataset.hit === 'vs' ? 0.68 : 0.5)) { p._hit = true; hit(p); }
      if (p.dataset.hit === 'rebirth') { rebirthFx(p, r, vh); rbOn = true; }
      const dist = Math.abs(r.top + r.height / 2 - vh / 2);
      if (dist < bestD && !p.classList.contains('ep-end')) { bestD = dist; best = p; }
    }
    if (!rbOn && document.body.classList.contains('is-rebirth')) { document.body.classList.remove('is-rebirth'); veil.style.opacity = 0; }
    if (best && best !== activePn) {
      if (activePn) activePn.classList.remove('active');
      activePn = best; best.classList.add('active');
      if (best._seen !== true) { best._seen = true; SND.pluck(panels.indexOf(best) % 5); }
    }
    // which chapter you are in; pour and glass for the chapters on screen
    let curEp = eps[0];
    for (const ep of eps) {
      const r = ep.getBoundingClientRect();
      if (r.top <= vh * 0.45) curEp = ep;
      const P = ep._pour;
      if (!P || r.bottom < 0 || r.top > vh) continue;
      const head = vh * 0.62 - r.top;
      const f = reduced ? 1 : clamp01((head - P.y0) / Math.max(1, P.y1 - P.y0));
      ep.style.setProperty('--pour', f.toFixed(4));
      const pt = P.path.getPointAtLength(f * P.len);
      P.drop.setAttribute('cx', pt.x.toFixed(1)); P.drop.setAttribute('cy', pt.y.toFixed(1));
      ep.classList.toggle('is-poured', f > 0.995);
    }
    setCurrent(curEp);
    const r = curEp.getBoundingClientRect();
    $('prog').style.transform = `scaleX(${clamp01(-r.top / Math.max(1, r.height - vh)).toFixed(4)})`;
    document.body.classList.toggle('is-rolling', scrollY > 60);
    // the strip never ends: the next chapter arrives before you reach the bottom
    const lastEp = eps[eps.length - 1];
    if (lastEp.getBoundingClientRect().bottom < vh * 2.2 && !busy) appendNext();
    // keep animating while anything is still easing
    if (Math.abs(vel) > 0.05 || panels.some((p) => p._on && p._tl && (Math.abs(p._tl.sv) > 0.01 || Math.abs(p._tl.spin % 360) > 0.05)) || performance.now() - lastMove < 1800) raf = requestAnimationFrame(frame);
  }
  const kick2 = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', kick2, { passive: true });
  addEventListener('pointermove', kick2, { passive: true });

  // ---------------------------------------------------------------- impacts: event panels land with a sound and a jolt
  function jolt(px2 = 7) {
    if (reduced) return;
    document.body.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-px2}px,${px2 / 2}px)` }, { transform: `translate(${px2 * 0.7}px,${-px2 * 0.6}px)` }, { transform: `translate(${-px2 * 0.3}px,${px2 * 0.2}px)` }, { transform: 'translate(0,0)' }], { duration: 340, easing: 'ease-out' });
  }
  function hit(p) {
    const k = p.dataset.hit;
    if (k === 'vs') { SND.thud(); jolt(9); p.classList.add('is-hit'); }
    else if (k === 'dead') { SND.drum(); jolt(5); }
    else if (k === 'rank') { SND.gong(); }
    else if (k === 'gu') p.querySelectorAll('.gu-card').forEach((_, i) => SND.flick(i * 0.09));
    else if (k === 'faces') p.querySelectorAll('.face').forEach((_, i) => setTimeout(() => SND.pluck(i + 2), i * 110));
    else if (k === 'arc') SND.gong();
  }
  // while a rebirth panel is on screen the page turns sepia and the clock ticks backwards with the scroll
  let rbTick = 0;
  const veil = document.querySelector('.rb-veil');
  function rebirthFx(p, r, vh) {
    const k = clamp01(1 - Math.abs(r.top + r.height / 2 - vh / 2) / (vh * 0.7));
    veil.style.opacity = (k * 0.6).toFixed(3);   // only the veil changes per frame (a variable on <body> would restyle everything)
    if ((k > 0.05) !== document.body.classList.contains('is-rebirth')) document.body.classList.toggle('is-rebirth', k > 0.05);
    const step = Math.floor((1 - (r.top + r.height) / (vh + r.height)) * 40);
    if (k > 0.3 && step !== rbTick) { rbTick = step; SND.tick(step % 5 === 0); }
  }

  // ---------------------------------------------------------------- drag an illustration to spin it in 3D; click to wake it
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    const w = e.target.closest('[data-wake]');
    if (!w || e.button !== 0) return;
    const p = w.closest('.pn');
    p._tl = p._tl || { rx: 0, ry: 0, spin: 0, sv: 0 };
    drag = { p, x0: e.clientX, x: e.clientX, moved: false, id: e.pointerId };
    p._tl.drag = true; w.setPointerCapture(e.pointerId);
    e.stopPropagation();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; drag.x = e.clientX;
    if (Math.abs(e.clientX - drag.x0) > 4) drag.moved = true;
    const tl = drag.p._tl; tl.spin += dx * 0.45; tl.sv = dx * 0.45; kick2();
  });
  const endDrag = (e) => {
    if (!drag) return;
    const { p, moved } = drag; p._tl.drag = false; drag = null;
    if (!moved) wake(e.clientX, e.clientY, p);
    kick2();
  };
  stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);

  function wake(x, y, p) {
    const svg = p && p.querySelector('.ri-motif');
    if (!svg) return;
    svg.classList.remove('is-act'); void svg.getBoundingClientRect(); svg.classList.add('is-act');
    document.body.classList.add('has-woken');
    clearTimeout(wake.t); wake.t = setTimeout(() => svg.classList.remove('is-act'), 1400);
    fx.burst(x, y, 60);
    SND.gong();
    const m = (svg.className.baseVal.match(/ri-m-(\w+)/) || [])[1] || '';
    if (reduced) return;
    const ring = document.createElement('div'); ring.className = 'cv-shock';
    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    document.body.append(ring); setTimeout(() => ring.remove(), 1100);
    const tl = p._tl || (p._tl = { rx: 0, ry: 0, spin: 0, sv: 0 }); tl.sv = 34; kick2();   // a full flourish of a turn
    if (m === 'cicada' || m === 'formation') { fx.rewind(true); document.body.classList.add('is-ripple'); setTimeout(() => { fx.rewind(false); document.body.classList.remove('is-ripple'); }, 700); }
    if (m === 'lightning' || m === 'blade') fx.strike();
    if (VIOLENT.has(m)) document.body.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(5px,-4px)' }, { transform: 'translate(0,0)' }], { duration: 320 });
  }

  // ---------------------------------------------------------------- clicks inside the strip
  stage.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-n]');
    if (a && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      const to = +a.dataset.n, ep = stage.querySelector(`.ep[data-n="${to}"]`);
      if (ep) scrollTo({ top: ep.getBoundingClientRect().top + scrollY, behavior: reduced ? 'auto' : 'smooth' });
      else go(to);
      return;
    }
    const card = e.target.closest('[data-flip]');
    if (card) { card.classList.toggle('is-flipped'); SND.flick(); return; }
    const tab = e.target.closest('.dx-tabs [data-t]');
    if (tab) { showTab(tab.closest('.ep'), tab.dataset.t); return; }
    if (e.target.closest('[data-random]')) go(1 + Math.floor(Math.random() * TOTAL));
  });

  // ---------------------------------------------------------------- jumping chapters: an ink-brush wipe, then a fresh strip
  function inkWipe(dir, mid) {
    const w = $('wipe'), ink = $('wipe-ink'), fill = $('wipe-fill');
    if (reduced) { mid(); return; }
    w.classList.toggle('rev', dir < 0);
    ink.style.stroke = RED.ink; fill.style.stroke = RED.bg;
    const o = { duration: 520, easing: 'cubic-bezier(.7, 0, .3, 1)', fill: 'forwards' };
    ink.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], o);
    fill.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { ...o, delay: 45 }).onfinish = () => {
      mid();
      fill.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -1 }], { ...o, delay: 60 });
      ink.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -1 }], { ...o, delay: 150 });
    };
  }
  function go(to, opts = {}) {
    to = clamp(to);
    if (busy || (to === n && scrollY < 10)) return;
    busy = true; stopCinema();
    SND.whoosh();
    inkWipe(to >= n ? 1 : -1, () => {
      n = to;
      if (!opts.pop) history.pushState({ n }, '', chapterUrl(n));
      scrollTo({ top: 0, behavior: 'instant' });
      lastY = 0;
      render(n);
      busy = false;
    });
  }
  addEventListener('popstate', () => go(+(new URLSearchParams(location.search).get('n') || 1), { pop: true }));
  $('prev').addEventListener('click', (e) => { e.preventDefault(); go(n - 1); });
  $('next').addEventListener('click', (e) => {
    e.preventDefault();
    const ep = stage.querySelector(`.ep[data-n="${n + 1}"]`);
    if (ep) scrollTo({ top: ep.getBoundingClientRect().top + scrollY, behavior: reduced ? 'auto' : 'smooth' }); else go(n + 1);
  });

  // ---------------------------------------------------------------- keyboard: space / ↓ next panel, ↑ previous, ← → chapters
  // the scroll position that centres a panel (tall panels: their middle)
  function panelTarget(p) { const r = p.getBoundingClientRect(); return Math.max(0, r.top + scrollY + (r.height - innerHeight) / 2); }
  function step(dir) {
    const list = panels.filter((p) => !p.classList.contains('ep-end') || dir > 0);
    const y = scrollY + 4;
    const target = dir > 0 ? list.find((p) => panelTarget(p) > y + 8) : [...list].reverse().find((p) => panelTarget(p) < y - 8);
    if (target) scrollTo({ top: panelTarget(target), behavior: reduced ? 'auto' : 'smooth' });
    else if (dir < 0 && n > 1) go(n - 1);
  }
  addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, summary') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); openJump(); return; }
    if (!$('keys').hidden && e.key !== 'Escape' && e.key !== '?') return;
    if (e.key === 'ArrowRight') { e.preventDefault(); $('next').click(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(n - 1); }
    else if (e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); stopCinema(); step(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); stopCinema(); step(-1); }
    else if (e.key === 'c' || e.key === 'C') toggleCinema();
    else if (e.key === 's' || e.key === 'S') $('sound').click();
    else if (e.key === '?') toggleKeys();
    else if (e.key === 'Escape') { toggleKeys(false); stopCinema(); }
    else if ((e.key === 'r' || e.key === 'R') && !e.repeat) startHold();
    else if (e.key === 'w' || e.key === 'W') { if (activePn && activePn.querySelector('.ri-motif')) { const b = activePn.querySelector('.ri-motif').getBoundingClientRect(); wake(b.left + b.width / 2, b.top + b.height / 2, activePn); } }
  });
  addEventListener('keyup', (e) => { if (e.key === 'r' || e.key === 'R') endHold(); });

  // ---------------------------------------------------------------- hold to rewind (the Spring Autumn Cicada)
  let holdT = 0, holdRaf = 0, holding = false;
  function startHold() {
    if (holding || n === 1) return;
    holding = true; holdT = performance.now();
    const loop = (t) => {
      if (!holding) return;
      const p = Math.min(1, (t - holdT) / 1100);
      cur.hold(p);
      if (p > 0.18 && !document.body.classList.contains('is-rewind')) { document.body.classList.add('is-rewind'); fx.rewind(true); SND.rewind(true); }
      if (p >= 1) { endHold(); go(n - 1); return; }
      holdRaf = requestAnimationFrame(loop);
    };
    holdRaf = requestAnimationFrame(loop);
  }
  function endHold() { holding = false; cancelAnimationFrame(holdRaf); cur.hold(0); document.body.classList.remove('is-rewind'); fx.rewind(false); SND.rewind(false); }
  document.addEventListener('pointerdown', (e) => {
    // hold on the empty red (not on art, text or controls)
    if (e.button !== 0 || e.pointerType === 'touch' || e.target.closest('a, button, summary, details, .nb, .ep-end, .ri-bar, .wt-hud, [data-wake]')) return;
    startHold();
  });
  addEventListener('pointerup', endHold); addEventListener('pointercancel', endHold); addEventListener('blur', endHold);

  // swipe sideways between chapters on touch screens
  let sx = 0, sy = 0, st0 = 0;
  addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st0 = Date.now(); }, { passive: true });
  addEventListener('touchend', (e) => {
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Date.now() - st0 < 600 && Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 1.8 && !e.target.closest('[data-wake]')) { dx < 0 ? $('next').click() : go(n - 1); }
  }, { passive: true });

  // ---------------------------------------------------------------- "Experience": the strip scrolls itself, chapter after chapter
  let cinema = false, cinemaT = 0;
  const bar = $('cinema-bar');
  function toggleCinema() { cinema ? stopCinema() : startCinema(); }
  // glide to each panel, hold it long enough to read (longer for more words), then move on, chapter after chapter
  function startCinema() {
    cinema = true; $('cinema').setAttribute('aria-pressed', 'true'); document.body.classList.add('cinema');
    let phase = 'pick', target = null, holdUntil = 0, from = 0, to = 0, t0 = 0;
    const glide = (t) => Math.min(1, (t - t0) / 1300);
    const tick = (t) => {
      if (!cinema) return;
      if (!busy) {
        if (phase === 'pick') {
          const y = scrollY + 4;
          target = panels.find((p) => panelTarget(p) > y + 8);
          if (target) { from = scrollY; to = panelTarget(target); t0 = t; phase = 'glide'; }
        } else if (phase === 'glide') {
          const k = glide(t), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
          scrollTo(0, from + (to - from) * e);
          if (k >= 1) {
            const wordsN = target.querySelectorAll('.sw').length + target.querySelectorAll('.gu-card, .face, .arc-card').length * 4;
            holdUntil = t + (reduced ? 2500 : 1700 + Math.min(9000, wordsN * 140));
            phase = 'hold';
          }
        } else if (phase === 'hold' && t > holdUntil) phase = 'pick';
      }
      bar.style.width = ((n - 1) / (TOTAL - 1) * 100) + '%';
      cinemaT = requestAnimationFrame(tick);
    };
    cinemaT = requestAnimationFrame(tick);
  }
  function stopCinema() { if (!cinema) return; cinema = false; cancelAnimationFrame(cinemaT); bar.style.width = '0'; $('cinema').setAttribute('aria-pressed', 'false'); document.body.classList.remove('cinema'); }
  $('cinema').addEventListener('click', toggleCinema);
  addEventListener('wheel', () => cinema && stopCinema(), { passive: true });
  addEventListener('touchstart', () => cinema && stopCinema(), { passive: true });

  // sound toggle (browsers only allow audio after a click, so a remembered "on" waits for the first one)
  const sBtn = $('sound');
  const paintSound = () => { sBtn.setAttribute('aria-pressed', SND.on); sBtn.textContent = SND.on ? 'Sound on' : 'Sound off'; };
  sBtn.addEventListener('click', () => { SND.set(!SND.on); paintSound(); });
  if (SND.wanted()) {
    sBtn.textContent = 'Sound · tap';
    const first = () => { if (!SND.on) { SND.set(true); paintSound(); } removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true); };
    addEventListener('pointerdown', first, true); addEventListener('keydown', first, true);
  }

  // magnetic controls: pills lean toward a nearby cursor
  if (fine && !reduced) {
    addEventListener('pointermove', (e) => {
      document.querySelectorAll('.ri-pill, .wt-hud a').forEach((b) => {
        const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), R = Math.max(r.width, r.height) * 1.1;
        b.style.translate = d < R ? `${(dx * 0.22).toFixed(1)}px ${(dy * 0.3).toFixed(1)}px` : '';
      });
    }, { passive: true });
  }

  // ---------------------------------------------------------------- jump: "/" or the HUD opens a search over every title
  const jump = $('jump'), jq = $('jump-q'), jl = $('jump-list');
  let jsel = 0, jres = [];
  function openJump() {
    jump.hidden = false; jq.value = ''; renderJump(); jq.focus();
    document.body.classList.add('is-jumping');
  }
  function closeJump() { jump.hidden = true; document.body.classList.remove('is-jumping'); }
  function renderJump() {
    const q = jq.value.trim().toLowerCase();
    if (/^\d+$/.test(q)) jres = [clamp(+q)];
    else if (!q) jres = [n, ...S.rebirths.map((r) => r.n), ...S.volumes.map((v) => v.from)].filter((v, i, a) => a.indexOf(v) === i).slice(0, 12);
    else { jres = []; for (let i = 0; i < TOTAL && jres.length < 40; i++) if (T[i].toLowerCase().includes(q) || (MARKS[i + 1] || '').toLowerCase().includes(q)) jres.push(i + 1); }
    jsel = 0;
    jl.innerHTML = jres.length ? jres.map((c, i) => `<li role="option" id="jo-${c}" aria-selected="${i === 0}" data-c="${c}"><b>${c}</b><span>${esc(T[c - 1])}${MARKS[c] ? `<small>${esc(MARKS[c])}</small>` : ''}</span><i>${esc(volumeOf(c).short)}</i></li>`).join('')
      : '<li class="jump-none">No chapter title matches.</li>';
    jq.setAttribute('aria-activedescendant', jres.length ? `jo-${jres[0]}` : '');
  }
  function moveJump(d) {
    if (!jres.length) return;
    jsel = (jsel + d + jres.length) % jres.length;
    jl.querySelectorAll('li').forEach((li, i) => li.setAttribute('aria-selected', i === jsel));
    const li = jl.children[jsel]; li.scrollIntoView({ block: 'nearest' }); jq.setAttribute('aria-activedescendant', li.id);
  }
  function pickJump(c) { closeJump(); const ep = stage.querySelector(`.ep[data-n="${c}"]`); if (ep) scrollTo({ top: ep.getBoundingClientRect().top + scrollY, behavior: reduced ? 'auto' : 'smooth' }); else go(c); }
  jq.addEventListener('input', renderJump);
  jq.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveJump(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveJump(-1); }
    else if (e.key === 'Enter' && jres.length) { e.preventDefault(); pickJump(jres[jsel]); }
    else if (e.key === 'Escape') { e.preventDefault(); closeJump(); }
  });
  jl.addEventListener('click', (e) => { const li = e.target.closest('[data-c]'); if (li) pickJump(+li.dataset.c); });
  jump.addEventListener('click', (e) => { if (e.target === jump) closeJump(); });
  $('hud-open').addEventListener('click', openJump);

  // controls overlay
  function toggleKeys(force) {
    const k = $('keys'), show = force ?? k.hidden;
    k.hidden = !show;
    if (show) $('keys-close').focus();
  }
  $('keys-close').addEventListener('click', () => toggleKeys(false));
  $('keys').addEventListener('click', (e) => { if (e.target.id === 'keys') toggleKeys(false); });
  $('help').addEventListener('click', () => toggleKeys(true));

  addEventListener('scroll', () => document.querySelector('.ri-bar').classList.toggle('solid', scrollY > 40), { passive: true });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  history.replaceState({ n }, '', chapterUrl(n));
  render(n);
})();
