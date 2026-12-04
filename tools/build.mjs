#!/usr/bin/env node
// Builds the multi-page site from src/ into the repo root (which GitHub Pages serves).
// No dependencies:   node tools/build.mjs
//
//   src/layout.html           shared nav, page ending, résumé pop-up (game pages)
//   src/pages/*.html          page bodies
//   src/data/experience.json  experience (jobs + research) ┐ one source of truth for
//   src/data/projects.json    projects + trophies          │ experience, projects and the skill tree
//   src/data/skills.json      skill tree branches        │
//   src/interests.json        interests (the library)    ┘
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(ROOT, 'src', p), 'utf8');
const json = (p) => JSON.parse(src(p));
const layout = src('layout.html');
const interests = json('interests.json');
const experience = json('data/experience.json');
const { projects, trophies } = json('data/projects.json');
const { branches } = json('data/skills.json');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// JSON embedded in <script type="application/json">: keep "</script>" from ending the tag
const inlineJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in vars)) throw new Error(`Missing template variable {{${k}}}`);
  return vars[k];
});
const TRI = '<span class="tri" aria-hidden="true"></span>';
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
// Cache busting: "/styles.css" → "/styles.css?v=<content hash>", so browsers refetch a stylesheet or script as soon as it changes
const stamp = (html) => html.replace(/(href|src)="\/(styles\.css|[\w-]+\.js)"/g, (_, attr, f) =>
  `${attr}="/${f}?v=${createHash('sha1').update(readFileSync(join(ROOT, f))).digest('hex').slice(0, 8)}"`);

// ---------------------------------------------------------------- Navigation
// Keys 1–6 follow this order. Each page ends with a goal flag pointing to the next one.
const WORLDS = [
  { key: 'home', label: 'Home', href: '/' },
  { key: 'experience', label: 'Experience', href: '/experience/' },
  { key: 'projects', label: 'Projects', href: '/projects/' },
  { key: 'skills', label: 'Skills', href: '/skills/' },
  { key: 'interests', label: 'Interests', href: '/interests/' },
  { key: 'contact', label: 'Contact', href: '/contact/' },
];

// 10×10 pixel icons for the nav ('#' = filled). Rendered as crisp SVG in currentColor.
// 16×16 nav icons, each with its own palette (letters → colours below; '.' = empty).
const ICON_COLORS = {
  home: { R: '#d4553a', r: '#9c3423', C: '#8b949c', W: '#f1e6cc', w: '#cbbd9c', Y: '#f3c969', D: '#8a5a3c', g: '#7aa35a' },
  experience: { H: '#5a3520', B: '#a0623c', b: '#7a4528', G: '#f3c969', g: '#c9962a' },
  projects: { o: '#7a4429', O: '#b06a44', A: '#d4ad55', G: '#f3c969', k: '#2a1f1a' },
  skills: { Y: '#f3c969', y: '#e8a93a', '*': '#fff8e8' },
  interests: { R: '#e0533d', r: '#a93524', '*': '#ffd9cf' },
  contact: { P: '#f1e6cc', p: '#b9a988', S: '#d4553a' },
};
const ICONS = {
  home: [
    '................',
    '.......Rr...CC..',
    '......RRrr..CC..',
    '.....RRRrrr.CC..',
    '....RRRRrrrrCC..',
    '...RRRRRrrrrrr..',
    '..RRRRRRrrrrrrr.',
    '...WWWWWWWWWWw..',
    '...WYYWWWWDDWw..',
    '...WYYWWWWDDWw..',
    '...WWWWWWWDDWw..',
    '...WWWWWWWDDWw..',
    '...WWWWWWWDDWw..',
    '..gggggggggggg..',
    '................',
    '................',
  ],
  experience: [
    '................',
    '................',
    '.....HHHHHH.....',
    '.....H....H.....',
    '.BBBBBBBBBBBBBB.',
    '.BBBBBBBBBBBBBb.',
    '.BBBBBBBBBBBBBb.',
    '.BBBBBBBBBBBBBb.',
    '.bbbbbbGGbbbbbb.',
    '.BBBBBBgGBBBBBb.',
    '.BBBBBBBBBBBBBb.',
    '.BBBBBBBBBBBBBb.',
    '.bbbbbbbbbbbbbb.',
    '................',
    '................',
    '................',
  ],
  projects: [
    '................',
    '................',
    '...oooooooooo...',
    '..oOOOOOOOOOOo..',
    '.oOOAOOOOOOAOOo.',
    '.oOOAOOOOOOAOOo.',
    '.AAAAAAAAAAAAAA.',
    '.oOOAOOGGOOAOOo.',
    '.oOOAOGkkGOAOOo.',
    '.oOOAOGGGGOAOOo.',
    '.oOOAOOOOOOAOOo.',
    '.oOOAOOOOOOAOOo.',
    '.oooooooooooooo.',
    '................',
    '................',
    '................',
  ],
  skills: [
    '.......YY.......',
    '.......YY.......',
    '......YYyy......',
    '......YYyy......',
    '.....Y*Yyyy.....',
    'YYYYYYYYyyyyyyyy',
    '.YYYYYYYyyyyyyy.',
    '..YYYYYYyyyyyy..',
    '...YYYYYyyyyy...',
    '...YYYYYyyyyy...',
    '..YYYYYYyyyyyy..',
    '..YYYY....yyyy..',
    '.YYYY......yyyy.',
    '.YY..........yy.',
    '................',
    '................',
  ],
  interests: [
    '................',
    '................',
    '..RRRR....RRRR..',
    '.RRRRRR..RRRRRR.',
    'RR**RRRRRRRRRRrr',
    'RR*RRRRRRRRRRRrr',
    'RRRRRRRRRRRRRRrr',
    '.RRRRRRRRRRRRrr.',
    '..RRRRRRRRRRrr..',
    '...RRRRRRRRrr...',
    '....RRRRRRrr....',
    '.....RRRRrr.....',
    '......RRrr......',
    '.......rr.......',
    '................',
    '................',
  ],
  contact: [
    '................',
    '................',
    '................',
    '.pppppppppppppp.',
    '.ppPPPPPPPPPPpp.',
    '.pPpPPPPPPPPpPp.',
    '.pPPpPPPPPPpPPp.',
    '.pPPPpPPPPpPPPp.',
    '.pPPPPpPPpPPPPp.',
    '.pPPPPPSSPPPPPp.',
    '.pPPPPPSSPPPPPp.',
    '.pPPPPPPPPPPPPp.',
    '.pppppppppppppp.',
    '................',
    '................',
    '................',
  ],
};
for (const [k, rows] of Object.entries(ICONS)) {
  if (rows.length !== 16 || rows.some((r) => r.length !== 16)) throw new Error(`nav icon "${k}" must be 16×16`);
  for (const ch of new Set(rows.join(''))) if (ch !== '.' && !ICON_COLORS[k][ch]) throw new Error(`nav icon "${k}" has no colour for "${ch}"`);
}
const pixelIcon = (rows, key) => {
  const paths = {};
  rows.forEach((row, y) => {
    // Merge horizontal runs of the same colour into one rect each
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      let w = 1;
      while (row[x + w] === ch) w++;
      paths[ch] = (paths[ch] || '') + `M${x} ${y}h${w}v1h-${w}z`;
      x += w - 1;
    }
  });
  const body = Object.entries(paths).map(([ch, d]) => `<path fill="${ICON_COLORS[key][ch]}" d="${d}"/>`).join('');
  return `<svg class="nav-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${body}</svg>`;
};


