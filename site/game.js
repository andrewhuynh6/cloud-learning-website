// Basketball career simulator. The rules come first, the screen code is at the bottom.
const Game = (() => {
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const roll = (lo, hi) => lo + Math.random() * (hi - lo);

  const FOCUS = {
    shoot:  { label: 'Shooting practice', skill: 'shooting', health: -5 },
    weights:{ label: 'Weight room', skill: 'athleticism', health: -8 },
    film:   { label: 'Study game film', skill: 'iq', health: 0 },
    class:  { label: 'Hit the books', skill: 'iq', health: 0, grades: 15, school: true },
    rest:   { label: 'Rest and recover', health: 30 },
    brand:  { label: 'Build your name', health: -2, hype: 10, grades: -6 }
  };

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
      rings: 0, allStars: 0, nbaSeasons: 0, nbaPoints: 0, tryouts: 0,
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
  function playSeason(p, focusKey) {
    const f = FOCUS[focusKey];
    if (f.skill) apply(p, { [f.skill]: (p.age <= 25 ? roll(3.5, 6.5) : roll(1, 3)) * (focusKey === 'class' ? 0.3 : 1) });
    apply(p, { health: f.health, grades: f.grades || 0, hype: f.hype || 0 });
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
    const title = !p.nbaSeasons ? 'Never reached the NBA' : score >= 1300 ? 'Hall of Famer'
      : score >= 800 ? 'Franchise star' : score >= 350 ? 'Solid pro' : 'Role player';
    return { score, title, avg: +avg.toFixed(1) };
  }

  return { FOCUS, newPlayer, rating, apply, focusChoices, pickEvent, playSeason, draft, advance, legacy };
})();

if (typeof module !== 'undefined') module.exports = Game;

if (typeof document !== 'undefined') {
  const screen = document.getElementById('game');
  const STAGES = { hs: 'High school', college: 'College', gleague: 'G League', nba: 'NBA' };
  let player, news = [];

  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const button = (text, onClick) => {
    const b = el('button', text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  };
  const best = () => { try { return Number(localStorage.getItem('best-career')) || 0; } catch { return 0; } };
  const saveBest = (score) => { try { localStorage.setItem('best-career', Math.max(best(), score)); } catch { /* blocked */ } };

  function show(...nodes) {
    screen.replaceChildren(...nodes);
  }

  function statsBar() {
    const box = el('div', '', 'stats');
    const items = [['Shooting', player.shooting], ['Athleticism', player.athleticism], ['Basketball IQ', player.iq],
      ['Health', player.health], ['Hype', player.hype]];
    if (player.stage === 'hs' || player.stage === 'college') items.push(['Grades', player.grades]);
    for (const [name, value] of items) {
      const row = el('label', `${name} ${Math.round(value)}`);
      const meter = el('meter');
      meter.min = 0; meter.max = 100; meter.value = value;
      row.append(meter);
      box.append(row);
    }
    return box;
  }

  function header() {
    const money = player.money ? ` · $${player.money}M earned` : '';
    return el('p', `${player.name} · ${player.position} · age ${player.age} · ${STAGES[player.stage]}, season ${player.stage === 'nba' ? player.nbaSeasons + 1 : player.year}${money}`, 'eyebrow');
  }

  const actions = (...buttons) => { const d = el('div', '', 'actions'); d.append(...buttons); return d; };
  const newsBox = () => { const d = el('div', '', 'news'); news.forEach((n) => d.append(el('p', n))); return d; };

  function start() {
    const form = el('form', '', 'start');
    const name = el('input'); name.id = 'name'; name.maxLength = 24; name.placeholder = 'Your player';
    const pos = el('select'); pos.id = 'pos';
    ['Guard', 'Forward', 'Center'].forEach((p) => pos.append(el('option', p)));
    const nameLabel = el('label', 'Name'); nameLabel.htmlFor = 'name';
    const posLabel = el('label', 'Position'); posLabel.htmlFor = 'pos';
    const go = el('button', 'Start freshman year'); go.type = 'submit';
    form.append(nameLabel, name, posLabel, pos, go);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      player = Game.newPlayer(name.value.trim(), pos.value);
      news = ['You are 14 and you just made the high school team.'];
      chooseFocus();
    });
    show(form, el('p', best() ? `Best career so far: ${best()} points.` : ''));
  }

  function chooseFocus() {
    if (player.over) return finish();
    const choices = Game.focusChoices(player).map(([key, f]) => button(f.label, () => runEvent(key)));
    show(header(), newsBox(), statsBar(), el('h2', 'What do you work on this season?'), actions(...choices));
  }

  function runEvent(focusKey) {
    const event = Game.pickEvent(player);
    const choices = event.choices.map(([label, change]) => button(label, () => {
      Game.apply(player, change);
      season(focusKey);
    }));
    show(header(), statsBar(), el('h2', event.text), actions(...choices));
  }

  function season(focusKey) {
    const stage = STAGES[player.stage];
    const line = Game.playSeason(player, focusKey);
    news = [`${stage} season: ${line.ppg} points, ${line.rpg} rebounds, ${line.apg} assists a game.`];
    if (line.injured) news.push('An injury cost you part of the season.');
    if (line.champion) news.push('Your team won the championship!');
    if (line.allStar) news.push('You were named an All-Star.');
    const message = Game.advance(player);
    if (message) news.push(message);
    if (player.over) return finish();
    if (player.awaiting === 'declare') {
      return show(header(), newsBox(), statsBar(), el('h2', 'Enter the draft or stay in school?'), actions(
        button('Declare for the draft', () => { player.awaiting = null; news = [Game.draft(player)]; chooseFocus(); }),
        button('Stay one more year', () => { player.awaiting = null; chooseFocus(); })));
    }
    if (player.awaiting === 'retire') {
      return show(header(), newsBox(), statsBar(), el('h2', 'Keep playing or retire?'), actions(
        button('One more season', () => { player.awaiting = null; chooseFocus(); }),
        button('Retire', () => { player.awaiting = null; player.over = true; finish(); })));
    }
    chooseFocus();
  }

  function finish() {
    const result = Game.legacy(player);
    saveBest(result.score);
    const summary = el('ul');
    [`${player.nbaSeasons} NBA seasons, ${result.avg} points a game`, `${player.rings} championships, ${player.allStars} All-Star picks`,
      `$${player.money}M earned`, `Legacy score ${result.score} (best ${best()})`].forEach((t) => summary.append(el('li', t)));
    show(newsBox(), el('h2', `${player.name}: ${result.title}`), summary, actions(button('Start a new career', start)));
  }

  start();
}
