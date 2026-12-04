// Canvas "weather" behind every scene: rain, snow, embers, stars, motes, petals, blood, bubbles, ash, leaves, lightning.
// Particles shy away from the pointer; burst(x, y) throws a ring of sparks; rewind(true) runs time backwards.
(function () {
  const MODES = {
    none: { n: 0, make: () => ({}), draw: 'dot' },
    rain: { n: 160, make: (w, h, R) => ({ x: R() * w, y: R() * h, vx: -1.2, vy: 9 + R() * 6, l: 10 + R() * 14, a: 0.35 + R() * 0.4 }), draw: 'streak' },
    lightning: { n: 140, make: (w, h, R) => ({ x: R() * w, y: R() * h, vx: -2, vy: 11 + R() * 6, l: 12 + R() * 14, a: 0.35 + R() * 0.4 }), draw: 'streak', flashes: true },
    snow: { n: 140, make: (w, h, R) => ({ x: R() * w, y: R() * h, vx: 0, vy: 0.6 + R() * 1.2, r: 1 + R() * 2.6, a: 0.6 + R() * 0.4, ph: R() * 6 }), draw: 'dot', sway: 0.8 },
    embers: { n: 90, make: (w, h, R) => ({ x: R() * w, y: h + R() * h, vx: 0, vy: -(0.6 + R() * 1.6), r: 1 + R() * 2.4, a: 0.5 + R() * 0.5, ph: R() * 6 }), draw: 'glow', sway: 0.6, color: 'accent' },
    stars: { n: 160, make: (w, h, R) => ({ x: R() * w, y: R() * h, vx: 0.05, vy: 0, r: 0.4 + R() * 1.8, a: R(), ph: R() * 6 }), draw: 'twinkle' },
    motes: { n: 70, make: (w, h, R) => ({ x: R() * w, y: R() * h, vx: (R() - 0.5) * 0.3, vy: -(0.1 + R() * 0.4), r: 1.4 + R() * 3, a: 0.4 + R() * 0.5, ph: R() * 6 }), draw: 'glow', sway: 0.4, color: 'accent' },
    petals: { n: 46, make: (w, h, R) => ({ x: R() * w, y: -R() * h, vx: 0.6 + R(), vy: 0.8 + R() * 1.2, r: 4 + R() * 5, a: 0.8, ph: R() * 6, rot: R() * 6 }), draw: 'petal', sway: 1.4, color: 'accent' },
    blood: { n: 60, make: (w, h, R) => ({ x: R() * w, y: -R() * h, vx: 0, vy: 2 + R() * 5, r: 1.5 + R() * 3, a: 0.8, ph: 0 }), draw: 'drop', color: 'accent' },
    bubbles: { n: 60, make: (w, h, R) => ({ x: R() * w, y: h + R() * h, vx: 0, vy: -(0.5 + R() * 1.3), r: 2 + R() * 7, a: 0.5, ph: R() * 6 }), draw: 'ring', sway: 0.7 },
    ash: { n: 110, make: (w, h, R) => ({ x: R() * w, y: R() * h, vx: 0.4 + R() * 0.8, vy: 0.2 + R() * 0.6, r: 0.8 + R() * 2.2, a: 0.25 + R() * 0.4, ph: R() * 6 }), draw: 'dot', sway: 0.5, color: 'ink' },
    leaves: { n: 40, make: (w, h, R) => ({ x: R() * w, y: -R() * h, vx: 1 + R() * 1.5, vy: 0.7 + R(), r: 5 + R() * 5, a: 0.85, ph: R() * 6, rot: R() * 6 }), draw: 'leaf', sway: 1.8 },
  };

  class FX {
    constructor(canvas) {
      this.c = canvas; this.g = canvas.getContext('2d');
      this.p = []; this.sparks = []; this.mode = 'motes'; this.dir = 1; this.flash = 0;
      this.px = -999; this.py = -999; this.colors = { ink: '#000', paper: '#fff', accent: '#ff0' };
      this.R = Math.random; this.density = matchMedia('(max-width: 640px)').matches ? 0.55 : 1;
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.resize = this.resize.bind(this); this.frame = this.frame.bind(this);
      addEventListener('resize', this.resize);
      addEventListener('pointermove', (e) => { this.px = e.clientX; this.py = e.clientY; }, { passive: true });
      this.resize(); requestAnimationFrame(this.frame);
    }
    resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      this.w = this.c.clientWidth || innerWidth; this.h = this.c.clientHeight || innerHeight;
      this.c.width = this.w * dpr; this.c.height = this.h * dpr; this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    set(mode, colors) {
      if (colors) this.colors = colors;
      if (mode === this.mode && this.p.length) return;
      this.mode = MODES[mode] ? mode : 'motes';
      const M = MODES[this.mode], n = Math.round(M.n * this.density * (this.reduced ? 0.3 : 1));
      this.p = Array.from({ length: n }, () => M.make(this.w, this.h, this.R));
    }
    rewind(on) { this.dir = on ? -2.6 : 1; }
    burst(x, y, n = 36) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.2, s = 3 + Math.random() * 7;
        this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1 });
      }
    }
    strike() { this.flash = 1; }
    frame(t) {
      const { g, w, h } = this, M = MODES[this.mode], col = this.colors;
      g.clearRect(0, 0, w, h);
      const main = col[M.color || 'paper'];
      const dir = this.reduced ? 0.25 * this.dir : this.dir;
      if (M.flashes && Math.random() < 0.004) this.flash = 1;
      if (this.flash > 0.01) { g.fillStyle = col.paper; g.globalAlpha = this.flash * 0.55; g.fillRect(0, 0, w, h); this.flash *= 0.86; }
      for (const q of this.p) {
        // pointer repulsion
        const dx = q.x - this.px, dy = q.y - this.py, d2 = dx * dx + dy * dy;
        if (d2 < 14400) { const f = (1 - d2 / 14400) * 2.2; const d = Math.sqrt(d2) || 1; q.x += (dx / d) * f; q.y += (dy / d) * f; }
        const sway = M.sway ? Math.sin(t * 0.0016 + q.ph) * M.sway : 0;
        q.x += (q.vx + sway) * dir; q.y += q.vy * dir;
        if (q.rot !== undefined) q.rot += 0.02 * dir;
        if (q.y > h + 30) { q.y = -20; q.x = this.R() * w; } else if (q.y < -40) { q.y = h + 20; q.x = this.R() * w; }
        if (q.x > w + 30) q.x = -20; else if (q.x < -30) q.x = w + 20;
        g.globalAlpha = q.a;
        switch (M.draw) {
          case 'streak': g.strokeStyle = col.paper; g.lineWidth = 1.2; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + q.vx * 2, q.y - q.l * Math.sign(dir)); g.stroke(); break;
          case 'dot': g.fillStyle = main; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); break;
          case 'glow': g.fillStyle = main; g.globalAlpha = q.a * (0.6 + 0.4 * Math.sin(t * 0.004 + q.ph)); g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); g.globalAlpha *= 0.25; g.beginPath(); g.arc(q.x, q.y, q.r * 3.4, 0, 7); g.fill(); break;
          case 'twinkle': g.fillStyle = col.paper; g.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 0.0012 + q.ph)); g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); break;
          case 'petal': case 'leaf':
            g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.fillStyle = M.draw === 'leaf' ? col.ink : main; g.strokeStyle = col.ink; g.lineWidth = 1;
            g.beginPath(); g.ellipse(0, 0, q.r, q.r * 0.45, 0, 0, 7); g.fill(); if (M.draw === 'petal') g.stroke(); g.restore(); break;
          case 'drop': g.fillStyle = main; g.beginPath(); g.ellipse(q.x, q.y, q.r * 0.7, q.r * 1.5, 0, 0, 7); g.fill(); break;
          case 'ring': g.strokeStyle = col.paper; g.lineWidth = 1.2; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.stroke(); break;
        }
      }
      g.globalAlpha = 1;
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.x += s.vx; s.y += s.vy; s.vx *= 0.93; s.vy *= 0.93; s.life -= 0.022;
        if (s.life <= 0) { this.sparks.splice(i, 1); continue; }
        g.globalAlpha = s.life; g.fillStyle = col.accent; g.beginPath(); g.arc(s.x, s.y, 2.6 * s.life + 0.6, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      requestAnimationFrame(this.frame);
    }
  }
  window.RI_FX = FX;
})();
