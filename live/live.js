// LivePlayer in the browser: the app's screens and movements over an
// invented library (data.js) and music played by the browser (sound.js).
(function () {
  'use strict';
  const app = document.getElementById('app'), S = window.LpSound, { albums, songs, playlists, liked } = window.LP_DATA;
  const $ = (s, el = app) => el.querySelector(s), $$ = (s, el = app) => [...el.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TURN = 3600, PER_TURN = 20;      // ms a turn; seconds of the song in a turn by hand
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9&]+/g, ' ').trim();
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const many = n => `${n} ${n === 1 ? 'song' : 'songs'}`;
  const pic = k => `live/covers/${k}.webp`;
  const img = k => `<img src="${pic(k)}" alt="" decoding="async"/>`;
  const shuffled = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  songs.forEach((s, i) => { s.id = i; });
  albums.forEach((a, i) => { a.id = i; a.added = -i; });

  // ── Icons: the app's, drawn around a record; plain strokes for the rest ──
  const W = 'var(--i-ink,#f5f5f5)', R = 'var(--i-dot,#d0574f)', BG = '#121212';
  const line = (d, w = 1.8, c = W, x = '') => `<path d="${d}" fill="none" style="stroke:${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const dot = (x, y, r, c = W) => `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${c}"/>`;
  const groove = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".5"/>`;
  const heart = 'M12 20.5S4 15.7 4 9.9a4.5 4.5 0 0 1 8-2.7 4.5 4.5 0 0 1 8 2.7C20 15.7 12 20.5 12 20.5Z';
  const record = dot(12, 12, 10.5) + groove(12, 12, 8.6) + dot(12, 12, 6, R);
  const cross = 'M2.2 5.5H4.5C11 5.5 13 18.5 19 18.5H21.3M18.8 15.9 21.4 18.5 18.8 21.1M2.2 18.5H4.5C11 18.5 13 5.5 19 5.5H21.3M18.8 8.1 21.4 5.5 18.8 2.9';
  const loop = line('M19.5 12A7.5 7.5 0 1 1 15 5.1') + line('M14 2.8 15.4 5.2 12.9 6.5');
  const ICONS = {
    home: dot(11, 13, 8.5) + groove(11, 13, 6) + dot(11, 13, 3, R) + dot(11, 13, .8, BG) + line('M20.5 3.5V10.5L16.5 15'),
    library: [[6, 5.5], [9.5, 4], [13, 5], [16.5, 6.5]].map(([x, y]) => line(`M${x} 12V${y}`)).join('') + `<rect x="3" y="11" width="18" height="9.5" rx="1.5" style="fill:${W}"/>` + dot(12, 15.7, 2.2, R),
    playlists: dot(9, 12, 7) + groove(9, 12, 4.6) + dot(9, 12, 2.6, R) + dot(9, 12, .7, BG) + line('M15.5 6.5A7 7 0 0 1 15.5 17.5M18.5 4.5A10 10 0 0 1 18.5 19.5'),
    search: dot(10, 10, 7) + groove(10, 10, 4.8) + dot(10, 10, 2.5, R) + line('M15 15 20.5 20.5', 2.2),
    play: record + '<path d="M10.6 9.2v5.6l4.6-2.8z" fill="#f7f7f7"/>',
    pause: record + '<rect x="9.9" y="9.3" width="1.5" height="5.4" rx=".5" fill="#f7f7f7"/><rect x="12.6" y="9.3" width="1.5" height="5.4" rx=".5" fill="#f7f7f7"/>',
    like: line(heart) + dot(12, 12.4, 1.4),
    liked: `<path d="${heart}" style="fill:${W}"/>` + dot(12, 12.4, 2.6, R) + dot(12, 12.4, .7, BG),
    download: `<g mask="url(#lp-disc)">${dot(12, 10, 7.6) + dot(12, 10, 3.3, R)}</g><path d="M3 10H21V21.5H3z" style="fill:${W}" mask="url(#lp-arrow)"/>`,
    shuffle: line(cross, 1.9, W, 'mask="url(#lp-mid)"') + dot(12, 12, 5) + dot(12, 12, 2.2, R) + dot(12, 12, .6, BG),
    repeat: loop + dot(12, 12, 4.7) + dot(12, 12, 2.1, R) + dot(12, 12, .6, BG),
    one: loop + dot(12, 12, 4.9, 'var(--red-2)') + line('M10.7 10.9 12.3 9.6V14.4', 1.5, BG),
    queue: `<g style="fill:${W}"><ellipse cx="12" cy="16.5" rx="8" ry="2.8" opacity=".45"/><ellipse cx="12" cy="12" rx="8" ry="2.8" opacity=".7"/><ellipse cx="12" cy="7.5" rx="8" ry="2.8"/></g><ellipse cx="12" cy="7.5" rx="2.4" ry=".9" style="fill:${R}"/>`,
    knob: Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (.75 + 1.5 * i / 6), c = Math.cos(a), s = Math.sin(a); return line(`M${(12 + c * 9.2).toFixed(2)} ${(12 + s * 9.2).toFixed(2)}L${(12 + c * 11.2).toFixed(2)} ${(12 + s * 11.2).toFixed(2)}`, 1.6); }).join('') + `<circle cx="12" cy="12" r="6.4" fill="none" style="stroke:${W}" stroke-width="1.6"/>` + line('M12.9 10.7 14.8 7.9', 2),
    prev: `<path d="M6 6h2v12H6zM9.5 12 18 18V6z" style="fill:${W}"/>`, next: `<path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" style="fill:${W}"/>`,
    more: [5, 12, 19].map(y => dot(12, y, 1.9)).join(''), down: line('M5.5 9 12 15.5 18.5 9'), back: line('M20 12H4.5M11.5 5 4.5 12 11.5 19'),
    close: line('M6 6 18 18M18 6 6 18'), add: line('M12 5V19M5 12H19'), swap: line('M8 19V5M4.5 8.5 8 5 11.5 8.5M16 5V19M12.5 15.5 16 19 19.5 15.5', 1.7),
    clock: line('M12 7V12L15.5 14') + '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/>', grip: line('M5 9.5H19M5 14.5H19'),
    ok: '<circle cx="12" cy="12" r="10" fill="currentColor"/>' + line('M7.5 12.3 10.6 15.4 16.5 9', 2, BG), person: `<circle cx="12" cy="8" r="3.6" fill="none" style="stroke:${W}" stroke-width="1.8"/>` + line('M4.8 20C5.4 15.8 8.2 14.6 12 14.6S18.6 15.8 19.2 20'),
    after: line('M4 6H20M4 11H20M4 16H11M17 13.5V20.5M13.8 17H20.2'), trash: line('M5 7H19M9.5 7V4.5H14.5V7M7 7 7.8 19.5H16.2L17 7')
  };
  const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
  const ib = (name, act, label, size = 24, x = '') => `<button type="button" class="ib" data-do="${act}" aria-label="${label}" title="${label}" style="--i:${size}px" ${x}>${icon(name)}</button>`;
  const DEFS = '<svg class="defs" aria-hidden="true"><defs>'
    + '<mask id="lp-mid" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path d="M0 0H24V24H0z" fill="#fff"/><circle cx="12" cy="12" r="6.3"/></mask>'
    + '<mask id="lp-disc" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path d="M0 0H24V8.8H0z" fill="#fff"/></mask>'
    + '<mask id="lp-arrow" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path d="M0 0H24V24H0z" fill="#fff"/><path d="M12 12.6V18M9.4 15.6 12 18.2 14.6 15.6" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></mask></defs></svg>';
  const logo = (c = '#d0574f') => `<svg viewBox="16 13 92 88" aria-hidden="true"><g style="stroke:${c};fill:${c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="66" r="28" fill="none" style="fill:none"/><circle cx="50" cy="66" r="7" stroke="none" style="stroke:none"/><circle cx="91" cy="29" r="10" style="stroke:none"/><path d="M91 29V58L76 73" style="fill:none"/></g></svg>`;

  // ── The record ──
  const rings = (n, from, to, draw) => Array.from({ length: n }, (_, i) => draw((from + (to - from) * i / n).toFixed(1), i)).join('');
  const VINYL = '<svg class="vinyl" viewBox="0 0 400 400" aria-hidden="true">' + rings(60, 60, 192, (r, i) => `<circle cx="200" cy="200" r="${r}" fill="none" stroke="#fff" stroke-opacity="${i % 3 ? .03 : .06}" stroke-width=".8"/>`)
    + '<circle cx="200" cy="200" r="197" fill="none" stroke="#821d1d" stroke-opacity=".35" stroke-width="2.4"/></svg>';
  const MARKS = '<svg class="marks" viewBox="0 0 400 400" aria-hidden="true">' + rings(34, 32, 200, (r, i) => `<circle cx="200" cy="200" r="${r}" fill="none" stroke="#000" stroke-opacity="${i % 2 ? .07 : .14}" stroke-width="1"/>`)
    + '<circle cx="200" cy="200" r="26" fill="#111" fill-opacity=".85" stroke="#fff" stroke-opacity=".12"/><circle cx="200" cy="200" r="6" fill="#121212"/></svg>';
  const SMALL = '<svg class="marks" viewBox="0 0 400 400" aria-hidden="true">' + rings(6, 70, 196, r => `<circle cx="200" cy="200" r="${r}" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="4"/>`)
    + '<circle cx="200" cy="200" r="30" fill="#111" fill-opacity=".85"/><circle cx="200" cy="200" r="8" fill="#000"/></svg>';
  /** spin: 'all' turns with the music, an album or song key only when that is playing. */
  const disc = (k, spin = '') => `<span class="disc"><span class="spin" data-spin="${spin}">${VINYL}<span class="label">${img(k)}${MARKS}</span></span><span class="sheen"></span></span>`;
  const face = k => `<span class="disc" style="--label:1"><span class="spin"><span class="label">${img(k)}${SMALL}</span></span></span>`;
  const BARS = '<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';

  // ── What is in the library ──
  const inLib = a => a.songs.filter(i => songs[i].saved);
  const ORDER = { recent: ['Recent', 'Recently added', (a, b) => b.added - a.added], title: ['Title', 'Title', (a, b) => plain(a.name).localeCompare(plain(b.name))], artist: ['Artist', 'Artist', (a, b) => plain(a.artist).localeCompare(plain(b.artist)) || a.year - b.year], year: ['Year', 'Release year', (a, b) => b.year - a.year] };
  const shelf = () => albums.filter(a => inLib(a).length).sort(ORDER[st.sort][2]);
  const singles = () => songs.filter(s => s.al < 0);
  const minutes = ids => Math.round(ids.reduce((n, i) => n + songs[i].s, 0) / 60);
  const tintOf = s => (albums[s.al] || albums.find(a => a.cover === s.c)).tint;
  const artists = [...new Set(songs.map(s => s.a))];
  const faceOf = name => songs.find(s => s.a === name).c;

  const st = { tab: 'library', part: 'albums', sort: 'recent', at: 0, q: '', only: 'all', recent: [6, 2, 9, 4, 0], asked: ['night ferry', 'Le Ombre Lunghe', 'weather', 'KASSIA 9'], got: [] };
  const lists = [];                                   // the songs behind each list on screen
  const list = ids => lists.push(ids) - 1;
  const loading = new Map();                          // song → 0..1

  // ── The window ──
  const TABS = { home: ['Home', 'home'], library: ['Library', 'library'], playlists: ['Playlists', 'playlists'] };
  app.innerHTML = DEFS + `<nav class="nav" aria-label="LivePlayer">${Object.entries(TABS).map(([k, [t, i]]) => `<button type="button" data-do="tab" data-tab="${k}">${icon(i)}<span>${t}</span></button>`).join('')}</nav>
    <div class="views"></div>
    <div class="bar"><span class="line" aria-hidden="true"><i></i></span>
      <div class="left"><button type="button" class="song" data-do="open-player"></button><span class="only-wide" data-like></span></div>
      <div class="mid"><div class="keys"><span class="only-wide" data-mode="shuffle"></span><span class="only-wide">${ib('prev', 'prev', 'Previous', 26)}</span>${ib('play', 'toggle', 'Play', 40)}${ib('next', 'next', 'Next', 26)}<span class="only-wide" data-mode="repeat"></span></div>
        <div class="seek-in only-wide"><span data-now>0:00</span><input class="seek" type="range" min="0" max="1000" value="0" aria-label="Position"/><span data-len></span></div></div>
      <div class="right">${ib('knob', 'sound', 'Sound', 22)}${ib('queue', 'open-queue', 'Queue', 22)}</div></div>`;
  const views = $('.views'), bar = $('.bar');
  const stacks = {}, pages = {};
  for (const t of Object.keys(TABS)) { stacks[t] = document.createElement('div'); stacks[t].hidden = t !== st.tab; views.append(stacks[t]); pages[t] = []; }
  let wide = false;

  // A page is drawn by its kind; it is drawn again when what it shows changed.
  function draw(p) {
    const y = $('.scroll,.list', p.el)?.scrollTop;
    p.el.className = 'page'; p.el.removeAttribute('style');
    p.stop?.(); p.stop = null;
    PAGES[p.kind](p);
    if (y) { const s = $('.scroll,.list', p.el); if (s) s.scrollTop = y; }
    mark();
  }
  function open(kind, arg, tab = st.tab) {
    const p = { kind, arg, el: document.createElement('section') }, pile = pages[tab];
    pile.at(-1)?.el.setAttribute('hidden', '');
    pile.push(p); stacks[tab].append(p.el); draw(p); p.el.classList.add('in');
    return p;
  }
  function back() {
    const pile = pages[st.tab]; if (pile.length < 2) return;
    const p = pile.pop(); p.stop?.(); p.el.remove();
    const q = pile.at(-1); q.el.hidden = false;
    if (q.stale) { q.stale = false; draw(q); }
    q.shown?.();
    q.el.classList.add('in');
    return [p, q];
  }
  const root = () => { while (pages[st.tab].length > 1) back(); };
  function tab(t) {
    if (t === st.tab) return root();
    st.tab = t;
    for (const k in stacks) stacks[k].hidden = k !== t;
    $$('.nav button').forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    const p = pages[t].at(-1); if (p.stale) { p.stale = false; draw(p); } p.shown?.();
  }
  /** The library changed: what is in view now, the rest when it is seen. */
  function changed(...kinds) {
    for (const t in pages) pages[t].forEach((p, i) => { if (kinds.length && !kinds.includes(p.kind)) return; if (t === st.tab && i === pages[t].length - 1) draw(p); else p.stale = true; });
  }

  // ── Pieces ──
  const tile = (s, n, i, o = {}) => {
    const act = s.saved ? 'play' : 'get', dl = loading.has(s.id);
    return `<li class="tile" data-song="${s.id}"><button type="button" data-do="${act}" data-list="${n}" data-i="${i}" data-id="${s.id}">${o.code ? `<span class="code"><i>${o.code}</i>${BARS}</span>` : face(s.c)}<span class="tx"><b class="clip">${esc(s.t)}</b><span class="clip">${o.code ? '' : esc(s.a) + ' · '}${clock(s.s)}</span></span>${o.code ? '' : BARS}</button>`
      + (s.saved ? ib('more', 'song-menu', 'More', 22, `data-id="${s.id}" ${o.pl !== undefined ? `data-pl="${o.pl}" data-i="${i}"` : ''}`) : dl ? '<span class="ib"><span class="ring"></span></span>' : ib('download', 'get', `Download ${esc(s.t)}`, 24, `data-id="${s.id}"`)) + '</li>';
  };
  const tiles = (ids, o) => { const n = list(ids); return `<ul>${ids.map((id, i) => tile(songs[id], n, i, o)).join('')}</ul>`; };
  const head = (title, right = '', hasBack = true) => `<header class="top">${hasBack ? ib('back', 'back', 'Back') : ''}<h2>${hasBack ? '' : logo()}<span class="clip">${esc(title)}</span></h2>${right}</header>`;
  const lead = (ids, n) => `<div class="lead"><span>${many(ids.length)}</span><span class="push"></span>${ib('shuffle', 'shuffle-list', 'Shuffle', 24, `data-list="${n}"`)}${ib('play', 'play-list', 'Play', 48, `data-list="${n}"`)}</div>`;

  // ── Pages ──
  const PAGES = {
    library(p) {
      const al = shelf(), si = singles(), alb = st.part === 'albums', ids = alb ? al.flatMap(inLib) : si.map(s => s.id), n = list(ids);
      const sum = `<span class="sum">${alb ? `${al.length} albums · ${many(ids.length)}` : many(ids.length)}</span>`;
      const tools = `${alb ? `<button type="button" class="sort" data-do="sort" aria-label="Sort by">${icon('swap')}<span>${ORDER[st.sort][0]}</span></button>` : ''}${ib('shuffle', 'shuffle-list', 'Shuffle', 24, `data-list="${n}"`)}${ib('play', 'play-list', 'Play all', wide ? 30 : 40, `data-list="${n}"`)}`;
      p.el.innerHTML = `<header class="top"><div class="tabs" role="tablist">${[['albums', 'Albums'], ['singles', 'Singles']].map(([k, t]) => `<button type="button" role="tab" data-do="part" data-part="${k}" aria-selected="${st.part === k}">${t}</button>`).join('')}</div>${wide ? sum : ''}<span class="push"></span>${wide ? tools : ''}${ib('download', 'downloads', 'Downloads')}</header>`
        + (wide ? '' : `<div class="tools">${sum}<span class="push"></span>${tools}</div>`)
        + (alb ? `<div class="flip ${wide ? '' : 'crate'}" tabindex="0" role="listbox" aria-label="Albums"></div>` : `<div class="scroll"><div class="room read">${tiles(ids)}</div></div>`);
      if (alb) (wide ? titles : crate)(p, al);
    },
    home(p) {
      p.el.innerHTML = head('Home', ib('download', 'downloads', 'Downloads'), false) + `<div class="scroll"><div class="room"><label class="field">${icon('search')}<input type="search" placeholder="Songs, artists, albums…" aria-label="Search" value="${esc(st.q)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"/>${ib('close', 'clear-q', 'Clear', 20)}</label>
        <div class="chips">${[['all', 'All'], ['songs', 'Songs'], ['artists', 'Artists'], ['albums', 'Albums']].map(([k, t]) => `<button type="button" data-do="only" data-only="${k}" aria-pressed="${st.only === k}">${t}</button>`).join('')}</div><div class="found" aria-live="polite"></div></div></div>`;
      found(p);
    },
    playlists(p) {
      const n = liked.length;
      const one = (act, cover, name, count, i = '') => `<div class="pl"><button type="button" data-do="${act}" data-i="${i}"><span class="sq">${cover}</span><span class="tx"><b class="clip">${esc(name)}</b><span class="by">${many(count)}</span></span></button>${i === '' ? '' : ib('more', 'pl-menu', 'More', 20, `data-i="${i}"`)}</div>`;
      p.el.innerHTML = head('Playlists', ib('add', 'new-pl', 'New playlist'), false) + `<div class="scroll"><div class="room"><div class="grid">${one('liked', icon('liked'), 'Songs you like', n)}${playlists.map((l, i) => one('playlist', l.cover ? img(l.cover) : logo(), l.name, l.songs.length, i)).join('')}</div></div></div>`;
    },
    liked(p) {
      const n = list([...liked]);
      p.el.innerHTML = head('Songs you like') + `<div class="scroll"><div class="room read">${liked.length ? lead(liked, n) + tiles([...liked]) : '<p class="none">No songs yet</p>'}</div></div>`;
    },
    playlist(p) {
      const l = p.arg, n = list(l.songs), i = playlists.indexOf(l);
      if (l.cover) tint(p, albums.find(a => a.cover === l.cover).tint);
      p.el.innerHTML = head(l.name, ib('more', 'pl-menu', 'More', 24, `data-i="${i}"`)) + `<div class="two"><aside><span class="cover">${l.cover ? img(l.cover) : logo()}</span>${l.songs.length ? lead(l.songs, n) : ''}</aside><div class="list">${l.songs.length ? tiles(l.songs, { pl: i }) : '<p class="none">No songs yet</p>'}</div></div>`;
    },
    album(p) {
      const a = p.arg, own = inLib(a), all = a.songs, n = list(own), half = Math.ceil(all.length / 2);
      tint(p, a.tint);
      const side = (ids, from, s) => ids.length ? `<h4 class="side">SIDE ${s}</h4><ul>${ids.map((id, i) => tile(songs[id], n, own.indexOf(id), { code: s + (i + 1) })).join('')}</ul>` : '';
      p.el.innerHTML = head('', ib('download', 'downloads', 'Downloads')) + `<div class="two"><aside><button type="button" class="set-a in" data-do="zoom" data-al="${a.id}" aria-label="Look at the sleeve of ${esc(a.name)}">${disc(a.cover, 'al' + a.id)}<span class="sleeve">${img(a.cover)}</span></button>
        <div class="about"><h3>${esc(a.name)}</h3><button type="button" class="by" data-do="artist" data-name="${esc(a.artist)}">${esc(a.artist)}</button><p>${a.year} · ${many(all.length)} · ${minutes(all)} min</p></div>
        <div class="acts">${own.length ? `<button type="button" class="btn fill" data-do="play-list" data-list="${n}">${icon('play')}Play</button><button type="button" class="btn" data-do="shuffle-list" data-list="${n}">${icon('shuffle')}Shuffle</button><button type="button" class="btn sqr" data-do="album-menu" data-al="${a.id}" aria-label="More">${icon('more')}</button>` : `<button type="button" class="btn fill" data-do="get-album" data-al="${a.id}">${icon('download')}Download</button>`}</div></aside>
        <div class="list">${side(all.slice(0, half), 0, 'A')}${side(all.slice(half), half, 'B')}</div></div>`;
      $$('.list ul', p.el).forEach(u => { u.style.paddingBottom = 0; });
    },
    artist(p) {
      const name = p.arg, mine = songs.filter(s => s.a === name && s.saved).map(s => s.id), n = list(mine), al = albums.filter(a => a.artist === name);
      p.el.innerHTML = head('') + `<div class="scroll"><div class="room"><div class="who-h"><span class="face">${img(faceOf(name))}</span><h3>${esc(name)}</h3>${mine.length ? `<p class="grey">${many(mine.length)} in your library</p><div class="acts"><button type="button" class="btn fill" data-do="play-list" data-list="${n}">${icon('play')}Play</button><button type="button" class="btn" data-do="shuffle-list" data-list="${n}">${icon('shuffle')}Shuffle</button></div>` : ''}</div>
        ${al.length ? `<h4 class="sec-h">Albums</h4><div class="row">${al.map(card).join('')}</div>` : ''}${mine.length ? `<h4 class="sec-h">Songs</h4>${tiles(mine)}` : ''}</div></div>`;
    }
  };
  const card = a => `<button type="button" data-do="album" data-al="${a.id}"><span class="sq">${img(a.cover)}</span><b class="clip">${esc(a.name)}</b><span class="by clip">${inLib(a).length ? `${a.year} · in your library` : `${esc(a.artist)} · ${a.year}`}</span></button>`;
  const tint = (p, c) => { p.el.classList.add('tint'); p.el.style.setProperty('--tint', c); };

  // ── Home: what was played, then what is found ──
  function found(p = pages.home[0]) {
    const el = $('.found', p.el), q = plain(st.q);
    $('[data-do="clear-q"]', p.el).hidden = !st.q;
    if (!q) {
      el.innerHTML = `<h4 class="sec-h">Recently played</h4><div class="recent">${st.recent.slice(0, 3).map(i => { const a = albums[i]; return `<button type="button" class="card" data-do="album" data-al="${i}" data-album="${i}"><span class="set">${disc(a.cover, 'al' + i)}${img(a.cover)}</span><b class="clip">${esc(a.name)}</b><span class="by clip">${esc(a.artist)}</span></button>`; }).join('')}</div>`
        + (st.asked.length ? `<h4 class="sec-h">Recent searches<button type="button" data-do="forget">Clear</button></h4>${st.asked.map((t, i) => `<div class="hist"><button type="button" data-do="ask" data-i="${i}">${icon('clock')}<span class="clip">${esc(t)}</span></button>${ib('close', 'unask', 'Remove', 18, `data-i="${i}"`)}</div>`).join('')}` : '');
      return mark();
    }
    const words = q.split(' '), has = (...f) => { const t = ' ' + plain(f.join(' ')); return words.every(w => t.includes(' ' + w)); };
    const who = artists.filter(a => has(a)), al = albums.filter(a => has(a.name, a.artist)), hit = songs.filter(s => has(s.t, s.a) || (s.al >= 0 && has(albums[s.al].name)));
    const first = s => plain(s.t).startsWith(q) ? 0 : has(s.t) ? 1 : 2; hit.sort((a, b) => first(a) - first(b));
    const mine = hit.filter(s => s.saved).map(s => s.id), other = hit.filter(s => !s.saved).map(s => s.id), show = k => st.only === 'all' || st.only === k, few = st.only === 'all' && !st.more;
    let h = '';
    if (who.length && show('artists')) h += `<h4 class="sec-h">Artists</h4><div class="row">${who.map(a => `<button type="button" class="who" data-do="artist" data-name="${esc(a)}"><span class="sq">${img(faceOf(a))}</span><b class="clip">${esc(a)}</b></button>`).join('')}</div>`;
    if (al.length && show('albums')) h += `<h4 class="sec-h">Albums</h4><div class="row">${al.map(card).join('')}</div>`;
    if (mine.length && show('songs')) h += `<h4 class="sec-h">In your library${few && mine.length > 3 ? `<button type="button" data-do="more-hits">All (${mine.length})</button>` : ''}</h4>${tiles(few ? mine.slice(0, 3) : mine)}`;
    if (other.length && show('songs')) h += `<h4 class="sec-h">Not in your library</h4>${tiles(other)}`;
    el.innerHTML = h || `<p class="none">Nothing for “${esc(st.q)}”</p>`;
    mark();
  }
  const asked = () => { const t = st.q.trim(); if (t.length > 1 && $('.found .tile,.found .row')) st.asked = [t, ...st.asked.filter(x => plain(x) !== plain(t))].slice(0, 6); };

  // ── Going through the albums: a critically damped spring, as in the app ──
  function flip(el, count, per, sign, paint) {
    const last = count - 1; let pos = clamp(st.at, 0, last), target = pos, speed = 0, rate = 11, raf = 0, then = 0, want = pos, lastWheel = 0, rest, grab = null, moved = false;
    const put = v => { pos = clamp(v, 0, last); st.at = Math.round(pos); paint(pos); };
    const step = now => {
      const dt = Math.min(.05, (now - then) / 1000) || 1 / 60; then = now;
      const away = pos - target, push = speed + rate * away, fade = Math.exp(-rate * dt), next = (away + push * dt) * fade;
      speed = (speed - rate * push * dt) * fade;
      if (Math.abs(next) < .0015 && Math.abs(speed) < .02) { raf = 0; speed = 0; return put(target); }
      put(target + next); raf = requestAnimationFrame(step);
    };
    const go = (t, r = 11, v) => { target = clamp(t, 0, last); rate = r; if (v !== undefined) speed = v; if (still) { return put(target); } if (!raf) { then = performance.now(); raf = requestAnimationFrame(step); } };
    const halt = () => { cancelAnimationFrame(raf); raf = 0; speed = 0; };
    el.addEventListener('wheel', e => {
      const now = performance.now(), d = e.deltaMode ? e.deltaY * 33 : e.deltaY, going = now - lastWheel < 350, from = going || raf ? want : pos;
      if (!d || e.ctrlKey) return;
      e.preventDefault(); lastWheel = now;
      const notch = Math.abs(d) >= 20;
      want = clamp(notch ? Math.round(from) + Math.sign(d) : from + d / 100, 0, last); go(want);
      clearTimeout(rest); if (!notch) rest = setTimeout(() => go(want = Math.round(want)), 140);
    }, { passive: false });
    el.addEventListener('pointerdown', e => { if (e.button) return; halt(); moved = false; grab = { id: e.pointerId, y: e.clientY, from: pos, y0: e.clientY, t: performance.now(), v: 0 }; });
    el.addEventListener('pointermove', e => {
      if (!grab || e.pointerId !== grab.id) return;
      if (!moved) { if (Math.abs(e.clientY - grab.y0) < 6) return; moved = true; grab.y = e.clientY; try { el.setPointerCapture(e.pointerId); } catch (_) { /* already up */ } }
      const now = performance.now(), dy = (e.clientY - grab.y) * sign / per; grab.v = grab.v * .6 + dy / Math.max(.004, (now - grab.t) / 1000) * .4; grab.y = e.clientY; grab.t = now;
      put(pos + dy);
    });
    const drop = e => {
      if (!grab || e.pointerId !== grab.id) return;
      const v = performance.now() - grab.t > 90 ? 0 : clamp(grab.v, -40, 40); grab = null;
      if (moved) go(want = Math.round(clamp(pos + v / 4, 0, last)), Math.abs(v) > 2 ? 4 : 11, v); else if (pos % 1) go(want = Math.round(pos));
    };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
    el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    el.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d && !e.ctrlKey) { e.preventDefault(); go(want = clamp(Math.round(raf ? want : pos) + d, 0, last)); }
      else if (e.key === 'Enter' && e.target === el) $('[data-front]', el)?.click();
    });
    paint(pos);
    return { go: i => go(want = i, 9), stop: halt, get pos() { return pos; } };
  }
  // The wheel belongs to whatever is under the pointer: inside the window it is the app's, and the page stays still.
  // A scroll that began on the page goes on until it pauses, or until the pointer moves in here.
  let passing = -1e9, spot = '';
  addEventListener('scroll', () => { passing = performance.now(); }, { passive: true });
  app.addEventListener('pointermove', e => { const s = e.clientX + ' ' + e.clientY; if (s !== spot) { if (spot) passing = -1e9; spot = s; } });
  app.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    if (performance.now() - passing < 200) { e.stopPropagation(); return; }
    const down = Math.abs(e.deltaY) >= Math.abs(e.deltaX), d = down ? e.deltaY : e.deltaX;
    for (let el = e.target; el && el !== app; el = el.parentElement) {
      const room = down ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth, at = down ? el.scrollTop : el.scrollLeft;
      if (room > 1 && /auto|scroll/.test(getComputedStyle(el)[down ? 'overflowY' : 'overflowX']) && (d < 0 ? at > 0 : at < room - 1)) return;
    }
    e.preventDefault();
  }, { capture: true, passive: false });

  /** On a wide window: the cover on the left, the names on the right. */
  function titles(p, al) {
    const el = $('.flip', p.el), w = el.clientWidth, h = el.clientHeight, n = al.length;
    if (!w || !n) { p.shown = () => { p.shown = null; draw(p); }; if (!n) el.innerHTML = '<p class="none">Your library is empty</p>'; return; }
    const margin = Math.floor(Math.max((w - 1500) / 2, clamp(w * .1, 32, 220))), cover = Math.floor(clamp(Math.min(h - 108, w * .36), 80, 560)), gap = Math.floor(clamp(w * .07, 64, 140));
    const size = clamp(Math.min(w * .028, h / 16), 24, 50), row = Math.round(size * 1.5), scroll = Math.max(0, 48 + row * n - h) / Math.max(1, n - 1);
    el.innerHTML = `<div class="front" style="left:${margin}px;top:${Math.floor((h - cover - 84) / 2)}px;width:${cover}px"><button type="button" class="covers" data-front data-do="album" style="height:${cover}px">${al.map(() => '<img alt=""/>').join('')}</button><div class="details"></div></div>
      <div class="names" style="left:${margin + cover + gap}px;right:${margin}px"><div>${al.map((a, i) => `<button type="button" class="clip" tabindex="-1" data-n="${i}" style="height:${row}px;line-height:${row}px;font-size:${size.toFixed(1)}px">${esc(a.name)}</button>`).join('')}</div></div>`;
    const pics = $$('.covers img', el), names = $$('.names button', el), box = $('.names>div', el), details = $('.details', el); let front = -1;
    const f = flip(el, n, scroll || row, -1, pos => {
      const i = Math.floor(pos), part = pos - i, near = Math.round(pos);
      pics.forEach((m, k) => { if (Math.abs(k - pos) < 3.5 && !m.src) m.src = pic(al[k].cover); m.style.opacity = k === i ? 1 : k === i + 1 ? part : 0; });
      names.forEach((b, k) => b.style.setProperty('--a', (.3 + .7 * Math.max(0, 1 - Math.abs(k - pos))).toFixed(3)));
      box.style.transform = `translateY(${(24 - pos * scroll).toFixed(2)}px)`;
      details.style.opacity = clamp(1 - Math.abs(pos - near) * 2, 0, 1);
      if (near !== front) { front = near; const a = al[near], ids = inLib(a), c = $('.covers', el); c.dataset.al = a.id; c.setAttribute('aria-label', `Open ${a.name}`); details.innerHTML = `${ib('play', 'play-album', 'Play', 48, `data-al="${a.id}"`)}<span class="clip">${esc(a.artist)} · ${a.year} · ${many(ids.length)} · ${minutes(ids)} min</span>`; mark(); }
    });
    names.forEach((b, i) => b.addEventListener('click', () => Math.round(f.pos) === i ? ACTS.album({ dataset: { al: al[i].id } }) : f.go(i)));
    p.stop = f.stop; p.cover = () => $('.covers', el); p.shown = () => { const k = al.findIndex(a => a.id === p.was); if (k >= 0) mark(); };
  }

  /** On a phone: the crate, the front record with the next ones behind it. */
  function crate(p, al) {
    const el = $('.flip', p.el), w = el.clientWidth, h = el.clientHeight, n = al.length, BEHIND = 4;
    if (!w || !n) { p.shown = () => { p.shown = null; draw(p); }; return; }
    const room = h - 108, cover = Math.floor(clamp(Math.min(w - 32, 520, room / 1.14), 80, 520)), peek = clamp((room - cover) / BEHIND, cover * .035, cover * .09), above = Math.floor(Math.max(0, room - cover - peek * BEHIND) / 2);
    el.innerHTML = `<button type="button" class="stack" data-front data-do="album" style="margin-top:${above}px;height:${cover + peek * BEHIND}px">${al.map((a, i) => `<span class="lp-rec" style="width:${cover}px;height:${cover}px;margin-left:${-cover / 2}px;z-index:${99 - i}"><img alt=""/></span>`).join('')}</button><div class="under"><b class="clip"></b><span class="clip"></span></div>`;
    const recs = $$('.lp-rec', el), b = $('.under b', el), sp = $('.under span', el); let front = -1;
    const f = flip(el, n, cover * .6, 1, pos => {
      recs.forEach((r, i) => {
        const d = i - pos, on = d > -1 && d <= BEHIND; r.style.visibility = on ? '' : 'hidden'; if (!on) return;
        const m = r.firstElementChild; if (!m.src) m.src = pic(al[i].cover);
        const sc = d >= 0 ? 1 - d * .05 : 1 - d * .04, y = d >= 0 ? peek * (BEHIND - d) - cover * (1 - sc) / 2 : peek * BEHIND - d * cover * .9;
        r.style.transform = `translateY(${y.toFixed(2)}px) scale(${sc.toFixed(4)})`; r.style.opacity = d >= 0 ? 1 : 1 + d; r.style.setProperty('--s', d > 0 ? Math.min(.75, d * .18) : 0);
      });
      const i = Math.round(pos); if (i === front) return; front = i; const a = al[i]; b.textContent = a.name; sp.textContent = `${a.artist} · ${a.year}`; const s = $('.stack', el); s.dataset.al = a.id; s.setAttribute('aria-label', `Open ${a.name}`);
    });
    p.stop = f.stop; p.cover = () => recs[Math.round(f.pos)]; p.shown = null;
  }

  /** A cover flies from where it was to where it is. */
  function fly(el, was, ms = 420) {
    if (still || !el || !was || !was.width) return;
    const now = el.getBoundingClientRect(); if (!now.width) return;
    el.animate([{ transformOrigin: '0 0', transform: `translate(${was.left - now.left}px,${was.top - now.top}px) scale(${was.width / now.width})`, zIndex: 3 }, { transformOrigin: '0 0', transform: 'none', zIndex: 3 }], { duration: ms, easing: 'cubic-bezier(.4,0,.2,1)' });
  }

  // ── Playing: the queue, and where it is in it ──
  let queue = [], base = [], qi = 0, shuffle = false, repeat = 0, key = 0;
  const entry = id => ({ id, k: ++key }), cur = () => songs[queue[qi].id];
  function playList(ids, i = 0, mix = shuffle) {
    if (!ids.length) return;
    base = ids.map(entry); shuffle = mix;
    queue = mix ? [base[i], ...shuffled(base.filter((_, k) => k !== i))] : [...base]; qi = mix ? 0 : i;
    start();
  }
  function start(on = true, at = 0) {
    const s = cur(); S.load(s, at); if (on) S.play();
    if (on && s.al >= 0) { st.recent = [s.al, ...st.recent.filter(x => x !== s.al)]; const h = pages.home[0]; if (h && !st.q) { if (st.tab === 'home') { if (pages.home.length === 1) found(h); else h.stale = true; } else h.stale = true; } }
    song(); sync();
  }
  function move(d, auto = false) {
    if (auto && repeat === 2) return start();
    if (d < 0 && (S.time > 3 || (qi === 0 && !repeat))) return seekTo(0);
    let n = qi + d;
    if (n >= queue.length || n < 0) { if (!repeat && auto) { qi = 0; return start(false); } n = (n + queue.length) % queue.length; }
    qi = n; start(auto || S.playing);
  }
  S.onend = () => move(1, true);
  const toggle = () => { S.playing ? S.pause() : S.play(); sync(); };
  function setShuffle(v) {
    const c = queue[qi]; shuffle = v;
    if (v) { queue = [c, ...shuffled(queue.filter(e => e !== c))]; qi = 0; } else { const left = new Set(queue); queue = base.filter(e => left.has(e)); qi = Math.max(0, queue.indexOf(c)); }
    modes(); drawQueue();
  }
  function enqueue(ids, next) { const e = ids.map(entry); base.splice(next ? base.indexOf(queue[qi]) + 1 : base.length, 0, ...e); queue.splice(next ? qi + 1 : queue.length, 0, ...e); toast(next ? 'Plays next' : 'Added to the queue'); drawQueue(); }

  // what follows the song: the bar, the player, the marks in the lists
  function song() {
    const s = cur();
    $('.song', bar).innerHTML = `${face(s.c).replace('class="spin"', 'class="spin" data-spin="all"')}<span class="tx"><b class="clip">${esc(s.t)}</b><span class="clip">${esc(s.a)}</span></span>`;
    $('.song', bar).setAttribute('aria-label', `${s.t}, ${s.a}. Open the player`);
    likes(); if (player) drawPlayer(); drawQueue(); mark(); progress();
  }
  function sync() {
    const on = S.playing; app.classList.toggle('playing', on);
    $$('[data-do="toggle"]').forEach(b => { b.innerHTML = icon(on ? 'pause' : 'play'); b.setAttribute('aria-label', on ? 'Pause' : 'Play'); b.title = on ? 'Pause' : 'Play'; });
    mark();
  }
  function mark() {
    if (!queue.length) return;
    const s = cur(), on = S.playing;
    $$('[data-song]').forEach(t => t.classList.toggle('now', +t.dataset.song === s.id && (!t.dataset.k || +t.dataset.k === queue[qi].k)));
    $$('[data-album]').forEach(t => t.classList.toggle('now', on && +t.dataset.album === s.al));
    $$('[data-do="play-album"]').forEach(b => { const me = on && +b.dataset.al === s.al; b.innerHTML = icon(me ? 'pause' : 'play'); b.setAttribute('aria-label', me ? 'Pause' : 'Play'); });
    loading.forEach((v, id) => $$(`[data-song="${id}"] .ring`).forEach(r => r.style.setProperty('--p', v)));
  }
  const isLiked = id => liked.includes(id);
  const likes = () => $$('[data-like]').forEach(el => { const on = isLiked(cur().id); el.innerHTML = ib(on ? 'liked' : 'like', 'like', on ? 'Remove like' : 'Like', +el.dataset.like || 24, `aria-pressed="${on}"`); });
  function like(id) { const i = liked.indexOf(id); if (i < 0) liked.unshift(id); else liked.splice(i, 1); likes(); changed('liked', 'playlists'); if (still) return; if (i < 0) $$('[data-like] svg').forEach(s => s.animate([{ scale: .4 }, { scale: 1 }], { duration: 200, easing: 'ease-out' })); }
  const modes = () => $$('[data-mode]').forEach(el => { const sh = el.dataset.mode === 'shuffle', on = sh ? shuffle : repeat > 0; el.innerHTML = ib(sh ? 'shuffle' : repeat === 2 ? 'one' : 'repeat', sh ? 'shuffle' : 'repeat', sh ? 'Shuffle' : ['Repeat', 'Repeat all', 'Repeat one'][repeat], el.dataset.size || 20, `aria-pressed="${on}"`); el.firstChild.classList.add('mode'); });

  // ── Time ──
  let angle = 0, held = false, sliding = false, before = performance.now(), lyricAt = -2;
  function frame(now) {
    if (S.playing) { if (!held) angle += Math.min(100, now - before) / TURN; spin(); progress(); }
    before = now; requestAnimationFrame(frame);
  }
  const spin = () => { const al = 'al' + cur().al; $$('.spin[data-spin]').forEach(e => { if (e.dataset.spin === 'all' || e.dataset.spin === al) e.style.transform = `rotate(${angle.toFixed(4)}turn)`; }); };
  function progress() {
    const s = cur(), t = S.time, p = t / s.s;
    $('.line i', bar).style.transform = `scaleX(${p})`;
    $$('[data-len]').forEach(e => { e.textContent = clock(s.s); });
    if (!sliding) { $$('.seek').forEach(i => { i.value = p * 1000; i.style.setProperty('--p', p * 100 + '%'); i.setAttribute('aria-valuetext', `${clock(t)} of ${clock(s.s)}`); }); $$('[data-now]').forEach(e => { e.textContent = clock(t); }); }
    if (player) { const pl = $('.platter', player); pl.setAttribute('aria-valuenow', Math.round(t)); pl.setAttribute('aria-valuetext', `${clock(t)} of ${clock(s.s)}`); sing(t); }
  }
  const seekTo = t => { S.seek(t); progress(); };
  app.addEventListener('input', e => {
    if (e.target.matches('.seek')) { sliding = true; e.target.style.setProperty('--p', e.target.value / 10 + '%'); $$('[data-now]').forEach(x => { x.textContent = clock(e.target.value / 1000 * cur().s); }); }
    else if (e.target.closest('.field')) { st.q = e.target.value; st.more = false; found(); }
  });
  app.addEventListener('change', e => { if (e.target.matches('.seek')) { sliding = false; seekTo(e.target.value / 1000 * cur().s); } else if (e.target.closest('.field')) asked(); });

  // ── Lyrics: each line starts on a bar of the song ──
  const lines = s => {
    if (!s.ly) return null; if (s.lines) return s.lines;
    const bar = S.bar(s), total = Math.floor(s.s / bar), n = s.ly.flat().length, gap = clamp(Math.floor((total - 8 - n * 2 - 6) / (s.ly.length - 1)), 2, 12), out = [[0, '♪']];
    let b = 8; s.ly.forEach((v, i) => { v.forEach(t => { out.push([b * bar, t]); b += 2; }); if (i < s.ly.length - 1) { if (gap > 3) out.push([b * bar, '♪']); b += gap; } });
    out.push([b * bar, '♪']); return (s.lines = out);
  };
  function sing(t) {
    const l = lines(cur()); if (!l) return;
    let i = l.findIndex(x => x[0] > t + .05); i = (i < 0 ? l.length : i) - 1; if (i === lyricAt) return;
    const first = lyricAt === -2; lyricAt = i; const box = $('.lyr', player); if (!box) return;
    $$('button', box).forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    const b = box.children[i]; if (b && box.clientHeight) box.scrollTo({ top: b.offsetTop - box.clientHeight * .4, behavior: first || still ? 'auto' : 'smooth' });
  }

  // ── The player ──
  let player = null, queueEl = null;
  const shut = v => { [views, $('.nav'), bar].forEach(e => { e.inert = v; }); };
  function openPlayer() {
    if (player) return;
    player = document.createElement('section'); player.className = 'player tint up'; player.setAttribute('aria-label', 'Now playing'); app.append(player);
    player.innerHTML = `<header class="top">${ib('down', 'close-player', 'Close the player', 30)}<h2>NOW PLAYING</h2>${ib('more', 'now-menu', 'More', 24)}</header><div class="now-in"><div class="half">
      <div class="platter" role="slider" tabindex="0" aria-label="Turn the record to move through the song" aria-valuemin="0"><span class="disc"></span><span class="when"></span></div>
      <div class="panel"><div class="ti"><div><h3 class="clip"></h3><button type="button" class="by clip" data-do="now-album"></button></div><span data-like="30"></span></div>
        <input class="seek" type="range" min="0" max="1000" value="0" aria-label="Position"/><div class="times"><span data-now></span><span data-len></span></div>
        <div class="keys big"><span data-mode="shuffle" data-size="24"></span>${ib('prev', 'prev', 'Previous', 40)}<button type="button" class="ib play" data-do="toggle"></button>${ib('next', 'next', 'Next', 40)}<span data-mode="repeat" data-size="24"></span></div>
        <div class="feet">${ib('knob', 'sound', 'Sound')}${ib('queue', 'open-queue', 'Queue')}</div></div></div><div class="lyr" aria-label="Lyrics"></div></div>`;
    shut(true); fit(); drawPlayer(); modes(); likes(); sync(); spin(); turntable($('.platter', player));
    $('[data-do="close-player"]', player).focus({ preventScroll: true });
  }
  function drawPlayer() {
    const s = cur(), l = lines(s), d = $('.platter .disc', player);
    player.style.setProperty('--tint', tintOf(s)); lyricAt = -2;
    d.outerHTML = disc(s.c, 'all'); $('h3', player).textContent = s.t; $('.by', player).textContent = s.al >= 0 ? `${s.a} · ${albums[s.al].name}` : s.a;
    $('.platter', player).setAttribute('aria-valuemax', Math.round(s.s));
    $('.now-in', player).classList.toggle('has-ly', !!l);
    $('.lyr', player).innerHTML = l ? `${l.map(([t, x]) => `<button type="button" data-do="line" data-t="${t}">${esc(x)}</button>`).join('')}` : '';
    if (l) { const b = $('.lyr', player); b.firstElementChild.style.paddingTop = '120px'; b.lastElementChild.style.paddingBottom = '50%'; }
    progress(); spin();
  }
  function lower(el, then) { el.classList.remove('up'); void el.offsetWidth; el.classList.add('down'); setTimeout(() => { el.remove(); then?.(); }, still ? 0 : 270); }
  function closePlayer() { if (!player) return; const p = player; player = null; shut(false); lower(p); $('.song', bar).focus({ preventScroll: true }); }
  function fit() { if (player) { const h = app.clientHeight, w = app.clientWidth; $('.platter', player).style.setProperty('--disc', Math.round(Math.min(w / 2 * .72, h - 64 - 296, 560)) + 'px'); } }

  // By hand: the record follows the finger, the song jumps when it lets go.
  let turnedOnce = false;
  function turntable(pl) {
    let g = null;
    const at = e => { const r = pl.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return Math.hypot(x, y) < r.width * .06 ? null : Math.atan2(y, x) / (2 * Math.PI); };
    const to = () => clamp(g.from + g.turns * PER_TURN, 0, cur().s - 1);
    pl.addEventListener('pointerdown', e => { if (e.button || g) return; try { pl.setPointerCapture(e.pointerId); } catch (_) { /* already up */ } g = { id: e.pointerId, from: S.time, turns: 0, at: at(e) }; held = true; pl.classList.add('held'); });
    pl.addEventListener('pointermove', e => {
      if (!g || e.pointerId !== g.id) return; const a = at(e), b = g.at; g.at = a; if (a === null || b === null) return;
      let d = a - b; if (d > .5) d--; if (d < -.5) d++;
      g.turns += d; angle += d; spin(); if (Math.abs(g.turns) > .01) pl.classList.add('turning'); $('.when', pl).textContent = `${clock(to())} / ${clock(cur().s)}`;
    });
    if (!turnedOnce && !still) setTimeout(() => {
      const t0 = performance.now(); let last = 0;
      (function nudge(now) {
        if (g || turnedOnce || !pl.isConnected) { pl.classList.remove('turning', 'held'); return; }
        const p = clamp((now - t0) / 1800, 0, 1), k = .22 * Math.sin(p * Math.PI); angle += k - last; last = k; spin();
        $('.when', pl).textContent = `${clock(clamp(S.time + k * PER_TURN, 0, cur().s))} / ${clock(cur().s)}`; pl.classList.toggle('turning', p < 1); pl.classList.toggle('held', p < 1);
        if (p < 1) requestAnimationFrame(nudge);
      })(t0);
    }, 650);
    const up = e => { if (!g || e.pointerId !== g.id) return; const t = to(), far = Math.abs(g.turns) > .02; g = null; held = false; pl.classList.remove('held', 'turning'); if (far) { turnedOnce = true; seekTo(t); } else if (e.type === 'pointerup') ACTS['now-album'](); };
    pl.addEventListener('pointerup', up); pl.addEventListener('pointercancel', up);
    pl.addEventListener('keydown', e => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (!d || e.ctrlKey) return; e.preventDefault(); angle += d / PER_TURN; spin(); seekTo(S.time + d); });
  }

  // ── The queue ──
  function openQueue() { if (queueEl) return; queueEl = document.createElement('section'); queueEl.className = 'queue up'; queueEl.setAttribute('aria-label', 'Queue'); app.append(queueEl); shut(true); if (player) player.inert = true; drawQueue(); $('.ib', queueEl).focus({ preventScroll: true }); }
  function closeQueue() { if (!queueEl) return; const q = queueEl; queueEl = null; if (player) player.inert = false; else shut(false); lower(q); }
  function drawQueue() {
    if (!queueEl) return; const y = $('.scroll', queueEl)?.scrollTop || 0;
    queueEl.innerHTML = `<header class="top">${ib('back', 'close-queue', 'Back')}<h2>Queue</h2></header><div class="scroll"><div class="room read"><ul>${queue.map((e, i) => { const s = songs[e.id]; return `<li class="tile ${i < qi ? 'past' : ''}" data-song="${s.id}" data-k="${e.k}"><button type="button" data-do="jump" data-i="${i}">${face(s.c)}<span class="tx"><b class="clip">${esc(s.t)}</b><span class="clip">${esc(s.a)} · ${clock(s.s)}</span></span>${BARS}</button>${i === qi ? '' : ib('close', 'unqueue', 'Remove from the queue', 18, `data-i="${i}"`)}<span class="ib grip" style="--i:22px">${icon('grip')}</span></li>`; }).join('')}</ul></div></div>`;
    $('.scroll', queueEl).scrollTop = y; mark();
  }
  app.addEventListener('pointerdown', e => {
    const g = e.target.closest('.queue .grip'); if (!g || e.button) return; e.preventDefault();
    const li = g.closest('li'); let y = e.clientY; li.classList.add('drag'); g.setPointerCapture(e.pointerId);
    const mv = m => {
      const h = li.offsetHeight; let d = m.clientY - y;
      while (d > h * .6 && li.nextElementSibling) { li.before(li.nextElementSibling); y += h; d -= h; }
      while (d < -h * .6 && li.previousElementSibling) { li.after(li.previousElementSibling); y -= h; d += h; }
      li.style.transform = `translateY(${d}px)`;
    };
    const up = () => { g.removeEventListener('pointermove', mv); const c = queue[qi], by = new Map(queue.map(q => [q.k, q])); queue = $$('li', queueEl).map(l => by.get(+l.dataset.k)); if (!shuffle) base = [...queue]; qi = queue.indexOf(c); drawQueue(); };
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up, { once: true }); g.addEventListener('pointercancel', up, { once: true });
  });

  // ── Sheets: from the bottom on a phone, a box in the middle on a computer ──
  let veil = null, asker = null, click = [0, 0];
  app.addEventListener('pointerdown', e => { const r = app.getBoundingClientRect(); click = [e.clientX - r.left, e.clientY - r.top]; }, true);
  function sheet(html, label) {
    closeSheet(false); asker = document.activeElement; veil = document.createElement('div'); veil.className = 'veil'; veil.innerHTML = `<div class="box" role="dialog" aria-label="${esc(label)}">${html}</div>`; app.append(veil);
    const b = veil.firstElementChild, r = b.getBoundingClientRect(), a = app.getBoundingClientRect(); b.style.setProperty('--ox', click[0] - (a.width - r.width) / 2 + 'px'); b.style.setProperty('--oy', click[1] - (a.height - b.offsetHeight) / 2 + 'px');
    (b.querySelector('input') || b.querySelector('button')).focus({ preventScroll: true }); return b;
  }
  function closeSheet(focus = true) { if (!veil) return; veil.remove(); veil = null; if (focus && asker?.isConnected) asker.focus({ preventScroll: true }); }
  const titled = t => `<header><div><b>${esc(t)}</b></div>${ib('close', 'close-sheet', 'Close', 20)}</header>`;
  const about = (k, t, sub) => `<header>${img(k)}<div><b>${esc(t)}</b><span class="clip">${esc(sub)}</span></div>${ib('close', 'close-sheet', 'Close', 20)}</header>`;
  const opt = (i, act, t, x = '') => `<button type="button" class="opt" data-do="${act}" ${x}>${icon(i)}<span>${t}</span></button>`;
  const big = (i, act, t, x = '') => `<button type="button" data-do="${act}" ${x}>${icon(i)}<span>${t}</span></button>`;
  function songMenu(s, o = {}) {
    const x = `data-id="${s.id}"`;
    sheet(about(s.c, s.t, s.al >= 0 ? `${s.a} · ${albums[s.al].name}` : s.a) + `<div class="trio">${big('next', 'song-next', 'Play next', x)}${big('queue', 'song-last', 'Add to queue', x)}${big(isLiked(s.id) ? 'liked' : 'like', 'song-like', isLiked(s.id) ? 'Remove like' : 'Like', x)}</div>${opt('playlists', 'to-pl', 'Add to a playlist', x)}${s.al >= 0 ? opt('library', 'album', 'Go to the album', `data-al="${s.al}"`) : ''}${opt('person', 'artist', 'Go to the artist', `data-name="${esc(s.a)}"`)}${o.pl !== undefined ? opt('trash', 'un-pl', 'Remove from this playlist', `data-pl="${o.pl}" data-i="${o.i}"`) : ''}`, s.t);
  }
  const PRESETS = [['Flat', [0, 0, 0]], ['Deep bass', [6, -1, 1]], ['Voice', [-2, 4, 2]], ['Warm vinyl', [3, 1, -3]], ['Bright', [-1, 1, 5]]];
  let tone = [0, 0, 0];
  function knobSvg(v) {
    const A = Math.PI * .75, B = Math.PI * 1.5, t = (v + 10) / 20, pt = (a, r) => `${(46 + Math.cos(a) * r).toFixed(2)} ${(46 + Math.sin(a) * r).toFixed(2)}`, arc = (a, b, c) => Math.abs(b - a) < .01 ? '' : `<path d="M${pt(a, 33)}A33 33 0 ${b - a > Math.PI ? 1 : 0} 1 ${pt(b, 33)}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
    const m = A + B / 2, at = A + B * t;
    return `<svg viewBox="0 0 92 92" width="92" height="92" aria-hidden="true"><defs><linearGradient id="lp-cap" x2="1" y2="1"><stop stop-color="#3a3a3a"/><stop offset="1" stop-color="#161616"/></linearGradient></defs>${Array.from({ length: 21 }, (_, i) => `<path d="M${pt(A + B * i / 20, i % 5 ? 40 : 37)}L${pt(A + B * i / 20, 45)}" stroke="#333" stroke-width="1.5" stroke-linecap="round"/>`).join('')}${arc(A, A + B, '#262626')}${arc(Math.min(m, at), Math.max(m, at), '#d0574f')}<circle cx="46" cy="49" r="27" fill="#000" opacity=".35"/><circle cx="46" cy="46" r="26" fill="url(#lp-cap)"/><path d="M${pt(at, 6.5)}L${pt(at, 19)}" stroke="${v ? '#d0574f' : '#f5f5f5'}" stroke-width="3" stroke-linecap="round"/></svg>`;
  }
  function sound() {
    const b = sheet(titled('Sound') + `<div class="knobs">${['Bass', 'Mids', 'Treble'].map((n, i) => `<div class="knob" role="slider" tabindex="0" aria-label="${n}" aria-valuemin="-10" aria-valuemax="10" data-k="${i}"><i></i><b>${n}</b><span></span></div>`).join('')}</div><h4 class="sec-h" style="padding-inline:20px">Profiles</h4><div class="chips" style="padding-inline:20px">${PRESETS.map((p, i) => `<button type="button" data-do="preset" data-i="${i}">${p[0]}</button>`).join('')}</div>`, 'Sound');
    const show = () => { $$('.knob', b).forEach((k, i) => { const v = tone[i], t = v ? `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(v % 1 ? 1 : 0)} dB` : '0 dB'; k.firstElementChild.innerHTML = knobSvg(v); k.lastElementChild.textContent = t; k.classList.toggle('set', !!v); k.setAttribute('aria-valuenow', v); k.setAttribute('aria-valuetext', t); }); $$('[data-do="preset"]', b).forEach((c, i) => c.setAttribute('aria-pressed', PRESETS[i][1].every((v, k) => v === tone[k]))); S.tone(tone); };
    b.show = show; const set = (i, v) => { tone = tone.map((x, k) => k === i ? Math.round(clamp(v, -10, 10) * 2) / 2 : x); show(); };
    $$('.knob', b).forEach((k, i) => {
      let g = null; k.addEventListener('pointerdown', e => { g = { x: e.clientX, y: e.clientY, v: tone[i] }; k.setPointerCapture(e.pointerId); });
      k.addEventListener('pointermove', e => { if (g) set(i, g.v + (e.clientX - g.x + e.clientY - g.y) / 220 * 20); }); ['pointerup', 'pointercancel'].forEach(t => k.addEventListener(t, () => { g = null; }));
      k.addEventListener('dblclick', () => set(i, 0)); k.addEventListener('wheel', e => { e.preventDefault(); set(i, tone[i] + (e.deltaY < 0 ? .5 : -.5)); }, { passive: false });
      k.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); set(i, tone[i] + d); } });
    });
    show();
  }
  let toastT;
  function toast(t) { $('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast clip'; e.setAttribute('role', 'status'); e.textContent = t; app.append(e); clearTimeout(toastT); toastT = setTimeout(() => e.remove(), 2200); }

  // ── Downloads ──
  let busy = false;
  function get(ids) { ids = ids.filter(i => !songs[i].saved && !loading.has(i)); ids.forEach(i => loading.set(i, 0)); changed('album'); if (st.tab === 'home' && pages.home.length === 1 && st.q) found(); run(); }
  function run() {
    if (busy || !loading.size) return; busy = true; const [id] = loading.keys(), t0 = performance.now(), ms = 1100 + songs[id].s * 3;
    const tick = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / ms); loading.set(id, p); mark(); if (p < 1) return;
      clearInterval(tick); loading.delete(id); const s = songs[id]; s.saved = 1; albums[s.al].added = Date.now(); st.got.unshift(id); busy = false;
      st.at = 0; changed('album', 'library', 'artist'); if (pages.home[0]) { if (st.tab === 'home' && pages.home.length === 1) found(); else pages.home[0].stale = true; }
      if ($('[data-downloads]')) downloads(); run();
    }, 60);
  }
  function downloads() { const on = [...loading.keys()], row = (id, r) => `<li class="tile" data-song="${id}"><button type="button" data-do="${songs[id].saved ? 'play-one' : 'nothing'}" data-id="${id}">${face(songs[id].c)}<span class="tx"><b class="clip">${esc(songs[id].t)}</b><span class="clip">${esc(songs[id].a)}</span></span></button><span class="ib">${r}</span></li>`; sheet(titled('Downloads') + `<div data-downloads>${on.length + st.got.length ? `<ul>${on.map(i => row(i, '<span class="ring"></span>')).join('')}${st.got.map(i => row(i, icon('ok').replace('<svg', '<svg class="pin"'))).join('')}</ul>` : '<p class="none">No downloads</p>'}</div>`, 'Downloads'); mark(); }

  // ── The sleeve up close: it turns around once on its way, then by hand ──
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  function rear(a) {
    const ink = contrast(a.main, '#f5f5f5') > contrast(a.main, '#1a1414') ? '#f5f1ea' : '#1a1414', two = a.second && contrast(a.main, a.second) > 3 ? a.second : ink, half = Math.ceil(a.songs.length / 2);
    let bars = ''; for (let x = 0, r = 33 + a.id * 71; x < 95;) { r = r * 16807 % 2147483647; const w = Math.min(1 + r % 3, 95 - x); bars += `<rect x="${x}" width="${w}" height="34"/>`; x += w + 1 + (r >> 5) % 3; }
    const side = (ids, s) => `<div><h4>SIDE ${s}</h4>${ids.map((id, i) => `<p><i>${s}${i + 1}</i><span>${esc(songs[id].t)}</span><i>${clock(songs[id].s)}</i></p>`).join('')}</div>`;
    return `<span class="rear" style="--paper:${a.main};--ink:${ink};--ink-2:${two}"><b class="ra">${esc(a.artist)}</b><b class="rt">${esc(a.name)}</b><hr/><div class="cols">${side(a.songs.slice(0, half), 'A')}${side(a.songs.slice(half), 'B')}</div><div class="foot">${logo(two, ink)}<i>LIVEPLAYER RECORDS<br/>33 RPM · STEREO<br/>${a.year}</i><svg class="code-b" viewBox="0 0 95 34" preserveAspectRatio="none">${bars}</svg></div></span>`;
  }
  let viewer = null;
  function zoom(a, from) {
    const was = from.getBoundingClientRect(); viewer = document.createElement('div'); viewer.className = 'viewer in'; viewer.setAttribute('role', 'dialog'); viewer.setAttribute('aria-label', `The sleeve of ${a.name}`);
    viewer.innerHTML = `<div class="turn" tabindex="0" role="button" aria-label="Turn the sleeve over"><span>${img(a.cover)}</span>${rear(a)}</div>${ib('close', 'close-zoom', 'Close', 26)}`; app.append(viewer); shut(true); from.style.visibility = 'hidden';
    const el = $('.turn', viewer), box = viewer.getBoundingClientRect(), z = el.offsetWidth; let y = 0, x = 0, g = null, anim = null;
    const pose = (Y, X = 0, dx = 0, dy = 0, s = 1) => `translate(${dx}px,${dy}px) scale(${s}) rotateX(${X}deg) rotateY(${Y}deg)`, away = [was.left + was.width / 2 - box.left - box.width / 2, was.top + was.height / 2 - box.top - box.height / 2, was.width / z];
    const to = (Y, ms, ease = 'cubic-bezier(.3,.7,.2,1)') => { const a0 = pose(y, x); y = Y; x = 0; el.style.transform = pose(y); if (!still) anim = el.animate([{ transform: a0 }, { transform: pose(y) }], { duration: ms, easing: ease }); return anim?.finished; };
    el.style.transform = pose(0);
    if (!still) anim = el.animate([{ transform: pose(0, 0, ...away) }, { transform: pose(360) }], { duration: 1500, easing: 'cubic-bezier(.4,0,.2,1)' });
    el.addEventListener('pointerdown', e => { if (e.button) return; anim?.cancel(); g = { x: e.clientX, y: e.clientY, y0: y, far: 0, v: 0 }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!g) return; const dx = e.clientX - g.x; g.v = dx - g.far; g.far = dx; y = g.y0 + dx / z * 200; x = clamp((g.y - e.clientY) / z * 60, -18, 18); el.style.transform = pose(y, x); });
    const up = () => { if (!g) return; const tap = Math.abs(g.far) < 5, v = g.v; g = null; to(tap ? Math.round(y / 180) * 180 + 180 : Math.round((y + v * 4) / 180) * 180, 620); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); to(y + 180, 620); } });
    viewer.close = async () => {
      const me = viewer; if (!me) return; viewer = null; if (Math.abs(Math.round(y / 180)) % 2) await to(Math.round(y / 180) * 180 + 180, 260);
      me.classList.remove('in'); me.style.background = 'transparent'; const turns = Math.round(y / 360) * 360, f = still ? null : el.animate([{ transform: pose(turns) }, { transform: pose(turns, 0, ...away) }], { duration: 220, easing: 'cubic-bezier(.4,0,.2,1)' });
      if (f) await f.finished; from.style.visibility = ''; me.remove(); shut(!!player);
    };
    el.focus({ preventScroll: true });
  }

  // ── What the buttons do ──
  const leave = () => { closeSheet(false); if (queueEl) closeQueue(); if (player) closePlayer(); };
  const ids = b => lists[+b.dataset.list];
  const ACTS = {
    tab: b => tab(b.dataset.tab), back() { const [p, q] = back() || []; if (p?.kind === 'album' && q?.kind === 'library' && p.rect) fly(q.cover?.(), p.rect(), 320); },
    part(b) { if (st.part === b.dataset.part) return; st.part = b.dataset.part; draw(pages.library[0]); },
    sort() { sheet(titled('Sort by') + Object.entries(ORDER).map(([k, v]) => `<button type="button" class="opt" role="radio" aria-checked="${st.sort === k}" data-do="set-sort" data-k="${k}">${v[1]}</button>`).join(''), 'Sort by'); },
    'set-sort'(b) { st.sort = b.dataset.k; st.at = 0; closeSheet(false); draw(pages.library[0]); },
    album(b) {
      const a = albums[+b.dataset.al], from = pages[st.tab].at(-1), was = from.kind === 'library' && from.cover?.()?.getBoundingClientRect(); leave();
      if (from.kind === 'album' && from.arg === a) return; from.was = a.id;
      const p = open('album', a), sl = $('.sleeve', p.el); fly(sl, was); let r = null; const keep = () => { r = sl.isConnected && sl.offsetWidth ? sl.getBoundingClientRect() : r; return r; }; p.rect = () => r; p.keep = keep; keep();
    },
    artist(b) { const n = b.dataset.name; leave(); const t = pages[st.tab].at(-1); if (t.kind !== 'artist' || t.arg !== n) { if (st.tab === 'home') asked(); open('artist', n); } },
    playlist: b => open('playlist', playlists[+b.dataset.i]), liked: () => open('liked'),
    play(b) { const l = ids(b), id = l[+b.dataset.i]; if (queue[qi].id === id && b.closest('.now')) return toggle(); if (st.tab === 'home') asked(); playList(l, +b.dataset.i); },
    'play-one'(b) { closeSheet(); playList([+b.dataset.id]); }, nothing() {},
    'play-list': b => playList(ids(b), 0, false), 'shuffle-list'(b) { const l = ids(b); playList(l, Math.floor(Math.random() * l.length), true); modes(); },
    'play-album'(b) { const a = albums[+b.dataset.al]; if (cur().al === a.id) return toggle(); playList(inLib(a), 0, false); modes(); },
    get: b => get([+b.dataset.id]), 'get-album': b => get(albums[+b.dataset.al].songs), downloads,
    only(b) { st.only = b.dataset.only; $$('.chips [data-only]').forEach(c => c.setAttribute('aria-pressed', c === b)); found(); }, 'more-hits'() { st.more = true; found(); },
    'clear-q'() { asked(); st.q = ''; const i = $('.field input'); i.value = ''; i.focus({ preventScroll: true }); found(); }, ask(b) { st.q = st.asked[+b.dataset.i]; $('.field input').value = st.q; found(); },
    unask(b) { st.asked.splice(+b.dataset.i, 1); found(); }, forget() { st.asked = []; found(); },
    toggle, prev: () => move(-1), next: () => move(1), shuffle: () => setShuffle(!shuffle), repeat() { repeat = (repeat + 1) % 3; modes(); }, like: () => like(cur().id),
    'open-player': openPlayer, 'close-player': closePlayer, 'open-queue': openQueue, 'close-queue': closeQueue, sound, line: b => seekTo(+b.dataset.t + .02),
    'now-album'() { const s = cur(); if (s.al >= 0) ACTS.album({ dataset: { al: s.al } }); else ACTS.artist({ dataset: { name: s.a } }); }, 'now-menu': () => songMenu(cur()),
    jump(b) { const i = +b.dataset.i; if (i === qi) return toggle(); qi = i; start(); }, unqueue(b) { const [e] = queue.splice(+b.dataset.i, 1); base = base.filter(x => x !== e); if (+b.dataset.i < qi) qi--; drawQueue(); },
    'close-sheet': () => closeSheet(), 'song-menu': b => songMenu(songs[+b.dataset.id], b.dataset.pl !== undefined ? { pl: b.dataset.pl, i: b.dataset.i } : {}),
    'song-next'(b) { closeSheet(); enqueue([+b.dataset.id], true); }, 'song-last'(b) { closeSheet(); enqueue([+b.dataset.id]); }, 'song-like'(b) { closeSheet(); like(+b.dataset.id); },
    'album-menu'(b) { const a = albums[+b.dataset.al], x = `data-al="${a.id}"`; sheet(about(a.cover, a.name, `${a.artist} · ${a.year}`) + `<div class="trio">${big('next', 'album-next', 'Play next', x)}${big('queue', 'album-last', 'Add to queue', x)}</div>${inLib(a).length < a.songs.length ? opt('download', 'get-album', 'Download the rest', x) : ''}${opt('person', 'artist', 'Go to the artist', `data-name="${esc(a.artist)}"`)}`, a.name); },
    'album-next'(b) { closeSheet(); enqueue(inLib(albums[+b.dataset.al]), true); }, 'album-last'(b) { closeSheet(); enqueue(inLib(albums[+b.dataset.al])); },
    'to-pl'(b) { sheet(titled('Add to a playlist') + playlists.map((l, i) => opt('playlists', 'add-pl', esc(l.name), `data-i="${i}" data-id="${b.dataset.id}"`)).join('') + opt('add', 'new-pl', 'New playlist', `data-id="${b.dataset.id}"`), 'Add to a playlist'); },
    'add-pl'(b) { const l = playlists[+b.dataset.i], id = +b.dataset.id; closeSheet(); if (l.songs.includes(id)) return toast(`Already in ${l.name}`); l.songs.push(id); changed('playlist', 'playlists'); toast(`Added to ${l.name}`); },
    'un-pl'(b) { closeSheet(false); playlists[+b.dataset.pl].songs.splice(+b.dataset.i, 1); changed('playlist', 'playlists'); },
    'new-pl'(b) { const id = b.dataset.id; const s = sheet(titled('New playlist') + '<form><input type="text" maxlength="40" placeholder="Name" aria-label="Name"/><button class="btn fill">Create</button></form>', 'New playlist'); $('form', s).addEventListener('submit', e => { e.preventDefault(); const name = $('input', s).value.trim(); if (!name) return; playlists.push({ name, cover: null, songs: id ? [+id] : [] }); closeSheet(); changed('playlists'); if (id) toast(`Added to ${name}`); }); },
    'pl-menu'(b) { const l = playlists[+b.dataset.i], x = `data-i="${b.dataset.i}"`; sheet(titled(l.name) + (l.songs.length ? opt('next', 'pl-next', 'Play next', x) + opt('queue', 'pl-last', 'Add to queue', x) : '') + opt('trash', 'pl-del', 'Delete playlist', x), l.name); },
    'pl-next'(b) { closeSheet(); enqueue(playlists[+b.dataset.i].songs, true); }, 'pl-last'(b) { closeSheet(); enqueue(playlists[+b.dataset.i].songs); },
    'pl-del'(b) { closeSheet(false); const [l] = playlists.splice(+b.dataset.i, 1); if (pages.playlists.at(-1).arg === l) back(); changed('playlists'); },
    preset(b) { tone = [...PRESETS[+b.dataset.i][1]]; veil.firstElementChild.show(); },
    zoom(b) { zoom(albums[+b.dataset.al], $('.sleeve', b)); }, 'close-zoom': () => viewer?.close()
  };
  app.addEventListener('click', e => {
    if (e.target === veil) return closeSheet(); if (viewer && e.target === viewer) return viewer.close();
    const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
    const top = pages[st.tab].at(-1); top.keep?.();
    if (veil?.contains(b) && ['get-album'].includes(b.dataset.do)) closeSheet(false);
    ACTS[b.dataset.do](b);
  });

  // Space plays and pauses; Ctrl and the arrows change song; Esc goes back.
  const typing = e => e.target.matches('input:not([type=range])'), onKey = e => e.key === ' ' && !typing(e) && !e.target.closest('.turn') && !(e.target.matches('button') && e.target.matches(':focus-visible'));
  app.addEventListener('keydown', e => {
    if (onKey(e)) { e.preventDefault(); if (!e.repeat) toggle(); }
    else if (e.ctrlKey && !typing(e) && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); move(e.key === 'ArrowRight' ? 1 : -1); }
    else if (e.key === 'Enter' && typing(e)) asked();
    else if (e.key === 'Escape') { if (veil) closeSheet(); else if (viewer) viewer.close(); else if (queueEl) closeQueue(); else if (player) closePlayer(); else if (pages[st.tab].length > 1) ACTS.back(); else return; e.preventDefault(); }
  });
  app.addEventListener('keyup', e => { if (onKey(e)) e.preventDefault(); });

  // ── As if it had been left there: a song halfway, the library open ──
  wide = app.clientWidth >= 900; app.classList.toggle('wide', wide);
  const first = albums[0]; base = first.songs.map(entry); queue = [...base]; qi = 1; S.load(cur(), 48);
  for (const t of Object.keys(TABS)) open(t, null, t);
  $('[data-tab="library"]').setAttribute('aria-current', 'page');
  song(); modes(); sync(); requestAnimationFrame(frame);
  // the names are measured: again when the letters have come
  document.fonts?.ready.then(() => { if (st.part === 'albums') changed('library'); });
  let size = [app.clientWidth, app.clientHeight], wait;
  new ResizeObserver(() => {
    const w = app.clientWidth, h = app.clientHeight; if (w === size[0] && h === size[1]) return; size = [w, h];
    clearTimeout(wait); wait = setTimeout(resized, 80);
  }).observe(app);
  function resized() { wide = app.clientWidth >= 900; size = [app.clientWidth, app.clientHeight]; app.classList.toggle('wide', wide); changed('library'); fit(); if (player) { lyricAt = -2; progress(); } }

  // the same record and sleeve, for the story under the window (tale.js)
  window.LpParts = { albums, disc, rear, img, clock };
})();
