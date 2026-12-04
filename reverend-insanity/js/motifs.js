// Etched illustrations for Reverend Insanity in motion.
// Every motif is an inline SVG (viewBox 0 0 400 400) drawn like an engraving: paper-filled shapes,
// parallel "burin" lines clipped inside them (thicker lines = shadow), and an ink outline.
// Colours come from CSS custom properties (--ink, --paper, --accent) so one drawing works in every volume.
// Animated parts carry classes (.ri-flap, .ri-spin, ...) that js/../ri.css animates; .is-act on the
// <svg> plays the "activate" animation when the scene is clicked.

(function () {
  let uidN = 0;
  const uid = (p) => `${p}${(++uidN).toString(36)}`;
  const r2 = (n) => Math.round(n * 10) / 10;

  // Shading profiles: t is 0..1 across the shape (perpendicular to the lines) → stroke width
  const SHADE = {
    flat: () => 1.1,
    left: (t) => 0.5 + 2.6 * (1 - t) ** 1.6,
    right: (t) => 0.5 + 2.6 * t ** 1.6,
    round: (t) => 0.45 + 3.1 * Math.abs(t - 0.38) ** 1.4 * 1.9,   // cylinder lit slightly left of centre
    dark: () => 2.3,
    light: () => 0.6,
    bottom: (t) => 0.5 + 2.6 * t ** 1.8,
  };

  // Engraved shape: paper fill, clipped burin lines, ink outline.
  // o.box = [x, y, w, h] of the shape, o.angle in degrees (0 = vertical lines), o.gap line spacing.
  function etch(d, o = {}) {
    const id = uid('c');
    const [x, y, w, h] = o.box || [0, 0, 400, 400];
    const gap = o.gap || 5;
    const angle = o.angle || 0;
    const shade = SHADE[o.shade || 'round'];
    const cx = x + w / 2, cy = y + h / 2;
    const R = Math.hypot(w, h) / 2 + 4;
    let lines = '';
    for (let u = -R; u <= R; u += gap) {
      const t = (u + R) / (2 * R);
      lines += `<line x1="${r2(cx + u)}" y1="${r2(cy - R)}" x2="${r2(cx + u)}" y2="${r2(cy + R)}" stroke-width="${r2(shade(t))}"/>`;
    }
    const fill = o.fill || 'var(--paper)';
    const cls = o.cls ? ` class="${o.cls}"` : '';
    return `<g${cls}><clipPath id="${id}"><path d="${d}"/></clipPath>` +
      `<path d="${d}" fill="${fill}"${o.fillOpacity ? ` fill-opacity="${o.fillOpacity}"` : ''}/>` +
      `<g clip-path="url(#${id})" stroke="var(--ink)" stroke-linecap="round" opacity="${o.lineOpacity || 1}"><g transform="rotate(${angle} ${r2(cx)} ${r2(cy)})">${lines}</g></g>` +
      `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="${o.stroke || 2.6}" stroke-linejoin="round"/></g>`;
  }

  const circ = (cx, cy, r) => `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`;
  const ell = (cx, cy, rx, ry) => `M${cx - rx},${cy}a${rx},${ry} 0 1,0 ${2 * rx},0a${rx},${ry} 0 1,0 ${-2 * rx},0Z`;
  const glow = (cx, cy, r, cls = 'ri-pulse') => {
    const id = uid('g');
    return `<radialGradient id="${id}"><stop offset="0" stop-color="var(--accent)" stop-opacity=".95"/><stop offset=".45" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></radialGradient>` +
      `<circle class="${cls}" cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})"/>`;
  };
  // Seeded random so a motif looks the same every time for the same chapter
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // Soft edges for ground layers (waves, plains, water) so they fade out instead of ending in a box
  function fade(inner, cy = 300) {
    const id = uid('f'), gid = uid('fg');
    return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-100" y="0" width="600" height="420"><radialGradient id="${gid}" cx="200" cy="${cy}" r="230" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 ${cy}) scale(1 .62) translate(0 ${-cy})"><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>` +
      `<rect x="-100" y="0" width="600" height="420" fill="url(#${gid})"/></mask><g mask="url(#${id})">${inner}</g>`;
  }

  // Clock-like time rings (Spring Autumn Cicada, time path)
  function rings(cx, cy) {
    let ticks = '';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2, long = i % 5 === 0;
      const r1 = 182, r0 = long ? 166 : 174;
      ticks += `<line x1="${r2(cx + Math.cos(a) * r0)}" y1="${r2(cy + Math.sin(a) * r0)}" x2="${r2(cx + Math.cos(a) * r1)}" y2="${r2(cy + Math.sin(a) * r1)}" stroke-width="${long ? 2.4 : 1}"/>`;
    }
    let inner = '';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      inner += `<circle cx="${r2(cx + Math.cos(a) * 150)}" cy="${r2(cy + Math.sin(a) * 150)}" r="${i % 6 === 0 ? 3.2 : 1.4}" fill="var(--ink)"/>`;
    }
    return `<g class="ri-spin" stroke="var(--ink)" fill="none"><circle cx="${cx}" cy="${cy}" r="186" stroke-width="1.4"/><circle cx="${cx}" cy="${cy}" r="162" stroke-width="1"/>${ticks}</g>` +
      `<g class="ri-spin-rev">${inner}<circle cx="${cx}" cy="${cy}" r="140" fill="none" stroke="var(--ink)" stroke-width="1" stroke-dasharray="2 7"/></g>`;
  }

  const M = {};

  // ---------------------------------------------------------------- Spring Autumn Cicada
  M.cicada = () => {
    const lf = 'M196,168 C150,146 72,190 44,298 C88,306 160,258 196,196 Z';
    const lh = 'M197,198 C160,212 112,256 102,306 C142,296 182,256 199,218 Z';
    const rf = 'M204,168 C250,146 328,190 356,298 C312,306 240,258 204,196 Z';
    const rh = 'M203,198 C240,212 288,256 298,306 C258,296 218,256 201,218 Z';
    const veins = (side) => {
      const s = side < 0 ? -1 : 1, x0 = 200 + s * 4;
      let v = '';
      [[70, 290], [95, 262], [128, 228], [160, 205]].forEach(([dx, y]) => {
        const xe = 200 + s * (200 - dx);
        v += `<path d="M${x0},178 Q${200 + s * 60},${y - 70} ${xe},${y}" fill="none" stroke="var(--ink)" stroke-width="1.1"/>`;
      });
      return v;
    };
    const abd = 'M178,206 C176,250 186,292 200,316 C214,292 224,250 222,206 Z';
    let seg = '';
    for (let y = 222; y < 306; y += 14) seg += `<path d="M${182 + (y - 222) * 0.12},${y} Q200,${y + 7} ${218 - (y - 222) * 0.12},${y}" fill="none" stroke="var(--ink)" stroke-width="1.6"/>`;
    return rings(200, 200) + glow(200, 205, 150) +
      `<g class="ri-flap-l">${etch(lh, { box: [100, 196, 100, 112], angle: 40, gap: 6, shade: 'light', fillOpacity: 0.82 })}${etch(lf, { box: [44, 146, 154, 162], angle: 35, gap: 5.5, shade: 'left', fillOpacity: 0.86 })}${veins(-1)}</g>` +
      `<g class="ri-flap-r">${etch(rh, { box: [200, 196, 100, 112], angle: -40, gap: 6, shade: 'light', fillOpacity: 0.82 })}${etch(rf, { box: [202, 146, 154, 162], angle: -35, gap: 5.5, shade: 'right', fillOpacity: 0.86 })}${veins(1)}</g>` +
      etch(abd, { box: [176, 206, 48, 110], angle: 90, gap: 4, shade: 'bottom' }) + seg +
      etch(ell(200, 184, 26, 28), { box: [174, 156, 52, 56], gap: 4, shade: 'round' }) +
      etch(ell(200, 150, 30, 18), { box: [170, 132, 60, 36], gap: 3.6, shade: 'round' }) +
      `<circle cx="176" cy="146" r="10" fill="var(--ink)"/><circle cx="224" cy="146" r="10" fill="var(--ink)"/>` +
      `<circle class="ri-eye-glint" cx="173" cy="143" r="3" fill="var(--accent)"/><circle class="ri-eye-glint" cx="221" cy="143" r="3" fill="var(--accent)"/>` +
      `<path d="M192,132 Q186,112 170,104 M208,132 Q214,112 230,104" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>`;
  };

  // ---------------------------------------------------------------- Wine jar pouring into a cup (+ the Liquor worm)
  M.wine = () => {
    const jar = 'M-62,-40 C-92,-34 -100,10 -86,48 C-72,84 -30,96 0,96 C30,96 72,84 86,48 C100,10 92,-34 62,-40 C48,-46 30,-50 22,-62 L22,-78 L-22,-78 L-22,-62 C-30,-50 -48,-46 -62,-40 Z';
    const cup = 'M110,300 L290,300 C284,330 250,350 200,352 C150,350 116,330 110,300 Z';
    const foot = 'M184,350 L216,350 L222,372 L178,372 Z';
    const liquidId = uid('l');
    return glow(200, 300, 120) +
      `<g transform="translate(128 111) rotate(120)">` +
      etch(jar, { box: [-100, -78, 200, 174], angle: 90, gap: 5, shade: 'bottom' }) +
      `<path d="M-30,-80 Q0,-98 30,-80 L26,-66 Q0,-78 -26,-66 Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.4"/>` +
      `<rect x="-28" y="-4" width="56" height="62" rx="4" fill="var(--bg)" stroke="var(--ink)" stroke-width="2.4"/>` +
      `<text x="0" y="40" text-anchor="middle" font-size="40" font-family="serif" fill="var(--paper)" transform="rotate(-120 0 27)">酒</text></g>` +
      `<path class="ri-pour" d="M196,150 C214,180 206,226 202,296" fill="none" stroke="var(--accent)" stroke-width="11" stroke-linecap="round"/>` +
      `<path class="ri-pour ri-pour-2" d="M196,150 C214,180 206,226 202,296" fill="none" stroke="var(--paper)" stroke-width="3" stroke-linecap="round" opacity=".7"/>` +
      `<clipPath id="${liquidId}"><path d="${cup}"/></clipPath>` +
      etch(cup, { box: [110, 300, 180, 52], angle: 0, gap: 4.4, shade: 'round' }) +
      `<g clip-path="url(#${liquidId})"><rect class="ri-fill" x="100" y="298" width="200" height="60" fill="var(--accent)" opacity=".92"/></g>` +
      `<path d="${cup}" fill="none" stroke="var(--ink)" stroke-width="2.6"/>` +
      `<ellipse cx="200" cy="300" rx="90" ry="9" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.4"/>` +
      etch(foot, { box: [178, 350, 44, 22], gap: 3.6 }) +
      `<g class="ri-bob">${glow(282, 200, 34, 'ri-pulse-fast')}<g transform="translate(282 200) rotate(-20)"><path d="M-16,0 C-16,-10 16,-10 16,0 C16,10 -16,10 -16,0 Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/>` +
      `<path d="M-8,-6 L-8,6 M0,-7 L0,7 M8,-6 L8,6" stroke="var(--ink)" stroke-width="1.4"/><circle cx="-12" cy="-2" r="1.6" fill="var(--ink)"/></g></g>`;
  };

  // ---------------------------------------------------------------- Moon, bamboo and a moonblade
  M.moon = () => {
    const crescent = 'M250,52 A130,130 0 1,0 330,290 A106,106 0 1,1 250,52 Z';
    let craters = '';
    [[178, 150, 9], [160, 210, 13], [196, 262, 8], [150, 120, 6], [214, 300, 6]].forEach(([x, y, r]) => { craters += `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--ink)" stroke-width="1.4"/>`; });
    const bamboo = (x, h, lean) => {
      let s = `<g class="ri-sway" style="--o:${x}px 400px">`;
      const w = 13;
      s += etch(`M${x - w / 2},400 L${x - w / 2 + lean},${400 - h} L${x + w / 2 + lean},${400 - h} L${x + w / 2},400 Z`, { box: [x - w, 400 - h, w * 2 + Math.abs(lean), h], angle: 0, gap: 3, shade: 'round', stroke: 2 });
      for (let y = 400 - 46; y > 400 - h; y -= 46) {
        const lx = x + lean * ((400 - y) / h);
        s += `<path d="M${lx - 9},${y} L${lx + 9},${y}" stroke="var(--ink)" stroke-width="3"/>`;
        s += `<path d="M${lx + 6},${y - 2} q26,-10 44,-2 q-20,8 -44,2 Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.6"/>`;
      }
      return s + '</g>';
    };
    return glow(250, 170, 170) + etch(crescent, { box: [118, 40, 214, 262], angle: 0, gap: 4.5, shade: 'right' }) + craters +
      bamboo(78, 300, 10) + bamboo(118, 230, -6) + bamboo(342, 260, -12) +
      `<path class="ri-blade" d="M60,250 Q200,170 340,250 Q200,205 60,250 Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="2"/>`;
  };

  // ---------------------------------------------------------------- Mountain village (Qing Mao)
  M.mountain = () => {
    const far = 'M0,250 L60,170 L104,206 L170,96 L236,190 L276,150 L340,214 L400,176 L400,400 L0,400 Z';
    const near = 'M0,300 L54,262 L120,292 L188,224 L262,286 L322,254 L400,300 L400,400 L0,400 Z';
    let houses = '';
    [[90, 300], [150, 286], [220, 296], [290, 290], [340, 300]].forEach(([x, y], i) => {
      houses += `<g class="ri-house" style="--d:${i * 0.4}s"><path d="M${x - 14},${y} l14,-14 l14,14 Z" fill="var(--ink)"/><rect x="${x - 10}" y="${y}" width="20" height="14" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.6"/>` +
        `<rect class="ri-window" x="${x - 3}" y="${y + 4}" width="6" height="6" fill="var(--accent)"/><path d="M${x - 8},${y + 14} v14 M${x + 8},${y + 14} v14" stroke="var(--ink)" stroke-width="1.6"/></g>`;
    });
    return glow(300, 110, 90) + `<circle cx="300" cy="110" r="34" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.4"/>` +
      fade(etch(far, { box: [0, 96, 400, 304], angle: -30, gap: 5, shade: 'left' }), 240) +
      `<g class="ri-drift">` + `<path d="M-40,210 q40,-18 80,0 q40,-18 80,0 q40,-18 80,0" fill="none" stroke="var(--paper)" stroke-width="8" stroke-linecap="round" opacity=".85"/>` +
      `<path d="M200,236 q40,-18 80,0 q40,-18 80,0 q40,-18 80,0" fill="none" stroke="var(--paper)" stroke-width="6" stroke-linecap="round" opacity=".7"/></g>` +
      fade(etch(near, { box: [0, 224, 400, 176], angle: 20, gap: 3.8, shade: 'right' }), 280) + houses;
  };

  // ---------------------------------------------------------------- Howling wolf
  M.wolf = () => {
    const head = 'M150,360 C140,300 150,250 170,214 L160,150 L196,190 C210,170 222,150 236,118 C250,92 278,74 312,62 C306,78 298,92 288,104 C300,108 312,118 316,130 C298,134 282,140 270,150 C276,178 270,222 286,258 C300,290 300,330 290,360 Z';
    const ear = 'M170,214 L160,150 L196,190 Z';
    return glow(110, 110, 90) + `<circle cx="110" cy="110" r="58" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.4"/>` +
      `<g class="ri-howl">` + etch(head, { box: [140, 62, 176, 298], angle: 25, gap: 4.2, shade: 'right' }) +
      etch(ear, { box: [160, 150, 36, 64], gap: 3, shade: 'dark' }) +
      `<path d="M286,104 L312,62 M270,150 C262,146 254,146 246,150" fill="none" stroke="var(--ink)" stroke-width="2.4"/>` +
      `<path d="M250,140 L262,134" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/><circle class="ri-eye-glint" cx="246" cy="138" r="4" fill="var(--accent)"/>` +
      `<path d="M190,250 l14,8 M200,290 l16,6 M214,226 l12,10 M180,320 l18,4" stroke="var(--ink)" stroke-width="2.2"/></g>` +
      `<g class="ri-rings" fill="none" stroke="var(--ink)" stroke-width="2"><path d="M330,60 q16,-14 6,-34"/><path d="M346,72 q26,-22 12,-56"/><path d="M362,84 q36,-30 16,-80"/></g>`;
  };

  // ---------------------------------------------------------------- Lotus
  M.lotus = () => {
    let petals = '';
    const petal = (rot, len, wid, cls) => {
      const d = `M200,300 C${200 - wid},${300 - len * 0.4} ${200 - wid * 0.6},${300 - len * 0.9} 200,${300 - len} C${200 + wid * 0.6},${300 - len * 0.9} ${200 + wid},${300 - len * 0.4} 200,300 Z`;
      return `<g class="${cls}" style="--r:${rot}deg" transform="rotate(${rot} 200 300)">${etch(d, { box: [200 - wid, 300 - len, wid * 2, len], angle: 0, gap: 4, shade: 'round' })}<path d="M200,300 L200,${300 - len * 0.85}" stroke="var(--ink)" stroke-width="1.2"/></g>`;
    };
    [-78, 78, -56, 56].forEach((r) => { petals += petal(r, 120, 34, 'ri-petal-out'); });
    [-32, 32].forEach((r) => { petals += petal(r, 150, 38, 'ri-petal-mid'); });
    petals += petal(0, 170, 40, 'ri-petal-in');
    const water = 'M0,320 Q100,300 200,320 T400,320 L400,400 L0,400 Z';
    return glow(200, 230, 170) + fade(etch(water, { box: [0, 300, 400, 100], angle: 90, gap: 7, shade: 'bottom' }), 330) +
      `<ellipse cx="200" cy="318" rx="130" ry="14" fill="var(--ink)" opacity=".25"/>` + petals +
      `<circle class="ri-pulse-fast" cx="200" cy="238" r="12" fill="var(--accent)" stroke="var(--ink)" stroke-width="2"/>`;
  };

  // ---------------------------------------------------------------- Crossed sabres
  M.blade = () => {
    const sabre = 'M0,-170 C10,-120 14,-40 10,60 L-6,60 C-2,-40 -4,-120 0,-170 Z';
    const guard = 'M-26,60 L26,60 L22,72 L-22,72 Z';
    const grip = 'M-6,72 L6,72 L7,130 L-7,130 Z';
    const one = (rot, cls) => `<g class="${cls}" transform="translate(200 210) rotate(${rot})">` +
      etch(sabre, { box: [-8, -170, 20, 230], gap: 2.8, shade: 'left', stroke: 2 }) + etch(guard, { box: [-26, 60, 52, 12], gap: 3, shade: 'dark', stroke: 2 }) +
      etch(grip, { box: [-7, 72, 14, 58], angle: 70, gap: 4, shade: 'dark', stroke: 2 }) + `<circle cx="0" cy="138" r="8" fill="var(--accent)" stroke="var(--ink)" stroke-width="2"/></g>`;
    return glow(200, 180, 150) + one(-32, 'ri-sabre-l') + one(32, 'ri-sabre-r') +
      `<g class="ri-slash" stroke="var(--ink)" stroke-linecap="round"><path d="M40,90 L360,250" stroke-width="3"/><path d="M60,120 L340,260" stroke-width="1.2"/></g>`;
  };

  // ---------------------------------------------------------------- Skull and bones
  M.skull = () => {
    const skull = 'M200,70 C266,70 306,114 306,172 C306,206 292,226 276,240 L276,276 C276,288 266,294 256,294 L144,294 C134,294 124,288 124,276 L124,240 C108,226 94,206 94,172 C94,114 134,70 200,70 Z';
    const bone = (rot) => `<g transform="rotate(${rot} 200 300)">` + etch('M80,292 C70,282 60,292 66,300 C60,308 70,318 80,308 L320,308 C330,318 340,308 334,300 C340,292 330,282 320,292 Z', { box: [60, 282, 280, 36], angle: 90, gap: 3.4, shade: 'bottom', stroke: 2.2 }) + '</g>';
    return glow(200, 190, 160) + bone(24) + bone(-24) + etch(skull, { box: [94, 70, 212, 224], angle: 0, gap: 4.2, shade: 'round' }) +
      `<path d="M150,160 C130,160 124,186 136,200 C148,212 172,208 176,190 C180,172 168,160 150,160 Z M250,160 C270,160 276,186 264,200 C252,212 228,208 224,190 C220,172 232,160 250,160 Z" fill="var(--ink)"/>` +
      `<circle class="ri-eye-glint" cx="152" cy="186" r="6" fill="var(--accent)"/><circle class="ri-eye-glint" cx="248" cy="186" r="6" fill="var(--accent)"/>` +
      `<path d="M200,212 L188,238 L212,238 Z" fill="var(--ink)"/>` +
      `<g class="ri-jaw"><path d="M150,262 L150,290 M168,262 L168,292 M186,262 L186,294 M204,262 L204,294 M222,262 L222,292 M240,262 L240,290" stroke="var(--ink)" stroke-width="2.4"/></g>`;
  };

  // ---------------------------------------------------------------- Waves (river / sea)
  function waveRow(y, amp, len, shade, cls, gap = 4.4) {
    let d = `M-80,${y}`;
    for (let x = -80; x < 480; x += len) d += ` q${len / 4},${-amp} ${len / 2},0 q${len / 4},${amp * 0.6} ${len / 2},0`;
    d += ` L480,400 L-80,400 Z`;
    let curls = '';
    for (let x = -80 + len / 2; x < 480; x += len) curls += `<path d="M${x},${y} q-10,-${amp * 0.9} -22,-${amp * 0.2} q8,8 2,14" fill="none" stroke="var(--ink)" stroke-width="1.8"/>`;
    return `<g class="${cls}">` + etch(d, { box: [-80, y - amp, 560, 400 - y + amp], angle: 90, gap, shade }) + curls + '</g>';
  }
  M.river = () => glow(200, 120, 160) + `<circle cx="200" cy="120" r="54" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.4"/>` +
    fade(waveRow(200, 26, 120, 'light', 'ri-flow-3') + waveRow(250, 30, 100, 'bottom', 'ri-flow-2') + waveRow(308, 34, 90, 'bottom', 'ri-flow-1', 3.8), 270);

  // ---------------------------------------------------------------- Raft on the river with two figures, one black, one white
  M.raft = () => {
    let logs = '';
    for (let i = 0; i < 7; i++) logs += etch(`M${120 + i * 23},262 L${142 + i * 23},262 L${142 + i * 23},276 L${120 + i * 23},276 Z`, { box: [120 + i * 23, 262, 22, 14], angle: 90, gap: 3, shade: 'bottom', stroke: 1.8 });
    const person = (x, fill, glint) => `<g><circle cx="${x}" cy="200" r="10" fill="${fill}" stroke="var(--ink)" stroke-width="2"/>` +
      `<path d="M${x - 14},262 L${x - 10},214 Q${x},208 ${x + 10},214 L${x + 14},262 Z" fill="${fill}" stroke="var(--ink)" stroke-width="2"/>` +
      `<path d="M${x + 10},226 q10,6 14,0" fill="none" stroke="var(--ink)" stroke-width="2"/><circle cx="${x + 3}" cy="198" r="1.6" fill="${glint}"/></g>`;
    return glow(300, 110, 120) + `<circle cx="300" cy="110" r="40" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.4"/>` +
      fade(waveRow(236, 18, 120, 'light', 'ri-flow-3'), 280) +
      `<g class="ri-bob">` + logs + `<path d="M150,262 L150,150 M150,154 L216,186 L150,212" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.2"/>` +
      person(190, 'var(--ink)', 'var(--accent)') + person(240, 'var(--paper)', 'var(--ink)') + '</g>' +
      fade(waveRow(282, 24, 96, 'bottom', 'ri-flow-1', 3.8), 300);
  };

  // ---------------------------------------------------------------- Crane in flight
  M.crane = () => {
    const body = 'M120,210 C150,190 210,188 262,196 C286,200 304,192 320,176 L336,170 L326,184 C312,206 286,220 254,222 C200,228 150,226 120,210 Z';
    const wingUp = 'M170,200 C160,140 120,90 70,62 C120,74 190,112 240,196 Z';
    const wingDn = 'M180,214 C190,262 230,300 290,320 C240,300 210,260 236,212 Z';
    return glow(200, 200, 160) + `<g class="ri-glide">` +
      `<g class="ri-flap-up">${etch(wingUp, { box: [70, 62, 170, 138], angle: 40, gap: 4.4, shade: 'left' })}<path d="M90,72 L120,96 M110,80 L140,108 M130,92 L158,122" stroke="var(--ink)" stroke-width="3"/></g>` +
      etch(body, { box: [120, 170, 216, 58], angle: 90, gap: 3.6, shade: 'bottom' }) +
      `<g class="ri-flap-dn">${etch(wingDn, { box: [180, 212, 110, 108], angle: -30, gap: 4.4, shade: 'right' })}</g>` +
      `<circle cx="314" cy="180" r="6" fill="var(--accent)" stroke="var(--ink)" stroke-width="1.6"/>` +
      `<path d="M336,170 L380,160 L338,178" fill="var(--ink)"/><path d="M128,212 L60,236 M140,216 L80,252" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/></g>`;
  };

  // ---------------------------------------------------------------- Toad on a purple-gold rock
  M.toad = () => {
    const rock = 'M60,360 L90,280 L160,250 L250,256 L330,290 L350,360 Z';
    const body = 'M120,276 C110,210 150,160 200,160 C250,160 290,210 280,276 C260,290 140,290 120,276 Z';
    return glow(200, 230, 160) + etch(rock, { box: [60, 250, 290, 110], angle: -50, gap: 4, shade: 'right' }) +
      `<path d="M110,300 L160,286 L200,320 M250,280 L290,320" fill="none" stroke="var(--accent)" stroke-width="3"/>` +
      `<g class="ri-breathe">` + etch(body, { box: [110, 160, 180, 130], angle: 0, gap: 4, shade: 'round' }) +
      `<ellipse class="ri-throat" cx="200" cy="246" rx="42" ry="20" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/>` +
      `<circle cx="160" cy="176" r="20" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.4"/><circle cx="240" cy="176" r="20" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.4"/>` +
      `<ellipse cx="162" cy="178" rx="5" ry="10" fill="var(--ink)"/><ellipse cx="238" cy="178" rx="5" ry="10" fill="var(--ink)"/>` +
      `<path d="M150,222 Q200,236 250,222" fill="none" stroke="var(--ink)" stroke-width="2.4"/>` +
      `<circle cx="150" cy="250" r="4" fill="var(--accent)"/><circle cx="252" cy="244" r="5" fill="var(--accent)"/><circle cx="232" cy="212" r="3" fill="var(--accent)"/></g>`;
  };

  // ---------------------------------------------------------------- Primeval stones and coins
  M.coins = () => {
    const coin = (x, y, r, cls) => `<g class="${cls}">` + etch(circ(x, y, r), { box: [x - r, y - r, 2 * r, 2 * r], angle: 60, gap: 3.4, shade: 'right' }) +
      `<rect x="${x - r * 0.28}" y="${y - r * 0.28}" width="${r * 0.56}" height="${r * 0.56}" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/>` +
      `<circle cx="${x}" cy="${y}" r="${r * 0.78}" fill="none" stroke="var(--ink)" stroke-width="1.2"/></g>`;
    const crystal = (x, y, s) => etch(`M${x},${y - 40 * s} L${x + 22 * s},${y - 10 * s} L${x + 14 * s},${y + 30 * s} L${x - 14 * s},${y + 30 * s} L${x - 22 * s},${y - 10 * s} Z`, { box: [x - 22 * s, y - 40 * s, 44 * s, 70 * s], angle: 0, gap: 3, shade: 'left', fill: 'var(--accent)' }) +
      `<path d="M${x},${y - 40 * s} L${x},${y + 30 * s} M${x - 22 * s},${y - 10 * s} L${x + 22 * s},${y - 10 * s}" stroke="var(--ink)" stroke-width="1.4"/>`;
    let stack = '';
    for (let i = 0; i < 6; i++) stack += `<ellipse cx="270" cy="${330 - i * 14}" rx="56" ry="14" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.2"/><path d="M214,${330 - i * 14} v10 M326,${330 - i * 14} v10" stroke="var(--ink)" stroke-width="2"/>`;
    return glow(200, 230, 170) + stack + crystal(130, 300, 1.3) + crystal(180, 330, 0.8) + crystal(96, 340, 0.7) +
      coin(150, 140, 46, 'ri-coin-a') + coin(250, 120, 34, 'ri-coin-b') + coin(300, 210, 28, 'ri-coin-c');
  };

  // ---------------------------------------------------------------- An eye that follows the cursor
  M.eye = () => {
    const lid = 'M30,200 C100,100 300,100 370,200 C300,300 100,300 30,200 Z';
    let lashes = '';
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, x = 30 + 340 * t, y = 200 - 100 * Math.sin(Math.PI * t) * 0.98;
      const a = -Math.PI / 2 + (t - 0.5) * 1.4;
      lashes += `<path d="M${r2(x)},${r2(y)} l${r2(Math.cos(a) * 22)},${r2(Math.sin(a) * 22)}" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/>`;
    }
    let iris = '';
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; iris += `<path d="M${r2(Math.cos(a) * 26)},${r2(Math.sin(a) * 26)} L${r2(Math.cos(a) * 62)},${r2(Math.sin(a) * 62)}" stroke="var(--ink)" stroke-width="1.3"/>`; }
    return glow(200, 200, 190) + lashes + etch(lid, { box: [30, 100, 340, 200], angle: 90, gap: 6, shade: 'light' }) +
      `<g class="ri-iris" data-follow="1"><circle cx="0" cy="0" r="64" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.6"/>${iris}<circle cx="0" cy="0" r="26" fill="var(--ink)"/><circle cx="-12" cy="-14" r="7" fill="var(--paper)"/></g>` +
      `<path class="ri-lid" d="${lid}" fill="var(--bg)" stroke="var(--ink)" stroke-width="2.6"/>`;
  };

  // ---------------------------------------------------------------- Storm cloud and lightning
  M.lightning = () => {
    const cloud = 'M60,150 C40,110 90,80 120,96 C130,56 200,46 220,86 C246,54 316,70 312,112 C352,112 362,160 330,170 L80,170 C60,170 52,160 60,150 Z';
    const bolt = 'M214,166 L170,262 L206,262 L176,360 L262,232 L222,232 L252,166 Z';
    return glow(210, 260, 160, 'ri-flash-glow') + etch(cloud, { box: [40, 46, 322, 124], angle: 90, gap: 4, shade: 'bottom' }) +
      `<g class="ri-bolt">${etch(bolt, { box: [170, 166, 92, 194], angle: 30, gap: 4, shade: 'light', fill: 'var(--accent)' })}</g>` +
      `<g class="ri-rain" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"><path d="M90,190 l-8,22 M130,200 l-8,22 M300,196 l-8,22 M330,186 l-8,22 M110,240 l-8,22 M310,250 l-8,22"/></g>`;
  };

  // ---------------------------------------------------------------- Giant sun over the plains
  M.sun = () => {
    let rays = '';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, l = i % 2 ? 150 : 178;
      const a1 = a - 0.06, a2 = a + 0.06;
      rays += `<path d="M${r2(200 + Math.cos(a1) * 96)},${r2(170 + Math.sin(a1) * 96)} L${r2(200 + Math.cos(a) * l)},${r2(170 + Math.sin(a) * l)} L${r2(200 + Math.cos(a2) * 96)},${r2(170 + Math.sin(a2) * 96)} Z" fill="var(--ink)"/>`;
    }
    const plain = 'M0,300 Q120,276 220,296 T400,288 L400,400 L0,400 Z';
    let wolves = '';
    [[70, 1], [140, 0.8], [300, 0.9]].forEach(([x, s], i) => {
      wolves += `<g class="ri-run" style="--d:${i * 0.25}s" transform="translate(${x} 300) scale(${s})"><path d="M-30,0 L-24,-18 L-4,-22 L14,-20 L24,-30 L30,-26 L28,-16 L36,-12 L24,-10 L18,0 L12,-8 L-14,-8 L-20,0 Z" fill="var(--ink)"/></g>`;
    });
    return `<g class="ri-spin-slow">${rays}</g>` + glow(200, 170, 140) + etch(circ(200, 170, 92), { box: [108, 78, 184, 184], angle: 90, gap: 5, shade: 'bottom', fill: 'var(--accent)' }) +
      fade(etch(plain, { box: [0, 276, 400, 124], angle: 90, gap: 5, shade: 'bottom' }), 300) + wolves;
  };

  // ---------------------------------------------------------------- Constellation (stars and the dream realm)
  M.stars = (seed = 7) => {
    const R = rng(seed * 97 + 13);
    const pts = [];
    for (let i = 0; i < 9; i++) pts.push([60 + R() * 280, 60 + R() * 280]);
    let lines = '', stars = '';
    for (let i = 1; i < pts.length; i++) lines += `<path class="ri-cline" style="--d:${i * 0.18}s" d="M${r2(pts[i - 1][0])},${r2(pts[i - 1][1])} L${r2(pts[i][0])},${r2(pts[i][1])}" stroke="var(--ink)" stroke-width="2"/>`;
    pts.forEach(([x, y], i) => {
      const s = i % 3 === 0 ? 10 : 6;
      stars += `<path class="ri-twinkle" style="--d:${(i * 0.37) % 2}s" d="M${r2(x)},${r2(y - s * 1.8)} L${r2(x + s * 0.4)},${r2(y - s * 0.4)} L${r2(x + s * 1.8)},${r2(y)} L${r2(x + s * 0.4)},${r2(y + s * 0.4)} L${r2(x)},${r2(y + s * 1.8)} L${r2(x - s * 0.4)},${r2(y + s * 0.4)} L${r2(x - s * 1.8)},${r2(y)} L${r2(x - s * 0.4)},${r2(y - s * 0.4)} Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="1.6"/>`;
    });
    let dust = '';
    for (let i = 0; i < 60; i++) dust += `<circle cx="${r2(R() * 400)}" cy="${r2(R() * 400)}" r="${r2(0.6 + R() * 1.6)}" fill="var(--ink)" opacity="${r2(0.3 + R() * 0.6)}"/>`;
    return glow(200, 200, 190) + `<g class="ri-spin-slow"><circle cx="200" cy="200" r="178" fill="none" stroke="var(--ink)" stroke-width="1.2" stroke-dasharray="1 6"/>${dust}</g>` +
      `<circle cx="200" cy="200" r="150" fill="none" stroke="var(--ink)" stroke-width="1"/><path d="M50,200 L350,200 M200,50 L200,350" stroke="var(--ink)" stroke-width=".8" stroke-dasharray="3 5"/>` + lines + stars;
  };

  // ---------------------------------------------------------------- A reaching hand holding a glowing Gu
  M.hand = () => {
    const hand = 'M130,400 L136,300 C120,270 104,236 104,212 C104,200 120,196 128,206 L150,240 L146,150 C146,136 166,134 168,148 L176,224 L178,128 C178,112 200,112 202,128 L206,222 L214,140 C216,124 236,126 236,142 L234,230 L248,168 C252,154 270,158 268,172 L258,262 C256,300 246,330 250,400 Z';
    return glow(200, 96, 110, 'ri-pulse-fast') + `<g class="ri-bob"><circle cx="200" cy="96" r="22" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.4"/>` +
      `<path d="M188,90 Q200,80 212,90 M186,100 Q200,110 214,100" fill="none" stroke="var(--ink)" stroke-width="1.6"/></g>` +
      `<g class="ri-reach">` + etch(hand, { box: [104, 112, 166, 288], angle: 0, gap: 3.4, shade: 'right' }) +
      `<path d="M150,240 C160,250 168,252 176,248 M176,224 C184,234 196,236 206,222 M206,222 C214,232 226,236 234,230" fill="none" stroke="var(--ink)" stroke-width="1.6"/></g>`;
  };

  // ---------------------------------------------------------------- Stone gate (inheritances, blessed lands)
  M.door = () => {
    const frame = 'M70,380 L70,150 C70,80 130,40 200,40 C270,40 330,80 330,150 L330,380 Z';
    const left = 'M100,380 L100,156 C100,104 140,72 200,70 L200,380 Z';
    const right = 'M300,380 L300,156 C300,104 260,72 200,70 L200,380 Z';
    return `<g class="ri-light">${glow(200, 230, 170, 'ri-pulse')}</g>` + etch(frame, { box: [70, 40, 260, 340], angle: 0, gap: 4, shade: 'round' }) +
      `<path d="M100,380 L100,156 C100,104 140,72 200,70 C260,72 300,104 300,156 L300,380 Z" fill="var(--accent)"/>` +
      `<g class="ri-door-l">${etch(left, { box: [100, 70, 100, 310], angle: 0, gap: 3.4, shade: 'left' })}<circle cx="184" cy="236" r="8" fill="none" stroke="var(--ink)" stroke-width="3"/>` +
      `<path d="M120,140 h60 M120,300 h60" stroke="var(--ink)" stroke-width="2"/></g>` +
      `<g class="ri-door-r">${etch(right, { box: [200, 70, 100, 310], angle: 0, gap: 3.4, shade: 'right' })}<circle cx="216" cy="236" r="8" fill="none" stroke="var(--ink)" stroke-width="3"/>` +
      `<path d="M220,140 h60 M220,300 h60" stroke="var(--ink)" stroke-width="2"/></g>` +
      `<path d="M40,380 L360,380" stroke="var(--ink)" stroke-width="4"/>`;
  };

  // ---------------------------------------------------------------- Black and white mask (disguise, the twin demons)
  M.mask = () => {
    const face = 'M200,60 C280,60 320,120 318,190 C316,270 260,340 200,350 C140,340 84,270 82,190 C80,120 120,60 200,60 Z';
    const half = 'M200,60 C280,60 320,120 318,190 C316,270 260,340 200,350 Z';
    return glow(200, 200, 180) + `<g class="ri-turn">` + etch(face, { box: [80, 60, 240, 290], angle: 0, gap: 4.4, shade: 'light' }) +
      `<path d="${half}" fill="var(--ink)"/>` +
      `<path d="M128,170 C140,150 170,150 182,170 C170,184 140,186 128,170 Z" fill="var(--ink)"/>` +
      `<path d="M218,170 C230,150 260,150 272,170 C260,184 230,186 218,170 Z" fill="var(--paper)"/>` +
      `<circle class="ri-eye-glint" cx="156" cy="170" r="5" fill="var(--accent)"/><circle class="ri-eye-glint" cx="244" cy="170" r="5" fill="var(--accent)"/>` +
      `<path d="M160,270 Q200,300 240,270" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M118,130 Q150,112 180,130 M220,130 Q250,112 282,130" fill="none" stroke="var(--accent)" stroke-width="3"/></g>`;
  };

  // ---------------------------------------------------------------- Flames (refinement furnace)
  M.fire = () => {
    const tripod = 'M110,300 L290,300 L272,360 L128,360 Z';
    const flame = (x, h, w, cls, fill) => `<path class="${cls}" d="M${x - w},300 C${x - w},${300 - h * 0.5} ${x - w * 0.2},${300 - h * 0.7} ${x},${300 - h} C${x + w * 0.2},${300 - h * 0.7} ${x + w},${300 - h * 0.5} ${x + w},300 Z" fill="${fill}" stroke="var(--ink)" stroke-width="2.2"/>`;
    return glow(200, 220, 190, 'ri-pulse-fast') + flame(200, 230, 80, 'ri-flame-a', 'var(--accent)') + flame(150, 150, 50, 'ri-flame-b', 'var(--paper)') +
      flame(252, 170, 50, 'ri-flame-c', 'var(--paper)') + flame(200, 130, 40, 'ri-flame-b', 'var(--bg)') +
      etch(tripod, { box: [110, 300, 180, 60], angle: 90, gap: 4, shade: 'bottom' }) + `<path d="M140,360 L126,396 M260,360 L274,396 M200,360 L200,396" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>`;
  };

  // ---------------------------------------------------------------- Blood moon and dripping blood
  M.blood = () => {
    let drips = '';
    [[120, 0], [176, 0.6], [236, 0.3], [290, 0.9]].forEach(([x, d]) => {
      drips += `<g class="ri-drip" style="--d:${d}s"><path d="M${x},212 C${x - 9},230 ${x - 9},244 ${x},246 C${x + 9},244 ${x + 9},230 ${x},212 Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="1.6"/></g>`;
    });
    const pool = 'M40,340 C80,320 140,330 200,324 C260,318 330,330 360,344 C330,370 80,372 40,340 Z';
    return glow(200, 120, 160) + etch(circ(200, 120, 90), { box: [110, 30, 180, 180], angle: 70, gap: 4.2, shade: 'right', fill: 'var(--accent)' }) +
      `<path d="M80,200 C120,196 140,212 180,206 C220,200 260,214 320,204" fill="none" stroke="var(--ink)" stroke-width="3"/>` + drips +
      etch(pool, { box: [40, 318, 320, 54], angle: 90, gap: 3, shade: 'bottom', fill: 'var(--accent)' });
  };

  // ---------------------------------------------------------------- Serpentine dragon (JS undulates .ri-dragon-body)
  M.dragon = () => {
    return glow(200, 200, 180) + `<g class="ri-dragon" data-dragon="1"><path class="ri-dragon-body" d="" fill="none" stroke="var(--ink)" stroke-width="34" stroke-linecap="round"/>` +
      `<path class="ri-dragon-belly" d="" fill="none" stroke="var(--paper)" stroke-width="24" stroke-linecap="round"/>` +
      `<path class="ri-dragon-scales" d="" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-dasharray="3 6"/>` +
      `<g class="ri-dragon-head"><path d="M0,-20 L46,-12 L60,0 L46,12 L0,20 C-10,10 -10,-10 0,-20 Z" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.6"/>` +
      `<path d="M10,-18 L-8,-40 M14,18 L-4,40" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="-6" r="4" fill="var(--accent)" stroke="var(--ink)" stroke-width="1.4"/>` +
      `<path d="M60,0 q24,-10 40,6 M60,0 q24,10 40,-6" fill="none" stroke="var(--ink)" stroke-width="2"/></g></g>`;
  };

  // ---------------------------------------------------------------- Venerable's throne: nine tiers of a pagoda under a halo
  M.throne = () => {
    let tiers = '';
    for (let i = 0; i < 9; i++) {
      const y = 360 - i * 30, w = 160 - i * 14;
      tiers += `<g class="ri-tier" style="--d:${i * 0.12}s">` + etch(`M${200 - w},${y} L${200 + w},${y} L${200 + w - 18},${y - 14} L${200 - w + 18},${y - 14} Z`, { box: [200 - w, y - 14, 2 * w, 14], angle: 90, gap: 2.6, shade: 'bottom', stroke: 2 }) +
        etch(`M${200 - w + 26},${y - 14} L${200 + w - 26},${y - 14} L${200 + w - 26},${y - 30} L${200 - w + 26},${y - 30} Z`, { box: [200 - w + 26, y - 30, 2 * w - 52, 16], gap: 3.6, shade: 'round', stroke: 1.6 }) + '</g>';
    }
    return `<g class="ri-spin-slow"><circle cx="200" cy="70" r="70" fill="none" stroke="var(--ink)" stroke-width="1.4" stroke-dasharray="4 6"/></g>` + glow(200, 70, 110) +
      `<circle cx="200" cy="70" r="40" fill="var(--accent)" stroke="var(--ink)" stroke-width="2.6"/><text x="200" y="84" text-anchor="middle" font-family="serif" font-size="40" fill="var(--paper)">九</text>` + tiers;
  };

  // ---------------------------------------------------------------- A Gu worm (default for anything about Gu)
  M.worm = () => {
    let segs = '';
    for (let i = 0; i < 9; i++) {
      const x = 100 + i * 26, r = 30 - Math.abs(i - 3) * 2.4;
      segs += `<g class="ri-seg" style="--d:${i * 0.08}s">` + etch(circ(x, 220, r), { box: [x - r, 220 - r, 2 * r, 2 * r], angle: 90, gap: 3.4, shade: 'bottom', stroke: 2.2 }) + '</g>';
    }
    return glow(200, 210, 170) + `<g class="ri-crawl">` + segs +
      `<circle cx="88" cy="210" r="5" fill="var(--ink)"/><circle cx="86" cy="208" r="1.6" fill="var(--accent)"/>` +
      `<path d="M78,196 q-12,-22 -2,-38 M90,192 q-2,-24 12,-36" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/></g>` +
      `<path d="M40,262 Q200,290 360,262" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="2 8"/>`;
  };

  // Keyword → motif for chapters without a hand-picked scene. First match wins, so order matters.
  const KEYWORDS = [
    ['cicada', /spring autumn|cicada|rebirth|rebirths|time path|river of time|regret/i],
    ['wine', /wine|liquor|drunk|alcohol/i],
    ['moon', /moon|moonblade|night/i],
    ['wolf', /wolf|wolves|dog|hound|lycan|tiger|lion|beast|boar|bear/i],
    ['lotus', /lotus|flower|blossom|petal|orchid/i],
    ['crane', /crane|bird|feather|eagle|wing|pheasant|bat|fly|flying|soar|peacock|oriole|crow/i],
    ['toad', /toad|frog|rock/i],
    ['dragon', /dragon|snake|python|crocodile|serpent|centipede/i],
    ['raft', /raft|boat|ship|warship/i],
    ['river', /river|sea|water|fish|shark|ocean|tide|lake|wave/i],
    ['lightning', /lightning|thunder|storm|tribulation|calamity|explosion|boom/i],
    ['skull', /bone|skull|death|dead|die|dies|died|corpse|zombie|grave|kill|killing|slaughter|murder|demise/i],
    ['coins', /stone|auction|sell|selling|sale|trade|business|profit|fortune|wealth|money|extort|rob|loot|price|transaction|bankrupt|harvest/i],
    ['sun', /sun|yang|giant sun|desert|plain/i],
    ['stars', /star|dream|constellation|sky|heaven|venerable/i],
    ['fire', /fire|flame|burn|blazing|refin|furnace/i],
    ['blood', /blood|crimson|red/i],
    ['snow', /snow|ice|frost|winter|blizzard|cold|freez/i],
    ['blade', /vs\.?|versus|battle|fight|duel|sword|blade|spear|challenge|war|attack|assault|ambush|clash/i],
    ['mask', /face|mask|disguise|identity|exposed|clone|soul|imposter|fake/i],
    ['door', /inheritance|door|gate|passage|blessed land|grotto|cave|palace|hall|building|tower/i],
    ['eye', /eye|see|seeing|watch|investigat|suspicion|probing|secret|mystery|scheme|plot|plan|trap|wisdom/i],
    ['hand', /hand|gift|borrow|lend|take|grasp|palm|help|save|deal/i],
    ['mountain', /mountain|village|peak|valley|clan|tribe|city/i],
    ['throne', /rank nine|rank eight|immortal ascension|venerable|sovereign/i],
  ];
  M.snow = () => M.mountain();   // snow scenes reuse the mountain; the canvas adds the snow

  function pick(title) {
    for (const [m, re] of KEYWORDS) if (re.test(title)) return m;
    return 'worm';
  }

  // Build a complete <svg>. motif: name; seed: chapter number (changes star layouts etc.)
  function svg(motif, seed = 1, extraClass = '') {
    const draw = M[motif] || M.worm;
    return `<svg class="ri-motif ri-m-${motif} ${extraClass}" viewBox="0 0 400 400" role="img" aria-label="${motif} illustration" xmlns="http://www.w3.org/2000/svg">${draw(seed)}</svg>`;
  }

  // Live behaviour that CSS can't do: the eye follows the pointer, the dragon undulates.
  function animate(root) {
    const svgs = [...root.querySelectorAll('.ri-motif')];
    let raf = 0, mx = innerWidth / 2, my = innerHeight / 2;
    const onMove = (e) => { mx = e.clientX; my = e.clientY; };
    addEventListener('pointermove', onMove, { passive: true });
    const tick = (t) => {
      for (const s of svgs) {
        const iris = s.querySelector('[data-follow]');
        if (iris) {
          const b = s.getBoundingClientRect();
          const sx = 400 / (b.width || 1);
          const dx = (mx - (b.left + b.width / 2)) * sx, dy = (my - (b.top + b.height / 2)) * sx;
          const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 300);
          iris.setAttribute('transform', `translate(${r2(200 + (dx / d) * 70 * k)} ${r2(200 + (dy / d) * 34 * k)})`);
        }
        const dragon = s.querySelector('[data-dragon]');
        if (dragon) {
          const pts = [];
          const sp = s.classList.contains('is-act') ? 0.006 : 0.0022;
          for (let i = 0; i <= 40; i++) {
            const u = i / 40;
            const x = 40 + u * 300;
            const y = 210 + Math.sin(u * 9 - t * sp) * (46 * (0.4 + u * 0.6)) + Math.cos(u * 3 + t * 0.001) * 16;
            pts.push([x, y]);
          }
          const d = 'M' + pts.map(([x, y]) => `${r2(x)},${r2(y)}`).join(' L');
          dragon.querySelector('.ri-dragon-body').setAttribute('d', d);
          dragon.querySelector('.ri-dragon-belly').setAttribute('d', d);
          dragon.querySelector('.ri-dragon-scales').setAttribute('d', d);
          const [hx, hy] = pts[40], [px, py] = pts[38];
          dragon.querySelector('.ri-dragon-head').setAttribute('transform', `translate(${r2(hx)} ${r2(hy)}) rotate(${r2(Math.atan2(hy - py, hx - px) * 57.3)})`);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', onMove); };
  }

  window.RI_MOTIFS = { svg, pick, animate, names: Object.keys(M).filter((k) => k !== 'snow') };
})();
