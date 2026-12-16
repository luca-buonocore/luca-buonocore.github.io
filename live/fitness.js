// LiveFitness, from the prototype: Bruno in his colors, the island that grows, the widgets.
// The pieces and Bruno's poses come from fitness-data.js (generated from the prototype).
(function () {
  'use strict';
  const LF = window.LF;
  if (!LF) return;

  // ── Bruno: one kettlebell whose greens slide to red ──
  const BASE = ['#0E3B24', '#0F7A42', '#118048', '#14904F', '#18A158', '#1CA95C', '#1EB466', '#34D67F', '#3ED98A', '#7EF0B0', '#9BF7C6', '#FF7E95'];
  const POSE = { cheer: 'esulta', happy: 'felice', low: 'deluso', spent: 'esausto' };
  const LABEL = { cheer: 'cheering', happy: 'happy', low: 'let down', spent: 'sad and exhausted' };
  function redden(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const R = (n >> 16) / 255, G = ((n >> 8) & 255) / 255, B = (n & 255) / 255;
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    let h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === R ? (G - B) / d + (G < B ? 6 : 0) : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
      h *= 60;
    }
    const t = Math.min(1, f / .9);
    if (h > 90 && h < 200) { h += (2 - h) * t; l = Math.min(.92, l + .12 * t); }
    const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, hk = ((h % 360) + 360) % 360 / 360;
    const ch = x => { x = (x + 1) % 1; return x < 1 / 6 ? p + (q - p) * 6 * x : x < .5 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p; };
    const hx = c => Math.round(Math.max(0, Math.min(255, c * 255))).toString(16).padStart(2, '0');
    return '#' + hx(ch(hk + 1 / 3)) + hx(ch(hk)) + hx(ch(hk - 1 / 3));
  }
  let uid = 0;
  function bruno(mood, fade, size) {
    const id = 'br' + (uid++);
    let svg = LF.POSES[POSE[mood] || mood].replace(/\{\{uid\}\}/g, id)
      .replace(/\{\{c(\d+)\}\}/g, (_, i) => i === '0' ? BASE[0] : redden(BASE[+i], fade))
      .replace(/aria-label="[^"]*"/, `aria-label="Bruno, ${LABEL[mood] || 'cheering'}"`);
    if (size) svg = svg.replace('width="100%" height="100%"', `width="${size}" height="${size}"`);
    return svg;
  }
  const paint = (el, mood, fade) => { el.innerHTML = bruno(mood, fade); };

  // ── The island ──
  const isles = document.querySelectorAll('[data-isle]');
  if (isles.length) {
    const style = document.createElement('style');
    style.textContent = LF.KF;
    document.head.appendChild(style);
  }
  // Friends you can visit: made up, like every number on the page.
  const FRIENDS = [
    { name: 'Marta', days: 212, mood: 'done' },
    { name: 'Gio', days: 64, mood: 'hidden' },
    { name: 'Sara', days: 37, mood: 'idle2' }
  ];
  isles.forEach(isle => {
    const { G, TW, TH, TOP, W, H, ITEMS, ANCH, MS, STAGES, PIECES } = LF;
    const RI = [1, 5, 9, 13, 17], RJ = [2, 6, 10, 14, 18];
    const visit = isle.dataset.isle === 'friends', nudged = new Set();
    const $ = s => isle.querySelector(s);
    const view = $('.view'), world = $('.world');
    world.style.width = W + 'px'; world.style.height = H + 'px';
    const S = { days: 100, mood: 'done', z: 1, px: 0, py: 0, f: 0 };
    const Nat = d => STAGES.reduce((n, s) => d >= s[0] ? s[1] : n, 6);
    const gx = (u, v) => G * TW + (u - v) * TW, gy = (u, v) => TOP + (u + v) * TH;
    const box = () => ({ w: view.clientWidth || 340, cy: 120 + ((view.clientHeight || 680) - 212 - 120) / 2 });
    const fit = N => Math.min(1.15, (box().w - 40) / (2 * N * TW));

    function focus(d) {
      const it = ITEMS.find(t => t[0] === d), N = Nat(d), z = d >= 1000 ? 2.2 : 2.8, s = fit(N) * z;
      if (!it) return { z: 1, px: 0, py: 0 };
      const [, k, i, j, f] = it, wx = gx(i, j), wy = TOP + (i + j + f) * TH - ANCH[k][1] * .45;
      return { z, px: -(wx - G * TW) * s, py: -(wy - (TOP + G * TH)) * s - 10 };
    }
    function camera() {
      const N = Nat(S.days), s = fit(N) * S.z, b = box();
      world.style.transform = `translate(${(b.w / 2 + S.px - G * TW * s).toFixed(1)}px,${(b.cy + S.py - (TOP + G * TH) * s).toFixed(1)}px) scale(${s.toFixed(3)})`;
    }
    function build() {
      const D = S.days, M = S.mood, done = M === 'done', quiet = M === 'idle2' || M === 'hidden';
      const N = Nat(D), o = (G - N) / 2, Np = Nat(Math.max(0, D - 1)), op = (G - Np) / 2, grew = done && N !== Np;
      const out = [];
      for (let i = o; i < o + N; i++) for (let j = o; j < o + N; j++) {
        if (j === o + N - 1) out.push(`<div class="f" style="left:${gx(i, j + 1)}px;top:${gy(i, j + 1)}px;background:#118048;clip-path:polygon(0 0,100% 14px,100% 40px,0 26px)"></div>`);
        if (i === o + N - 1) out.push(`<div class="f" style="left:${gx(i + 1, j + 1)}px;top:${gy(i + 1, j)}px;background:#0C6B3D;clip-path:polygon(0 14px,100% 0,100% 26px,0 40px)"></div>`);
      }
      for (let i = o; i < o + N; i++) for (let j = o; j < o + N; j++) {
        const road = RI.includes(i) || RJ.includes(j), piazza = i === 9 && j === 10;
        const c = piazza ? '#FFFFFF' : road ? ((i + j) % 2 ? '#EDEDED' : '#E4E4E4') : ((i + j) % 2 ? '#1EB466' : '#22BC6C');
        const isNew = grew && !(i >= op && i < op + Np && j >= op && j < op + Np);
        out.push(`<div class="t" style="left:${gx(i, j + 1)}px;top:${gy(i, j)}px;background:${c}${isNew ? ';animation:lfrise .6s ease-out both' : ''}"></div>`);
      }
      ITEMS.forEach(([d, k, i, j, f]) => {
        if (d > D) return;
        const a = ANCH[k], cx = gx(i, j), cy = TOP + (i + j + f) * TH, fresh = done && d === D;
        out.push(`<div style="left:${cx - a[0]}px;top:${cy - a[1]}px;z-index:${(i + j + 2 * f) * 10};transform-origin:${a[0]}px ${a[1]}px${fresh ? ';animation:lfpop .8s ease-out both;filter:drop-shadow(0 0 8px rgba(52,214,127,.95))' : ''}">${PIECES[k]}</div>`);
      });
      if (!quiet) {
        const roads = RI.filter(r => r >= o && r < o + N).map(r => 'wi' + r).concat(RJ.filter(r => r >= o && r < o + N).map(r => 'wj' + r));
        const shirts = ['#0F8A4F', '#FFFFFF', '#6E6E6E', '#34D67F', '#B8B8B8', '#0E0E0E'];
        for (let k = 0; k < Math.min(14, Math.floor(D / 5)); k++)
          out.push(`<div class="walker" style="--c:${shirts[k % 6]};animation:${roads[k % roads.length]}n${N} ${16 + (k * 7) % 13}s ease-in-out ${(-k * 3.7).toFixed(1)}s infinite"></div>`);
      }
      world.innerHTML = out.join('');
      world.querySelectorAll('.bru').forEach(el => { const n = +el.dataset.size; el.innerHTML = bruno('cheer', 0, n); el.style.width = el.style.height = n + 'px'; });
      sheet();
    }
    function sheet() {
      const D = S.days, M = S.mood, nx = MS.find(m => m[0] > D), pv = MS.filter(m => m[0] <= D).pop(), from = pv ? pv[0] : 0, ms = MS.find(m => m[0] === D);
      $('.n b').textContent = D;
      $('.nx b').textContent = nx ? 'Next: ' + nx[1] : 'Island complete, keep going';
      $('.nx span').textContent = nx ? 'in ' + (nx[0] - D) + (nx[0] - D === 1 ? ' day' : ' days') : '';
      $('.bar i').style.width = nx ? Math.round((D - from) / (nx[0] - from) * 100) + '%' : '100%';
      let line = {
        done: 'Day done! One more piece of island!',
        open: 'Today is still missing. The island is waiting for you!',
        idle2: 'Two days without training. The island is emptying. So am I.',
        hidden: 'I can’t see the island anymore. I’m exhausted. Come back, please!'
      }[M];
      if (M === 'done' && ms) line = ms[0] === 100 ? 'THE CASTLE! 100 days! I have no words!'
        : ms[0] === 1000 ? 'A THOUSAND DAYS! Look how big we got!'
        : (/^[AEIOU]/.test(ms[1]) ? 'An ' : 'The ') + ms[1] + ' is here! Look at that!';
      if (visit) {
        const n = FRIENDS[S.f].name;
        line = { done: n + ' trained today! Go and see what’s new on the island!',
          idle2: n + ' has been off for two days. A word from you could help!',
          hidden: n + '’s island is hidden. Four days off. Ask them back!' }[M];
        $('.top b').textContent = n + '’s island';
        $('.gone b').textContent = n + '’s island is hidden';
        $('.gone span').textContent = 'Four days without training. Only ' + n + ' can bring it back.';
        isle.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === S.f));
        const nb = $('.nudge'), sent = $('.sent'), was = nudged.has(S.f);
        nb.hidden = M === 'done'; nb.disabled = was;
        nb.textContent = was ? 'Asked. Next ask in 3 days' : 'Ask ' + n + ' to come back';
        sent.hidden = !was || M === 'done';
        sent.querySelector('p').textContent = 'Luca stopped by your island and misses you. One active day and it’s all back!';
      }
      $('.say p').textContent = line;
      paint($('.say .bru'), { done: 'cheer', open: 'happy', idle2: 'low', hidden: 'spent' }[M], { done: 0, open: .3, idle2: .6, hidden: .9 }[M]);
      $('.gone').classList.toggle('on', M === 'hidden');
      if (!visit) $('.ctl .days').textContent = D;
      isle.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === D));
      isle.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === M));
      isle.querySelectorAll('[data-w]').forEach(b => {
        const d = +b.dataset.w;
        b.classList.toggle('got', d <= D); b.classList.toggle('next', !!nx && nx[0] === d);
      });
    }
    const goDay = d => { Object.assign(S, { days: Math.max(1, Math.min(1000, d)), z: 1, px: 0, py: 0 }); build(); camera(); };
    const zoomBy = k => { const z = Math.max(.6, Math.min(4, S.z * k)), r = z / S.z; Object.assign(S, { z, px: S.px * r, py: S.py * r }); camera(); };
    isle.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.f) { const fr = FRIENDS[+b.dataset.f]; Object.assign(S, { f: +b.dataset.f, days: fr.days, mood: fr.mood, z: 1, px: 0, py: 0 }); build(); camera(); }
      else if (b.classList.contains('nudge')) { nudged.add(S.f); sheet(); }
      else if (b.dataset.d) goDay(+b.dataset.d);
      else if (b.dataset.step) goDay(S.days + +b.dataset.step);
      else if (b.dataset.m) { S.mood = b.dataset.m; build(); }
      else if (b.dataset.w) { const d = +b.dataset.w; Object.assign(S, { days: d, mood: 'done' }, focus(d)); build(); camera(); }
      else if (b.dataset.zoom) zoomBy(b.dataset.zoom === 'in' ? 1.4 : 1 / 1.4);
    });
    // drag to move; two fingers, the wheel or a trackpad pinch to zoom
    const ptrs = {};
    view.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      view.setPointerCapture(e.pointerId); view.classList.add('held');
    });
    view.addEventListener('pointermove', e => {
      const p = ptrs[e.pointerId]; if (!p) return;
      const ids = Object.keys(ptrs);
      if (ids.length >= 2) {
        const [a, b] = ids.map(id => ptrs[id]), d0 = Math.hypot(a.x - b.x, a.y - b.y);
        p.x = e.clientX; p.y = e.clientY;
        const d1 = Math.hypot(a.x - b.x, a.y - b.y);
        if (d0 > 0) zoomBy(d1 / d0);
      } else {
        S.px = Math.max(-1400, Math.min(1400, S.px + e.clientX - p.x));
        S.py = Math.max(-1400, Math.min(1400, S.py + e.clientY - p.y));
        p.x = e.clientX; p.y = e.clientY; camera();
      }
    });
    const up = e => { delete ptrs[e.pointerId]; if (!Object.keys(ptrs).length) view.classList.remove('held'); };
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    view.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015))); }, { passive: false });
    window.addEventListener('resize', camera);
    if (visit) Object.assign(S, { f: 1, days: FRIENDS[1].days, mood: FRIENDS[1].mood });
    else Object.assign(S, focus(100));
    build(); camera();
  });

  // ── Bruno's colors, day by day ──
  const ladder = document.querySelector('[data-moods]');
  if (ladder) {
    const STEPS = {
      done: ['cheer', 0, '47 TRAINING DAYS! I’m so proud of you!', 0],
      open: ['happy', .3, 'Afternoon already. 2,200 steps to go and today is ours!', 1],
      remind: ['low', .6, 'The island is waiting for today’s piece! Don’t leave me alone!', 2],
      idle2: ['low', .75, 'Two days without training. The island is emptying. So am I.', 3],
      hidden: ['spent', .9, 'I can’t see the island anymore. I’m exhausted. Come back, please!', 4]
    };
    const show = k => {
      const [m, f, line, n] = STEPS[k];
      paint(ladder.querySelector('.bru'), m, f);
      ladder.querySelector('.push p').textContent = line;
      ladder.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === k));
      ladder.querySelectorAll('.ramp i').forEach((i, x) => i.classList.toggle('on', x === n));
    };
    ladder.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) show(b.dataset.s); });
    ladder.querySelectorAll('.ramp i').forEach((i, x) => { i.style.background = redden('#1EB466', [0, .3, .6, .75, .9][x]); });
    show('done');
  }

  // ── The widgets ──
  const wg = document.querySelector('[data-widgets]');
  if (wg) {
    const ST = {
      done: { n: 47, m: 'cheer', f: 0, steps: '5,430 / 5,000 steps', pct: 100, line: '47 DAYS! One more piece of island!', cal: [1, 1, 1, 1, 1, 1, 1] },
      going: { n: 46, m: 'happy', f: .3, steps: '2,800 / 5,000 steps', pct: 56, line: '2,200 steps to go and today is ours!', cal: [1, 1, 1, 1, 1, 1, 2] },
      remind: { n: 46, m: 'low', f: .6, steps: '2,800 / 5,000 steps', pct: 56, line: 'The island is waiting for today’s piece! Don’t leave me alone!', cal: [1, 1, 1, 1, 1, 1, 2] },
      off: { n: 46, m: 'spent', f: .9, steps: '0 / 5,000 steps', pct: 0, line: 'Three days still. I’m exhausted. Come back, please!', cal: [1, 1, 1, 0, 0, 0, 2] }
    };
    const box = wg.querySelector('.wg');
    const draw = k => {
      const s = ST[k], c = s.cal.map(v => `<i class="${v === 2 ? 'td' : v ? 'on' : ''}"></i>`).join('');
      const meter = `<div class="meter"><i style="width:${s.pct}%"></i></div><div class="tiny">${s.steps}</div>`;
      box.style.setProperty('--wc', redden('#1EB466', s.f));
      box.innerHTML =
        `<div class="wdg s" role="img" aria-label="Small widget: ${s.n} training days"><div class="num">${s.n}</div><div class="lbl">training days</div><span class="bru">${bruno(s.m, s.f, 62)}</span><div class="foot">${meter}</div></div>` +
        `<div class="wdg m" role="img" aria-label="Medium widget: ${s.line}"><span class="bru">${bruno(s.m, s.f, 96)}</span><div><div class="num" style="font-size:22px">${s.n} days</div><p class="line">${s.line}</p>${meter}</div></div>` +
        `<div class="wdg l" role="img" aria-label="Large widget: ${s.n} training days, the week below"><div class="head"><span class="bru">${bruno(s.m, s.f, 110)}</span><div><div class="num">${s.n}</div><div class="lbl" style="max-width:none">training days</div><p class="line">${s.line}</p></div></div>${meter}<div class="tiny">Gym · 0 of 40 min</div><div class="cal">${c}</div></div>`;
      wg.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
    };
    wg.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) draw(b.dataset.k); });
    draw('done');
  }
})();
