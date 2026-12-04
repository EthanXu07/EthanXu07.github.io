// The chapter viewer: /reverend-insanity/chapter/?n=1 … ?n=2334
// One animated scene per chapter. Chapters change in place (history.pushState) with an ink-brush wipe.
(function () {
  const { S, T, TOTAL, MARKS, markFor, BOOK_URL, volumeOf, arcOf, clamp, roman, esc, sceneOf, themeFor, applyTheme, markSeen, progress, chapterUrl } = window.RI;
  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), num = $('num'), han = $('han');
  const fx = new window.RI_FX($('fx'));
  const cur = window.RI.cursor();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SND = window.RI_SOUND;
  const NOTES = window.RI_NOTES || {}, PEOPLE = window.RI_PEOPLE || [], WHO = window.RI_WHO || {};
  const FY = window.RI_FY || { cult: [], gu: [], fights: [], moves: [], clones: [] };
  const FIGHT = { Fi: 'fight', Fled: 'fled', Sp: 'spar', C: 'contest', T: 'trick', A: 'assassination' };
  const fyAt = (c) => ({
    cult: FY.cult.filter((x) => x[0] === c), gu: FY.gu.filter((x) => x[0] === c), fights: FY.fights.filter((x) => x[0] === c), moves: FY.moves.filter((x) => x[0] === c),
    born: FY.clones.filter((x) => x[1] === c), died: FY.clones.filter((x) => x[2] === c),
  });
  const ROOTS = [146.83, 174.61, 196, 220, 130.81, 164.81];   // D, F, G, A, C, E: one key per volume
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
  let beat = 0, beats = [], stopMotif = null, busy = false;

  // ---------------------------------------------------------------- render one chapter
  function render(withBeat = 0) {
    const vol = volumeOf(n), arc = arcOf(n), title = T[n - 1], data = S.beats[n];
    const sc = sceneOf(n), th = themeFor(n);
    applyTheme(th);
    fx.set(sc.fx, { ink: th.ink, paper: th.paper, accent: th.accent });
    document.title = `Ch. ${n} · ${title} · Reverend Insanity in motion`;
    num.textContent = n;
    han.textContent = vol.han || '';
    // Every chapter plays a short sequence. Hand-written beats where they exist; otherwise the arc's story so far,
    // this chapter's key moment, and the next key moment, each labelled with its chapter. Every beat carries a shot:
    // the scene of the chapter it is about (the opening beat always shows this chapter's own scene).
    const mk = data ? null : markFor(n);
    const link = (c) => `<a href="${chapterUrl(c)}" data-n="${c}">ch. ${c}</a>`;
    if (data) {
      beats = data.beats.map((t, i) => ({ k: 'This chapter', t, shot: S.shots[n] ? S.shots[n][i] || S.shots[n][S.shots[n].length - 1] : sc.motif, fx: S.weather[n] && S.weather[n][i] }));
      if (NOTES[n]) beats.push({ k: 'From the wiki · this chapter', t: NOTES[n], shot: beats[beats.length - 1].shot, wiki: 1 });
    } else {
      beats = [];
      // the latest key moment strictly before this chapter, inside the same arc
      const pm = n > arc.from ? markFor(n - 1) : null;
      const prevAt = pm && pm.at >= arc.from ? pm.at : 0, here = MARKS[n] ? n : 0;
      if (prevAt) beats.push({ k: `Story so far · from ${link(prevAt)}`, t: MARKS[prevAt], about: prevAt });
      if (here) beats.push({ k: 'Key moment · this chapter', t: MARKS[n], about: n });
      const fl = factsLine(n);
      if (fl) beats.push({ k: 'In this chapter · from the codex', t: fl.text, about: n, shotOverride: fl.shot });
      if (NOTES[n]) beats.push({ k: 'From the wiki · this chapter', t: NOTES[n], about: n, wiki: 1 });
      if (mk.next) beats.push({ k: `Next · ${link(mk.next)}`, t: MARKS[mk.next], about: mk.next });
      const open = here ? beats.findIndex((b) => b.about === n) : 0;
      beats.forEach((b, i) => { b.shot = b.shotOverride || (i === open || b.about === n ? sc.motif : sceneOf(b.about).motif); });
      if (!withBeat) withBeat = Math.max(0, open);
    }
    beat = Math.min(withBeat, Math.max(0, beats.length - 1));

    beat = 0;
    const words = (txt, cls = '') => {
      const ws = txt.split(/\s+/);
      return ws.map((w, i) => `<span class="sw${cls}" style="--wi:${i};--wn:${ws.length}"><span>${esc(w)}</span></span>`).join(' ');
    };
    const seal = `第${hanNum(n)}章`;
    const art = (motif, i) => `<div class="sc-art"><div class="sc-tilt"><div class="sc-cam">${window.RI_MOTIFS.svg(motif, n + i, reduced ? '' : 'ri-scrub')}</div></div>` +
      `<button type="button" class="sc-wake" data-wake="${i}" aria-label="Wake the illustration" data-cursor="wake"></button></div>`;
    const nextN = Math.min(TOTAL, n + 1);
    stage.innerHTML = `
      <section class="sc sc-title" data-sc="0" data-fx="${sc.fx}" style="--vh:150">
        <div class="sc-pin">
          ${art(sc.motif, 0)}
          <div class="sc-copy">
            <p class="sc-k"><a href="/reverend-insanity/#vol-${vol.n}">Vol. ${roman(vol.n)} · ${esc(vol.short)}</a> · Chapter ${n} of ${TOTAL}${n === arc.from ? ` · <b>New arc: ${esc(arc.name)}</b>` : ''}</p>
            <h1 class="sc-title-h">${words(title)}</h1>
            <svg class="cv-brush" viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true"><path d="M4,15 C60,6 110,20 170,11 S260,8 296,13" pathLength="1"/></svg>
            <p class="sc-hint">Scroll <i></i></p>
          </div>
          <span class="cv-seal sc-seal" aria-hidden="true">${seal}</span>
        </div>
      </section>
      ${beats.map((b, i) => `
      <section class="sc sc-beat${b.wiki ? ' is-wiki' : ''}" data-sc="${i + 1}" data-fx="${b.fx || ''}" style="--vh:${Math.min(190, 140 + b.t.length / 4)}">
        <div class="sc-pin">
          ${art(b.shot, i + 1)}
          <div class="sc-copy">
            <p class="sc-k">${b.k}</p>
            <p class="sc-line${data ? '' : ' is-mark'}">${words(b.t)}</p>
          </div>
          <p class="sc-count" aria-hidden="true"><b>${String(i + 1).padStart(2, '0')}</b> / ${String(beats.length).padStart(2, '0')}</p>
        </div>
      </section>`).join('')}
      <section class="sc-end" data-sc="${beats.length + 1}">
        <div class="sc-end-in">
          ${summaryHtml(n)}
          <details class="sc-more" id="more">
            <summary data-cursor="open">Everything about this chapter</summary>
            <section class="dx" id="dx" aria-label="About this chapter">
              <div class="dx-tabs" role="tablist" id="dx-tabs">${dossierTabs(n)}</div>
              <div class="dx-panel" id="dx-panel" role="tabpanel"></div>
            </section>
          </details>
          ${n < TOTAL ? `<a class="sc-next" href="${chapterUrl(nextN)}" data-n="${nextN}" data-cursor="next" style="--bg2:${themeFor(nextN).bg}">
            <span class="sc-next-k">Next · Chapter ${nextN}</span><span class="sc-next-t">${esc(T[nextN - 1])}</span>
            <span class="sc-next-art" aria-hidden="true">${window.RI_MOTIFS.svg(sceneOf(nextN).motif, nextN)}</span><span class="sc-next-go" aria-hidden="true">→</span></a>` : '<p class="sc-k">The end of the translated novel.</p>'}
          <div class="cv-links">
            <a class="ri-pill" href="${BOOK_URL}" target="_blank" rel="noopener" data-cursor="read">Read it on Webnovel ↗</a>
            <button class="ri-pill ghost" type="button" id="random" data-cursor="dice">Random chapter</button>
          </div>
        </div>
      </section>`;

    if (stopMotif) stopMotif();
    stopMotif = window.RI_MOTIFS.animate(stage);
    scenes = [...stage.querySelectorAll('.sc')];
    activeSc = -1;
    showTab(lastTab && $('dx-tabs').querySelector(`[data-t="${lastTab}"]`) ? lastTab : 'arc', false);
    SND.mood(sc.fx, ROOTS[vol.n - 1]);
    updateDock();
    markSeen(n);
    drawRead();
    requestAnimationFrame(onScroll);
  }

  // ---------------------------------------------------------------- the closing card: concise facts, full dossier on demand
  function summaryHtml(c) {
    const arc = arcOf(c), pos = c - arc.from + 1, len = arc.to - arc.from + 1;
    const here = (WHO[c] || []).map((i) => PEOPLE[i]).filter(Boolean);
    const people = (here.length ? here : (arc.cast || []).map((nm) => PEOPLE[personIdx.get(nm)] || [nm, '', '', '', ''])).slice(0, 6);
    const cur = FY.cult.filter((x) => x[0] <= c).pop();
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
      <p class="sm-fy"><b>Fang Yuan</b> ${esc(cur ? cur[1].replace(/ · passes .*/, '').replace(/ · /g, ', ') : c < 5 ? 'not yet a Gu Master' : 'Rank 1')}${chips.length ? ` <span class="sm-chips">${chips.join('')}</span>` : ''}</p>
    </div>`;
  }

  // ---------------------------------------------------------------- scroll engine: every scene is pinned; scroll scrubs it
  let scenes = [], activeSc = -1, scrollRaf = 0;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  function onScroll() {
    scrollRaf = 0;
    const vh = innerHeight;
    let best = -1;
    const L = vh * 0.6;                                  // crossfade length: scene i exits while scene i+1 enters
    scenes.forEach((secEl, i) => {
      const r = secEl.getBoundingClientRect(), s = -r.top, H = r.height;
      const e = i === 0 ? 1 : clamp01((s + L) / L);       // enter 0 → 1 (same scroll as the previous scene's exit)
      const x = clamp01((s - (H - L)) / L);                // exit 0 → 1
      const d = clamp01((s + L) / (H * 0.5));              // the engraving draws itself
      const t = i === 0 ? 1 : clamp01((s + L * 0.25) / (H * 0.32)); // words rise once the cut has mostly landed
      const st = secEl.style;
      st.setProperty('--e', reduced ? (e > 0.5 ? 1 : 0) : e.toFixed(3));
      st.setProperty('--x', reduced ? (x > 0.5 ? 1 : 0) : x.toFixed(3));
      st.setProperty('--d', reduced ? 1 : d.toFixed(3));
      st.setProperty('--t', reduced ? 1 : t.toFixed(3));
      st.setProperty('--p', clamp01((s + L) / (H + L)).toFixed(3));
      secEl.classList.toggle('on', e > 0 && x < 1);
      if ((i === 0 || s >= -L * 0.5) && s < H - L * 0.5) best = i;
    });
    document.body.classList.toggle('is-rolling', scrollY > 60);
    if (best !== activeSc && best >= 0) setActive(best);
  }
  function setActive(i) {
    activeSc = i;
    scenes.forEach((el, k) => el.classList.toggle('active', k === i));
    const el = scenes[i];
    const fxName = el.dataset.fx || sceneOf(n).fx;
    fx.set(fxName);
    if (i > 0) SND.pluck(i + (n % 3));
    beat = Math.max(0, i - 1);
  }
  addEventListener('scroll', () => { if (!scrollRaf) scrollRaf = requestAnimationFrame(onScroll); }, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(onScroll));
  // scroll to a scene's "held" point (art drawn, words in) or onward to the next chapter
  function sceneTarget(i) {
    const el = scenes[i] || stage.querySelector('.sc-end');
    if (!el) return 0;
    const top = el.getBoundingClientRect().top + scrollY;
    return el.classList.contains('sc') ? top + (el.offsetHeight - innerHeight) * 0.62 : top;
  }
  function next() {
    const i = Math.max(0, activeSc);
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) { if (n < TOTAL) go(n + 1); return; }
    const cur = sceneTarget(i);
    const target = i > 0 && cur > scrollY + 40 ? cur : sceneTarget(i + 1);
    scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' });
  }
  function prev() {
    const i = Math.max(0, activeSc);
    if (scrollY < 8) { if (n > 1) go(n - 1); return; }
    scrollTo({ top: i > 0 ? sceneTarget(i - 1) : 0, behavior: reduced ? 'auto' : 'smooth' });
  }

  // ---------------------------------------------------------------- codex: what the wiki's infoboxes record for this chapter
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

  // A factual sentence for the chapter from the codex and the linked characters (no invention: names and facts only)
  const listJoin = (a) => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  function factsLine(c) {
    const e = (window.RI_CODEX || {})[c] || {}, parts = [];
    let shot = '';
    const dead = new Set();
    if (e.d && e.d.length) {
      const byGroups = new Map();
      e.d.forEach(([who, by]) => { dead.add(who); const k = /^himself$/i.test(by) ? 'self' : by || ''; byGroups.set(k, [...(byGroups.get(k) || []), who]); });
      for (const [by, whos] of byGroups) parts.push(`${listJoin(whos)} ${whos.length > 1 ? 'die' : 'dies'}${by === 'self' ? ' by their own hand' : by ? ` at ${by}’s hand` : ''}.`);
      shot = 'skull';
    }
    if (e.f && e.f.length) {
      const named = e.f.filter((x) => !x[2]).map((x) => x[0]), mentioned = e.f.filter((x) => x[2]).map((x) => x[0]);
      if (named.length) parts.push(`First seen here: ${listJoin(named.slice(0, 6))}${named.length > 6 ? ` and ${named.length - 6} more` : ''}.`);
      if (mentioned.length) parts.push(`First mentioned: ${listJoin(mentioned.slice(0, 4))}.`);
      if (!shot) shot = e.f.some((x) => x[1] === 'gu') ? 'swarm' : e.f.some((x) => x[1] === 'place') ? 'regions' : 'mask';
    }
    if (e.m && e.m.length) { parts.push(`Killer move named: ${listJoin(e.m.map((x) => x[0]).slice(0, 4))}.`); if (!shot) shot = 'blade'; }
    const fy = fyAt(c);
    if (fy.cult.length) { parts.unshift(`Fang Yuan reaches ${fy.cult[fy.cult.length - 1][1].replace(/ · passes /, ', passing ').replace(/ · /g, ', ')}.`); shot = shot || 'throne'; }
    if (fy.gu.length) { parts.push(`Fang Yuan obtains ${listJoin(fy.gu.slice(0, 4).map((g) => g[1] + (g[2] && g[2] !== 'N/A' ? ` (Rank ${g[2]})` : '')))}${fy.gu.length > 4 ? ` and ${fy.gu.length - 4} more` : ''}.`); shot = shot || 'swarm'; }
    if (fy.moves.length) { parts.push(`He ${fy.moves.some((m) => /self/i.test(m[4])) ? 'creates' : 'gains'} the killer move ${listJoin(fy.moves.slice(0, 3).map((m) => m[1]))}.`); shot = shot || 'blade'; }
    if (fy.fights.length) { parts.push(fy.fights.slice(0, 3).map((f) => `Against ${f[1].replace(/^(Nearly|About|Around|Several|Many|Over|Two|Three|Four|Five)\b/, (w) => w.toLowerCase())}: ${f[2].toLowerCase()}${f[4] ? ` (${f[4].toLowerCase()})` : ''}.`).join(' ')); shot = shot || 'blade'; }
    fy.born.forEach((x) => parts.push(`His split soul ${x[0]} is born (${x[3].toLowerCase()}).`));
    fy.died.forEach((x) => parts.push(`His split soul ${x[0]} dies.`));
    const fyMentioned = parts.some((x) => /Fang Yuan|^He |His split soul|^Against /.test(x)) || e.d && e.d.some((x) => x[1] === 'Fang Yuan');
    const people = (WHO[c] || []).map((i) => PEOPLE[i] && PEOPLE[i][0]).filter((nm) => nm && !dead.has(nm) && !(e.f || []).some((x) => x[0] === nm) && !(nm === 'Fang Yuan' && fyMentioned));
    if (people.length) { parts.push(`Also in the chapter: ${listJoin(people.slice(0, 5))}.`); if (!shot) shot = 'figure'; }
    if (!parts.length || (parts.length === 1 && people.length === 1 && people[0] === 'Fang Yuan')) return null;
    return { text: parts.join(' '), shot };
  }

  // ---------------------------------------------------------------- the dossier: story so far · who's here · codex
  let lastTab = '';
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
  function countUp(el, to, delay) {
    if (reduced) { el.textContent = to; return; }
    const t0 = performance.now() + delay;
    const tick = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / 900)); el.textContent = Math.round(to * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  function rankSpark(c) {
    // Fang Yuan's rank over the whole novel, with a marker at this chapter (same data as the landing's climb chart)
    const W = 320, H = 70, X = (k) => 4 + ((k - 1) / (TOTAL - 1)) * (W - 8), Y = (r) => H - 6 - (r / 9) * (H - 12);
    let d = `M${X(1)},${Y(0)}`, last = 0;
    S.climb.forEach((p) => { d += ` L${X(p.n).toFixed(1)},${Y(last).toFixed(1)} L${X(p.n).toFixed(1)},${Y(p.rank).toFixed(1)}`; last = p.rank; });
    d += ` L${X(TOTAL)},${Y(last).toFixed(1)}`;
    const cur = S.climb.filter((p) => p.n <= c).pop(), r = cur ? cur.rank : 0;
    return `<svg class="fy-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="fy-line" d="${d}" pathLength="1"/>` +
      `<line x1="${X(c)}" x2="${X(c)}" y1="2" y2="${H - 2}" class="fy-now" vector-effect="non-scaling-stroke"/></svg><span class="fy-dot-wrap" style="left:${(X(c) / W) * 100}%;top:${(Y(r) / H) * 100}%"><i class="fy-dot"></i></span>`;
  }
  function fyHtml(c) {
    const cur = FY.cult.filter((x) => x[0] <= c).pop();
    const cnt = (arr) => arr.filter((x) => x[0] <= c).length;
    const clones = FY.clones.filter((x) => x[1] <= c && (!x[2] || x[2] > c)).length;
    const f = fyAt(c);
    let i = 0;
    const stat = (label, v) => `<div class="fy-stat rv" style="--i:${i++}"><b data-count="${v}">0</b><span>${label}</span></div>`;
    let out = `<p class="dx-k rv" style="--i:${i++}">Fang Yuan at chapter ${c}</p>` +
      `<h3 class="dx-h rv" style="--i:${i++}">${esc(cur ? cur[1].replace(/ · passes .*/, '') : c < 5 ? 'Not yet a Gu Master' : 'Rank one')}<small>${cur ? `as of chapter ${cur[0]}` : 'before the Awakening Ceremony'}</small></h3>` +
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
  function showTab(t, animate = true) {
    const panel = $('dx-panel'); if (!panel) return;
    lastTab = t;
    $('dx-tabs').querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === t));
    panel.innerHTML = t === 'who' ? whoHtml(n) : t === 'cx' ? codexHtml(n) : t === 'fy' ? fyHtml(n) : arcHtml(n);
    panel.querySelectorAll('[data-count]').forEach((el) => countUp(el, +el.dataset.count, animate ? 0 : 1000));
    panel.classList.remove('swap'); void panel.offsetWidth; if (animate) panel.classList.add('swap');
  }

  let stopMotif2 = null;

  // ---------------------------------------------------------------- navigation with an ink-brush wipe
  // A rough-edged brush stroke in the next chapter's colours sweeps across, the chapter swaps underneath, and it sweeps off.
  function inkWipe(th, dir, mid) {
    const w = $('wipe'), ink = $('wipe-ink'), fill = $('wipe-fill');
    if (reduced) { mid(); return; }
    w.classList.toggle('rev', dir < 0);
    ink.style.stroke = th.ink; fill.style.stroke = th.bg;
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
    if (to === n || busy) return;
    busy = true;
    SND.whoosh();
    const crossing = volumeOf(to).n !== volumeOf(n).n;
    inkWipe(themeFor(to), to > n ? 1 : -1, () => {
      n = to;
      if (!opts.pop) history.pushState({ n }, '', chapterUrl(n));
      render();
      scrollTo({ top: 0, behavior: 'instant' });
      if (crossing && !reduced) volumeCard(volumeOf(n));
      scrollTo({ top: 0 });
      busy = false;
    });
  }
  function volumeCard(v) {
    const card = $('card');
    card.innerHTML = `<div class="cv-card-art" style="--bg:${v.bg};--ink:${v.ink};--paper:${v.paper};--accent:${v.accent}">${window.RI_MOTIFS.svg(v.motif, v.n * 31, 'ri-draw')}</div><div class="k">Volume</div><div class="n">${roman(v.n)}</div><div class="t">${esc(v.title)}</div><div class="h">${esc(v.han || '')}</div>`;
    card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
    SND.gong();
  }
  addEventListener('popstate', () => go(+(new URLSearchParams(location.search).get('n') || 1), { pop: true }));


  // ---------------------------------------------------------------- clicks inside the stage
  stage.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-n]');
    if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(+a.dataset.n, { x: e.clientX, y: e.clientY }); return; }
    const tab = e.target.closest('.dx-tabs [data-t]');
    if (tab) { showTab(tab.dataset.t); return; }
    if (e.target.closest('#random')) { go(1 + Math.floor(Math.random() * TOTAL), { x: e.clientX, y: e.clientY }); return; }
    const wk = e.target.closest('[data-wake]');
    if (wk) { wake(e.clientX, e.clientY, wk.closest('.sc-art')); return; }
  });

  function wake(x, y, artEl) {
    artEl = artEl || (scenes[Math.max(0, activeSc)] || stage).querySelector('.sc-art');
    const cam = artEl && artEl.querySelector('.sc-cam');
    const svg = cam && cam.querySelector('.ri-motif');
    if (!svg) return;
    svg.classList.remove('is-act'); void svg.getBoundingClientRect(); svg.classList.add('is-act');
    clearTimeout(wake.t); wake.t = setTimeout(() => svg.classList.remove('is-act'), 1400);
    fx.burst(x, y, 60);
    SND.gong();
    const m = (svg.className.baseVal.match(/ri-m-(\w+)/) || [])[1] || sceneOf(n).motif;
    if (!reduced) {
      // an ink shockwave from the click, and the camera punches in
      const ring = document.createElement('div'); ring.className = 'cv-shock';
      ring.style.left = x + 'px'; ring.style.top = y + 'px';
      document.body.append(ring); setTimeout(() => ring.remove(), 1100);
      cam.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1) rotate(-1.5deg)' }, { transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (m === 'cicada' || m === 'formation') { fx.rewind(true); document.body.classList.add('is-ripple'); setTimeout(() => { fx.rewind(false); document.body.classList.remove('is-ripple'); }, 700); }
    }
    if (m === 'lightning' || m === 'blade') fx.strike();
    if (!reduced && (m === 'wolf' || m === 'lightning' || m === 'blade' || m === 'skull')) {
      document.body.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(5px,-4px)' }, { transform: 'translate(0,0)' }], { duration: 320 });
    }
  }

  // ---------------------------------------------------------------- 3D tilt: the art leans toward the pointer, a sheen follows it
  let tiltRaf = 0, tx = 0, ty = 0;
  addEventListener('pointermove', (e) => {
    if (reduced || !matchMedia('(hover: hover)').matches) return;
    tx = e.clientX; ty = e.clientY;
    if (tiltRaf) return;
    tiltRaf = requestAnimationFrame(() => {
      tiltRaf = 0;
      const t = (scenes[Math.max(0, activeSc)] || stage).querySelector('.sc-tilt'); if (!t) return;
      const r = t.getBoundingClientRect();
      const dx = Math.max(-1, Math.min(1, (tx - (r.left + r.width / 2)) / (r.width * 0.9)));
      const dy = Math.max(-1, Math.min(1, (ty - (r.top + r.height / 2)) / (r.height * 0.9)));
      t.style.setProperty('--ry', (dx * 12).toFixed(2) + 'deg'); t.style.setProperty('--rx', (-dy * 10).toFixed(2) + 'deg');
      t.style.setProperty('--sx', (50 + dx * 35).toFixed(1) + '%'); t.style.setProperty('--sy', (45 + dy * 35).toFixed(1) + '%');
    });
  }, { passive: true });

  // ---------------------------------------------------------------- dock: prev/next + scrubber
  const track = $('track'), thumb = $('thumb'), tip = $('tip'), bands = $('bands');
  bands.innerHTML = S.volumes.map((v) => `<span style="flex:${v.to - v.from + 1};background:${v.bg}" title="Volume ${v.n}: ${esc(v.title)}"></span>`).join('');
  function updateDock() {
    const p = (n - 1) / (TOTAL - 1);
    thumb.style.left = (p * 100) + '%';
    track.setAttribute('aria-valuenow', n); track.setAttribute('aria-valuetext', `Chapter ${n}: ${T[n - 1]}`);
    $('prev').href = chapterUrl(Math.max(1, n - 1)); $('next').href = chapterUrl(Math.min(TOTAL, n + 1));
    $('prev').setAttribute('aria-disabled', n === 1); $('next').setAttribute('aria-disabled', n === TOTAL);
  }
  function drawRead() {
    const c = $('readmap'), r = track.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = r.width * dpr; c.height = r.height * dpr; c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const set = progress().set, cs = getComputedStyle(document.documentElement);
    g.fillStyle = cs.getPropertyValue('--ink');
    const y0 = r.height / 2 + 9, w = Math.max(1, r.width / TOTAL);
    for (let i = 1; i <= TOTAL; i++) if (set[i]) g.fillRect(((i - 1) / (TOTAL - 1)) * r.width - w / 2, y0, w, 4);
  }
  addEventListener('resize', drawRead);
  const chAt = (clientX) => { const r = track.getBoundingClientRect(); return clamp(Math.round(((clientX - r.left) / r.width) * (TOTAL - 1)) + 1); };
  function showTip(c, clientX) {
    const r = track.getBoundingClientRect();
    tip.innerHTML = `<b>${c}</b>${esc(T[c - 1])}`;
    tip.style.left = Math.max(80, Math.min(r.width - 80, clientX - r.left)) + 'px';
  }
  let dragging = false;
  track.addEventListener('pointermove', (e) => { const c = chAt(e.clientX); showTip(c, e.clientX); if (dragging) thumb.style.left = ((c - 1) / (TOTAL - 1) * 100) + '%'; });
  track.addEventListener('pointerdown', (e) => { dragging = true; track.classList.add('dragging'); track.setPointerCapture(e.pointerId); thumb.style.transition = 'none'; e.stopPropagation(); });
  track.addEventListener('pointerup', (e) => {
    if (!dragging) return; dragging = false; track.classList.remove('dragging'); thumb.style.transition = '';
    go(chAt(e.clientX), { x: e.clientX, y: e.clientY }); updateDock();
  });
  track.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 50, PageDown: -50 }[e.key];
    if (step) { e.preventDefault(); e.stopPropagation(); go(n + step); }
    if (e.key === 'Home') go(1); if (e.key === 'End') go(TOTAL);
  });
  $('prev').addEventListener('click', (e) => { e.preventDefault(); go(n - 1, { x: e.clientX, y: e.clientY }); });
  $('next').addEventListener('click', (e) => { e.preventDefault(); go(n + 1, { x: e.clientX, y: e.clientY }); });

  // ---------------------------------------------------------------- keyboard
  addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!$('keys').hidden && e.key !== 'Escape' && e.key !== '?') return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(n + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(n - 1); }
    else if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter' && e.target === document.body) { e.preventDefault(); stopCinema(); next(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); prev(); }
    else if (e.key === 'c' || e.key === 'C') toggleCinema();
    else if (e.key === 's' || e.key === 'S') $('sound').click();
    else if (e.key === '?') toggleKeys();
    else if (e.key === 'Escape') { toggleKeys(false); stopCinema(); }
    else if ((e.key === 'r' || e.key === 'R') && !e.repeat) startHold();
    else if (e.key === 'w' || e.key === 'W') { const a = (scenes[Math.max(0, activeSc)] || stage).querySelector('.sc-art'); if (a) { const b = a.getBoundingClientRect(); wake(b.left + b.width / 2, b.top + b.height / 2, a); } }
  });
  addEventListener('keyup', (e) => { if (e.key === 'r' || e.key === 'R') endHold(); });

  // ---------------------------------------------------------------- hold anywhere to rewind (the Spring Autumn Cicada)
  let holdT = 0, holdRaf = 0, holding = false;
  function startHold() {
    if (holding || n === 1) return;
    holding = true; holdT = performance.now();
    const loop = (t) => {
      if (!holding) return;
      const p = Math.min(1, (t - holdT) / 1100);
      cur.hold(p);
      if (p > 0.18 && !document.body.classList.contains('is-rewind')) { document.body.classList.add('is-rewind'); fx.rewind(true); SND.rewind(true); }
      if (p >= 1) { endHold(); go(n - 1, { lastBeat: false }); return; }
      holdRaf = requestAnimationFrame(loop);
    };
    holdRaf = requestAnimationFrame(loop);
  }
  function endHold() { holding = false; cancelAnimationFrame(holdRaf); cur.hold(0); document.body.classList.remove('is-rewind'); fx.rewind(false); SND.rewind(false); }
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.pointerType === 'touch' || e.target.closest('a, button, summary, details, .cv-track, .sc-end')) return;
    startHold();
  });
  addEventListener('pointerup', endHold); addEventListener('pointercancel', endHold); addEventListener('blur', endHold);

  // ---------------------------------------------------------------- swipe between chapters on touch screens
  let sx = 0, sy = 0, st = 0;
  addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
  addEventListener('touchend', (e) => {
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Date.now() - st < 600 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && !e.target.closest('.cv-track')) { endHold(); dx < 0 ? go(n + 1) : go(n - 1); }
  }, { passive: true });

  // ---------------------------------------------------------------- cinema mode ("Experience"): plays itself
  let cinema = false, cinemaT = 0, cinemaStart = 0;
  const bar = $('cinema-bar');
  function toggleCinema() { cinema ? stopCinema() : startCinema(); }
  function startCinema() {
    cinema = true; $('cinema').setAttribute('aria-pressed', 'true'); document.body.classList.add('cinema');
    let last = 0, pauseUntil = 0;
    const tick = (t) => {
      if (!cinema) return;
      const dt = last ? Math.min(64, t - last) : 16; last = t;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
      if (t > pauseUntil && !busy) {
        if (scrollY >= max - 2) {
          if (n === TOTAL) { stopCinema(); return; }
          pauseUntil = t + 1800; setTimeout(() => cinema && go(n + 1), 1200);
        } else scrollBy(0, innerHeight * 0.00042 * dt * (reduced ? 2 : 1));
      }
      cinemaT = requestAnimationFrame(tick);
    };
    cinemaT = requestAnimationFrame(tick);
  }
  function stopCinema() { cinema = false; cancelAnimationFrame(cinemaT); bar.style.width = '0'; $('cinema').setAttribute('aria-pressed', 'false'); document.body.classList.remove('cinema'); }
  $('cinema').addEventListener('click', toggleCinema);

  // sound toggle (browsers only allow audio after a click, so a remembered "on" waits for the first one)
  const sBtn = $('sound');
  const paintSound = () => { sBtn.setAttribute('aria-pressed', SND.on); sBtn.textContent = SND.on ? 'Sound on' : 'Sound off'; };
  sBtn.addEventListener('click', () => { SND.set(!SND.on); paintSound(); });
  if (SND.wanted()) {
    sBtn.textContent = 'Sound · tap';
    const first = () => { if (!SND.on) { SND.set(true); paintSound(); } removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true); };
    addEventListener('pointerdown', first, true); addEventListener('keydown', first, true);
  }

  // controls overlay
  function toggleKeys(force) {
    const k = $('keys'), show = force ?? k.hidden;
    k.hidden = !show;
    if (show) $('keys-close').focus();
  }
  $('keys-close').addEventListener('click', () => toggleKeys(false));
  $('keys').addEventListener('click', (e) => { if (e.target.id === 'keys') toggleKeys(false); });

  // cicada marks on the timeline where the story rewinds
  $('marks').innerHTML = S.rebirths.map((r) => `<a href="${chapterUrl(r.n)}" data-n="${r.n}" style="left:${((r.n - 1) / (TOTAL - 1)) * 100}%" title="Chapter ${r.n}: ${esc(r.label)}" aria-label="Rebirth at chapter ${r.n}"><svg viewBox="0 0 36 24"><path d="M18,22 c-6,-2 -16,-10 -16,-18 c8,0 14,6 16,12 c2,-6 8,-12 16,-12 c0,8 -10,16 -16,18 Z"/></svg></a>`).join('');
  $('marks').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('marks').addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); e.stopPropagation(); go(+a.dataset.n, { x: e.clientX, y: e.clientY }); } });

  addEventListener('scroll', () => document.querySelector('.ri-bar').classList.toggle('solid', scrollY > 40), { passive: true });
  history.replaceState({ n }, '', chapterUrl(n));
  render();
})();
