// LiveFitness in the browser: today's workout on one side, Bruno on the other.
// Finish it or skip it, and he has something to say about it.
(function () {
  'use strict';
  const gym = document.querySelector('.gym');
  if (!gym) return;
  const $ = s => gym.querySelector(s), rows = [...gym.querySelectorAll('.set')];
  const LINES = {
    gentle: { before: ['happy', 'Legs today. No rush.'], done: ['cheering', 'Three days in a row. You are finding your rhythm.'], skipped: ['happy', 'Today was leg day. Tomorrow is fine too.'] },
    dry: { before: ['', 'Today: legs, 3 exercises.'], done: ['', 'Streak: 3 days.'], skipped: ['', 'Today’s workout: not done.'] },
    wry: { before: ['happy', 'Legs today. I kept the bench for you, just in case.'], done: ['cheering', 'Three days in a row. I almost didn’t recognize you.'], skipped: ['offended', 'No legs today. The legs will understand. Maybe.'] },
    drama: { before: ['happy', 'Legs today! I have been waiting since yesterday!'], done: ['cheering', 'THREE DAYS IN A ROW! I am so proud of you! Same again tomorrow, right? Right?'], skipped: ['let-down', 'No legs today. I expected it. I was hoping to be wrong.'] }
  };
  const FACT = { before: '3 exercises, about 45 min.', done: 'Workout saved: 48 min, 10 sets.', skipped: 'Today’s workout: not done.' };
  let mood = 'drama', day = 'before';
  ['cheering', 'let-down', 'offended'].forEach(n => { new Image().src = `live/brand/bruno-${n}.svg`; });
  function show() {
    const [pose, line] = LINES[mood][day], pic = $('.bruno img');
    pic.src = pose ? `live/brand/bruno-${pose}.svg` : 'live/brand/icon-fitness.svg';
    pic.alt = pose ? `Bruno, a green kettlebell with a face, ${pose}` : 'The LiveFitness icon: at this level Bruno stays out of it';
    pic.classList.toggle('quiet', !pose);
    $('.push b').textContent = pose ? 'Bruno' : 'LiveFitness';
    $('.push p').textContent = line;
    $('.fact').textContent = FACT[day];
    $('[data-act=finish]').hidden = $('[data-act=skip]').hidden = day !== 'before';
    $('[data-act=again]').hidden = day === 'before';
    rows.forEach(r => { r.disabled = day !== 'before'; if (day !== 'before') r.setAttribute('aria-pressed', day === 'done'); });
    gym.querySelectorAll('[data-mood]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mood === mood));
  }
  gym.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.mood) mood = b.dataset.mood;
    else if (b.dataset.act === 'finish') day = 'done';
    else if (b.dataset.act === 'skip') day = 'skipped';
    else if (b.dataset.act === 'again') { day = 'before'; rows.forEach(r => r.setAttribute('aria-pressed', false)); }
    else if (rows.includes(b)) {
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      if (rows.every(r => r.getAttribute('aria-pressed') === 'true')) day = 'done';
    }
    show();
  });
  show();
})();
