/* Entrance: night garden, fireflies, sound, and the button that opens the gift.
   All words come from textos.json; the gift (gift.html/css/js) loads only after the button is pressed. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  let T = {}; // entrance texts, from textos.json
  const live = $('#live');

  /* ---------------- seeded randomness so the garden is the same on every visit ---------------- */
  let seed = 517;
  const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = (a, b) => a + (b - a) * rnd();
  const f1 = (n) => Math.round(n * 10) / 10;

  /* ---------------- procedural flora ---------------- */
  const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const blade = (x, y, w, h, bend) =>
    `M${f1(x - w / 2)} ${f1(y)}Q${f1(x - w * .3 + bend * .45)} ${f1(y - h * .55)} ${f1(x + bend)} ${f1(y - h)}Q${f1(x + w * .3 + bend * .5)} ${f1(y - h * .5)} ${f1(x + w / 2)} ${f1(y)}Z`;
  // a leaf lying along +x from the origin; returns outline and vein paths
  function leaf(L, W, tipCurl = 0) {
    const out = `M0 0C${f1(L * .22)} ${f1(-W * 1.05)} ${f1(L * .7)} ${f1(-W * .95 + tipCurl)} ${f1(L)} ${f1(tipCurl)}C${f1(L * .72)} ${f1(W * .8 + tipCurl)} ${f1(L * .25)} ${f1(W)} 0 0Z`;
    let veins = `M0 0Q${f1(L * .5)} ${f1(tipCurl * .3)} ${f1(L * .97)} ${f1(tipCurl)}`;
    for (let i = 1; i < 7; i++) {
      const t = i / 7.4, x = L * t, y = tipCurl * t * t * .9, s = W * Math.sin(Math.PI * Math.min(1, t * 1.05)) * .8;
      veins += `M${f1(x)} ${f1(y)}Q${f1(x + L * .07)} ${f1(y - s * .55)} ${f1(x + L * .14)} ${f1(y - s * .92)}`;
      veins += `M${f1(x)} ${f1(y)}Q${f1(x + L * .07)} ${f1(y + s * .55)} ${f1(x + L * .14)} ${f1(y + s * .92)}`;
    }
    return { out, veins };
  }
  function grad(defs, id, stops, x2 = 0, y2 = 1) {
    const g = svgEl('linearGradient', { id, x1: 0, y1: 0, x2, y2 }, defs);
    stops.forEach(([o, c, a = 1]) => svgEl('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g));
  }
  function frond(g, x, y, len, ang, dir, fill, n = 26) {
    // a fern frond hanging from (x, y); rachis bends under its own weight
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = ang + dir * t * t * 1.15;
      const px = i ? pts[i - 1][0] + Math.cos(a) * len / n : x, py = i ? pts[i - 1][1] + Math.sin(a) * len / n : y;
      pts.push([px, py, a]);
    }
    svgEl('path', { d: 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L'), stroke: fill, 'stroke-width': 2.2, fill: 'none' }, g);
    for (let i = 2; i < n; i++) {
      const [px, py, a] = pts[i], t = i / n, l = len * .2 * Math.sin(Math.PI * Math.min(1, .15 + t * .95)) + 3;
      for (const s of [-1, 1]) {
        const lf = leaf(l, l * .2, s * l * .06);
        svgEl('path', { d: lf.out, fill, transform: `translate(${f1(px)} ${f1(py)}) rotate(${f1((a + s * 1.05) * 57.3)})` }, g);
      }
    }
  }
  function buildGarden() {
    seed = 517;
    document.querySelectorAll('.layer').forEach((l) => (l.textContent = ''));
    const layer = (cls) => { const host = $('.layer.' + cls), w = host.clientWidth, h = host.clientHeight; const s = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }); const box = document.createElement('div'); box.className = 'sv'; box.appendChild(s); host.appendChild(box); return { s, box, w, h, defs: svgEl('defs', {}, s) }; };
    const portrait = innerHeight > innerWidth;

    /* far: soft, cool, out of focus */
    {
      const { s, box, w, h, defs } = layer('far');
      svgEl('filter', { id: 'bf', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs).appendChild(svgEl('feGaussianBlur', { stdDeviation: portrait ? 2.2 : 3 }));
      grad(defs, 'gf', [[0, '#21452D'], [1, '#0A1810']]);
      box.classList.add('sway', 'slow');
      const g = svgEl('g', { filter: 'url(#bf)' }, s);
      const n = Math.round(w / 26);
      for (let i = 0; i < n; i++) {
        const x = R(-.02, 1.02) * w, hh = h * R(.22, .58) * (Math.abs(x / w - .5) < .16 ? .55 : 1);
        svgEl('path', { d: blade(x, h, R(5, 12), hh, R(-40, 40)), fill: 'url(#gf)', opacity: R(.5, .9).toFixed(2) }, g);
      }
      // tall stems with closed buds, the cocoons of the garden
      for (const [px, hh, b] of [[.12, .62, 30], [.86, .7, -40], [.72, .5, 24]]) {
        const x = px * w, top = h - h * hh;
        svgEl('path', { d: `M${f1(x)} ${h}Q${f1(x + b * .3)} ${f1(h - h * hh * .6)} ${f1(x + b)} ${f1(top)}`, stroke: '#1C3B26', 'stroke-width': 2.4, fill: 'none' }, g);
        svgEl('path', { d: 'M0 0C9 5 11 20 0 30C-11 20-9 5 0 0Z', fill: '#3B1828', transform: `translate(${f1(x + b)} ${f1(top)}) rotate(${b > 0 ? 150 : -150})` }, g);
      }
    }

    /* mid: crisp grass, rim lit by the egg */
    {
      const { s, box, w, h, defs } = layer('mid');
      grad(defs, 'gm', [[0, '#2D5A36'], [.6, '#122A19'], [1, '#07130B']]);
      grad(defs, 'gr', [[0, '#FFD98A', .5], [.5, '#FFD98A', 0]]);
      defs.insertAdjacentHTML('beforeend', `<g id="cricket" fill="#0A140C"><path d="M-22 0C-18-7-4-9 10-6C16-5 20-2 20 1C14 4-6 5-22 0Z"/><circle cx="20" cy="-1" r="4.5"/><path d="M22-4Q34-22 46-26M21-3Q36-14 50-12" stroke="#0A140C" stroke-width=".8" fill="none"/><path d="M-6-4Q-14-20-24-16L-30 4" stroke="#0A140C" stroke-width="2" fill="none" stroke-linejoin="round"/><path d="M4 3 0 10M12 3 14 10" stroke="#0A140C" stroke-width="1.2"/><path d="M-20-3C-12-8 0-8 12-6" stroke="#4E7A40" stroke-width=".8" fill="none" opacity=".6"/></g><g id="beetle"><ellipse rx="7" ry="9.5" fill="#0C160E"/><path d="M0-9V9" stroke="#3E6A3A" stroke-width=".7"/><ellipse cx="-2.6" cy="-3" rx="1.6" ry="3" fill="#6FA45A" opacity=".35"/><circle cy="-11" r="3.4" fill="#0C160E"/><path d="M-6-4-11-7M6-4 11-7M-7 2-12 3M7 2 12 3M-6 7-10 11M6 7 10 11M-2-13-5-18M2-13 5-18" stroke="#0C160E" stroke-width="1"/></g>`);
      box.classList.add('sway');
      const g = svgEl('g', {}, s);
      const n = Math.round(w / 18);
      for (let i = 0; i < n; i++) {
        const x = R(-.02, 1.02) * w, c = Math.abs(x / w - .5), hh = h * R(.1, .3) * (c < .14 ? .45 : 1);
        const bend = R(-30, 30), bw = R(4, 9);
        svgEl('path', { d: blade(x, h, bw, hh, bend), fill: 'url(#gm)' }, g);
        if (c < .32 && rnd() < .7) svgEl('path', { d: blade(x + (x < w / 2 ? bw * .25 : -bw * .25), h, bw * .35, hh * .98, bend), fill: 'url(#gr)', opacity: (1 - c * 2.4).toFixed(2) }, g);
        if (rnd() < .12) { // a dew drop catching the light
          const dy = h - hh * R(.45, .8), dx = x + bend * (1 - (h - dy) / hh) * .2;
          svgEl('circle', { cx: f1(dx), cy: f1(dy), r: R(1.6, 2.8).toFixed(1), fill: '#E9F4C8', opacity: .55 }, g);
          svgEl('circle', { cx: f1(dx - .6), cy: f1(dy - .7), r: .8, fill: '#fff', opacity: .9 }, g);
        }
      }
    }

    /* a cricket on a blade of grass, and a beetle climbing a stem: the garden is inhabited */
    {
      const host = $('.layer.mid svg'), w = host.viewBox.baseVal.width, h = host.viewBox.baseVal.height, g = host.lastElementChild;
      const x = w * (portrait ? .2 : .26), y = h * (portrait ? .83 : .8);
      svgEl('path', { d: `M${f1(x - 30)} ${h}Q${f1(x - 14)} ${f1(y + 40)} ${f1(x + 30)} ${f1(y + 6)}Q${f1(x - 6)} ${f1(y + 46)} ${f1(x - 18)} ${h}Z`, fill: '#16301C' }, g);
      svgEl('use', { href: '#cricket', transform: `translate(${f1(x + 6)} ${f1(y + 14)}) rotate(-34) scale(${portrait ? .9 : 1.1})` }, g);
      const bx = w * (portrait ? .86 : .78), by = h * (portrait ? .74 : .7);
      svgEl('use', { href: '#beetle', transform: `translate(${f1(bx)} ${f1(by)}) rotate(-12) scale(${portrait ? .8 : 1})` }, g);
    }

    /* top: ferns hanging into the frame */
    {
      const { s, box, w, h } = layer('top');
      box.classList.add('hang');
      const g = svgEl('g', {}, s);
      const L = Math.min(w, h) * (portrait ? .62 : .48);
      frond(g, w * -.02, h * .02, L, .55, 1, '#0B1C11');
      frond(g, w * .14, h * -.01, L * .7, 1.1, .8, '#0E2214', 22);
      frond(g, w * 1.02, h * .03, L * .95, Math.PI - .5, -1, '#0B1C11');
      frond(g, w * .88, h * -.01, L * .62, Math.PI - 1.15, -.8, '#0E2214', 20);
    }

    /* front: two huge leaves, very close to the eye, out of focus */
    {
      const { s, w, h, defs } = layer('front');
      svgEl('filter', { id: 'ff', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs).appendChild(svgEl('feGaussianBlur', { stdDeviation: 1.2 }));
      grad(defs, 'gfl', [[0, '#040A06'], [1, '#14301B']], 1, 0);
      const g = svgEl('g', { filter: 'url(#ff)' }, s);
      const L = Math.min(h * (portrait ? .36 : .5), w * (portrait ? .85 : .34));
            for (const [x, y, rot, sc] of [[-w * .05, h + 8, -66, 1], [-w * .08, h + 20, -28, .72], [w * 1.05, h + 8, -114, 1], [w * 1.08, h + 20, -152, .72]]) {
        const lf = leaf(L * sc, L * sc * .26, (rot < -90 ? -1 : 1) * L * sc * .05);
        const t = `translate(${f1(x)} ${f1(y)}) rotate(${rot})`;
        svgEl('path', { d: lf.out, fill: 'url(#gfl)', transform: t }, g);
        svgEl('path', { d: lf.out, fill: 'none', stroke: '#5E8F4A', 'stroke-width': 1.5, opacity: .22, transform: t }, g);
        svgEl('path', { d: lf.veins, fill: 'none', stroke: '#4E7A40', 'stroke-width': 1.2, opacity: .14, transform: t }, g);
      }
    }
  }

  /* the cradle of leaves holding the egg (sized in egg units, never rebuilt) */
  function buildNest() {
    const mk = (host) => { const s = svgEl('svg', { viewBox: '-210 -60 420 120', 'aria-hidden': 'true' }); $(host).appendChild(s); return s; };
    const s = mk('.nest'), f = mk('.nest-front');
    const defs = svgEl('defs', {}, s);
    grad(defs, 'gn', [[0, '#7FA352'], [.35, '#2F5A33'], [1, '#081109']], 0, 1);
    grad(defs, 'gn2', [[0, '#B5CF68'], [.3, '#46773E'], [1, '#0A170D']], 0, 1);
    const rg = svgEl('radialGradient', { id: 'gmoss', cy: '30%' }, defs);
    [[0, '#2E5230'], [.7, '#132A18'], [1, '#132A18', 0]].forEach(([o, c, a = 1]) => svgEl('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, rg));
    const g = svgEl('g', {}, s);
    svgEl('ellipse', { cx: 0, cy: 26, rx: 150, ry: 30, fill: 'url(#gmoss)' }, g);
    const put = (parent, list) => list.forEach(([x, y, rot, L, curl, fill]) => {
      const lf = leaf(L, L * .27, curl);
      const t = `translate(${x} ${y}) rotate(${rot})`;
      svgEl('path', { d: lf.out, fill, transform: t }, parent);
      svgEl('path', { d: lf.veins, fill: 'none', stroke: '#D9EC9A', 'stroke-width': .6, opacity: .16, transform: t }, parent);
      svgEl('path', { d: lf.out, fill: 'none', stroke: '#E9F4B0', 'stroke-width': .7, opacity: .2, transform: t }, parent);
    });
    put(g, [[-30, 28, -158, 178, 34, 'url(#gn)'], [30, 28, -22, 178, -34, 'url(#gn)'], [-12, 30, -132, 118, 22, 'url(#gn2)'], [14, 30, -48, 122, -22, 'url(#gn2)']]);
    g.insertAdjacentHTML('beforeend', '<g transform="translate(150 -20) rotate(-30) scale(.95)"><ellipse cx="0" cy="0" rx="7.5" ry="9" fill="#C8243D"/><path d="M0-9V9" stroke="#3A0610" stroke-width=".9"/><circle cx="-3.6" cy="-2" r="1.6" fill="#1A0A08"/><circle cx="3.4" cy="1" r="1.7" fill="#1A0A08"/><circle cx="-2.8" cy="4.6" r="1.3" fill="#1A0A08"/><circle cx="3" cy="-5" r="1.2" fill="#1A0A08"/><ellipse cx="-2.6" cy="-4.4" rx="2" ry="1.2" fill="#fff" opacity=".45"/><path d="M-4.6-8.4C-3-12 3-12 4.6-8.4Z" fill="#160A08"/><path d="M-2-11-4-14M2-11 4-14" stroke="#160A08" stroke-width=".7"/></g>');
    // a low lip of leaves in front of the egg, so it sits in the cradle rather than on it
    const fd = svgEl('defs', {}, f);
    grad(fd, 'gnf', [[0, '#3F6C3A'], [.5, '#17331D'], [1, '#050D07']], 0, 1);
    put(svgEl('g', {}, f), [[-6, 44, -176, 132, 14, 'url(#gnf)'], [6, 44, -4, 132, -14, 'url(#gnf)']]);
  }

  /* speckles on the shell, like a wild bird's egg, a little gold */
  function speckle() {
    const g = document.querySelector('.eg-speckles');
    for (let i = 0; i < 70; i++) {
      const y = 20 + Math.pow(rnd(), 1.7) * 200, half = 88 * Math.sin(Math.PI * Math.min(1, (y + 8) / 262)), x = 100 + R(-half, half);
      svgEl('ellipse', { cx: f1(x), cy: f1(y), rx: R(.6, 2.4).toFixed(1), ry: R(.5, 1.6).toFixed(1), transform: `rotate(${R(0, 180) | 0} ${f1(x)} ${f1(y)})`, fill: rnd() < .4 ? '#B8873A' : '#8C6A44', opacity: R(.25, .7).toFixed(2) }, g);
    }
  }

  /* ---------------- fireflies ---------------- */
  const Flies = (() => {
    const cv = $('#flies'), cx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, flies = [], sparks = [], attract = null, t0 = performance.now(), last = t0, raf = 0, energy = 0;
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
    { const g = sprite.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,252,220,1)'); r.addColorStop(.12, 'rgba(238,250,160,.95)'); r.addColorStop(.35, 'rgba(201,227,106,.35)'); r.addColorStop(1, 'rgba(201,227,106,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    const gold = document.createElement('canvas'); gold.width = gold.height = 64;
    { const g = gold.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,250,225,1)'); r.addColorStop(.15, 'rgba(255,214,130,.9)'); r.addColorStop(.4, 'rgba(233,170,70,.3)'); r.addColorStop(1, 'rgba(233,170,70,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.5 : 2);
      W = innerWidth; H = innerHeight; cv.width = W * dpr | 0; cv.height = H * dpr | 0;
      const n = W < 700 ? 22 : 34;
      while (flies.length < n) flies.push({ x: R(0, W), y: R(H * .25, H), a: R(0, 6.28), b: R(0, 6.28), s: R(10, 26), blink: R(.5, 1.3), ph: R(0, 6.28), size: R(.55, 1.1), orb: R(0, 6.28), orr: R(.4, 1) });
      flies.length = n;
      if (reduced) draw(0, 0);
    }
    function step(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const t = (now - t0) / 1000;
      energy = Math.max(0, energy - dt * .35);
      for (const f of flies) {
        let vx = Math.sin(t * .21 * f.blink + f.a) * f.s, vy = Math.cos(t * .17 * f.blink + f.b) * f.s * .8 - 2;
        if (attract) { // swirl around a point
          f.orb += dt * (.5 + f.orr * .4) * (attract.spin || 1);
          const tx = attract.x + Math.cos(f.orb) * attract.r * f.orr, ty = attract.y + Math.sin(f.orb) * attract.r * f.orr * (attract.flat || .55);
          vx = vx * .25 + (tx - f.x) * attract.k; vy = vy * .25 + (ty - f.y) * attract.k;
        }
        f.x += vx * dt * (1 + energy * 3); f.y += vy * dt * (1 + energy * 3);
        if (!attract) { if (f.x < -30) f.x = W + 20; if (f.x > W + 30) f.x = -20; if (f.y < H * .08) f.y += 1; if (f.y > H + 30) f.y = H * .3; }
      }
      for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * 1.4; s.vy = s.vy * (1 - dt * 1.4) + s.g * dt; s.life -= dt / s.dur; }
      sparks = sparks.filter((s) => s.life > 0);
      draw(t, dt);
      raf = requestAnimationFrame(step);
    }
    function draw(t) {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter';
      for (const f of flies) {
        const k = reduced ? .7 : .18 + .82 * Math.pow(Math.max(0, Math.sin(t * f.blink * 1.6 + f.ph)), 2) + energy * .4;
        const sz = 26 * f.size * (.7 + k * .5);
        cx.globalAlpha = Math.min(1, k); cx.drawImage(sprite, f.x - sz / 2, f.y - sz / 2, sz, sz);
      }
      for (const s of sparks) { const sz = s.size * (.4 + s.life * .8); cx.globalAlpha = Math.min(1, s.life * 1.6); cx.drawImage(gold, s.x - sz / 2, s.y - sz / 2, sz, sz); }
      cx.globalAlpha = 1;
    }
    addEventListener('resize', resize); resize();
    if (!reduced) raf = requestAnimationFrame(step);
    document.addEventListener('visibilitychange', () => { if (reduced) return; cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(step); } });
    return {
      burst(x, y, n = 60, opt = {}) {
        energy = 1; if (reduced) return;
        for (let i = 0; i < n; i++) { const a = opt.up ? -Math.PI / 2 + R(-1.1, 1.1) : R(0, 6.28), v = R(60, opt.speed || 420);
          sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: opt.g ?? 40, life: 1, dur: R(1.2, 2.8), size: R(8, 22) }); }
      },
      // let the fireflies swirl around a point; null releases them
      swirl(p) { attract = p ? Object.assign({ r: 120, k: 1.6, flat: .55 }, p) : null; if (reduced && p) for (const f of flies) { f.x = p.x + Math.cos(f.orb) * p.r * f.orr; f.y = p.y + Math.sin(f.orb) * p.r * f.orr * (p.flat || .55); } if (reduced) draw(0); },
      excite() { energy = 1; },
    };
  })();

  /* ---------------- parallax (fine pointers only; touch screens stay calm) ---------------- */
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    const layers = [...document.querySelectorAll('.layer')].map((el) => ({ el, d: +el.dataset.depth }));
    let mx = 0, my = 0, x = 0, y = 0, on = false;
    addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; if (!on) { on = true; requestAnimationFrame(tick); } });
    function tick() {
      x += (mx - x) * .06; y += (my - y) * .06;
      layers.forEach(({ el, d }) => (el.style.transform = `translate3d(${(-x * 18 * d).toFixed(2)}px, ${(-y * 12 * d).toFixed(2)}px, 0)`));
      if (Math.abs(mx - x) + Math.abs(my - y) > .0005) requestAnimationFrame(tick); else on = false;
    }
  }

  /* ---------------- sound: a slow music box waltz, off until asked ---------------- */
  const Sound = (() => {
    let ctx, master, verb, dry, on = false, timer = 0, next = 0, beat = 0, bar = 0, mel = 5, act = 0;
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const PROG = [[38, [62, 66, 69]], [35, [62, 66, 71]], [43, [62, 67, 71]], [45, [61, 64, 69]]]; // D  Bm  G  A
    const PENTA = [74, 76, 78, 81, 83, 86, 88, 90, 93];
    const BEAT = 60 / 66;
    function init() {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -22; comp.ratio.value = 3;
      const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 5200;
      master.connect(tone); tone.connect(comp); comp.connect(ctx.destination);
      verb = ctx.createConvolver();
      const len = ctx.sampleRate * 3.6 | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
      verb.buffer = ir;
      const wf = ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 2600;
      const wet = ctx.createGain(); wet.gain.value = .5; verb.connect(wf); wf.connect(wet); wet.connect(master);
      dry = ctx.createGain(); dry.gain.value = .75; dry.connect(master);
      next = ctx.currentTime + .15;
    }
    function bell(m, t, vel = .5, len = 2.4) { // music box tine: fundamental plus a bright, fast-fading partial
      const f = hz(m), g = ctx.createGain(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o.frequency.value = f; o2.frequency.value = f * 4.07; o.type = 'sine'; o2.type = 'sine';
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12 * vel, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      g2.gain.setValueAtTime(.05 * vel, t); g2.gain.exponentialRampToValueAtTime(.0001, t + .25);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dry); g.connect(verb);
      o.start(t); o2.start(t); o.stop(t + len + .1); o2.stop(t + .3);
    }
    function pad(ms, t, len = 4, vel = .5) {
      ms.forEach((m) => { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = (Math.random() - .5) * 8; f.type = 'lowpass'; f.frequency.value = 900;
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.03 * vel, t + len * .4); g.gain.linearRampToValueAtTime(.0001, t + len);
        o.connect(f); f.connect(g); g.connect(verb); g.connect(dry); o.start(t); o.stop(t + len + .1); });
    }
    function bass(m, t, vel = .5) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz(m);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16 * vel, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 2.2);
      o.connect(g); g.connect(dry); g.connect(verb); o.start(t); o.stop(t + 2.3); }
    function noise(t, dur, freq, q, vel) { const b = ctx.createBuffer(1, ctx.sampleRate * dur | 0, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vel;
      s.connect(f); f.connect(g); g.connect(dry); g.connect(verb); s.start(t); }
    function schedule() {
      while (next < ctx.currentTime + .35) {
        const ch = PROG[(bar >> 1) % 4], t = next + (Math.random() - .5) * .02;
        if (beat === 0) { bass(ch[0], t, .5); if (act >= 2 && bar % 2 === 0) pad(ch[1].map((m) => m - 12), t, BEAT * 6, .7); }
        if (beat > 0 && act >= 1) ch[1].forEach((m, i) => { if (i === beat || Math.random() < .25) bell(m, t + i * .02, .22, 1.6); });
        if (Math.random() < (act >= 3 ? .7 : .45) && (beat === 2 || (beat === 0 && Math.random() < .3))) {
          mel = Math.max(0, Math.min(PENTA.length - 1, mel + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0]));
          bell(PENTA[mel], t + (act >= 3 && Math.random() < .4 ? BEAT / 2 : 0), .38, 2.6);
        }
        beat = (beat + 1) % 3; if (!beat) bar++;
        next += BEAT;
      }
    }
    document.addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume(); });
    const fx = {
      open() { const t = ctx.currentTime; [74, 78, 81].forEach((m, i) => bell(m, t + i * .09, .3, 2.4)); },
      crack(i) { const t = ctx.currentTime; noise(t, .09, 2600 + i * 500, 1.4, .5); noise(t, .2, 380, .8, .35); bell(86 + i * 2, t + .02, .18, 1.2); },
      hatch() { const t = ctx.currentTime; [74, 76, 78, 81, 83, 86, 88, 90, 93].forEach((m, i) => bell(m, t + i * .07, .32 + i * .02, 3)); pad([50, 57, 62, 66, 69], t, 5, 1); },
      bloom() { const t = ctx.currentTime; pad([43, 50, 59, 62, 66], t, 6, 1.2); },
      reveal() { const t = ctx.currentTime; [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => bell(m, t + i * .05, .4, 3.6)); bass(38, t, .7);
        for (let i = 0; i < 14; i++) bell(PENTA[Math.random() * PENTA.length | 0] + 12, t + .5 + Math.random() * 2.2, .1, 1.4); },
      tick() { bell(93, ctx.currentTime, .1, .6); },
    };
    return {
      get on() { return on; },
      toggle() {
        on = !on; if (on && !ctx) init();
        if (on) { ctx.resume(); next = Math.max(next, ctx.currentTime + .1); if (!timer) timer = setInterval(schedule, 100); }
        master.gain.setTargetAtTime(on ? .7 : 0, ctx.currentTime, on ? 1 : .3);
        if (!on) setTimeout(() => { if (!on) { clearInterval(timer); timer = 0; ctx.suspend(); } }, 1200);
        return on;
      },
      act(n) { act = n; },
      fx(name, arg) { if (on && ctx && fx[name]) fx[name](arg); },
    };
  })();
  const soundBtn = $('#sound');
  soundBtn.addEventListener('click', () => {
    const on = Sound.toggle();
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.setAttribute('aria-label', on ? T.som_desligar : T.som_ligar);
  });

  /* ---------------- the door: one button opens the gift ---------------- */
  const door = $('#door'), enter = $('#enter'), err = $('#err');
  let texts = null, busy = false;
  const loadTexts = () => fetch('textos.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('net'); return r.json(); });
  const getText = (f) => fetch(f, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('net'); return r.text(); });
  enter.addEventListener('click', async () => {
    if (busy) return; busy = true; err.textContent = ''; enter.setAttribute('aria-busy', 'true'); live.textContent = T.a_abrir || '';
    try {
      const [html, css, mod] = await Promise.all([getText('gift.html'), getText('gift.css'), import('./gift.js'), texts || (texts = await loadTexts())]);
      const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
      $('#gift').innerHTML = html;
      mod.start({ texts: texts.presente, reduced, sound: Sound, flies: Flies, live, door, egg: $('#egg'), eggstage: $('#eggstage'), hint: $('#hint'), stage: $('#stage') });
      Sound.fx('open');
    } catch (e) {
      busy = false; enter.removeAttribute('aria-busy'); live.textContent = '';
      err.textContent = T.erro_rede || 'Sem ligação.';
      console.error(e);
    }
  });

  /* ---------------- layout: the egg sits centred between the words and the button ---------------- */
  function place() {
    const door = $('#door'); if (door.classList.contains('gone')) return;
    const hb = $('.door header').getBoundingClientRect().bottom, ft = $('#key').getBoundingClientRect().top;
    const gap = Math.max(160, ft - hb), w = Math.max(104, Math.min(innerWidth * .36, 230, (gap - 56) / 1.3 / 1.14));
    const root = document.documentElement.style;
    root.setProperty('--egg-w', w.toFixed(0) + 'px');
    root.setProperty('--egg-y', ((hb + ft) / 2 + w * .06).toFixed(0) + 'px');
  }
  addEventListener('resize', place);

  /* ---------------- boot ---------------- */
  buildNest(); speckle();
  const build = () => buildGarden();
  build();
  let lastW = innerWidth, rt = 0;
  addEventListener('resize', () => { if (Math.abs(innerWidth - lastW) < 40) return; lastW = innerWidth; clearTimeout(rt); rt = setTimeout(build, 200); });
  document.body.classList.add('egg-idle');
  const reveal = () => requestAnimationFrame(() => document.body.classList.remove('boot'));
  const words = loadTexts().then((j) => {
    texts = j; T = j.entrada;
    document.title = T.titulo_separador;
    document.querySelectorAll('#door [data-t]').forEach((el) => { el.textContent = T[el.dataset.t] ?? ''; });
    soundBtn.setAttribute('aria-label', T.som_ligar);
  }).catch((e) => console.error(e));
  const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve();
  Promise.all([words, fonts]).then(() => { place(); reveal(); });
})();