// ---------------------------------------------------------------- Contact logos
// 16×16 pixel-art app logos. Each letter maps to a colour; a function colour
// is evaluated per pixel (used for Instagram's gradient).
const igGradient = (x, y) => ['#feda75', '#fa7e1e', '#d62976', '#962fbf', '#4f5bd5'][Math.min(4, Math.floor((x - y + 15) / 6.2))];
const LOGOS = {
  email: { label: 'Email', pal: { D: '#d4553a', P: '#fffaf0' }, rows: [
    '................', '................', 'DDDDDDDDDDDDDDDD', 'DDPPPPPPPPPPPPDD', 'DPDPPPPPPPPPPDPD', 'DPPDPPPPPPPPDPPD',
    'DPPPDPPPPPPDPPPD', 'DPPPPDPPPPDPPPPD', 'DPPPPPDDDDPPPPPD', 'DPPPPPPPPPPPPPPD', 'DPPPPPPPPPPPPPPD', 'DPPPPPPPPPPPPPPD',
    'DPPPPPPPPPPPPPPD', 'DDDDDDDDDDDDDDDD', '................', '................'] },
  linkedin: { label: 'LinkedIn', pal: { B: '#0a66c2', W: '#ffffff' }, rows: [
    '.BBBBBBBBBBBBBB.', 'BBBBBBBBBBBBBBBB', 'BBBBBBBBBBBBBBBB', 'BBBWWBBBBBBBBBBB', 'BBBWWBBBBBBBBBBB', 'BBBBBBBBBBBBBBBB',
    'BBBWWBBWWBWWWBBB', 'BBBWWBBWWWWWWWBB', 'BBBWWBBWWWBBWWBB', 'BBBWWBBWWBBBWWBB', 'BBBWWBBWWBBBWWBB', 'BBBWWBBWWBBBWWBB',
    'BBBWWBBWWBBBWWBB', 'BBBBBBBBBBBBBBBB', 'BBBBBBBBBBBBBBBB', '.BBBBBBBBBBBBBB.'] },
  instagram: { label: 'Instagram', pal: { G: igGradient, W: '#ffffff' }, rows: [
    '..GGGGGGGGGGGG..', '.GGGGGGGGGGGGGG.', 'GGGWWWWWWWWWWGGG', 'GGWGGGGGGGGGGWGG', 'GGWGGGGGGGGWGWGG', 'GGWGGGGWWGGGGWGG',
    'GGWGGGWGGWGGGWGG', 'GGWGGWGGGGWGGWGG', 'GGWGGWGGGGWGGWGG', 'GGWGGGWGGWGGGWGG', 'GGWGGGGWWGGGGWGG', 'GGWGGGGGGGGGGWGG',
    'GGWGGGGGGGGGGWGG', 'GGGWWWWWWWWWWGGG', '.GGGGGGGGGGGGGG.', '..GGGGGGGGGGGG..'] },
  github: { label: 'GitHub', pal: { K: '#181717', W: '#ffffff' }, rows: [
    '.....KKKKKK.....', '...KKKKKKKKKK...', '..KKWKKKKKKWKK..', '.KKKWWKKKKWWKKK.', '.KKKWWWWWWWWKKK.', 'KKKWWWWWWWWWWKKK',
    'KKKWWWWWWWWWWKKK', 'KKKWWWWWWWWWWKKK', 'KKKWWWWWWWWWWKKK', 'KKKKWWWWWWWWKKKK', '.KKKKKWWWWKKKKK.', '.KWKKKWWWWKKKKK.',
    '..KWWWWWWWKKKK..', '...KKKWWWWKKK...', '.....KWWWWK.....', '.....KKKKKK.....'] },
  resume: { label: 'Résumé', pal: { D: '#0f1714', P: '#fffaf0', L: '#d4553a' }, rows: [
    '................', '..DDDDDDDDD.....', '..DPPPPPPPDD....', '..DPPPPPPPDPD...', '..DPPPPPPPDDDD..', '..DPPPPPPPPPPD..',
    '..DPLLLLLLLPPD..', '..DPPPPPPPPPPD..', '..DPLLLLLLLLPD..', '..DPPPPPPPPPPD..', '..DPLLLLLLLLPD..', '..DPPPPPPPPPPD..',
    '..DPLLLLLPPPPD..', '..DPPPPPPPPPPD..', '..DDDDDDDDDDDD..', '................'] },
};
for (const [k, { rows }] of Object.entries(LOGOS)) {
  if (rows.length !== 16 || rows.some((r) => r.length !== 16)) throw new Error(`logo "${k}" must be 16×16`);
}
const logoSvg = (key) => {
  const { pal, rows } = LOGOS[key];
  let rects = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const colour = (c, cx) => (typeof pal[c] === 'function' ? pal[c](cx, y) : pal[c]);
      let w = 1;
      while (row[x + w] === ch && colour(ch, x + w) === colour(ch, x)) w++;
      rects += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${colour(ch, x)}"/>`;
      x += w - 1;
    }
  });
  return `<svg class="contact-logo" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${rects}</svg>`;
};
const contactHtml = fill(src('pages/contact.html'), Object.fromEntries(Object.keys(LOGOS).map((k) => [`logo_${k}`, logoSvg(k)])));

