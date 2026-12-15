// LiveBot in the browser: the app's seven characters, standing on their line.
// Pick one and its chat opens; nothing is sent anywhere.
(function () {
  'use strict';
  const cast = document.querySelector('.cast'), win = document.querySelector('.win');
  if (!cast) return;
  const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const SIX = [20, 32, 44, 56, 68, 80];
  // One scale and one face for everybody: only the silhouette and the hat change.
  const BODY = {
    pill: [43, '<rect x="19" y="12" width="62" height="76" rx="31"/>'],
    stamp: [49, '<rect x="20" y="22" width="60" height="62"/>' + SIX.map(n => c(n, 22, 6) + c(n, 83, 6)).join('') + [34, 46, 59, 71].map(n => c(20, n, 6) + c(80, n, 6)).join('')],
    drop: [62, '<path d="M50 12C57 28 81 38 81 60a31 27 0 0 1-62 0C19 38 43 28 50 12Z" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/>'],
    cone: [50, '<path d="M34 23h32l11 55H23Z" stroke="currentColor" stroke-width="12" stroke-linejoin="round"/>'],
    hexagon: [51, '<path d="M50 18 78 34V67L50 83 22 67V34Z" stroke="currentColor" stroke-width="12" stroke-linejoin="round"/>'],
    tile: [47, '<rect x="20" y="18" width="60" height="67" rx="15"/>'],
    round: [48, c(50, 51, 36)]
  };
  const HAT = {
    bowtie: '<path d="M50 76 35 68.5q-2.5-1-2.5 2v11q0 3 2.5 2ZM50 76l15-7.5q2.5-1 2.5 2v11q0 3-2.5 2Z" fill="#16203f"/><circle cx="50" cy="76" r="4.2" fill="#ffd43b"/>',
    cap: '<g transform="rotate(-5 50 20)"><path d="M25 22C21 4 34 4 50 4s29 0 25 18Z" fill="#0b4a5e"/><path d="M21 21h58q5 0 3 4.5-1.5 3.500-6 3.500H24q-4.500 0-6-3.500Q16 21 21 21Z" fill="#07303d"/><rect x="43" y="8.500" width="14" height="9.500" rx="1.800" fill="#fff"/><path d="m44.500 10.500 5.500 4 5.500-4" fill="none" stroke="#0b4a5e" stroke-width="1.600"/></g>',
    headband: '<path d="M77 41q9-5 14-1-3 4-10 4 8 3 8 9-7 1-13-9Z" fill="#ffd43b"/><path d="M26 39.500Q50 47 74 39.500L79 47.500Q50 56 21 47.500Z" fill="#ffe066"/>',
    tie: '<path d="M33 70 50 76 67 70 62 80 50 76 38 80Z" fill="#fff"/><path d="M46 74h8l-1.500 5 4 9q-6.500 6-13 0l4-9Z" fill="#1b2a63"/>',
    helmet: '<path d="M22 31C22 12 34 5 50 5s28 7 28 26Z" fill="#ffc400"/><path d="M45 3.500h10V30H45Z" fill="#ffdb57"/><rect x="14" y="28.500" width="72" height="7" rx="3.500" fill="#f0a500"/>',
    headphones: '<path d="M18 48C16 2 84 2 82 48" fill="none" stroke="#173208" stroke-width="6" stroke-linecap="round"/><rect x="11" y="39" width="13" height="23" rx="6.500" fill="#173208"/><rect x="76" y="39" width="13" height="23" rx="6.500" fill="#173208"/><rect x="11" y="45" width="5" height="11" rx="2.500" fill="#ffd43b"/><rect x="84" y="45" width="5" height="11" rx="2.500" fill="#ffd43b"/>',
    glasses: '<g fill="none" stroke="#4a2f00" stroke-width="3.600" stroke-linecap="round"><circle cx="36.500" cy="48" r="13.500"/><circle cx="63.500" cy="48" r="13.500"/><path d="M23 45l-7-3M77 45l7-3"/></g>'
  };
  function creature(b, full) {
    const [y, body] = BODY[b.shape], eyes = [37.5, 62.5];
    return `<svg class="creature" viewBox="${full ? '-6 -4 112 112' : '6 0 88 92'}" style="color:${b.color}" aria-hidden="true">`
      + (full ? '<g fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"><path d="M40 82v22h-4M60 82v22h4"/></g><g fill="none" stroke="currentColor" stroke-width="7.500" stroke-linecap="round"><path d="M21 62Q9 66 7 77M79 62Q91 66 93 77"/></g>' : '')
      + `<g fill="currentColor">${body}</g>${HAT[b.hat]}`
      + `<g fill="#fff" opacity=".28"><ellipse cx="27.500" cy="${y + 13}" rx="5" ry="3.200"/><ellipse cx="72.500" cy="${y + 13}" rx="5" ry="3.200"/></g>`
      + eyes.map(x => `<ellipse cx="${x}" cy="${y}" rx="10" ry="11.500" fill="#fff"/>`).join('')
      + `<g class="look">${eyes.map(x => `<circle cx="${x}" cy="${y + .5}" r="5.800" fill="#191528"/><circle cx="${x + 2}" cy="${y - 1.8}" r="1.900" fill="#fff"/>`).join('')}</g>`
      + `<path d="M43.500 ${y + 13}q6.500 7 13 0" fill="none" stroke="#191528" stroke-width="3" stroke-linecap="round"/></svg>`;
  }

  // says: what is already in the chat. asks: [button, reply], the first one is the suggested one.
  const BOTS = [
    { name: 'Jarvis', role: 'Calendar', shape: 'pill', hat: 'bowtie', color: '#2f6bff',
      says: ['Good morning, sir. Three engagements today, the first at 10 with Marco.', 'The 9 o’clock has been moved for the third time. I have taken the liberty of marking it as indicative.', 'At 3 you have two meetings at once. I suggest moving the one with Anna to tomorrow at 11. Shall I proceed?'],
      asks: [['Move it', 'At once. Anna has the new invitation: tomorrow at 11.'], ['Leave it', 'As you wish. Both stay at 3.']] },
    { name: 'Bollo', role: 'Mail', shape: 'stamp', hat: 'cap', color: '#00a892', says: [],
      asks: [['What matters in my inbox?', 'Two out of 41. Giulia needs the contract by Friday, and the dentist moved you to Thursday. The rest can wait.']] },
    { name: 'Grinta', role: 'Job applications', shape: 'drop', hat: 'headband', color: '#f5347f', says: [],
      asks: [['Is anyone taking too long to answer?', 'One, silent for 12 days. The follow-up is written. Read it, then decide if it goes.']] },
    { name: 'Provino', role: 'Mock interviews', shape: 'cone', hat: 'tie', color: '#ff6b2c', says: [],
      asks: [['Let’s do a first interview.', 'Good. Tell me about a decision you got wrong. Take your time: I ask one question at a time, and I tell you what to fix at the end.']] },
    { name: 'Mira', role: 'PM of LivePlayer', shape: 'hexagon', hat: 'helmet', color: '#7b4dff', says: [],
      asks: [['Shuffle plays the same songs twice.', 'It goes first. Otto has it today, Vera reviews tonight. It will be in this evening’s build.']] },
    { name: 'Otto', role: 'Engineer', shape: 'tile', hat: 'headphones', color: '#4aa80f', says: [],
      asks: [['What did you change?', 'Shuffle rebuilt the order at every skip. Now it keeps it. 14 lines, 3 new tests, all passing.']] },
    { name: 'Vera', role: 'Reviewer', shape: 'round', hat: 'glasses', color: '#e09f00', says: [],
      asks: [['Can it go out?', 'Not yet. With one song in the queue it still breaks. Add that case and I approve.']] }
  ];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

  function open(i) {
    const b = BOTS[i];
    [...cast.children].forEach((li, n) => li.firstElementChild.setAttribute('aria-pressed', n === i));
    const head = el('div', 'win-head'), chat = el('div', 'chat'), ask = el('div', 'ask');
    head.innerHTML = creature(b);
    head.append(el('b', '', b.name), el('small', '', b.role));
    chat.setAttribute('aria-live', 'polite');
    b.says.forEach(t => chat.append(el('p', 'him', t)));
    b.asks.forEach(([label, reply], n) => {
      const go = el('button', n ? 'no' : 'go', label); go.type = 'button';
      go.addEventListener('click', () => { ask.remove(); chat.append(el('p', 'you', label), el('p', 'him', reply)); });
      ask.append(go);
    });
    chat.append(ask);
    win.replaceChildren(head, chat);
  }
  BOTS.forEach((b, i) => {
    const li = el('li'), go = el('button'); go.type = 'button';
    go.innerHTML = `<span class="on">${creature(b, true)}</span><strong>${b.name}</strong><span class="label">${b.role}</span>`;
    go.addEventListener('click', () => open(i));
    li.append(go); cast.append(li);
  });
  open(0);

  // As in the app, they look at the pointer.
  const looks = [...cast.querySelectorAll('.creature')];
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('pointermove', e => {
    looks.forEach(s => {
      const r = s.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 120);
      s.querySelector('.look').setAttribute('transform', `translate(${(dx / d * 3.6 * k).toFixed(2)} ${(dy / d * 4.5 * k).toFixed(2)})`);
    });
  }, { passive: true });
})();
