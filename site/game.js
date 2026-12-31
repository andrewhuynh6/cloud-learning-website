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
  const panel = document.getElementById('game');
  const court = document.getElementById('court');
  const STAGES = { hs: 'High school', college: 'College', gleague: 'G League', nba: 'NBA' };
  const LOOK = {
    shoot: ['🏀', 'Shooting'], weights: ['🏋️', 'Athleticism'], film: ['🎬', 'Basketball IQ'],
    class: ['📚', 'Grades and IQ'], rest: ['🛌', 'Health'], brand: ['📣', 'Hype']
  };
  const POSITIONS = { Guard: ['⚡', 'Sharp shooter'], Forward: ['🦅', 'Does it all'], Center: ['🗼', 'Rules the paint'] };
  const STATS = [['shooting', 'Shooting'], ['athleticism', 'Athletic'], ['iq', 'IQ'], ['health', 'Health'], ['hype', 'Hype'], ['grades', 'Grades']];
  const RIVALS = { hs: ['Eastside', 'Lincoln', 'Harbour', 'Northview'], college: ['Tech', 'State', 'Coastal', 'Summit'], gleague: ['Rapid City', 'Bayou', 'Iron Town'], nba: ['Chicago', 'Boston', 'Miami', 'Denver', 'Toronto'] };
  const arena = Arena.mount(court);
  const hud = document.createElement('div');
  hud.className = 'hud';
  court.append(hud);
  let player, before, match = null;
  let firstScene = true;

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
  const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const best = () => Number(Career.read('best-career')) || 0;
  const saveBest = (score) => Career.write('best-career', String(Math.max(best(), score)));
  const inSchool = () => player.stage === 'hs' || player.stage === 'college';

  // Name, rating and score on top of the court
  function drawHud() {
    hud.replaceChildren();
    if (player) {
      hud.append(el('div', '', 'hud-player', el('b', String(Math.round(Game.rating(player)))), el('span', player.name), el('small', `☁️ ${player.cloudPoints}`)));
      if (match) {
        hud.append(el('div', '', 'hud-score', el('span', 'YOU'), el('b', String(match.us)), el('b', String(match.them)), el('span', match.rival)));
      }
    }
    hud.append(Arena.soundButton());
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
    return el('section', '', `card-player stage-${player.stage}`, el('div', '', 'card-top', Career.jersey(player), info, overall), bars);
  }

  function timeline() {
    const steps = ['hs', 'college', ...(player.stage === 'gleague' || player.history.some((h) => h.stage === 'gleague') ? ['gleague'] : []), 'nba'];
    const now = player.over ? steps.length : steps.indexOf(player.stage);
    const road = el('ol', '', 'road');
    steps.forEach((s, i) => road.append(el('li', STAGES[s], i < now ? 'past' : i === now ? 'now' : '')));
    const box = el('section', '', 'timeline', road);
    if (player.history.length) {
      const chart = el('div', '', 'seasons');
      player.history.forEach((h) => {
        const bar = el('span', h.champion ? '🏆' : h.allStar ? '⭐' : '', `season stage-${h.stage}`);
        bar.style.height = `${Math.max(14, h.ppg * 2)}px`;
        bar.title = `${STAGES[h.stage]}, age ${h.age}: ${h.ppg} points a game`;
        chart.append(bar);
      });
      box.append(chart, el('small', 'Points a game, season by season'));
    }
    return box;
  }

  // The full lessons, listed under the game with your best score as stars.
  function drawGyms() {
    const { career, best: scores } = Career.lessons();
    const mine = career === null || (player && career === player.id) ? scores : {};
    document.getElementById('gyms').replaceChildren(...Object.entries(Career.GYMS).map(([topic, gym], i) => {
      const stars = mine[topic] || 0;
      const row = el('span', '★'.repeat(stars) + '☆'.repeat(4 - stars), 'stars');
      row.setAttribute('role', 'img');
      row.setAttribute('aria-label', `${stars} of 4 stars`);
      const link = el('a', '', stars === 4 ? 'level done' : 'level', el('span', `DAY ${i + 1}`, 'level-day'), el('span', gym.icon, 'tile-icon'), el('strong', gym.name), row);
      link.href = `${topic}.html`;
      return link;
    }));
  }

  function refresh() {
    if (player) arena.setPlayer(player);
    drawHud();
    drawGyms();
    document.getElementById('career-stats').replaceChildren(...(player ? [playerCard(), timeline()] : []));
    if (player) before = { ...player };
  }

  function show(...scene) {
    panel.replaceChildren(...scene);
    refresh();
    const title = panel.querySelector('h2');
    if (title && !firstScene) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
    firstScene = false;
  }

  function start() {
    player = null;
    match = null;
    let position = 'Guard';
    const draft = { stage: 'hs', number: Math.floor(Math.random() * 99) + 1, skin: 2 };
    arena.rest();
    arena.setPlayer(draft);
    const name = el('input');
    name.id = 'name'; name.maxLength = 16; name.placeholder = 'Rookie';
    const number = el('input');
    number.id = 'number'; number.type = 'number'; number.min = 0; number.max = 99; number.value = draft.number;
    number.addEventListener('input', () => {
      draft.number = Math.max(0, Math.min(99, Math.round(Number(number.value)) || 0));
      arena.setPlayer(draft);
    });
    const nameLabel = el('label', 'Player name', '', name);
    const numberLabel = el('label', 'Jersey number', '', number);
    const swatches = SKIN.map((colour, i) => {
      const b = button('', () => {
        draft.skin = i;
        arena.setPlayer(draft);
        swatches.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      }, 'swatch');
      b.style.background = colour;
      b.setAttribute('aria-label', `Skin tone ${i + 1}`);
      b.setAttribute('aria-pressed', String(i === draft.skin));
      return b;
    });
    const tiles = Object.entries(POSITIONS).map(([key, [icon, note]]) => {
      const t = tile(icon, key, note, () => {
        position = key;
        tiles.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
      });
      t.setAttribute('aria-pressed', String(key === position));
      return t;
    });
    const go = button('START CAREER', () => {
      player = Game.newPlayer(name.value.trim(), position);
      Object.assign(player, { number: draft.number, skin: draft.skin, history: [], decks: {}, id: Date.now(), claimed: {} });
      Career.beginCareer(player.id);
      before = { ...player };
      Career.save(player);
      chooseFocus();
    }, 'primary big');
    show(el('h2', 'Create your player'), el('div', '', 'maker', nameLabel, numberLabel, el('div', '', 'swatches', ...swatches)),
      el('div', '', 'tiles', ...tiles), actions(go), el('p', best() ? `🏆 Best legacy score: ${best()}` : ''));
  }

  // Adds what you earned on the lesson pages since you were last here.
  function claimLessons() {
    const earned = Career.unclaimed(player).map(({ topic, count }) => {
      const gym = Career.GYMS[topic];
      player.claimed[topic] = (player.claimed[topic] || 0) + count;
      player.cloudPoints += count * 10;
      Game.apply(player, { [gym.stat]: count });
      return `${gym.icon} ${gym.name} lesson: +${count} ${gym.statName}, +${count * 10} cloud points`;
    });
    if (earned.length) Career.save(player);
    return earned;
  }

  function chooseFocus() {
    if (player.over) return finish();
    match = null;
    arena.rest();
    const earned = claimLessons();
    const tiles = Game.focusChoices(player).map(([key, f]) =>
      tile(LOOK[key][0], f.label, `${f.topic} · boosts ${LOOK[key][1]}`, () => coach(key)));
    show(el('h2', 'Pick your training'), ...earned.map((t) => el('p', t, 'earned')), el('div', '', 'actions tiles', ...tiles),
      el('p', '', 'restart', button('Restart career', confirmRestart, 'quiet')));
  }

  function confirmRestart() {
    show(el('h2', `End ${player.name}'s career and start again?`), el('p', 'Your best legacy score is kept.'),
      actions(button('Keep playing', chooseFocus, 'primary'), button('Start again', start)));
  }

  // Deals questions like a deck of cards, so none repeats until all are used.
  function draw(topic) {
    if (!player.decks[topic] || player.decks[topic].length === 0) player.decks[topic] = shuffle(QUESTIONS[topic]);
    return player.decks[topic].pop();
  }

  function coach(focusKey) {
    const { topic } = Game.FOCUS[focusKey];
    const cards = Array.from({ length: Game.QUESTIONS_PER_SEASON }, () => draw(topic));
    show(el('h2', 'Coach has the game plan'),
      el('div', '', 'coach', el('span', '🧢', 'coach-face'), el('ul', '', 'lesson-card', ...cards.map((c) => el('li', c[3])))),
      actions(button('TIP OFF', () => tipOff(focusKey, cards), 'primary big')));
  }

  // The last three possessions of a tied game
  function tipOff(focusKey, cards) {
    const tied = player.stage === 'hs' ? 58 : player.stage === 'college' ? 71 : 98;
    match = { rival: pickOne(RIVALS[player.stage]), us: tied, them: tied };
    let correct = 0;
    let shots = 0;
    const play = (i) => {
      const [question, options, why] = cards[i];
      Arena.possession({
        arena, panel, question, options, why,
        heading: el('p', `Final minute · possession ${i + 1} of ${cards.length}`, 'eyebrow'),
        topic: Game.FOCUS[focusKey].topic,
        skill: player.shooting,
        nextLabel: i + 1 < cards.length ? 'NEXT PLAY' : 'FINAL BUZZER',
        onAnswer: (right) => { if (right) correct += 1; },
        onEnd: ({ made }) => {
          if (made) { shots += 1; match.us += 3; }
          match.them += pickOne([0, 0, 2, 2, 3]);
          if (i + 1 < cards.length) { drawHud(); play(i + 1); } else buzzer(focusKey, correct, shots);
        }
      });
    };
    refresh();
    play(0);
  }

  function buzzer(focusKey, correct, shots) {
    if (match.us === match.them) match.us += shots >= 2 ? 1 : -1; // overtime
    const won = match.us > match.them;
    Game.apply(player, { hype: shots * 2 + (won ? 3 : -2) });
    if (won) arena.celebrate('YOU WIN!'); else arena.rest();
    show(el('p', `You ${match.us} · ${match.rival} ${match.them}`, 'eyebrow'), el('h2', won ? 'You win the big game!' : 'You lose a close one.'),
      el('p', `${shots} of 3 shots made. ${correct} of 3 questions right, +${correct * 10} cloud points.`),
      actions(button('Continue', () => runEvent(focusKey, correct), 'primary')));
  }

  function runEvent(focusKey, correct) {
    const event = Game.pickEvent(player);
    match = null;
    arena.rest();
    show(el('p', '💬 Off the court', 'eyebrow'), el('h2', event.text), actions(...event.choices.map(([label, change]) =>
      button(label, () => { Game.apply(player, change); season(focusKey, correct); }))));
  }

  function season(focusKey, correct) {
    const { stage, age } = player;
    const line = Game.playSeason(player, focusKey, correct);
    player.history.push({ stage, age, ppg: line.ppg, champion: line.champion, allStar: line.allStar });
    const message = Game.advance(player);
    Career.save(player);

    const number = (value, name) => el('div', '', '', el('b', String(value)), el('span', name));
    const board = el('div', '', 'scoreboard', number(line.ppg, 'points'), number(line.rpg, 'rebounds'), number(line.apg, 'assists'));
    const badges = el('div', '', 'badges');
    if (line.champion) badges.append(el('span', '🏆 Champions!', 'gold'));
    if (line.allStar) badges.append(el('span', '⭐ All-Star', 'gold'));
    if (line.injured) badges.append(el('span', '🩹 Injured', 'hurt'));
    show(el('p', `${STAGES[stage]} season, age ${age}`, 'eyebrow'), el('h2', line.champion ? 'You won the championship!' : 'Season results'),
      board, badges, el('p', message), actions(...nextSteps()));
    if (line.champion) arena.celebrate('CHAMPIONS!');
  }

  // What you can do between seasons. Also used when you come back to a saved career.
  function nextSteps() {
    const carryOn = () => { player.awaiting = null; Career.save(player); chooseFocus(); };
    if (player.over) return [button('See your legacy', finish, 'primary')];
    if (player.awaiting === 'declare') {
      return [
        button('Enter the draft', () => {
          player.awaiting = null;
          const message = Game.draft(player);
          Career.save(player);
          show(el('p', '🎤 Draft night', 'eyebrow'), el('h2', message), actions(button('Start your first pro season', chooseFocus, 'primary')));
          if (player.stage === 'nba') arena.celebrate('DRAFTED!');
        }, 'primary'),
        button('Stay in school', carryOn)];
    }
    if (player.awaiting === 'retire') {
      return [
        button('One more season', carryOn, 'primary'),
        button('Retire', () => { player.awaiting = null; player.over = true; Career.save(player); finish(); })];
    }
    return [button('Next season', chooseFocus, 'primary')];
  }

  function finish() {
    claimLessons();
    const result = Game.legacy(player);
    saveBest(result.score);
    const facts = el('ul', '', 'legacy', ...[
      `☁️ ${player.cloudPoints} cloud points, ${player.correct} of ${player.answered} game questions right`,
      `🏀 ${player.nbaSeasons} NBA seasons, ${result.avg} points a game`,
      `🏆 ${player.rings} championships · ⭐ ${player.allStars} All-Star picks`,
      `💰 $${player.money}M earned`].map((t) => el('li', t)));
    show(el('p', 'Career over', 'eyebrow'), el('h2', result.title),
      el('p', `Legacy score ${result.score} (best ${best()})`, 'legacy-score'), facts, actions(button('Start a new career', start, 'primary')));
    if (player.rings) arena.celebrate(result.title.toUpperCase()); else arena.rest();
  }

  function resume() {
    player = Career.load();
    if (!player) return start();
    before = { ...player };
    if (player.awaiting) {
      return show(el('h2', player.awaiting === 'declare' ? 'Enter the draft or stay in school?' : 'Keep playing or retire?'), actions(...nextSteps()));
    }
    chooseFocus();
  }

  resume();
}