const nav = (active) => WORLDS.map((w) => {
  const current = w.key === active;
  return `        <a href="${w.href}" title="${w.label}"${current ? ' class="active" aria-current="page"' : ''}>${pixelIcon(ICONS[w.key], w.key)}<span class="nav-label">${w.label}</span></a>`;
}).join('\n');

// Page ending: the hero reaches a goal flag (drawn by script.js), then a button on to the next world.
// The last world (Contact) ends the game instead and loops back to the title screen.
function ending(key) {
  const i = WORLDS.findIndex((w) => w.key === key);
  const next = WORLDS[i + 1];
  const [kicker, sub, go] = next
    ? ['Stage clear', `World ${i + 1} · ${WORLDS[i].label}`, `<a class="btn btn-sm btn-gold" href="${next.href}">Next: ${next.label} ${TRI}</a>`]
    : ['The end', 'Thanks for playing', '<a class="btn btn-sm btn-gold" href="/">↺ Title screen</a>'];
  return `  <footer class="credits">
    <div class="goal">
      <canvas class="goal-scene" id="goalScene" width="64" height="20" aria-hidden="true"></canvas>
      <p class="goal-text"><span class="goal-kicker">${kicker}</span><span class="goal-sub">${sub}</span></p>
    </div>
    <nav class="credits-nav" aria-label="Keep going">
      ${go}
      <a href="#hud" class="btn btn-sm btn-ghost">▲ Back to top</a>
    </nav>
  </footer>`;
}

function page({ out, path, page, title, description, content, sub = true, scripts = '' }) {
  const html = fill(layout, {
    title: esc(title), description: esc(description), path, page,
    nav: nav(page),
    mainClass: sub ? 'subpage' : 'home',
    content,
    ending: ending(page),
    resumeModal: src('pages/_resume-modal.html'),
    scripts,
  });
  write(out, html, { copy: true });
}

