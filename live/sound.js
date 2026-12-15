// The music of the page, played by the browser itself: each song is written
// on the spot from its own number, always the same, so it can be moved
// through like a recording and nothing has to be downloaded.
window.LpSound = (function () {
  'use strict';
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
  // Four chords a turn, as degrees of the scale.
  const TURNS = { keys: [[0, 4, 5, 3], [5, 3, 0, 4], [0, 2, 3, 4]], wave: [[0, 5, 2, 6], [0, 3, 5, 4], [5, 6, 0, 0]],
    lofi: [[1, 4, 0, 5], [3, 2, 1, 4], [0, 5, 1, 4]], house: [[0, 5, 3, 4], [0, 2, 5, 6], [3, 4, 0, 0]], waltz: [[0, 5, 1, 4], [0, 3, 0, 4], [5, 1, 4, 0]] };

  // What a song is made of, worked out once.
  const parts = new Map();
  function part(song) {
    if (parts.has(song.id)) return parts.get(song.id);
    const [style, bpm, root] = song.snd, r = random(7919 * (song.id + 3) % 2147483646 + 1);
    for (let i = 0; i < 5; i++) r();
    const pick = a => a[Math.floor(r() * a.length)];
    const scale = style === 'wave' || style === 'house' || (style === 'lofi' && r() < .4) ? MINOR : MAJOR;
    const p = { style, beats: style === 'waltz' ? 3 : 4, key: root + pick([0, 0, 2, 3, -2, 5]), scale, turn: pick(TURNS[style]), bridge: pick(TURNS[style]),
      spb: 60 / (bpm + Math.floor(r() * 9) - 4),
      // two phrases of a tune, steps of the scale or nothing
      tune: [0, 1].map(() => Array.from({ length: 16 }, (_, i) => r() < (i % 4 === 0 ? .8 : .34) ? Math.floor(r() * 7) : null)),
      arp: pick([[0, 1, 2, 3, 2, 1, 2, 3], [0, 2, 1, 3, 0, 2, 3, 1], [0, 1, 2, 1, 3, 2, 1, 2], [0, 3, 2, 3, 1, 3, 2, 3]]) };
    p.bar = p.beats * p.spb;
    p.bars = Math.max(8, Math.floor(song.s / p.bar));
    parts.set(song.id, p);
    return p;
  }

  // The notes of bar b: [beat, length in beats, voice, midi, loudness].
  function notes(p, b) {
    const n = [], end = p.bars - b, section = Math.floor(b / 8), B = p.beats;
    const quiet = b < 4 || end <= 4 || (section % 4 === 3 && b % 8 < 4), bridge = section % 4 === 2;
    const at = d => { const o = Math.floor(d / 7), i = ((d % 7) + 7) % 7; return p.key + 12 + 12 * o + p.scale[i]; };
    const deg = (bridge ? p.bridge : p.turn)[b % 4], chord = [0, 2, 4, 6].map(k => at(deg + k)), low = at(deg) - 24 + (at(deg) - 24 < 31 ? 12 : 0);
    const add = (t, l, v, m, g) => n.push([t, l, v, m, g]);
    if (end <= 1) { chord.forEach((m, i) => add(i * .06, B, 'keys', m, .5)); add(0, B, 'bass', low, .5); return n; }
    const tune = (gain, voice) => { if (quiet || section % 2 === 0 && b % 8 < 2) return; const line = p.tune[Math.floor(b / 2) % 2]; for (let i = 0; i < B * 2; i++) { const d = line[(b % 2) * 8 + i]; if (d !== null && d !== undefined) add(i / 2, 1.1, voice, at(deg + d) + 12, gain); } };
    if (p.style === 'keys') {
      add(0, B, 'pad', chord[0], .5); add(0, B, 'pad', chord[2], .42); add(0, B, 'pad', chord[1] + 12, .3);
      p.arp.forEach((k, i) => add(i / 2, 1.4, 'keys', chord[k] + (i > 3 && b % 2 ? 12 : 0), .34 + (i % 4 ? 0 : .16)));
      if (!quiet) { add(0, 2.4, 'bass', low, .55); add(2.5, 1.2, 'bass', low + 7, .32); for (let i = 1; i < 4; i += 2) add(i, .2, 'hat', 0, .16); }
      tune(.34, 'bell');
    } else if (p.style === 'waltz') {
      add(0, 1.4, 'bass', low + (b % 2 ? 7 : 0), .6);
      [1, 2].forEach(t => chord.slice(0, 3).forEach(m => add(t, .6, 'keys', m, .3)));
      if (!quiet) { add(1, .1, 'brush', 0, .22); add(2, .1, 'brush', 0, .16); }
      add(0, B, 'pad', chord[1], .22); tune(.4, 'reed');
    } else if (p.style === 'lofi') {
      chord.forEach((m, i) => { add(.02 * i, 1.8, 'keys', m, .36); add(2.5 + .02 * i, 1.2, 'keys', m, .26); });
      add(0, 1.4, 'bass', low, .62); add(2.5, 1, 'bass', low + 12, .4);
      if (!quiet) { add(0, 1, 'kick', 0, .62); add(2.66, 1, 'kick', 0, .46); [1, 3].forEach(t => add(t, 1, 'snare', 0, .3)); for (let i = 0; i < 8; i++) add(i / 2 + (i % 2 ? .12 : 0), .1, 'hat', 0, i % 2 ? .1 : .17); }
      tune(.3, 'bell');
    } else if (p.style === 'wave') {
      add(0, B, 'pad', chord[0], .55); add(0, B, 'pad', chord[1], .45); add(0, B, 'pad', chord[2], .45);
      for (let i = 0; i < 16; i++) add(i / 4, .3, 'pluck', chord[p.arp[i % 8]] + (i % 8 > 4 ? 12 : 0), .2 + (i % 4 ? 0 : .1));
      if (!quiet) { for (let i = 0; i < 8; i++) add(i / 2, .42, 'saw', low, i % 2 ? .34 : .46); [0, 2].forEach(t => add(t, 1, 'kick', 0, .74)); [1, 3].forEach(t => add(t, 1, 'snare', 0, .42)); for (let i = 1; i < 8; i += 2) add(i / 2, .1, 'hat', 0, .13); }
      tune(.3, 'lead');
    } else {
      const stab = [0, .75, 1.5, 2.5, 3.25];
      stab.forEach((t, i) => chord.slice(0, 3).forEach(m => add(t, .3, 'pluck', m, i ? .2 : .28)));
      add(0, B, 'pad', chord[0], .34); add(0, B, 'pad', chord[2], .3);
      if (!quiet) { for (let i = 0; i < 4; i++) { add(i, 1, 'kick', 0, .82); add(i + .5, .1, 'hat', 0, .24); add(i + .5, .4, 'saw', low, .46); if (i % 2) add(i, 1, 'snare', 0, .28); } }
      else for (let i = 0; i < 4; i++) add(i + .5, .1, 'hat', 0, .1);
      tune(.26, 'lead');
    }
    return n;
  }

  // ── Instruments ──
  function kit(ctx) {
    const len = ctx.sampleRate, noise = ctx.createBuffer(1, len, ctx.sampleRate), d = noise.getChannelData(0), r = random(11);
    for (let i = 0; i < len; i++) d[i] = r() * 2 - 1;
    const hall = ctx.createBuffer(2, ctx.sampleRate * 2.4, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const h = hall.getChannelData(c), q = random(99 + c); let last = 0; for (let i = 0; i < h.length; i++) { const t = i / h.length; last += (q() * 2 - 1 - last) * (.7 - .55 * t); h[i] = last * Math.pow(1 - t, 3.2); } }
    return { noise, hall };
  }
  const WET = { pad: .5, keys: .34, bell: .6, pluck: .3, lead: .5, reed: .4, snare: .16, brush: .2 };
  function strike(ctx, kit, dry, wet, [, , voice, midi, gain], t, len) {
    const out = ctx.createGain(), e = out.gain, nodes = [];
    const osc = (type, f, det = 0, to = out) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); nodes.push(o); return o; };
    const filter = (type, f, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(out); return b; };
    const env = (a, peak, hold, rel) => { e.setValueAtTime(0, t); e.linearRampToValueAtTime(peak, t + a); e.setValueAtTime(peak, t + Math.max(a, hold)); e.exponentialRampToValueAtTime(.0004, t + Math.max(a, hold) + rel); return Math.max(a, hold) + rel; };
    const fall = (peak, time) => { e.setValueAtTime(0, t); e.linearRampToValueAtTime(peak, t + .004); e.exponentialRampToValueAtTime(.0004, t + time); return time; };
    const f = hz(midi);
    let stop;
    if (voice === 'keys') {                       // an electric piano: a sine rung by another one
      const c = osc('sine', f), m = ctx.createOscillator(), g = ctx.createGain(); m.frequency.value = f * 2; g.gain.setValueAtTime(f * 1.5 * gain, t); g.gain.exponentialRampToValueAtTime(f * .05, t + .9); m.connect(g); g.connect(c.frequency); nodes.push(m);
      osc('triangle', f, 4, filter('lowpass', 1800)); stop = fall(gain * .34, Math.max(1.1, len * 1.6));
    } else if (voice === 'pad') { const b = filter('lowpass', 420 + gain * 900); osc('sawtooth', f, -7, b); osc('sawtooth', f, 8, b); b.frequency.linearRampToValueAtTime(900 + gain * 900, t + len * .6); stop = env(len * .22, gain * .13, len * .85, len * .4);
    } else if (voice === 'bell') { osc('sine', f); osc('sine', f * 3.01, 0, (() => { const g = ctx.createGain(); g.gain.value = .12; g.connect(out); return g; })()); stop = fall(gain * .3, 1.8);
    } else if (voice === 'reed') { const b = filter('lowpass', 1500); osc('square', f, -4, b); osc('sawtooth', f, 5, b); stop = env(.05, gain * .12, len * .7, .22);
    } else if (voice === 'lead') { const b = filter('lowpass', 2200, 1.2), o = osc('sawtooth', f, 0, b); osc('square', f, 6, b); const v = ctx.createOscillator(), g = ctx.createGain(); v.frequency.value = 5.2; g.gain.value = f * .006; v.connect(g); g.connect(o.frequency); nodes.push(v); stop = env(.03, gain * .16, len * .75, .3);
    } else if (voice === 'pluck') { const b = filter('lowpass', 2600, 3); b.frequency.setValueAtTime(2600, t); b.frequency.exponentialRampToValueAtTime(380, t + .22); osc('sawtooth', f, -5, b); osc('sawtooth', f, 6, b); stop = fall(gain * .34, .4);
    } else if (voice === 'bass') { osc('sine', f); osc('triangle', f, 0, filter('lowpass', 500)); stop = env(.012, gain * .36, len * .6, len * .6);
    } else if (voice === 'saw') { const b = filter('lowpass', 520, 2); osc('sawtooth', f, 0, b); osc('sine', f); stop = env(.008, gain * .34, len * .6, .08);
    } else if (voice === 'kick') { const o = osc('sine', 120); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(44, t + .1); stop = fall(gain * .85, .3);
    } else {
      const s = ctx.createBufferSource(); s.buffer = kit.noise; s.loop = true; nodes.push(s);
      s.connect(filter(voice === 'snare' ? 'bandpass' : 'highpass', voice === 'snare' ? 1900 : voice === 'brush' ? 3800 : 7800, .6));
      if (voice === 'snare') osc('triangle', 185);
      stop = fall(gain * (voice === 'snare' ? .5 : .3), voice === 'snare' ? .2 : voice === 'brush' ? .16 : .05);
    }
    out.connect(dry);
    if (WET[voice]) { const w = ctx.createGain(); w.gain.value = WET[voice]; out.connect(w); w.connect(wet); }
    nodes.forEach(o => { o.start(t); o.stop(t + stop + .05); });
  }

  // The desk: instruments → tone knobs → a compressor, so no song is louder than another.
  function desk(ctx) {
    const bands = [['lowshelf', 180], ['peaking', 1100], ['highshelf', 4200]].map(([type, f]) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (type === 'peaking') b.Q.value = .7; return b; });
    const c = ctx.createDynamicsCompressor(), g = ctx.createGain();
    c.threshold.value = -16; c.ratio.value = 3.5; c.attack.value = .006; c.release.value = .22; g.gain.value = .7;
    bands[0].connect(bands[1]); bands[1].connect(bands[2]); bands[2].connect(c); c.connect(g); g.connect(ctx.destination);
    return { bands, input: bands[0] };
  }
  function bus(ctx, k, into) {
    const out = ctx.createGain(), hall = ctx.createConvolver(), wet = ctx.createGain();
    hall.buffer = k.hall; wet.gain.value = .5; wet.connect(hall); hall.connect(out); out.connect(into);
    return { out, wet };
  }
  function bars(ctx, k, b, song, from, to, zero) {     // every note that starts in [from, to) of the song
    const p = part(song);
    for (let i = Math.max(0, Math.floor(from / p.bar)); i <= Math.floor(to / p.bar) && i < p.bars; i++)
      for (const n of notes(p, i)) { const t = i * p.bar + n[0] * p.spb; if (t >= from && t < to) strike(ctx, k, b.out, b.wet, n, zero + t, n[1] * p.spb); }
  }

  // ── The player ──
  let ctx = null, k, d, b = null, song = null, at = 0, zero = 0, ahead = 0, on = false, tone = [0, 0, 0];
  const api = {
    onend: null,
    get playing() { return on; },
    get time() { return !song ? 0 : on ? Math.max(0, Math.min(song.s, ctx.currentTime - zero)) : at; },
    load(s, t = 0) { const was = on; drop(); song = s; at = t; on = false; if (was) api.play(); },
    play() {
      if (!song || on) return;
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); k = kit(ctx); d = desk(ctx); api.tone(tone); }
      ctx.resume();
      on = true; start();
    },
    pause() { if (!on) return; at = api.time; on = false; drop(); },
    seek(t) { t = Math.max(0, Math.min(song.s - 1, t)); at = t; if (on) { drop(); start(); } },
    tone(v) { tone = v; if (ctx) v.forEach((g, i) => d.bands[i].gain.setTargetAtTime(g, ctx.currentTime, .03)); },
    bar: s => part(s).bar,
    /** The song from `from`, for `secs`, as samples (to check how it sounds). */
    async render(s, from, secs) {
      const o = new OfflineAudioContext(2, secs * 44100, 44100), q = kit(o), x = bus(o, q, desk(o).input);
      bars(o, q, x, s, from, from + secs, -from);
      return o.startRendering();
    }
  };
  function start() { b = bus(ctx, k, d.input); b.out.gain.setValueAtTime(0, ctx.currentTime); b.out.gain.linearRampToValueAtTime(1, ctx.currentTime + .03); zero = ctx.currentTime + .05 - at; ahead = at; feed(); }
  function drop() { if (!b) return; const o = b.out; o.gain.cancelScheduledValues(ctx.currentTime); o.gain.setTargetAtTime(0, ctx.currentTime, .02); setTimeout(() => o.disconnect(), 250); b = null; }
  function feed() {
    if (!on) return;
    const to = ctx.currentTime - zero + (document.hidden ? 2.6 : .7);
    if (to > ahead) { bars(ctx, k, b, song, ahead, to, zero); ahead = to; }
    if (ctx.currentTime - zero >= song.s) { at = song.s; on = false; drop(); if (api.onend) api.onend(); }
  }
  setInterval(feed, 150);
  document.addEventListener('visibilitychange', feed);
  return api;
})();
