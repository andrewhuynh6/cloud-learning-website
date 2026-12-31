// Basketball career simulator. The rules come first, the screen code is at the bottom.
const Game = (() => {
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const roll = (lo, hi) => lo + Math.random() * (hi - lo);

  // Each kind of training is powered by one cloud topic.
  const FOCUS = {
    shoot:  { label: 'Shooting practice', topic: 'compute', skill: 'shooting', health: -5 },
    weights:{ label: 'Weight room', topic: 'storage', skill: 'athleticism', health: -8 },
    film:   { label: 'Study game film', topic: 'networking', skill: 'iq', health: 0 },
    class:  { label: 'Hit the books', topic: 'permissions', skill: 'iq', health: 0, grades: 18, school: true },
    rest:   { label: 'Rest and recover', topic: 'basics', health: 30 },
    brand:  { label: 'Build your name', topic: 'cost', health: -2, hype: 12, grades: -6 }
  };
  const QUESTIONS_PER_SEASON = 3;

  const EVENTS = [
    { text: 'Rivalry game tonight and your ankle is sore.', choices: [
      ['Play through it', { hype: 8, health: -20 }], ['Sit this one out', { health: 6, hype: -4 }]] },
    { text: 'Coach wants you to pass more.', choices: [
      ['Listen to coach', { iq: 6, hype: -2 }], ['Keep shooting', { shooting: 4, hype: 5, iq: -3 }]] },
    { text: 'Friends want you at a party the night before an exam.', school: true, choices: [
      ['Go to the party', { hype: 4, grades: -14, health: -6 }], ['Stay in and study', { grades: 10 }]] },
    { text: 'A retired player offers brutal summer workouts.', choices: [
      ['Join the workouts', { athleticism: 5, shooting: 3, health: -12 }], ['Take the summer easy', { health: 14 }]] },
    { text: 'A reporter asks where you will be in five years.', choices: [
      ['"In the league. Watch."', { hype: 8, iq: -1 }], ['"Just working every day."', { iq: 3, hype: 2 }]] },
    { text: 'A shoe company wants you as the face of a new line.', pro: true, choices: [
      ['Sign the deal', { money: 3, hype: 8, health: -6 }], ['Stay focused on ball', { iq: 4, shooting: 2 }]] }
  ];

  const LEVELS = { hs: 40, college: 52, gleague: 61, nba: 71 };

  function newPlayer(name, position) {
    const p = {
      name: name || 'Rookie', position, stage: 'hs', year: 1, age: 14,
      shooting: roll(30, 40), athleticism: roll(30, 40), iq: roll(30, 40),
      health: 100, grades: 72, hype: 10, money: 0,
      cloudPoints: 0, correct: 0, answered: 0, rings: 0, allStars: 0, nbaSeasons: 0, nbaPoints: 0, tryouts: 0,
      school: '', over: false, awaiting: null
    };
    if (position === 'Guard') p.shooting += 8;
    if (position === 'Forward') { p.athleticism += 4; p.iq += 4; }
    if (position === 'Center') p.athleticism += 8;
    return p;
  }

  const rating = (p) => p.shooting * 0.35 + p.athleticism * 0.35 + p.iq * 0.3;

  function apply(p, change) {
    for (const [key, value] of Object.entries(change)) {
      p[key] += value;
      if (key !== 'money') p[key] = clamp(p[key], 0, 100);
    }
  }

  const focusChoices = (p) =>
    Object.entries(FOCUS).filter(([, f]) => !f.school || p.stage === 'hs' || p.stage === 'college');

  function pickEvent(p) {
    const inSchool = p.stage === 'hs' || p.stage === 'college';
    const pool = EVENTS.filter((e) => (!e.school || inSchool) && (!e.pro || p.stage === 'nba'));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // One season: training, natural growth or decline, then the games.
  // correct = how many cloud questions you got right in training.
  function playSeason(p, focusKey, correct) {
    const f = FOCUS[focusKey];
    const effort = 0.2 + 0.8 * (correct / QUESTIONS_PER_SEASON);
    p.correct += correct;
    p.answered += QUESTIONS_PER_SEASON;
    p.cloudPoints += correct * 10;
    if (f.skill) apply(p, { [f.skill]: (p.age <= 25 ? roll(6, 8) : roll(2.5, 3.5)) * effort * (focusKey === 'class' ? 0.3 : 1) });
    const gain = (n = 0) => (n > 0 ? n * effort : n);
    apply(p, { health: f.health, grades: gain(f.grades), hype: gain(f.hype) });
    if (p.age <= 23) apply(p, { shooting: roll(0.3, 2), athleticism: roll(0.3, 2), iq: roll(0.3, 2) });
    if (p.age >= 31) apply(p, { athleticism: -(p.age - 29) * 1.2, shooting: -1 });

    const injured = Math.random() < 0.04 + (100 - p.health) / 300;
    if (injured) apply(p, { athleticism: -4, health: -15 });

    const edge = rating(p) - LEVELS[p.stage] + roll(-7, 7) - (injured ? 6 : 0);
    const big = p.position === 'Center', guard = p.position === 'Guard';
    const ppg = clamp((p.stage === 'hs' ? 15 : 11) + edge * 0.5, 2, 36);
    const line = {
      ppg: +ppg.toFixed(1),
      rpg: +clamp((big ? 9 : guard ? 3.5 : 6) + edge * 0.1, 1, 15).toFixed(1),
      apg: +clamp((guard ? 6 : big ? 1.5 : 3) + edge * 0.1, 0.5, 12).toFixed(1),
      injured, champion: Math.random() < clamp(0.06 + edge / 150, 0.01, 0.3), allStar: false
    };
    apply(p, { hype: edge * 0.5 + (line.champion ? 12 : 0), health: 15 });

    if (p.stage === 'nba') {
      p.nbaSeasons += 1;
      p.nbaPoints += line.ppg;
      p.money += Math.max(1, Math.round((rating(p) - 52) * 0.9));
      line.allStar = edge > 9;
      if (line.allStar) p.allStars += 1;
      if (line.champion) p.rings += 1;
    }
    return line;
  }

  function draft(p) {
    const score = rating(p) * 0.7 + p.hype * 0.3 + roll(-5, 5) - (p.age - 19) * 1.2;
    const pick = score >= 76 ? Math.ceil(roll(0, 5)) : score >= 70 ? Math.ceil(roll(5, 14))
      : score >= 64 ? Math.ceil(roll(14, 30)) : score >= 59 ? Math.ceil(roll(30, 60)) : 0;
    p.stage = pick ? 'nba' : 'gleague';
    p.year = 1;
    return pick ? `Drafted! You went pick #${pick}.` : 'Undrafted. You join the G League and fight for a spot.';
  }

  // Moves the career on after a season and returns a message, if there is one.
  function advance(p) {
    p.age += 1;
    p.year += 1;
    if (p.stage === 'hs' && p.year > 4) {
      p.stage = 'college';
      p.year = 1;
      if (p.grades < 60) p.school = 'a junior college (your grades closed other doors)';
      else if (p.hype >= 55) { p.school = 'a powerhouse program'; apply(p, { shooting: 3, athleticism: 3, iq: 3, hype: 8 }); }
      else if (p.hype >= 30) p.school = 'a solid mid-sized school';
      else p.school = 'a small school as a walk-on';
      return `High school is over. You head to ${p.school}.`;
    }
    if (p.stage === 'college') {
      if (p.grades < 50) apply(p, { hype: -12 });
      if (p.year > 4) return `Your college years are done. ${draft(p)}`;
      p.awaiting = 'declare';
      return p.grades < 50 ? 'Your grades are slipping and scouts noticed.' : '';
    }
    if (p.stage === 'gleague') {
      p.tryouts += 1;
      if (rating(p) >= 69) { p.stage = 'nba'; return 'An NBA team calls you up. You made it!'; }
      if (p.tryouts >= 3) { p.over = true; return 'No call came. Your playing career ends here.'; }
      return 'Not yet. Another G League season.';
    }
    if (p.stage === 'nba') {
      if (p.age >= 36 || p.health < 20 || (p.age >= 29 && rating(p) < 66)) {
        p.over = true;
        return 'Your body says it is time. You retire.';
      }
      if (p.age >= 32) p.awaiting = 'retire';
    }
    return '';
  }

  function legacy(p) {
    const avg = p.nbaSeasons ? p.nbaPoints / p.nbaSeasons : 0;
    const score = Math.round(p.rings * 120 + p.allStars * 50 + p.nbaSeasons * 20 + avg * 8);
    const title = !p.nbaSeasons ? 'Never reached the NBA' : score >= 1400 ? 'Hall of Famer'
      : score >= 800 ? 'Franchise star' : score >= 350 ? 'Solid pro' : 'Role player';
    return { score, title, avg: +avg.toFixed(1) };
  }

  return { FOCUS, QUESTIONS_PER_SEASON, newPlayer, rating, apply, focusChoices, pickEvent, playSeason, draft, advance, legacy };
})();

if (typeof module !== 'undefined') module.exports = Game;

if (typeof document !== 'undefined') {
  const screen = document.getElementById('game');
  const STAGES = { hs: 'High school', college: 'College', gleague: 'G League', nba: 'NBA' };
  const LOOK = {
    shoot: ['🏀', 'Shooting'], weights: ['🏋️', 'Athleticism'], film: ['🎬', 'Basketball IQ'],
    class: ['📚', 'Grades and IQ'], rest: ['🛌', 'Health'], brand: ['📣', 'Hype']
  };
  const POSITIONS = { Guard: ['⚡', 'Sharp shooter'], Forward: ['🦅', 'Does a bit of everything'], Center: ['🗼', 'Rules the paint'] };
  const STATS = [['shooting', 'Shooting'], ['athleticism', 'Athletic'], ['iq', 'IQ'], ['health', 'Health'], ['hype', 'Hype'], ['grades', 'Grades']];
  let player, before;

  // Small helpers for building the page
  const el = (tag, text = '', className = '', ...kids) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    node.append(...kids);
    return node;
  };
  const button = (text, onClick, className = '') => {
    const b = el('button', text, className);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  };
  const actions = (...buttons) => el('div', '', 'actions', ...buttons);
  const tile = (icon, title, note, onClick) => {
    const b = button('', onClick, 'tile');
    b.append(el('span', icon, 'tile-icon'), el('strong', title), el('small', note));
    return b;
  };
  const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const best = () => { try { return Number(localStorage.getItem('best-career')) || 0; } catch { return 0; } };
  const saveBest = (score) => { try { localStorage.setItem('best-career', Math.max(best(), score)); } catch { /* blocked */ } };
  const inSchool = () => player.stage === 'hs' || player.stage === 'college';

  function jersey() {
    const holder = el('div', '', 'jersey');
    // Fixed markup; the number is always our own integer.
    holder.innerHTML = `<svg viewBox="0 0 100 110" aria-hidden="true">
      <path d="M30 6 Q50 24 70 6 L88 14 Q80 34 88 48 L88 104 L12 104 L12 48 Q20 34 12 14 Z" fill="var(--team)" stroke="var(--trim)" stroke-width="4"/>
      <text x="50" y="80" text-anchor="middle" font-size="40" font-weight="800" fill="var(--trim)">${Number(player.number)}</text></svg>`;
    return holder;
  }

  function playerCard() {
    const bars = el('div', '', 'bars');
    for (const [key, name] of STATS) {
      if (key === 'grades' && !inSchool()) continue;
      const change = Math.round(player[key]) - Math.round(before[key]);
      const fill = el('span', '', 'fill');
      fill.style.width = `${player[key]}%`;
      const row = el('div', '', 'bar', el('span', name), el('span', '', 'track', fill), el('b', String(Math.round(player[key]))));
      if (change) row.append(el('i', change > 0 ? `+${change}` : String(change), change > 0 ? 'up' : 'down'));
      bars.append(row);
    }
    const season = player.stage === 'nba' ? player.nbaSeasons + 1 : player.year;
    const info = el('div', '', 'info',
      el('p', player.name, 'player-name'),
      el('p', `${player.position} · Age ${player.age} · ${STAGES[player.stage]}, season ${season}`),
      el('p', `☁️ ${player.cloudPoints} cloud points${player.money ? ` · 💰 $${player.money}M` : ''}`));
    const overall = el('div', '', 'overall', el('b', String(Math.round(Game.rating(player)))), el('span', 'OVR'));
    return el('section', '', `card-player stage-${player.stage}`, el('div', '', 'card-top', jersey(), info, overall), bars);
  }

  function timeline() {
    const steps = ['hs', 'college', ...(player.stage === 'gleague' || player.history.some((h) => h.stage === 'gleague') ? ['gleague'] : []), 'nba'];
    const now = player.over ? steps.length : steps.indexOf(player.stage);
    const road = el('ol', '', 'road');
    steps.forEach((s, i) => road.append(el('li', STAGES[s], i < now ? 'past' : i === now ? 'now' : '')));
    const chart = el('div', '', 'seasons');
    player.history.forEach((h) => {
      const bar = el('span', h.champion ? '🏆' : h.allStar ? '⭐' : '', `season stage-${h.stage}`);
      bar.style.height = `${Math.max(14, h.ppg * 2)}px`;
      bar.title = `${STAGES[h.stage]}, age ${h.age}: ${h.ppg} points a game`;
      chart.append(bar);
    });
    const box = el('section', '', 'timeline', road);
    if (player.history.length) box.append(chart, el('small', 'Points a game, season by season'));
    return box;
  }

  // Every scene sits under the player card and timeline.
  function show(...scene) {
    const panel = el('section', '', 'scene', ...scene);
    screen.classList.remove('compact');
    screen.replaceChildren(...(player ? [playerCard(), timeline()] : []), panel);
    if (player) before = { ...player };
    const title = panel.querySelector('h2');
    if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  }

  // Lessons and quizzes hide the stats, so the question fits on a phone screen.
  function showCompact(...scene) {
    show(...scene);
    screen.classList.add('compact');
  }

  function start() {
    player = null;
    let position = 'Guard';
    const name = el('input');
    name.id = 'name'; name.maxLength = 20; name.placeholder = 'Your player';
    const label = el('label', 'Player name');
    label.htmlFor = 'name';
    const go = button('Start freshman year', () => {
      player = Game.newPlayer(name.value.trim(), position);
      player.number = Math.floor(Math.random() * 99) + 1;
      player.history = [];
      player.decks = {};
      before = { ...player };
      chooseFocus();
    }, 'primary');
    const tiles = Object.entries(POSITIONS).map(([key, [icon, note]]) => {
      const t = tile(icon, key, note, () => {
        position = key;
        tiles.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
      });
      t.setAttribute('aria-pressed', String(key === position));
      return t;
    });
    show(el('h2', 'Create your player'), label, name, el('p', 'Pick a position'), el('div', '', 'tiles', ...tiles), actions(go));
    if (best()) screen.append(el('p', `🏆 Best legacy score: ${best()}`));
  }

  function chooseFocus() {
    if (player.over) return finish();
    const tiles = Game.focusChoices(player).map(([key, f]) =>
      tile(LOOK[key][0], f.label, `Learn ${f.topic} · ${LOOK[key][1]}`, () => train(key)));
    show(el('h2', 'Pick your training'), el('p', 'Learn a short cloud lesson, then answer 3 questions. Right answers power up your player.'),
      el('div', '', 'actions tiles', ...tiles));
  }

  // Deals questions like a deck of cards, so none repeats until all are used.
  function draw(topic) {
    if (!player.decks[topic] || player.decks[topic].length === 0) player.decks[topic] = shuffle(QUESTIONS[topic]);
    return player.decks[topic].pop();
  }

  function train(focusKey) {
    const { topic } = Game.FOCUS[focusKey];
    const total = Game.QUESTIONS_PER_SEASON;
    const cards = Array.from({ length: total }, () => draw(topic));
    const results = [];
    const dots = () => el('div', '', 'dots', ...cards.map((_, i) =>
      el('span', results[i] === undefined ? '' : results[i] ? '✓' : '✗', results[i] === undefined ? '' : results[i] ? 'hit' : 'miss')));

    const ask = () => {
      const [question, options, why] = cards[results.length];
      const feedback = el('div', '', 'feedback');
      feedback.setAttribute('role', 'status');
      const progress = dots();
      const buttons = shuffle(options).map((option) => button(option, () => {
        const right = option === options[0];
        results.push(right);
        buttons.forEach((b) => {
          b.disabled = true;
          if (b.textContent === options[0]) b.classList.add('is-right');
          else if (b.textContent === option) b.classList.add('is-wrong');
        });
        progress.replaceWith(dots());
        const last = results.length === total;
        feedback.append(el('p', right ? 'Swish! +10 cloud points' : 'Missed it.', right ? 'swish' : 'brick'), el('p', why));
        if (!right) {
          const lesson = el('a', `Review the ${topic} lesson`);
          lesson.href = `${topic}.html`;
          lesson.target = '_blank';
          feedback.append(lesson);
        }
        const next = button(last ? 'Play the season' : 'Next question',
          last ? () => runEvent(focusKey, results.filter(Boolean).length) : ask, 'primary');
        feedback.append(actions(next));
        next.focus();
      }));
      showCompact(progress, el('h2', question), el('div', '', 'actions answers', ...buttons), feedback);
    };

    const facts = el('ul', '', 'lesson-card', ...cards.map((c) => el('li', c[3])));
    showCompact(el('p', `${LOOK[focusKey][0]} ${topic} lesson`, 'eyebrow'), el('h2', 'Learn these, then take the quiz'), facts,
      actions(button('Quiz me', ask, 'primary')));
  }

  function runEvent(focusKey, correct) {
    const event = Game.pickEvent(player);
    show(el('p', '💬 Something came up', 'eyebrow'), el('h2', event.text), actions(...event.choices.map(([label, change]) =>
      button(label, () => { Game.apply(player, change); season(focusKey, correct); }))));
  }

  function season(focusKey, correct) {
    const { stage, age } = player;
    const line = Game.playSeason(player, focusKey, correct);
    player.history.push({ stage, age, ppg: line.ppg, champion: line.champion, allStar: line.allStar });
    const message = Game.advance(player);

    const number = (value, name) => el('div', '', '', el('b', String(value)), el('span', name));
    const board = el('div', '', 'scoreboard', number(line.ppg, 'points'), number(line.rpg, 'rebounds'), number(line.apg, 'assists'));
    const badges = el('div', '', 'badges', el('span', `☁️ Training ${correct} of ${Game.QUESTIONS_PER_SEASON}`));
    if (line.champion) badges.append(el('span', '🏆 Champions!', 'gold'));
    if (line.allStar) badges.append(el('span', '⭐ All-Star', 'gold'));
    if (line.injured) badges.append(el('span', '🩹 Injured', 'hurt'));

    let choices = [button('Next season', chooseFocus, 'primary')];
    if (player.over) choices = [button('See your legacy', finish, 'primary')];
    else if (player.awaiting === 'declare') {
      choices = [
        button('Enter the draft', () => { player.awaiting = null; draftNight(Game.draft(player)); }, 'primary'),
        button('Stay in school', () => { player.awaiting = null; chooseFocus(); })];
    } else if (player.awaiting === 'retire') {
      choices = [
        button('One more season', () => { player.awaiting = null; chooseFocus(); }, 'primary'),
        button('Retire', () => { player.awaiting = null; player.over = true; finish(); })];
    }
    show(el('p', `${STAGES[stage]} season, age ${age}`, 'eyebrow'), el('h2', line.champion ? 'Champions!' : 'Season results'),
      board, badges, el('p', message), actions(...choices));
  }

  function draftNight(message) {
    show(el('p', '🎤 Draft night', 'eyebrow'), el('h2', message), actions(button('Start your first pro season', chooseFocus, 'primary')));
  }

  function finish() {
    const result = Game.legacy(player);
    saveBest(result.score);
    const facts = el('ul', '', 'legacy', ...[
      `☁️ ${player.cloudPoints} cloud points, ${player.correct} of ${player.answered} questions right`,
      `🏀 ${player.nbaSeasons} NBA seasons, ${result.avg} points a game`,
      `🏆 ${player.rings} championships · ⭐ ${player.allStars} All-Star picks`,
      `💰 $${player.money}M earned`].map((t) => el('li', t)));
    show(el('p', 'Career over', 'eyebrow'), el('h2', result.title),
      el('p', `Legacy score ${result.score} (best ${best()})`, 'legacy-score'), facts, actions(button('Start a new career', start, 'primary')));
  }

  start();
}
