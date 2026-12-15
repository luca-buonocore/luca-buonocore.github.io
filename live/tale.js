// The story under LivePlayer: its record and its sleeves, printed on the
// page. They move only when someone takes them in hand.
(function () {
  'use strict';
  const P = window.LpParts; if (!P) return;
  const album = n => P.albums.find(a => a.name === n), fig = n => document.querySelector(`[data-fig="${n}"]`), pic = P.img;
  const ferry = album('Night Ferry'), tide = album('Low Tide Radio');

  fig('stack').innerHTML = ['Velvet Arithmetic', 'Orchard Lane', 'Half Past Never', 'Concrete Gardens', 'Good Morning, Satellite'].map(n => `<span>${pic(album(n).cover)}</span>`).join('');

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Each time it comes into view, until it has been used once: a hint of the movement. */
  function hint(el, go) {
    if (still) return () => {};
    const see = new IntersectionObserver(([e]) => { if (e.isIntersecting) go(); }, { threshold: .7 }); see.observe(el);
    return () => { see.disconnect(); el.closest('figure').classList.add('used'); };
  }
  const run = (ms, step) => { const t0 = performance.now(); let on = true; const f = now => { if (!on) return; const p = Math.min(1, (now - t0) / ms); step(p); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); return () => { on = false; }; };
  const sway = p => Math.sin(p * Math.PI) * (1 - .25 * Math.sin(p * Math.PI * 2));

  // the sleeve: it never lies flat, leans to the pointer, and turns by hand or with a click
  fig('back').innerHTML = `<button type="button" aria-label="Turn the sleeve over"><span class="turner"><span class="recto">${pic(ferry.cover)}</span>${P.rear(ferry)}</span>
    <span class="cue"><svg viewBox="0 0 200 34" aria-hidden="true"><path d="M14 8C40 30 160 30 186 8M186 8l-3 10M186 8l-10.5 1.5"/></svg><i>Turn it over</i></span></button>`;
  const b = fig('back').firstElementChild, tu = b.querySelector('.turner'), LEAN = -20; let side = 0, lean = LEAN, hold = null, stop = () => {};
  const pose = (y, x = 0) => { tu.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`; };
  const rest = () => { tu.classList.remove('held'); pose(side + lean); };
  const used = hint(b, () => { if (hold) return; tu.classList.add('held'); stop(); stop = run(1700, p => { pose(side + LEAN - 46 * sway(p)); if (p === 1) rest(); }); });
  const take = () => { stop(); used(); };
  b.addEventListener('pointerdown', e => { if (e.button) return; take(); hold = { x: e.clientX, far: 0, v: 0 }; b.setPointerCapture(e.pointerId); tu.classList.add('held'); });
  b.addEventListener('pointermove', e => {
    if (hold) { const d = e.clientX - hold.x; hold.v = d - hold.far; hold.far = d; pose(side + lean + d / b.offsetWidth * 200); return; }
    if (e.pointerType !== 'mouse') return; stop(); const r = b.getBoundingClientRect(), u = (e.clientX - r.left) / r.width - .5; lean = u < 0 ? -30 : 30; rest();
  });
  b.addEventListener('pointerleave', () => { if (hold) return; lean = LEAN; rest(); });
  const drop = e => { if (!hold) return; const { far, v } = hold, dir = lean < 0 ? -1 : 1; hold = null; if (e.type === 'pointerup') side = Math.abs(far) < 6 ? side + 180 * dir : side + Math.round((far / b.offsetWidth * 200 + Math.max(-70, Math.min(70, v * 4))) / 180) * 180; rest(); };
  b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) { take(); side += 180; rest(); } } });
  rest();

  // the record: turned by hand, twenty seconds a turn as in the app
  const el = fig('disc'), len = 267;
  const arc = (a, z) => { const q = d => [200 + Math.cos(d * Math.PI / 180) * 194, 200 + Math.sin(d * Math.PI / 180) * 194], [x, y] = q(a), [u, v] = q(z); return `M${x.toFixed(1)} ${y.toFixed(1)}A194 194 0 0 1 ${u.toFixed(1)} ${v.toFixed(1)}`; };
  const tip = (d, w) => { const x = 200 + Math.cos(d * Math.PI / 180) * 194, y = 200 + Math.sin(d * Math.PI / 180) * 194; return `<path d="M-8 -5L0 0L-8 5" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${d + (w ? 90 : -90)})"/>`; };
  el.innerHTML = `<div role="slider" tabindex="0" aria-label="Turn the record" aria-valuemin="0" aria-valuemax="${len}">${P.disc(tide.cover)}<b></b>
    <svg class="arc" viewBox="0 0 400 400" aria-hidden="true"><path d="${arc(-74, -16)}"/>${tip(-74, false)}${tip(-16, true)}</svg></div><span class="cue"><i>Turn the record</i></span>`;
  const pl = el.firstElementChild, spin = pl.querySelector('.spin'), ar = pl.querySelector('.arc'), when = pl.querySelector('b'); let t = 84, grip = null, quit = () => {};
  const show = (x = 0) => { const n = t + x; spin.style.transform = `rotate(${n / 20}turn)`; ar.style.transform = `rotate(${(n - 84) / 20}turn)`; when.textContent = `${P.clock(n)} / ${P.clock(len)}`; pl.setAttribute('aria-valuenow', Math.round(n)); pl.setAttribute('aria-valuetext', when.textContent); };
  const turned = hint(pl, () => { if (grip !== null) return; quit(); quit = run(1900, p => show(4.5 * sway(p))); });
  const move = d => { t = Math.max(0, Math.min(len, t + d)); show(); };
  const at = e => { const r = pl.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) / (2 * Math.PI); };
  pl.addEventListener('pointerdown', e => { if (e.button) return; quit(); show(); pl.setPointerCapture(e.pointerId); grip = at(e); pl.classList.add('held'); });
  pl.addEventListener('pointermove', e => { if (grip === null) return; const a = at(e); let d = a - grip; if (d > .5) d--; if (d < -.5) d++; grip = a; if (d) turned(); move(d * 20); });
  ['pointerup', 'pointercancel'].forEach(n => pl.addEventListener(n, () => { grip = null; pl.classList.remove('held'); }));
  pl.addEventListener('keydown', e => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); quit(); turned(); move(d); } });
  show();
})();