const built = []; // game pages, copied under each COPIES dir at the end
function write(out, html, { copy = false } = {}) {
  if (copy) built.push([out, html]);
  const file = join(ROOT, out);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, stamp(html));
  console.log(`  ${out}`);
}

// ---------------------------------------------------------------- Skills index
const skillIndex = {};
for (const b of branches) for (const s of b.skills) skillIndex[s.id] = { ...s, branch: b };
const usedIn = Object.fromEntries(Object.keys(skillIndex).map((id) => [id, []]));
for (const q of experience) for (const id of q.skills) {
  if (!usedIn[id]) throw new Error(`experience.json "${q.id}" uses unknown skill "${id}"`);
  usedIn[id].push({ label: q.title, sub: `${q.org} · ${q.when}`, href: `/experience/#exp-${q.id}`, kind: 'Experience' });
}
for (const p of projects) for (const id of p.skills) {
  if (!usedIn[id]) throw new Error(`projects.json "${p.id}" uses unknown skill "${id}"`);
  usedIn[id].push({ label: p.title, sub: p.type.replace(/^Project · /, ""), href: `/projects/#project-${p.id}`, kind: 'Project' });
}
const usedBadge = (n) => (n ? `Used ×${n}` : 'On résumé');
const skillName = (id) => skillIndex[id].name;

// ---------------------------------------------------------------- Renderers
const renderQuest = (q) => `        <li class="quest px-box paper" id="exp-${q.id}" data-status="${q.status}">
          <div class="quest-top">
            ${q.status === 'active' ? '<span class="badge badge-active">● Active</span>' : '<span class="badge badge-done">★ Complete</span>'}
            <span class="quest-when">${esc(q.when)}</span>
          </div>
          <h3>${esc(q.title)}</h3>
          <p class="quest-org">${esc(q.org)}</p>
          <ul class="quest-list">
${q.bullets.map((b) => `            <li>${b}</li>`).join('\n')}
          </ul>
          <p class="reward"><span>Rewards</span> ${esc(q.rewards)}</p>
        </li>`;

// The vault: a pixel chest per project (lid shut / lid open, bands tinted by rarity) and a loot card for each
const RARITY = { legendary: 'Legendary', epic: 'Epic', rare: 'Rare', common: 'Common' };
const CHEST = `<svg class="chest-art" viewBox="0 0 20 18" width="100" height="90" shape-rendering="crispEdges" aria-hidden="true">
                <g class="lid-shut">
                  <path fill="#2a1f1a" d="M3 2h14v1H3zM1 3h18v6H1z"/>
                  <path fill="#8a5530" d="M2 3h16v5H2z"/>
                  <path fill="#b0703f" d="M3 3h14v1H3z"/>
                  <path class="band" d="M4 3h2v5H4zM14 3h2v5h-2z"/>
                  <path fill="#2a1f1a" d="M8 6h4v5H8z"/>
                  <path fill="#f3c969" d="M9 7h2v2H9z"/>
                </g>
                <g class="lid-open">
                  <path fill="#2a1f1a" d="M2 0h16v1H2zM1 1h18v3H1zM1 4h18v5H1z"/>
                  <path fill="#5a3520" d="M2 1h16v2H2z"/>
                  <path class="band" d="M4 1h2v2H4zM14 1h2v2h-2z"/>
                  <path fill="#140d09" d="M2 5h16v4H2z"/>
                  <path fill="#f3c969" d="M8 5h4v1H8zM6 6h8v1H6zM4 7h12v2H4z"/>
                  <path fill="#c9962a" d="M5 8h1v1H5zM9 7h1v1H9zM12 8h2v1h-2zM7 6h1v1H7z"/>
                  <path class="glow" d="M9 5h1v1H9zM13 7h1v1h-1zM5 7h1v1H5z"/>
                </g>
                <path fill="#2a1f1a" d="M1 9h18v8H1z"/>
                <path fill="#7a4429" d="M2 9h16v7H2z"/>
                <path fill="#a0623a" d="M2 9h16v1H2z"/>
                <path fill="#5a3520" d="M2 15h16v1H2z"/>
                <path class="band" d="M4 9h2v7H4zM14 9h2v7h-2z"/>
                <path fill="#2a1f1a" d="M8 9h4v3H8z"/>
                <path fill="#d4ad55" d="M9 10h2v1H9z"/>
              </svg>`;
const TORCH = `<svg viewBox="0 0 8 18" width="40" height="90" shape-rendering="crispEdges">
          <g class="flame"><path fill="#d4553a" d="M3 1h2v1H3zM2 2h4v6H2z"/><path fill="#e8a93a" d="M3 3h2v5H3z"/><path fill="#f3c969" d="M3 5h2v3H3z"/></g>
          <path fill="#2a1f1a" d="M2 8h4v1H2zM3 9h2v8H3z"/><path fill="#7a4429" d="M3 9h1v8H3z"/>
          <path fill="#4a463e" d="M1 11h6v2H1z"/><path fill="#6b665a" d="M1 11h6v1H1z"/>
        </svg>`;

