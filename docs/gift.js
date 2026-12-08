// The gift itself: loaded only after "Abrir" is pressed.
const MAP = 'https://www.google.com/maps/search/?api=1&query=41.146889,-8.625893'; // GPS printed on the ticket
const NS = 'http://www.w3.org/2000/svg';

export function start(api) {
  const { texts: t, reduced, sound, flies, live, door, egg, eggstage, hint } = api;
  const $ = (s) => document.querySelector(s);
  const body = document.body;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 150) : ms));

  /* ---- texts ---- */
  document.querySelectorAll('#gift [data-t]').forEach((el) => { el.textContent = t[el.dataset.t] ?? ''; });
  const title = $('.g-title span');
  title.parentNode.setAttribute('aria-label', title.textContent);
  title.outerHTML = [...title.textContent].map((c, i) => `<span class="l" aria-hidden="true" style="transition-delay:${(1.1 + i * .16).toFixed(2)}s">${c}</span>`).join('');
  $('#g-map').href = MAP;
  buildShell(); buildFlower(); paintWings();

  const msg = $('#g-msg'), msgText = $('#g-msg-text'), next = $('#g-next'), rev = $('#g-reveal'), scroll = $('#g-scroll');
  const open = $('#g-open');
  const fly = $('#g-fly'), flyHome = fly.parentNode;
  let taps = 0, stage = 'egg', flyPos = [0, 0], flyRun = 0;

  /* the butterfly flies along a soft curve, bobbing, tilted toward where it goes */
  function flyTo(x, y, ms, lift = -120) {
    const run = ++flyRun, [x0, y0] = flyPos, side = (Math.random() < .5 ? -1 : 1) * Math.min(160, innerWidth * .3);
    const cx = (x0 + x) / 2 + side, cy = Math.min(y0, y) + lift;
    fly.classList.remove('rest');
    if (reduced) { flyPos = [x, y]; fly.style.transform = `translate3d(${x}px,${y}px,0)`; fly.classList.add('rest'); return Promise.resolve(); }
    return new Promise((done) => {
      const t0 = performance.now();
      (function step(now) {
        if (run !== flyRun) return done();
        const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, u = 1 - e;
        const px = u * u * x0 + 2 * u * e * cx + e * e * x, py = u * u * y0 + 2 * u * e * cy + e * e * y + Math.sin(k * Math.PI * 7) * 9 * (1 - k);
        const dx = 2 * u * (cx - x0) + 2 * e * (x - cx);
        fly.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) rotate(${Math.max(-25, Math.min(25, dx * .04)).toFixed(1)}deg)`;
        flyPos = [px, py];
        if (k < 1) requestAnimationFrame(step); else { fly.classList.add('rest'); done(); }
      })(t0);
    });
  }
  function flyHomeReset() { flyRun++; flyHome.appendChild(fly); fly.classList.remove('on', 'rest'); fly.style.transform = ''; }

  /* ---- act 1: the egg ---- */
  function act1() {
    stage = 'egg'; taps = 0;
    door.classList.add('gone'); door.setAttribute('aria-hidden', 'true');
    sound.act(1);
    setTimeout(() => {
      egg.disabled = false; egg.tabIndex = 0; egg.removeAttribute('aria-hidden'); egg.setAttribute('aria-label', t.toque_rotulo);
      eggstage.removeAttribute('aria-hidden');
      hint.textContent = t.toque_1; hint.classList.add('on'); hint.removeAttribute('aria-hidden');
      live.textContent = t.toque_1;
      egg.focus({ preventScroll: true });
    }, reduced ? 50 : 900);
  }
  egg.addEventListener('click', () => {
    if (stage !== 'egg' || taps >= 3) return;
    taps++;
    body.classList.remove('egg-idle');
    body.classList.add('crack-' + taps);
    eggstage.classList.remove('knock'); void eggstage.offsetWidth; eggstage.classList.add('knock');
    sound.fx('crack', taps);
    const r = egg.getBoundingClientRect();
    flies.burst(r.left + r.width / 2, r.top + r.height * .45, 10 + taps * 8, { speed: 220, g: 60 });
    if (taps < 3) { hint.textContent = t['toque_' + (taps + 1)]; live.textContent = hint.textContent; }
    else { hint.classList.remove('on'); egg.disabled = true; egg.tabIndex = -1; hatch(); }
  });

  /* ---- act 2: it hatches, and your words appear ---- */
  async function hatch() {
    stage = 'hatch';
    await wait(650);
    body.classList.add('hatched');
    $('.g-flash').classList.add('go');
    sound.fx('hatch'); sound.act(2);
    const r = egg.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .45;
    flies.burst(cx, cy, 110, { up: true, speed: 520, g: 70 });
    flies.swirl({ x: cx, y: cy, r: Math.min(innerWidth, innerHeight) * .36, k: 1.1 });
    flyPos = [cx, cy + r.height * .1]; fly.style.transform = `translate3d(${flyPos[0]}px,${flyPos[1]}px,0)`;
    msg.hidden = false; msg.classList.remove('out');
    setTimeout(() => {
      fly.classList.add('on');
      const m = msgText.getBoundingClientRect();
      flyTo(innerWidth / 2, Math.max(m.top - 34, 40), 3200, -160);
    }, reduced ? 0 : 350);
    await wait(1500);
    body.classList.add('lowered');
    await wait(500);
    setTimeout(() => { const e = egg.getBoundingClientRect(); flies.swirl({ x: innerWidth / 2, y: e.top + e.height * .4, r: Math.min(innerWidth, 560) * .42, k: .9, flat: .4 }); }, reduced ? 0 : 1100);
    showMessage();
  }
  function showMessage() {
    stage = 'msg';
    const words = t.mensagem.split(/(\s+)/).filter((w) => w.trim());
    msgText.textContent = '';
    msgText.setAttribute('aria-label', t.mensagem);
    words.forEach((w, i) => {
      const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true');
      s.innerHTML = w.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/(\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)/gu, '<span class="emo">$1</span>');
      s.style.transitionDelay = (i * .11).toFixed(2) + 's';
      msgText.append(s, i < words.length - 1 ? ' ' : '');
    });
    msg.hidden = false; msg.classList.remove('out');
    requestAnimationFrame(() => requestAnimationFrame(() => msgText.classList.add('in')));
    msgText.focus({ preventScroll: true });
    setTimeout(() => { next.classList.add('in'); }, reduced ? 100 : words.length * 110 + 900);
  }
  next.addEventListener('click', () => { if (stage === 'msg') reveal(); });

  /* ---- act 3: the night closes in, a light comes on, it blooms ---- */
  async function reveal() {
    stage = 'reveal';
    sound.fx('bloom'); sound.act(3);
    msg.classList.add('out');
    body.classList.add('night');
    flyTo(innerWidth * .82, -60, 1400, -40);
    await wait(900);
    msg.hidden = true;
    rev.hidden = false; scroll.scrollTop = 0;
    requestAnimationFrame(() => requestAnimationFrame(() => rev.classList.add('in')));
    const show = $('.g-show').getBoundingClientRect();
    flies.swirl({ x: show.left + show.width / 2, y: show.top + show.height / 2, r: Math.min(innerWidth * .62, 420), k: .7, flat: .9, spin: .5 });
    $('.g-title').focus({ preventScroll: true });
    await wait(2300);
    rev.classList.add('lift');
    sound.fx('reveal');
    flies.burst(show.left + show.width / 2, show.top + show.height * .55, 140, { up: true, speed: 620, g: 90 });
    await wait(1200);
    rev.classList.add('shine');
    const perch = $('.perch'), pr = perch.getBoundingClientRect();
    flyPos = [innerWidth * .9, -50];
    flyTo(pr.left, pr.top, 2200, -60).then(() => { if (stage === 'reveal') { perch.appendChild(fly); fly.style.transform = ''; } });
    await wait(500);
    rev.classList.add('after');
    live.textContent = `${t.revelacao_sobre} ${t.revelacao_titulo}. ${t.dia}, ${t.hora}. ${t.local}. ${t.rotulo_lugares}: ${t.lugar_1}, ${t.lugar_2}.`;
  }

  /* ---- the original PDF lives on Google Drive, shared only with her account ---- */
  open.href = t.link_bilhetes;
  open.addEventListener('click', () => sound.fx('tick'));

  /* ---- again, from the start ---- */
  $('#g-replay').addEventListener('click', async () => {
    rev.classList.remove('in', 'lift', 'shine', 'after'); soundBtn.classList.remove('tuck');
    await wait(600);
    rev.hidden = true;
    body.classList.add('egg-reset'); // the shell is whole again at once, not reassembled in flight
    body.classList.remove('night', 'lowered', 'hatched', 'crack-1', 'crack-2', 'crack-3');
    requestAnimationFrame(() => requestAnimationFrame(() => body.classList.remove('egg-reset')));
    $('.g-flash').classList.remove('go');
    msgText.classList.remove('in'); next.classList.remove('in');
    flies.swirl(null); flyHomeReset();
    body.classList.add('egg-idle');
    act1();
  });

  /* scrolling into the details: the spotlight fades and the sound button steps aside */
  const soundBtn = document.getElementById('sound');
  const beam = $('.g-beam');
  let scrollQueued = false;
  scroll.addEventListener('scroll', () => {
    if (scrollQueued) return; scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      const y = scroll.scrollTop;
      beam.style.setProperty('--beam', Math.max(.25, 1 - y / (innerHeight * .7)).toFixed(2));
      soundBtn.classList.toggle('tuck', y > 40);
    });
  }, { passive: true });

  act1();


  /* ---- the shell breaks along real fractures: a cap, two shards and the cup, each its own GPU layer ---- */
  function buildShell() {
    let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const f = (n) => n.toFixed(2);
    // silhouette half-width at height y, from the egg's outline (its right side is two cubic Béziers)
    const bez = (p, t) => { const u = 1 - t; return u * u * u * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t * t * t * p[3]; };
    const prof = [];
    for (const [xs, ys] of [[[100, 151, 190, 190], [6, 6, 93, 161]], [[190, 190, 151, 100], [161, 221, 254, 254]]])
      for (let i = 0; i <= 40; i++) prof.push([bez(ys, i / 40), bez(xs, i / 40) - 100]);
    const half = (y) => { for (let i = 1; i < prof.length; i++) if (prof[i][0] >= y) { const [y0, r0] = prof[i - 1], [y1, r1] = prof[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0 || 1); } return 0; };
    // cracks live on the curved surface (s = distance around, y = height) and are projected, seen a little from above
    const Y0 = 106, RM = half(Y0), TILT = .17;
    const proj = ([s, y]) => { const th = s / RM, r = half(y); return [100 + r * Math.sin(th), y + r * Math.cos(th) * TILT]; };
    // a jagged fracture between two surface points (midpoint displacement)
    function jag(a, b, rough = .32, depth = 3) {
      if (!depth) return [a, b];
      const dx = b[0] - a[0], dy = b[1] - a[1], k = (rnd() - .5) * rough;
      const m = [(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k];
      return [...jag(a, m, rough, depth - 1).slice(0, -1), ...jag(m, b, rough, depth - 1)];
    }
    const chain = (pts, rough, depth) => pts.slice(1).reduce((acc, p, i) => acc.concat(jag(pts[i], p, rough, depth).slice(acc.length ? 1 : 0)), []);
    // the ring that will separate the cap, running right round the egg
    const ringKeys = [];
    for (let s = -Math.PI / 2 * RM; s <= Math.PI / 2 * RM + .1; s += 11) ringKeys.push([s, Y0 + (rnd() - .5) * 7]);
    ringKeys[ringKeys.length - 1][0] = Math.PI / 2 * RM;
    const ring = chain(ringKeys, .42, 2);
    const near = (s0) => ring.reduce((bi, p, i) => (Math.abs(p[0] - s0) < Math.abs(ring[bi][0] - s0) ? i : bi), 0);
    const sI = .3 * RM, I = ring[near(sI)];
    // shard A sits above the ring at the point of impact, shard B below it
    const a0 = near(sI - 15), a1 = near(sI + 13), b0 = near(sI - 7), b1 = near(sI + 18);
    const branchA = chain([ring[a0], [sI - 4, Y0 - 17], [sI + 6, Y0 - 15], ring[a1]], .36, 2);
    const branchB = chain([ring[b0], [sI + 3, Y0 + 14], ring[b1]], .36, 2);
    // lines: tapered fractures [points, width at start, width at end, stage]
    const lines = [];
    const seg = (i0, i1) => ring.slice(Math.min(i0, i1), Math.max(i0, i1) + 1);
    const n1a = near(sI - 26), n1b = near(sI + 24);
    lines.push([seg(n1a, n1b), 1.1, 1.1, 1]);
    lines.push([seg(n1a, 0).reverse(), 1.05, .35, 2]);
    lines.push([seg(n1b, ring.length - 1), 1.05, .35, 2]);
    lines.push([branchA, .8, .8, 2], [branchB, .75, .75, 2]);
    // the point of impact: a little star of short fractures
    for (const [ang, len] of [[-2.5, 13], [-1.35, 10], [-.2, 14], [1.2, 9], [2.3, 12]])
      lines.push([jag(I, [I[0] + Math.cos(ang) * len, I[1] + Math.sin(ang) * len], .5, 2), .9, .12, 1]);
    // dead-end fractures running off the ring, with forks
    const twig = (s0, dir, len, stage, w = .7) => {
      const p = ring[near(s0)], q = [p[0] + Math.cos(dir) * len, p[1] + Math.sin(dir) * len];
      const pts = jag(p, q, .55, 3); lines.push([pts, w, .1, stage]);
      const m = pts[pts.length >> 1], fd = dir + (rnd() < .5 ? -1 : 1) * (.5 + rnd() * .5);
      lines.push([jag(m, [m[0] + Math.cos(fd) * len * .45, m[1] + Math.sin(fd) * len * .45], .5, 2), w * .6, .08, stage]);
    };
    twig(-52, -1.9, 20, 2); twig(-24, 1.4, 16, 2); twig(52, -1.25, 22, 2); twig(78, 1.75, 14, 2, .55);
    twig(-78, -1.5, 15, 3, .55); twig(-8, -1.7, 24, 3); twig(-40, 1.9, 19, 3); twig(36, 1.2, 21, 3); twig(98, -1.8, 12, 3, .45);
    // a fracture is a thin tapered sliver of surface, projected to the screen
    function sliver([pts, w0, w1]) {
      const n = pts.length, L = [], Rt = [];
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
        const w = (w0 + (w1 - w0) * i / (n - 1)) * (.7 + rnd() * .6) / 2;
        L.push(proj([p[0] - dy / d * w, p[1] + dx / d * w])); Rt.push(proj([p[0] + dy / d * w, p[1] - dx / d * w]));
      });
      return 'M' + [...L, ...Rt.reverse()].map((q) => f(q[0]) + ' ' + f(q[1])).join('L') + 'Z';
    }
    const lineSvg = (maxStage) => lines.filter((l) => l[3] <= maxStage).map((l) => {
      const d = sliver(l);
      // a pale lip below each fracture where the shell edge catches the light, then the dark fissure
      return `<path class="eg-l s${l[3]}" d="${d}" transform="translate(.45 .55)" fill="#FFF8EA" opacity=".55"/><path class="eg-l s${l[3]}" d="${d}" fill="#3B2815" opacity=".82"/>`;
    }).join('');
    // outlines of the pieces, in screen space
    const P = (arr) => arr.map(proj);
    const line = (pts) => pts.map((q) => f(q[0]) + ' ' + f(q[1])).join('L');
    const R0 = proj(ring[0]), RN = proj(ring[ring.length - 1]);
    const capD = `M-20 -20H220V${f(RN[1])}L${line(P(ring.slice(a1).reverse()))}L${line(P(branchA.slice().reverse()))}L${line(P(ring.slice(0, a0 + 1).reverse()))}L-20 ${f(R0[1])}Z`;
    const saD = `M${line(P(ring.slice(a0, a1 + 1)))}L${line(P(branchA.slice().reverse()))}Z`;
    const botD = `M-20 ${f(R0[1])}L${line(P(ring.slice(0, b0 + 1)))}L${line(P(branchB))}L${line(P(ring.slice(b1)))}L220 ${f(RN[1])}V280H-20Z`;
    const sbD = `M${line(P(ring.slice(b0, b1 + 1).reverse()))}L${line(P(branchB))}Z`;
    // the far rim, seen once the cap is gone
    const back = chain([[Math.PI / 2 * RM, Y0], [.9 * Math.PI * RM, Y0 + 3], [1.1 * Math.PI * RM, Y0 - 3], [1.5 * Math.PI * RM, Y0]], .3, 3);
    const cupD = `M${line(P(back))}L${line(P(ring))}Z`;
    const ox = (p) => f(proj(p)[0] / 2) + '%', oy = (p) => f(proj(p)[1] / 2.6) + '%';
    const E = 'M100 6C151 6 190 93 190 161C190 221 151 254 100 254C49 254 10 221 10 161C10 93 49 6 100 6Z';
    const piece = (cls, id, extra = '', style = '') =>
      `<div class="eg-piece ${cls}"${style}><svg viewBox="0 0 200 260" aria-hidden="true"><g clip-path="url(#${id})"><use href="#eg-art"/>${extra}${lineSvg(3)}</g></svg></div>`;
    const rim = `<path class="eg-rim" d="M${line(P(ring))}" fill="none" stroke="#FFF6E4" stroke-width="2.6"/>`;
    const html = `<div class="eg-layers" aria-hidden="true">
      <svg class="eg-in" viewBox="0 0 200 260"><defs>
        <clipPath id="ec-cap"><path d="${capD}"/></clipPath><clipPath id="ec-sa"><path d="${saD}"/></clipPath>
        <clipPath id="ec-bot"><path d="${botD}"/></clipPath><clipPath id="ec-sb"><path d="${sbD}"/></clipPath>
        <radialGradient id="eg-glowin" cx="50%" cy="46%" r="56%"><stop offset="0" stop-color="#FFF6D8"/><stop offset=".45" stop-color="#FFD98C"/><stop offset=".8" stop-color="#E0A250"/><stop offset="1" stop-color="#8A5418"/></radialGradient>
        <radialGradient id="eg-cupin" gradientUnits="userSpaceOnUse" cx="100" cy="${f(proj(ring[ring.length >> 1])[1])}" r="92"><stop offset="0" stop-color="#FFF1C8"/><stop offset=".4" stop-color="#F6D08A"/><stop offset=".8" stop-color="#C7985A"/><stop offset="1" stop-color="#8C6538"/></radialGradient>
      </defs>
        <path class="eg-glow" d="${E}" transform="translate(100 140) scale(.97) translate(-100 -140)" fill="url(#eg-glowin)"/>
        <g class="eg-cup"><path d="${cupD}" fill="url(#eg-cupin)"/><path d="M${line(P(back))}" fill="none" stroke="#6B4A28" stroke-width="2.4" opacity=".45"/><path d="M${line(P(back))}" fill="none" stroke="#FFF7E6" stroke-width="1.2"/></g>
      </svg>
      ${piece('eg-bot', 'ec-bot', rim)}
      ${piece('eg-sb', 'ec-sb', rim, ` style="transform-origin:${ox(ring[b1])} ${oy(ring[b1])}"`)}
      ${piece('eg-cap', 'ec-cap', '', ` style="transform-origin:${ox(ring[0])} ${oy(ring[0])}"`)}
      ${piece('eg-sa', 'ec-sa', '', ` style="transform-origin:${ox(ring[a0])} ${oy(ring[a0])}"`)}
    </div>`;
    egg.insertAdjacentHTML('beforeend', html);
    egg.querySelector('.eg-lines').innerHTML = lineSvg(1);
  }

  /* ---------------- artwork ---------------- */
  /* a hibiscus: five broad, overlapping, ruffled petals around a dark eye, and the long staminal column.
     Every petal and the column is its own small layer, so the bloom and the sway run on the GPU. */
  function buildFlower() {
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const f = (n) => n.toFixed(1), host = $('#g-flower');
    const turn = document.createElement('div'); turn.className = 'spin'; host.appendChild(turn);
    const L = 200, VB = 430; // petal length; the flower's box is VB units wide, centred on the eye
    // smooth closed path through points (Catmull-Rom)
    const smooth = (pts) => { let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
      for (let i = 0; i < pts.length; i++) { const p0 = pts[(i - 1 + pts.length) % pts.length], p1 = pts[i], p2 = pts[(i + 1) % pts.length], p3 = pts[(i + 2) % pts.length];
        d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`; }
      return d + 'Z'; };
    // one petal, pointing up from the eye at (0,0): a fan, narrow at the claw, broad and ruffled at the rim, a little lopsided
    function petal(k) {
      const aL = .74 + rnd() * .06, aR = .8 + rnd() * .08, pts = [[0, 4]], wav = 5 + rnd() * 2, ph = rnd() * 6;
      for (let i = 1; i < 40; i++) {
        const t = i / 40, phi = -aL + (aL + aR) * t, side = phi < 0 ? phi / aL : phi / aR;
        let r = L * Math.pow(Math.cos(side * Math.PI / 2), .3) * (.97 + rnd() * .02);
        r *= 1 + (.045 * Math.sin(phi * wav * 2.2 + ph) + .02 * Math.sin(phi * 23 + ph)) * Math.min(1, r / L * 1.4); // ruffled edge
        pts.push([r * Math.sin(phi), -r * Math.cos(phi)]);
      }
      const out = smooth(pts);
      let veins = '', folds = '';
      for (let i = 0; i < 22; i++) { const phi = (-aL + (aL + aR) * (i + .5) / 22) * .97, r = L * (.8 + rnd() * .25), bend = (rnd() - .5) * .12;
        veins += `M0 -8Q${f(Math.sin(phi * .7 + bend) * r * .5)} ${f(-Math.cos(phi * .7 + bend) * r * .5)} ${f(Math.sin(phi) * r)} ${f(-Math.cos(phi) * r)}`; }
      for (const phi of [-aL * .55, -aL * .12, aR * .3, aR * .68]) { const r = L * 1.05; // soft folds that run out to the ruffles
        folds += `M0 -20Q${f(Math.sin(phi * .8) * r * .5)} ${f(-Math.cos(phi * .8) * r * .5)} ${f(Math.sin(phi) * r)} ${f(-Math.cos(phi) * r)}`; }
      const id = 'hp' + k;
      return `<defs>
        <radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${L}">
          <stop offset="0" stop-color="#1A0109"/><stop offset=".14" stop-color="#360413"/><stop offset=".26" stop-color="#650A27"/>
          <stop offset=".45" stop-color="#951339"/><stop offset=".7" stop-color="#BC2350"/><stop offset=".88" stop-color="#D8436C"/><stop offset="1" stop-color="#EE7F9A"/></radialGradient>
        <clipPath id="${id}c"><path d="${out}"/></clipPath>
        <linearGradient id="${id}x" gradientUnits="userSpaceOnUse" x1="${-L * .72}" y1="0" x2="${L * .8}" y2="0">
          <stop offset="0" stop-color="#FFE3EA" stop-opacity=".16"/><stop offset=".38" stop-color="#FFE3EA" stop-opacity="0"/>
          <stop offset=".72" stop-color="#14000A" stop-opacity=".12"/><stop offset="1" stop-color="#14000A" stop-opacity=".5"/></linearGradient>
      </defs>
      <path d="${out}" fill="url(#${id})"/><path d="${out}" fill="url(#${id}x)"/>
      <g clip-path="url(#${id}c)">
        <path d="${folds}" fill="none" stroke="#2A0210" stroke-width="7" opacity=".16"/><path d="${folds}" fill="none" stroke="#FFB3C6" stroke-width="2" opacity=".12" transform="translate(-3 0)"/>
        <path d="${veins}" fill="none" stroke="#FFB8CA" stroke-width=".9" opacity=".22"/>
        <path d="${veins}" fill="none" stroke="#2E0312" stroke-width=".6" opacity=".3" transform="translate(1.3 .4)"/>
      </g>
      <path d="${out}" fill="none" stroke="#FFC9D6" stroke-width="1.1" opacity=".4"/>`;
    }
    const box = (cls, x0, y0, w, h, inner, angle, delay) => {
      // place a layer whose (0,0) sits on the eye; it pivots there when it opens and when it turns
      const el = document.createElement('div'); el.className = cls;
      Object.assign(el.style, { left: (VB / 2 + x0) / VB * 100 + '%', top: (VB / 2 + y0) / VB * 100 + '%', width: w / VB * 100 + '%', height: h / VB * 100 + '%',
        transformOrigin: `${-x0 / w * 100}% ${-y0 / h * 100}%`, transitionDelay: delay + 's' });
      el.style.setProperty('--a', angle + 'deg');
      el.innerHTML = `<svg viewBox="${x0} ${y0} ${w} ${h}" aria-hidden="true">${inner}</svg>`;
      turn.appendChild(el);
    };
    const start = -16; // the first petal points a little to the left of straight up
    const petals = [0, 1, 2, 3, 4].map((k) => petal(k));
    petals.forEach((svg, k) => box('hp', -L * .82, -L * 1.06, L * 1.64, L * 1.12, svg, start + k * 72 + (rnd() - .5) * 6, (.15 + k * .16).toFixed(2)));
    // each petal laps over the next; the first also laps over the last, which needs its leading half once more on top
    box('hp hq', -L * .82, -L * 1.06, L * .82, L * 1.12, petals[0].replace(/"hp0/g, '"hq0').replace(/#hp0/g, '#hq0'), 0, '.15');
    turn.lastChild.style.setProperty('--a', turn.children[0].style.getPropertyValue('--a'));
    // the dark eye where the petals meet
    box('hc', -40, -40, 80, 80, `<defs><radialGradient id="heye"><stop offset="0" stop-color="#12010A"/><stop offset=".55" stop-color="#2A0312" stop-opacity=".9"/><stop offset="1" stop-color="#4A0A20" stop-opacity="0"/></radialGradient></defs><circle r="40" fill="url(#heye)"/>`, 0, '.9');
    // the staminal column: a slender tube leaning out of the flower, ringed with pollen-gold anthers, tipped with five red stigmas
    const C = 190, tube = [], N = 24;
    for (let i = 0; i <= N; i++) { const t = i / N; tube.push([Math.sin(t * 2.6) * 7 - t * 4, -C * t]); }
    const side = (sgn) => tube.map(([x, y], i) => [x + sgn * (4.2 - 2 * i / N), y]);
    const tubeD = 'M' + [...side(1), ...side(-1).reverse()].map((q) => f(q[0]) + ' ' + f(q[1])).join('L') + 'Z';
    let anth = '';
    for (let i = 0; i < 34; i++) {
      const t = .46 + rnd() * .44, j = Math.round(t * N), [x, y] = tube[j], a = (rnd() < .5 ? -1 : 1) * (.4 + rnd() * 1.1) - Math.PI / 2, l = 5 + rnd() * 7;
      const ax = x + Math.cos(a) * l, ay = y + Math.sin(a) * l;
      anth += `<path d="M${f(x)} ${f(y)}Q${f(x + Math.cos(a) * l * .4)} ${f(y + Math.sin(a) * l * .7)} ${f(ax)} ${f(ay)}" stroke="#F3C2CC" stroke-width=".7" fill="none"/>`
        + `<ellipse cx="${f(ax)}" cy="${f(ay)}" rx="2.6" ry="1.7" transform="rotate(${f(rnd() * 180)} ${f(ax)} ${f(ay)})" fill="${rnd() < .35 ? '#FFE9A6' : '#F2B83A'}"/>`;
    }
    const [tx, ty] = tube[N];
    let stig = '';
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .42, sx = tx + Math.cos(a) * 11, sy = ty + Math.sin(a) * 11;
      stig += `<path d="M${f(tx)} ${f(ty)}Q${f(tx + Math.cos(a) * 5)} ${f(ty + Math.sin(a) * 7)} ${f(sx)} ${f(sy)}" stroke="#C21E44" stroke-width="1.4" fill="none"/>`
        + `<circle cx="${f(sx)}" cy="${f(sy)}" r="3.6" fill="#A80F31"/><circle cx="${f(sx - .9)}" cy="${f(sy - .9)}" r="1.5" fill="#FF6F8E" opacity=".75"/>`; }
    box('hs', -40, -C - 26, 80, C + 32, `<defs><linearGradient id="htube" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9E1438"/><stop offset=".45" stop-color="#F08AA4"/><stop offset=".7" stop-color="#E0587A"/><stop offset="1" stop-color="#7A0C2B"/></linearGradient></defs>
      <path d="${tubeD}" fill="url(#htube)"/>${anth}${stig}`, -42, '1.2');
  }

  // the tickets are engraved with the veins of an insect wing
  function paintWings() {
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const W = 220, H = 220, n = 7, P = [];
    for (let j = 0; j <= n; j++) { P[j] = []; for (let i = 0; i <= n; i++) { const edge = i === 0 || j === 0 || i === n || j === n; P[j][i] = [i * W / n + (edge ? 0 : (rnd() - .5) * 18), j * H / n + (edge ? 0 : (rnd() - .5) * 18)]; } }
    let d = '';
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const [x, y] = P[j][i];
      if (i < n) { const [x2, y2] = P[j][i + 1]; d += `M${x.toFixed(1)} ${y.toFixed(1)}Q${((x + x2) / 2).toFixed(1)} ${((y + y2) / 2 + (rnd() - .5) * 6).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`; }
      if (j < n) { const [x2, y2] = P[j + 1][i]; d += `M${x.toFixed(1)} ${y.toFixed(1)}Q${((x + x2) / 2 + (rnd() - .5) * 6).toFixed(1)} ${((y + y2) / 2).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`; }
    }
    const svg = `<svg xmlns='${NS}' viewBox='0 0 ${W} ${H}'><path d='${d}' fill='none' stroke='%23F2C96F' stroke-opacity='.11' stroke-width='.8'/></svg>`;
    $('#g-reveal').style.setProperty('--wing', `url("data:image/svg+xml,${svg.replace(/#/g, '%23').replace(/"/g, "'").replace(/\n/g, '')}")`);
  }
}
