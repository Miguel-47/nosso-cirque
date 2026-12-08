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
  buildFlower(); paintWings();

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
    body.classList.remove('night', 'lowered', 'hatched', 'crack-1', 'crack-2', 'crack-3');
    $('.g-flash').classList.remove('go');
    msgText.classList.remove('in'); next.classList.remove('in');
    flies.swirl(null); flyHomeReset();
    body.classList.add('egg-idle');
    act1();
  });

  /* scrolling into the details: the spotlight fades and the sound button steps aside */
  const soundBtn = document.getElementById('sound');
  scroll.addEventListener('scroll', () => {
    const y = scroll.scrollTop;
    rev.style.setProperty('--beam', Math.max(.25, 1 - y / (innerHeight * .7)).toFixed(2));
    soundBtn.classList.toggle('tuck', y > 40);
  }, { passive: true });

  act1();

  /* ---------------- artwork ---------------- */
  function buildFlower() {
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const el = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
    const svg = el('svg', { viewBox: '-215 -215 430 430' }); $('#g-flower').appendChild(svg);
    const defs = el('defs', {}, svg);
    const stops = (g, list) => list.forEach(([o, c, a = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g));
    // rings from the outside in: count, length, width, colours base -> tip; deep wine outside, warm coral at the heart
    const rings = [
      [13, 204, 50, ['#2A0310', '#6E0B2C', '#A3164A', '#C83A64']],
      [12, 172, 47, ['#3A0516', '#8C1038', '#C4245A', '#E55A7E']],
      [11, 140, 42, ['#4E0A1F', '#A8183F', '#DC3D66', '#F27A92']],
      [9, 106, 34, ['#7A1530', '#C9324F', '#EE6A78', '#FFA9A0']],
      [7, 72, 26, ['#A3283F', '#E05863', '#FF9C8C', '#FFD2B0']],
    ];
    rings.forEach(([, L, , c], i) => {
      const g = el('linearGradient', { id: 'fp' + i, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: -L }, defs);
      stops(g, [[0, c[0]], [.3, c[1]], [.75, c[2]], [1, c[3]]]);
    });
    // across the petal: one side turns away from the light, so each petal reads as cupped, not flat
    const cup = el('linearGradient', { id: 'fcup', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    stops(cup, [[0, '#000', .42], [.45, '#000', 0], [.62, '#FFE6EC', .1], [1, '#000', .18]]);
    const shade = el('radialGradient', { id: 'fsh' }, defs); stops(shade, [[0, '#000', .55], [.6, '#000', .35], [1, '#000', 0]]);
    const rg = el('radialGradient', { id: 'fc', cx: '40%', cy: '38%' }, defs); stops(rg, [[0, '#FFF3C4'], [.5, '#E9B654'], [1, '#7E4A14']]);
    const spin = el('g', { class: 'spin' }, svg);
    const petal = (L, w, k) => // k skews the petal so no two are alike
      `M0 0C${(w * .95).toFixed(1)} ${(-L * .12).toFixed(1)} ${(w * (1.1 + k)).toFixed(1)} ${(-L * .62).toFixed(1)} ${(w * (.34 + k * .5)).toFixed(1)} ${(-L * .93).toFixed(1)}Q${(w * k * .6).toFixed(1)} ${(-L * 1.03).toFixed(1)} ${(-w * (.36 - k * .5)).toFixed(1)} ${(-L * .92).toFixed(1)}C${(-w * (1.1 - k)).toFixed(1)} ${(-L * .6).toFixed(1)} ${(-w * .95).toFixed(1)} ${(-L * .12).toFixed(1)} 0 0Z`;
    el('circle', { r: 214, fill: 'url(#fsh)', class: 'sh' }, spin);
    rings.forEach(([n, L, w], ri) => {
      const off = rnd() * 360;
      if (ri) el('circle', { r: (L * 1.05).toFixed(0), fill: 'url(#fsh)', class: 'sh' }, spin); // the inner ring shades the one below it
      for (let i = 0; i < n; i++) {
        const a = off + i * 360 / n + (rnd() - .5) * 12, LL = L * (.88 + rnd() * .18), ww = w * (.86 + rnd() * .26), k = (rnd() - .5) * .5;
        const g = el('g', { transform: `rotate(${a.toFixed(1)})` }, spin);
        const p = el('g', { class: 'p' }, g);
        p.style.transitionDelay = (ri * .28 + rnd() * .35).toFixed(2) + 's';
        const d = petal(LL, ww, k);
        el('path', { d, fill: `url(#fp${ri})` }, p);
        el('path', { d, fill: 'url(#fcup)' }, p);
        el('path', { d: `M0 -4Q${(ww * k * .3).toFixed(1)} ${(-LL * .5).toFixed(1)} ${(ww * k * .4).toFixed(1)} ${(-LL * .86).toFixed(1)}`, fill: 'none', stroke: '#FFD7DF', 'stroke-width': .7, opacity: .18 }, p);
        el('path', { d, fill: 'none', stroke: '#FFC4D0', 'stroke-width': .6, opacity: .2 + ri * .05 }, p);
      }
    });
    const core = el('g', { class: 'core' }, spin);
    el('circle', { r: 34, fill: '#000', opacity: .35 }, core);
    for (let i = 0; i < 56; i++) {
      const a = rnd() * Math.PI * 2, r = 18 + rnd() * 26, x = Math.cos(a) * r, y = Math.sin(a) * r, bx = Math.cos(a + .25) * r * .5, by = Math.sin(a + .25) * r * .5;
      el('path', { d: `M0 0Q${bx.toFixed(1)} ${by.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`, fill: 'none', stroke: '#F7D27A', 'stroke-width': .8, opacity: .75 }, core);
      el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (1.3 + rnd() * 1.5).toFixed(1), fill: rnd() < .3 ? '#FFF6D6' : '#F0C25C' }, core);
    }
    el('circle', { r: 15, fill: 'url(#fc)' }, core);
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