const renderChest = (p) => `          <li class="chest-slot" data-rarity="${p.rarity}">
            <a class="chest" href="#project-${p.id}" data-chest="${p.id}" aria-controls="project-${p.id}">
              <span class="chest-loot" aria-hidden="true" style="--c:${p.color}">${p.icon}</span>
              <span class="chest-body">
                ${CHEST}
                <span class="chest-emblem" aria-hidden="true" style="--c:${p.color}">${p.icon}</span>
              </span>
              <span class="pedestal">
                <b>${esc(p.title)}</b>
                <span class="pedestal-hook">${esc(p.hook)}</span>
                <span class="pedestal-gems">${p.skills.slice(0, 3).map((id) => `<i>${esc(skillName(id))}</i>`).join('')}</span>
                <small>${RARITY[p.rarity]}</small>
              </span>
            </a>
          </li>`;

const renderProject = (p) => `        <article class="loot-card px-box" id="project-${p.id}" data-rarity="${p.rarity}">
          <div class="loot-head">
            <div class="item-icon" aria-hidden="true" style="--c:${p.color}">${p.icon}</div>
            <div>
              <p class="item-type"><span class="rarity">${RARITY[p.rarity]}</span> · ${esc(p.type.replace(/^Project · /, ''))}</p>
              <h3 tabindex="-1">${esc(p.title)}</h3>
              <p class="item-sub">${esc(p.sub)}</p>
            </div>
          </div>
          <div class="loot-body">
            <p class="loot-desc">${p.desc}</p>
            <dl class="loot-stats">
${p.stats.map(([k, v]) => `              <div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n')}
            </dl>
          </div>
          <p class="loot-tags"><span>Skills</span> ${p.skills.map((id) => `<a href="/skills/#skill-${id}">${esc(skillName(id))}</a>`).join(' ')}</p>${p.links.length ? `
          <div class="item-links">
${p.links.map((l) => `            <a class="btn btn-sm ${l.style}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('\n')}
          </div>` : ''}
        </article>`;

const renderBranch = (b) => `          <section class="branch" style="--c:${b.color}">
            <h2 class="branch-name">${esc(b.name)}</h2>
            <ol class="branch-nodes">
${b.skills.map((s) => {
  const n = usedIn[s.id].length;
  return `              <li class="${s.requires ? 'child' : 'root'}">
                <button class="skill-node${n ? ' used' : ''}" data-skill="${s.id}" aria-pressed="false">
                  <span class="slot-icon" style="--c:${b.color}">${esc(s.code)}</span>
                  <span class="skill-name">${esc(s.name)}</span>
                  <span class="pips">${usedBadge(n)}</span>
                </button>
              </li>`;
}).join('\n')}
            </ol>
          </section>`;

// ---------------------------------------------------------------- Home overview cards
// Each card previews a section with real content, so it stays current as the data changes.
function exploreCards() {
  const shortOrg = (org) => org.split(' · ')[0];
  const allSkills = Object.keys(skillIndex);
  const topSkills = allSkills
    .filter((id) => usedIn[id].length)
    .sort((a, b) => usedIn[b].length - usedIn[a].length || skillName(a).localeCompare(skillName(b)))
    .slice(0, 6);
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const list = (items) => `<ul class="overview-list">${items.map((i) => `<li><strong>${esc(i.title)}</strong><span>${esc(i.sub)}</span>${i.badge ? `<em class="overview-badge">${esc(i.badge)}</em>` : ''}</li>`).join('')}</ul>`;
  const chips = (names) => `<ul class="overview-chips">${names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`;
  const more = (shown, total, noun) => (total > shown ? `<p class="overview-more">+ ${plural(total - shown, noun)}</p>` : '');

  const expShown = experience.slice(0, 3);
  const cards = [
    {
      key: 'experience', href: '/experience/', title: 'Experience', count: plural(experience.length, 'role'),
      summary: 'Software engineering, data science and research roles.',
      body: list(expShown.map((q) => ({ title: q.title.split(',')[0], sub: shortOrg(q.org), badge: q.status === 'active' ? 'Current' : '' })))
        + more(expShown.length, experience.length, 'role'),
      link: 'View all experience',
    },
    {
      key: 'projects', href: '/projects/', title: 'Projects', count: plural(projects.length, 'project'),
      summary: 'Research, ML and data projects, plus publications and awards.',
      body: list(projects.map((p) => ({ title: p.title, sub: p.type.replace(/^Project · /, '') }))),
      link: 'View projects',
    },
    {
      key: 'skills', href: '/skills/', title: 'Skills', count: plural(allSkills.length, 'skill'),
      summary: `Grouped into ${plural(branches.length, 'area')} and linked to the work where I used them. Most used:`,
      body: chips(topSkills.map(skillName)),
      link: 'View skills',
    },
    {
      key: 'interests', href: '/interests/', title: 'Interests', count: plural(interests.length, 'interest'),
      summary: 'What I do when I’m not at a keyboard.',
      body: chips(interests.map((i) => i.title)),
      link: 'View interests',
    },
  ];
  return cards.map((c) => `        <li>
          <a class="overview-card px-box" href="${c.href}">
            <span class="overview-head"><span class="overview-icon">${pixelIcon(ICONS[c.key], c.key)}</span><strong class="overview-title">${c.title}</strong><span class="overview-count">${c.count}</span></span>
            <span class="overview-summary">${esc(c.summary)}</span>
            ${c.body}
            <span class="overview-link">${c.link} <span aria-hidden="true">→</span></span>
          </a>
        </li>`).join('\n');
}

// ---------------------------------------------------------------- Pages
console.log('Building site:');
const DESC = 'Ethan Xu: Computer Science at UC Berkeley. ML research, data pipelines, and projects.';

page({
  out: 'index.html', path: '/', page: 'home', sub: false, title: 'Ethan Xu', description: DESC,
  content: src('pages/home-title.html') + src('pages/home-player.html') + fill(src('pages/home-levels.html'), { exploreCards: exploreCards() }),
  scripts: '  <script src="/leaderboard.js"></script>\n  <script src="/home.js"></script>\n  <script src="/guest-wall.js"></script>\n',
});

page({
  out: 'experience/index.html', path: '/experience/', page: 'experience', title: 'Experience · Ethan Xu', description: 'Experience and research: Ethan Xu.',
  content: fill(src('pages/experience.html'), { experience: experience.map(renderQuest).join('\n\n') }),
});

page({
  out: 'projects/index.html', path: '/projects/', page: 'projects', title: 'The project vault · Ethan Xu', description: 'Projects, publications and awards: Ethan Xu.',
  content: fill(src('pages/projects.html'), {
    torch: TORCH,
    chests: projects.map(renderChest).join('\n'),
    stats: [`${projects.length} chests`, `${projects.filter((p) => /^Publication/.test(p.type)).length} publication`, `${trophies.length} trophies`, `${new Set(projects.flatMap((p) => p.skills)).size} skills used`]
      .map(esc).join(' <span aria-hidden="true">·</span> '),
    projects: projects.map(renderProject).join('\n\n'),
    trophies: trophies.map((t) => `          <li><span class="trophy" aria-hidden="true">${t.icon}</span><span class="trophy-label">${esc(t.label)}</span></li>`).join('\n'),
  }),
});

const skillData = Object.fromEntries(Object.keys(skillIndex).map((id) => [id, { name: skillName(id), branch: skillIndex[id].branch.name, used: usedIn[id] }]));
page({
  out: 'skills/index.html', path: '/skills/', page: 'skills', title: 'Skill tree · Ethan Xu', description: 'Skills Ethan Xu has used on real projects and jobs.',
  content: fill(src('pages/skills.html'), { branches: branches.map(renderBranch).join('\n'), skillData: inlineJson(skillData) }),
});

// ---------------------------------------------------------------- Interests (the library)
const objectivesList = (it) => it.objectives.map((o) => `              <li>${esc(o)}</li>`).join('\n');
// Spines vary a little in height and width so the shelf looks hand-stacked
const SPINE_H = [13, 11.75, 12.75, 12, 13.25, 11.5];
const SPINE_W = [3.7, 3.3, 3.9, 3.5, 3.6, 3.4];
// "796.51 XU" → sticker lines "796" / ".51" / "XU"
const callLines = (call) => {
  const [num, cutter] = call.split(' ');
  const [whole, dec] = num.split('.');
  return [whole, dec ? `.${dec}` : '', cutter].filter(Boolean).map((l) => `<span>${esc(l)}</span>`).join('');
};
const spines = interests.map((it, i) => `          <li class="book" data-type="${slugify(it.type)}" style="--c: ${esc(it.spine)}; --h: ${SPINE_H[i % SPINE_H.length]}rem; --w: ${SPINE_W[i % SPINE_W.length]}rem">
            <a href="/interests/${it.slug}/" data-book="${it.slug}" aria-controls="book-${it.slug}" aria-expanded="false" title="${esc(it.tagline)}">
              <span class="book-title">${esc(it.title)}</span>
              <span class="book-label" aria-label="call number ${esc(it.call)}">${callLines(it.call)}</span>
            </a>
          </li>`).join('\n');
// Optional "favorites" list (interests.json), shown on the left page of the open book.
// An entry is a string, or {label, url} to link it (e.g. to /reverend-insanity/).
const favoritesList = (it) => !it.favorites?.length ? '' : `
            <p class="checkout-label">Favorites</p>
            <ul class="quest-list">
${it.favorites.map((f) => `              <li>${f.url ? `<a href="${esc(f.url)}">${esc(f.label)}</a>` : esc(f)}</li>`).join('\n')}
            </ul>`;
// Each interest opens as a two-page book: summary on the left, contents on the right
// "At a glance": short labelled facts instead of a paragraph (the `glance` field)
const glanceList = (it, cls = 'glance') => it.glance ? `<dl class="${cls}">${it.glance.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '';
const cards = interests.map((it) => `        <article class="open-book" id="book-${it.slug}" style="--c: ${esc(it.spine)}" aria-labelledby="book-${it.slug}-title" hidden>
          <div class="open-book-page open-book-left">
            <div class="catalog-top">
              <span class="catalog-call">${esc(it.call)}</span>
              <span class="stamp">Ongoing</span>
            </div>
            <h3 id="book-${it.slug}-title" tabindex="-1">${esc(it.title)}</h3>
            <p class="catalog-tagline">${esc(it.tagline)}</p>
            <p class="open-book-desc">${esc(it.description)}</p>
            ${glanceList(it)}
            <dl class="catalog-meta">
              <dt>Section</dt><dd>${esc(it.type)}</dd>
              <dt>Subjects</dt><dd>${esc(it.rewards)}</dd>
            </dl>${favoritesList(it)}
          </div>
          <div class="open-book-page open-book-right">
            <img class="open-book-plate" src="${esc(it.photo)}" alt="" loading="lazy" width="960" height="720">
            <p class="checkout-label">Contents</p>
            <ul class="quest-list">
${objectivesList(it)}
            </ul>
            <p class="checkout-label">Inside this volume</p>
            <ol class="volume-chapters">
${it.sections.map((sec) => `              <li>${esc(sec.heading)}</li>`).join('\n')}
            </ol>${it.lab ? `
            <p class="volume-lab"><b>Field notebook</b> ${esc(it.lab.title)}</p>` : ''}
            <div class="open-book-actions">
              <a class="btn btn-tomato btn-sm" href="/interests/${it.slug}/">Read the full volume ${TRI}</a>${it.feature ? `
              <a class="btn btn-gold btn-sm" href="${esc(it.feature.url)}">${esc(it.feature.label)} ${TRI}</a>` : ''}
              <button class="btn btn-paper btn-sm" type="button" data-close-book>Put it back</button>
            </div>
          </div>
        </article>`).join('\n');
const chips = [...new Set(interests.map((it) => it.type))]
  .map((t) => `        <button class="chip" data-filter="${slugify(t)}" aria-pressed="false">${esc(t)}</button>`).join('\n');

page({
  out: 'interests/index.html', path: '/interests/', page: 'interests', title: 'The library · Ethan Xu', description: 'What Ethan Xu does when he is not coding.',
  content: fill(src('pages/interests.html'), { spines, cards, chips }),
});

const interestTpl = src('pages/interest.html');
// Table of contents: objectives with dotted leaders to (made-up) page numbers
const tocList = (it) => it.objectives.map((o, n) =>
  `          <li><span class="toc-entry">${esc(o)}</span><span class="toc-dots" aria-hidden="true"></span><span class="toc-page-num">${1 + n * 12}</span></li>`).join('\n');
interests.forEach((it, i) => {
  const prev = interests[(i - 1 + interests.length) % interests.length];
  const next = interests[(i + 1) % interests.length];
  // A chapter: optional photo with caption (and credit when the licence asks for one), then the text.
  // Photos keep their own proportions (`imageSize` = [w, h]); nothing is cropped or stretched.
  // `after` paragraphs follow the list; `links` adds buttons under the chapter (e.g. /reverend-insanity/);
  // a link with `style` (e.g. "btn-gold") is drawn as a main button with a ▶ instead of an arrow.
  const sections = it.sections.map((s, n) => `        <section class="interest-section chapter${s.image ? ' has-fig' : ''}">${s.image ? `
          <figure class="chapter-fig">
            <img src="${esc(s.image)}" alt="${esc(s.alt || s.caption)}" loading="lazy" width="${(s.imageSize || [960, 640])[0]}" height="${(s.imageSize || [960, 640])[1]}">
            <figcaption>${esc(s.caption)}${s.credit ? ` <span class="fig-credit">Photo: ${esc(s.credit)}</span>` : ''}</figcaption>
          </figure>` : ''}
          <div class="chapter-text">
            <p class="chapter-num">Chapter ${n + 1}</p>
            <h2>${esc(s.heading)}</h2>
            ${s.body ? [].concat(s.body).map((t) => `<p>${esc(t)}</p>`).join('\n            ') : `<p class="placeholder-note">✎ ${esc(s.placeholder)}</p>`}${s.list ? `
            <ul class="chapter-list">
${s.list.map((t) => `              <li>${esc(t)}</li>`).join('\n')}
            </ul>` : ''}${s.after ? `
            ${[].concat(s.after).map((t) => `<p class="chapter-after">${esc(t)}</p>`).join('\n            ')}` : ''}${s.links ? `
            <p class="chapter-links">${s.links.map((l) => `<a class="btn btn-sm${l.style ? ` ${esc(l.style)}` : ''}" href="${esc(l.url)}">${esc(l.label)} ${l.style ? TRI : '→'}</a>`).join(' ')}</p>` : ''}
          </div>
        </section>`).join('\n');
  const gallery = it.gallery.map((g, n) =>
    `        <img src="${esc(g)}" alt="${esc(it.title)} photo ${n + 1}" loading="lazy" width="960" height="720">`).join('\n');
  // Field notebook: one interactive tool per interest, filled in by interest-lab.js
  const lab = it.lab ? `      <section class="lab" data-lab="${esc(it.lab.kind)}" aria-labelledby="lab-title">
        <p class="chapter-num">Appendix · field notebook</p>
        <h2 id="lab-title">${esc(it.lab.title)}</h2>
        <p class="lab-intro">${esc(it.lab.intro)}</p>
        <div class="lab-body"></div>
        <noscript><p class="lab-intro">This one needs JavaScript.</p></noscript>
      </section>` : '';
  page({
    out: `interests/${it.slug}/index.html`, path: `/interests/${it.slug}/`, page: 'interests',
    scripts: it.lab ? `  <script src="/interest-lab.js"></script>\n` : '',
    title: `${it.title} · The library · Ethan Xu`, description: `${it.title}: ${it.tagline}`,
    content: fill(interestTpl, {
      num: String(i + 1), total: String(interests.length),
      title: esc(it.title), tagline: esc(it.tagline), description: esc(it.description), glance: glanceList(it, 'glance glance-hero'), photo: esc(it.photo),
      type: esc(it.type), call: esc(it.call), spine: esc(it.spine),
      rewards: esc(it.rewards), toc: tocList(it),
      sections, gallery, lab,
      prevHref: `/interests/${prev.slug}/`, prevTitle: esc(prev.title),
      nextHref: `/interests/${next.slug}/`, nextTitle: esc(next.title),
    }),
  });
});

// Old URLs → new ones (old #quest-x / #loot-x anchors map to #exp-x / #project-x)
const redirect = (from, to, anchorFrom, anchorTo) => write(`${from}/index.html`, `<!doctype html><meta charset="utf-8"><title>Moved · Ethan Xu</title>
<link rel="canonical" href="https://ethanxu.dev/${to}/">
<script>location.replace('/${to}/' + location.hash.replace('#${anchorFrom}-', '#${anchorTo}-'));</script>
<noscript><meta http-equiv="refresh" content="0; url=/${to}/"></noscript>
<a href="/${to}/">This page moved to /${to}/</a>
`);
redirect('quests', 'experience', 'quest', 'exp');
redirect('loot', 'projects', 'loot', 'project');

page({
  out: 'contact/index.html', path: '/contact/', page: 'contact', title: 'Contact · Ethan Xu', description: 'Get in touch with Ethan Xu: email, LinkedIn, GitHub and résumé.',
  content: contactHtml,
});

// ---------------------------------------------------------------- Site copies
// ethanxu.dev/home/ and /root/: the whole site again, each with its own résumé and grad date.
// Links stay inside each copy; canonical URLs still point at the main site.
// Swap a copy's résumé with ./update-resume.sh --<dir> path/to/new.pdf
const COPIES = [
  { dir: 'home', grad: 'May 2029', resumeFile: '/assets/resume-home.pdf?v=8d304a68' },
  { dir: 'root', grad: 'May 2030', resumeFile: '/assets/resume-root.pdf?v=060de6e1' },
];
const GRAD = /(<dt>Grad<\/dt><dd>)[^<]*(<\/dd>)/;
const resumePage = readFileSync(join(ROOT, 'resume/index.html'), 'utf8');
for (const c of COPIES) {
  const prefix = (html) => html.replace(/href="\/(?=(?:experience|projects|skills|interests|contact|resume)\/|#|")/g, `href="/${c.dir}/`);
  const config = (html) => html.replaceAll('"/assets/resume.pdf"', JSON.stringify(c.resumeFile)).replace(/(<script src="[./]*site-config\.js[^"]*"><\/script>)/,
    `$1\n  <script>window.SITE = Object.assign(window.SITE || {}, { resumeFile: ${JSON.stringify(c.resumeFile)} });</script>`);
  for (const [out, html] of built) {
    if (out === 'index.html' && !GRAD.test(html)) throw new Error('home page has no Grad line to change');
    write(`${c.dir}/${out}`, config(prefix(html.replace(GRAD, `$1${esc(c.grad)}$2`))));
  }
  // /resume/ is hand-written with relative paths; make them absolute for the deeper folder
  write(`${c.dir}/resume/index.html`, config(resumePage.replace(/(href|src)="\.\.\/(?=\w)/g, '$1="/')));
}

console.log('Done.');
