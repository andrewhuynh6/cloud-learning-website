// The app: screens, menus and the flow of a career. Rules live in game.js, the picture in court.js.
const panel = document.getElementById('panel');
const stage = document.getElementById('stage');
const court = Court.mount(stage);

const STAGES = { hs: 'High school', college: 'College', gleague: 'G League', nba: 'NBA' };
const LEVEL = { hs: 0, college: 1, gleague: 2, nba: 2 };
const LEVEL_NAMES = ['High school', 'College', 'Pro'];
const TOPICS = Object.keys(COURSE);
const STATS = [['shooting', 'Shooting', ''], ['athleticism', 'Athletic', ''], ['iq', 'IQ', ''], ['health', 'Health', 'g'], ['hype', 'Hype', 'b'], ['grades', 'Grades', 'b']];
const STAT_NAMES = { shooting: 'shooting', athleticism: 'athleticism', iq: 'IQ', hype: 'hype' };
const TRAINS = { compute: 'shooting', storage: 'athleticism', networking: 'iq', permissions: 'iq', basics: 'hype', cost: 'hype' };
const RIVALS = { hs: ['EASTSIDE', 'LINCOLN', 'HARBOUR', 'NORTHVIEW'], college: ['TECH', 'STATE', 'COASTAL', 'SUMMIT'], gleague: ['RAPID CITY', 'BAYOU', 'IRON TOWN'], nba: ['CHICAGO', 'BOSTON', 'MIAMI', 'DENVER', 'TORONTO'] };
const COACH = { kit: 'coach', skin: 1, hair: 5, colour: 4 };
let player = Career.load();
let flow = 0; // goes up when you leave a screen, so old timers and shots can't pull you back

// ---------- Building blocks
const el = (tag, className = '', ...kids) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...kids.filter((k) => k !== null && k !== undefined));
  return node;
};
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

let shownAt = 0;
function show(style, ...nodes) {
  panel.className = style;
  panel.replaceChildren(...nodes.filter(Boolean));
  panel.scrollTop = 0;
  shownAt = performance.now();
  const first = panel.querySelector('button.main, .menu button');
  if (first && !panel.querySelector('input, textarea')) first.focus({ preventScroll: true });
}
function press(label, act, { className = '', note = '', key = '' } = {}) {
  const b = el('button', className, label, note ? el('small', '', note) : null);
  b.type = 'button';
  if (key) b.dataset.key = key;
  b.addEventListener('click', () => {
    if (performance.now() - shownAt < 160) return; // a double tap must not skip a screen
    Court.SOUND.tap();
    act();
  });
  return b;
}
// Shows some content with a list of choices, and waits for one.
const choose = (style, content, options, two = false) => new Promise((resolve) => {
  const mine = flow;
  show(style, ...content, el('div', `menu${two ? ' two' : ''}`, ...options.map((o, i) =>
    press(o.label, () => { if (mine === flow) resolve(o.value ?? i); }, o))));
});
const go = (label, className = 'main') => [{ label, className, value: true }];
const wait = (ms) => new Promise((resolve) => { const mine = flow; setTimeout(() => { if (mine === flow) resolve(); }, ms); });

const look = (kit) => ({ kit: kit || player.stage, skin: player.skin, hair: player.hair, colour: player.colour, number: player.number });
const says = (who, name, text, ...more) => el('div', 'say', Art.portrait(who), el('div', '', el('h3', '', name), el('p', '', text), ...more));
const coachSays = (text, ...more) => says(COACH, 'COACH', text, ...more);

function hud(...extra) {
  stage.querySelectorAll('.hud, .bug, .logo').forEach((n) => n.remove());
  if (!player) return;
  const year = player.stage === 'nba' ? `Season ${player.nbaSeasons + 1}` : `Year ${player.year}`;
  const mute = press(Court.soundOn() ? 'Sound on' : 'Sound off', () => { Career.write('sound', Court.soundOn() ? 'off' : 'on'); mute.textContent = Court.soundOn() ? 'Sound on' : 'Sound off'; });
  stage.append(el('div', 'hud',
    el('div', 'name-tag', el('b', '', String(Math.round(Game.rating(player)))), el('span', '', player.name, el('small', '', player.over ? 'Retired' : `${STAGES[player.stage]}, ${year}`))),
    el('div', '', mute, ...extra)));
}
const leave = (label = 'Leave', to = home) => press(label, to);
function scoreBug(game) {
  stage.querySelectorAll('.bug').forEach((n) => n.remove());
  court.score(game.us, game.them);
  stage.append(el('div', 'bug', el('span', 'us', 'YOU'), el('b', '', String(game.us)), el('b', '', String(game.them)), el('span', 'them', game.rival), el('span', 'clock', game.clock)));
}

// ---------- Questions, and remembering which ones you missed
const BANK = {};
for (const topic of TOPICS) {
  COURSE[topic].levels.forEach((level, n) => level.questions.forEach((q, i) => { BANK[`${topic}-${n}-${i}`] = { topic, level: n, q }; }));
  (QUESTIONS[topic] || []).forEach((q, i) => { BANK[`${topic}-w-${i}`] = { topic, level: 0, warmup: true, q }; });
}
const known = () => { const k = Career.know(); return Object.keys(BANK).filter((id) => k[id] && k[id].streak >= 2).length; };
const missed = () => { const k = Career.know(); return Object.keys(BANK).filter((id) => k[id] && k[id].streak === 0).sort((a, b) => k[a].at - k[b].at); };

// Three questions for a game: one you missed before (if any), then the ones you know least.
function gameQuestions(topic, level) {
  const k = Career.know();
  const old = missed().filter((id) => BANK[id].level <= level).slice(0, 1);
  const rank = (id) => (k[id] ? k[id].streak + 1 : 0) + (BANK[id].warmup ? 0.5 : 0);
  const fresh = shuffle(Object.keys(BANK).filter((id) => BANK[id].topic === topic && BANK[id].level === level && !old.includes(id))).sort((a, b) => rank(a) - rank(b));
  return [...fresh.slice(0, Game.QUESTIONS_PER_SEASON - old.length), ...old].map((id) => ({ id, again: old.includes(id) }));
}

// Asks one question, then explains the answer. Gives back true or false.
async function ask({ id, again }, label, after) {
  const { topic, q: [question, choices, why] } = BANK[id];
  const order = shuffle([0, 1, 2]);
  const head = () => el('div', 'read', el('span', `tag${again ? ' red' : ''}`, again ? `You missed this one before: ${COURSE[topic].title}` : label), el('h3', '', question));
  const picked = await choose('', [head()], order.map((n, i) => ({ label: choices[n], value: n, key: 'ABC'[i] })));
  const right = picked === 0;
  Career.answered(id, right);
  Court.SOUND[right ? 'right' : 'wrong']();
  const list = el('div', 'menu', ...order.filter((n) => n === 0 || n === picked).map((n) => {
    const b = el('button', n === 0 ? 'right' : 'wrong', choices[n]);
    b.disabled = true;
    b.dataset.key = 'ABC'[order.indexOf(n)];
    return b;
  }));
  const verdict = el('div', 'read', el('span', `tag ${right ? 'green' : 'red'}`, right ? 'Correct' : 'Not quite. It will come back until you know it.'), el('h3', '', question), list, el('p', '', why));
  return { right, next: await choose('', [verdict], after(right), after(right).length > 1) };
}

// ---------- Shooting
const shootOnce = (options) => new Promise((resolve) => {
  const mine = flow;
  court.shoot(options, (made) => { if (mine === flow) resolve(made); });
  court.focus();
});
async function takeShot({ spot, open, scored }) {
  const skill = player ? player.shooting : 40;
  const guide = open ? 0.66 : 0.32, help = open ? 0.05 + skill / 1600 : 0.012 + skill / 6000;
  const chances = open ? 2 : 1;
  for (let tries = chances; tries > 0; tries -= 1) {
    show('strip', el('p', '', open ? 'Wide open. Drag back from the ball, aim, and let go.' : 'Hand in your face, so your aim sways. Aim high and time it.', window.matchMedia('(hover: hover)').matches ? ' (Keyboard: arrows, then Space.)' : ''));
    if (await shootOnce({ spot, guard: !open, guide, help, scored, again: tries < chances })) return true;
    if (tries > 1) { court.shout('REBOUND!'); await wait(700); }
  }
  return false;
}

// ---------- Reading a chapter
async function readChapter(topic, level, coached) {
  const chapter = COURSE[topic].levels[level];
  let page = 0;
  court.go('sky', { coach: true });
  while (page < chapter.pages.length) {
    court.picture(VISUALS[topic][level][page]);
    const [name, text] = chapter.pages[page];
    const options = [{ label: page === chapter.pages.length - 1 ? (coached ? 'I am ready to play' : 'Take the quiz') : 'Next', className: 'main', value: 1 }];
    if (page) options.push({ label: 'Back', value: -1 });
    const body = el('div', 'read', el('span', 'tag', `${COURSE[topic].title}: ${chapter.title}, ${page + 1} of ${chapter.pages.length}`), el('h2', '', name), el('p', '', text));
    page += await choose('lesson', [body], options, true);
  }
  player.read = { ...player.read, [`${topic}-${level}`]: true };
  if (player.id) Career.save(player);
}

// ---------- Title and making a player
function title() {
  flow += 1;
  court.go('street');
  if (player) court.dress(look('street'));
  const saved = player;
  player = null; hud(); player = saved;
  stage.append(el('div', 'logo', el('h1', '', el('span', '', 'ROAD TO THE'), 'LEAGUE')));
  const options = [];
  if (player) options.push(press(player.over ? `See ${player.name}'s career` : `Continue as ${player.name}`, player.over ? legacy : home, { className: 'main' }));
  options.push(press('New career', async () => {
    if (player && !player.over && await choose('', [says(look('street'), player.name, 'Starting over ends this career. What you know about cloud stays saved.')],
      [{ label: 'Keep my career', className: 'main', value: false }, { label: 'Start over', value: true }], true) === false) return title();
    create();
  }, { className: player ? '' : 'main' }));
  options.push(press('Playbook', playbook, { note: 'Every lesson, lab and interview question' }), press('How it works', about));
  show('', el('div', `menu two`, ...options));
}

function about() {
  flow += 1;
  show('', el('div', 'read', el('h2', '', 'How it works'),
    el('p', '', 'Your cloud knowledge is your game. Before each big game the coach teaches one topic. A right answer gets you an open shot. A wrong one gets you a defender.'),
    el('p', '', 'High school covers the fundamentals, college covers how things work inside, and the pros cover design, debugging and outages. Questions you miss keep coming back.'),
    el('p', '', 'Built by Andrew, a computing science student at SFU, in plain HTML, CSS and JavaScript. Teams are made up. Your progress is saved in this browser.')),
  el('div', 'menu', press('Back', title, { className: 'main' })));
}

function create() {
  flow += 1;
  hud();
  const draft = { name: '', position: 'Guard', skin: 2, hair: 0, colour: 0, number: 23, stage: 'hs' };
  const POSITIONS = ['Guard', 'Forward', 'Center'], START = { Guard: 'Starts with better shooting.', Forward: 'Starts a little better at everything.', Center: 'Starts bigger and stronger.' };
  player = null; hud();
  court.go('locker');
  const dress = () => court.dress({ kit: 'hs', skin: draft.skin, hair: draft.hair, colour: draft.colour, number: draft.number });
  const step = (label, get, move) => {
    const out = el('output', '', get());
    const change = (by) => { move(by); out.textContent = get(); dress(); tip.textContent = START[draft.position]; };
    const less = press('<', () => change(-1)), more = press('>', () => change(1));
    less.setAttribute('aria-label', `${label}: previous`); more.setAttribute('aria-label', `${label}: next`);
    return el('div', 'step', el('span', '', label), less, out, more);
  };
  const turn = (key, count) => (by) => { draft[key] = (draft[key] + by + count) % count; };
  const tip = el('p', 'quiet', START.Guard);
  const name = el('input');
  Object.assign(name, { type: 'text', maxLength: 14, placeholder: 'Your name', autocomplete: 'off' });
  name.setAttribute('aria-label', 'Name');
  dress();
  show('', el('h2', '', 'Make your player'),
    el('div', 'steps', name,
      step('Position', () => draft.position, (by) => { draft.position = POSITIONS[(POSITIONS.indexOf(draft.position) + by + 3) % 3]; }),
      step('Skin', () => `${draft.skin + 1} of 5`, turn('skin', 5)),
      step('Hair', () => Art.HAIRCUTS[draft.hair], turn('hair', 6)),
      step('Hair colour', () => `${draft.colour + 1} of 5`, turn('colour', 5)),
      step('Number', () => String(draft.number), turn('number', 100))),
    tip,
    el('div', 'menu two', press('Start high school', () => {
      const { skin, hair, colour, number } = draft;
      player = Object.assign(Game.newPlayer(name.value.trim(), draft.position), { skin, hair, colour, number, id: String(Date.now()), history: [], paid: {}, read: {} });
      Career.save(player);
      home();
    }, { className: 'main' }), press('Back', () => { player = Career.load(); title(); })));
}

// ---------- Locker room
function statBars() {
  const inSchool = player.stage === 'hs' || player.stage === 'college';
  return el('div', 'stats', ...STATS.filter(([key]) => key !== 'grades' || inSchool).map(([key, label, tone]) => {
    const pips = el('div', `pips ${tone}`, ...Array.from({ length: 20 }, (_, i) => el('i', i < Math.round(player[key] / 5) ? 'on' : '')));
    return el('div', 'stat', el('span', '', label), pips, el('span', '', String(Math.round(player[key]))));
  }));
}
function home() {
  flow += 1;
  if (!player) return title();
  if (player.over) return legacy();
  court.go('locker'); court.dress(look()); hud();
  if (player.awaiting) return crossroads();
  const back = missed().length;
  show('', el('div', 'card',
    el('div', '', el('h2', '', 'Locker room'), statBars(),
      el('p', 'quiet ui', `Cloud: you know ${known()} of ${Object.keys(BANK).length} questions. ${plural(player.cloudPoints, 'point')}.`)),
    el('div', 'menu',
      press('Play the season', season, { className: 'main' }),
      press('Playbook', playbook, { note: 'Lessons, labs, interviews' }),
      press('Film room', filmRoom, { note: back ? `${plural(back, 'question')} to fix` : 'Nothing to fix' }),
      press('Career stats', records), press('Main menu', title))));
}
async function records() {
  flow += 1;
  const rows = player.history.slice(-8).map((h) => el('li', '', String(h)));
  await choose('', [el('div', 'read', el('h2', '', 'Career stats'),
    el('p', '', `${plural(player.rings, 'championship')}, ${plural(player.allStars, 'All-Star season')}, $${player.money}M earned, ${player.correct} of ${player.answered} questions right in games.`),
    rows.length ? el('ul', '', ...rows) : el('p', 'quiet', 'Play a season and it will be listed here.'))], go('Back'));
  home();
}

// ---------- A season
async function season() {
  flow += 1;
  const level = LEVEL[player.stage];
  hud(leave());
  const choices = Game.focusChoices(player).map(([key, f]) => ({
    label: f.label, value: key,
    note: `${COURSE[f.topic].title}: ${COURSE[f.topic].levels[level].title}. Builds ${key === 'class' ? 'grades and IQ' : key === 'rest' ? 'health' : key === 'brand' ? 'hype' : STAT_NAMES[f.skill]}.`
  }));
  const focus = await choose('', [coachSays('What are we working on this year?')], choices, true);
  const topic = Game.FOCUS[focus].topic;

  court.go(player.stage, { coach: true }); court.dress(look());
  let study = true;
  if ((player.read || {})[`${topic}-${level}`]) study = await choose('', [coachSays(`We covered "${COURSE[topic].levels[level].title}" already. Want to run it back before the game?`)], [{ label: 'Go to the game', className: 'main', value: false }, { label: 'Teach me again', value: true }], true);
  if (study) await readChapter(topic, level, true);

  const tie = { hs: 58, college: 71, gleague: 96, nba: 98 }[player.stage];
  const game = { us: tie, them: tie, rival: pickOne(RIVALS[player.stage]), clock: 'Q4 1:12' };
  court.go(player.stage, { live: true }); court.dress(look()); scoreBug(game);
  court.shout('GAME TIME');
  await choose('', [coachSays(`Tied with ${game.rival}, a minute left. Three possessions, and they all go through you.`)], go('Take the ball'));

  let correct = 0;
  const clocks = ['Q4 1:12', 'Q4 0:47', 'Q4 0:21'];
  const fixed = [];
  for (const [i, item] of gameQuestions(topic, level).entries()) {
    game.clock = clocks[i]; scoreBug(game);
    court.place(104, false);
    const { right, next } = await ask(item, `Possession ${i + 1} of 3`, (ok) => [
      { label: ok ? 'Shoot the open 2' : 'Force a 2', className: 'main', value: 2 }, { label: ok ? 'Pull up for 3' : 'Force a 3', value: 3 }]);
    if (right) correct += 1;
    if (right && item.again) fixed.push(item.id);
    await takeShot({ spot: next === 3 ? 140 : pickOne([72, 104]), open: right, scored: () => { game.us += next; scoreBug(game); } });
    const theirs = pickOne([0, 0, 2, 2, 3]);
    show('strip', el('p', '', `${game.rival} brings it back up. You are on defence.`));
    await new Promise((resolve) => {
      const mine = flow;
      court.rival(theirs === 3 ? 140 : 96, theirs > 0, () => { if (mine === flow) { game.them += theirs; scoreBug(game); } }, () => { if (mine === flow) resolve(); });
    });
  }
  if (game.us === game.them) {
    game.clock = 'Q4 0:03'; scoreBug(game); court.place(104, false);
    await choose('', [coachSays('Still tied. Three seconds. You know what to do.')], go('Take the last shot'));
    if (!await takeShot({ spot: 104, open: false, scored: () => { game.us += 2; scoreBug(game); } })) game.them += 1;
  }
  game.clock = 'FINAL'; scoreBug(game);
  const won = game.us > game.them;
  if (won) { court.party('YOU WIN!'); Game.apply(player, { hype: 5 }); } else court.mope();
  await choose('', [coachSays(`${won ? 'That is how you close a game.' : 'It happens. We learn from the tape.'} You got ${correct} of 3 cloud questions right.${fixed.length ? ' And you fixed one you used to miss.' : ''}`)], go('Finish the season'));

  court.go('locker'); court.dress(look()); hud();
  const start = Object.fromEntries(STATS.map(([key]) => [key, player[key]]));
  const event = Game.pickEvent(player);
  const pick = await choose('', [says(look(), player.name.toUpperCase(), event.text)], event.choices.map(([label]) => ({ label })), true);
  Game.apply(player, event.choices[pick][1]);

  const was = player.stage, wasYear = player.stage === 'nba' ? player.nbaSeasons + 1 : player.year;
  const line = Game.playSeason(player, focus, correct);
  player.history.push(`${STAGES[was]} ${wasYear}: ${line.ppg} points, ${line.rpg} rebounds, ${line.apg} assists${line.champion ? ', champion' : ''}`);
  const news = Game.advance(player);
  Career.save(player);
  const changes = STATS.filter(([key]) => key !== 'grades' || was === 'hs' || was === 'college')
    .map(([key, label]) => [label, Math.round(player[key]) - Math.round(start[key])]).filter(([, n]) => n);
  await newspaper(line, was, wasYear, news, won, game, changes);
  home();
}

async function newspaper(line, was, year, news, won, game, changes = []) {
  const N = player.name.toUpperCase();
  const headline = line.champion ? `${N} WINS IT ALL` : line.allStar ? `${N} IS AN ALL-STAR` : line.injured ? `${N} HURT, SEASON CUT SHORT`
    : line.ppg >= 25 ? `NOBODY CAN GUARD ${N}` : won ? `${N} SINKS ${game.rival}` : line.ppg >= 14 ? `${N} KEEPS CLIMBING` : `${N} STILL LEARNING`;
  if (line.champion) { court.go(was); court.dress(look(was)); hud(); court.party('CHAMPIONS!'); }
  const stat = (n, label) => el('div', '', el('b', '', String(n)), label);
  await choose('', [el('div', 'paper', el('div', 'mast', el('span', '', 'THE DAILY REBOUND'), el('span', '', `${STAGES[was]}, ${was === 'nba' ? 'season' : 'year'} ${year}`)),
    el('h2', '', headline),
    el('p', '', news || (line.injured ? 'An injury slowed things down. Rest would help.' : 'Another year of work is in the books.')),
    el('div', 'line', stat(line.ppg, 'points'), stat(line.rpg, 'rebounds'), stat(line.apg, 'assists'))),
    el('p', 'ui changes', ...changes.map(([label, n]) => el('span', n > 0 ? 'up' : 'down', `${label} ${n > 0 ? '+' : ''}${n}`)))], go(player.over ? 'See my legacy' : 'Next year'));
}

// Declaring for the draft, or deciding to retire
async function crossroads() {
  const drafting = player.awaiting === 'declare';
  const yes = await choose('', [drafting
    ? coachSays(`You are rated ${Math.round(Game.rating(player))}. Scouts like about 65 and up. Stay in school, or enter the draft?`)
    : coachSays('You have had a long run. One more season, or walk away?')],
  drafting ? [{ label: 'Stay in college', value: false }, { label: 'Enter the draft', value: true }] : [{ label: 'One more season', value: false }, { label: 'Retire', value: true }], true);
  player.awaiting = null;
  if (yes && drafting) {
    const news = Game.draft(player);
    Career.save(player);
    court.go(player.stage); court.dress(look()); hud();
    if (player.stage === 'nba') court.party('DRAFTED!');
    await choose('', [says(look(), player.name.toUpperCase(), news)], go('Let\'s go'));
  } else if (yes) player.over = true;
  Career.save(player);
  home();
}

async function legacy() {
  flow += 1;
  const end = Game.legacy(player);
  court.go(player.nbaSeasons ? 'nba' : 'street'); court.dress(look(player.nbaSeasons ? 'nba' : 'street')); hud();
  if (player.nbaSeasons) court.party('WHAT A CAREER');
  const best = Math.max(end.score, Number(Career.read('best-career')) || 0);
  Career.write('best-career', String(best));
  const next = await choose('', [el('div', 'read', el('span', 'tag', `Legacy score ${end.score}. Your best is ${best}.`), el('h2', '', end.title),
    el('p', '', `${plural(player.nbaSeasons, 'NBA season')}, ${end.avg} points a game, ${plural(player.rings, 'championship')}, ${plural(player.allStars, 'All-Star season')}. You know ${known()} of ${Object.keys(BANK).length} cloud questions, and that carries into your next career.`))],
  [{ label: 'New career', className: 'main', value: create }, { label: 'Playbook', value: playbook }, { label: 'Main menu', value: title }], true);
  next();
}

// ---------- Playbook: the whole course, open at any time
const best = (topic, level) => { const k = Career.know(); return [0, 1, 2, 3].filter((i) => (k[`${topic}-${level}-${i}`] || {}).streak > 0).length; };
const marks = (on, of) => { const n = el('span', 'balls', ...Array.from({ length: of }, (_, i) => el('i', i < on ? 'on' : ''))); n.setAttribute('role', 'img'); n.setAttribute('aria-label', `${on} of ${of}`); return n; };
const backHome = () => (player ? home() : title());

function openBook() {
  flow += 1;
  court.go('locker'); if (player) court.dress(look()); hud();
}
function playbook() {
  openBook();
  show('book', el('h2', '', 'Playbook'), el('p', '', 'Six topics, three levels each. Start at the top and read before you shoot.'),
    el('div', 'rows', ...TOPICS.map((t) => {
      const b = press('', () => topicPage(t));
      b.append(el('span', '', COURSE[t].title, el('small', '', `Builds ${STAT_NAMES[TRAINS[t]]}`)), marks([0, 1, 2].filter((l) => best(t, l) === 4).length, 3));
      return b;
    })),
    el('div', 'menu two', press('The Finals', () => interviewPage('final'), { note: 'Design a whole system' }), press('Back', backHome)));
}
function topicPage(topic) {
  openBook();
  const c = COURSE[topic];
  show('book', el('h2', '', c.title),
    el('div', 'menu', ...c.levels.map((l, n) => {
      const b = press('', () => drill(topic, n), { className: n === 0 && best(topic, 0) < 4 ? 'main' : '' });
      b.append(l.title, el('small', '', `${LEVEL_NAMES[n]} level, ${best(topic, n)} of 4 right`));
      return b;
    })),
    el('section', 'part read', el('h3', '', 'Try it on your own computer'), el('p', '', c.lab[0]), el('pre', '', c.lab[1])),
    el('div', 'menu two', press('Interview practice', () => interviewPage(topic), { note: c.interview[0] }), press('All topics', playbook)),
    el('section', 'part read', el('p', '', 'Go deeper: ', Object.assign(el('a', '', 'read the official AWS guide'), { href: c.docs, target: '_blank', rel: 'noopener' }))));
}

// Read a chapter, then answer four questions with a shot after each
async function drill(topic, level) {
  flow += 1;
  const guest = !player;
  if (guest) player = Object.assign(Game.newPlayer('Rookie', 'Guard'), { skin: 2, hair: 0, colour: 0, number: 0, paid: {}, history: [] });
  const quit = () => { if (guest) player = Career.load(); topicPage(topic); };
  const place = ['hs', 'college', 'nba'][level];
  court.go(place, { coach: true }); court.dress(look(place)); hud(leave('Leave', quit));
  await readChapter(topic, level, false);
  court.go(place); let right = 0, made = 0;
  for (let i = 0; i < 4; i += 1) {
    court.place(104, false);
    const a = await ask({ id: `${topic}-${level}-${i}` }, `Question ${i + 1} of 4`, (ok) => [{ label: ok ? 'Take the open shot' : 'Take the guarded shot', className: 'main', value: 1 }, { label: 'Skip the shot', value: 0 }]);
    if (a.right) right += 1;
    if (a.next && await takeShot({ spot: pickOne([72, 104, 140]), open: a.right })) made += 1;
  }
  // Each level pays out once per career, and only for improvement
  const key = `${topic}-${level}`, gained = Math.max(0, right - (player.paid[key] || 0)), stat = TRAINS[topic];
  if (gained && !guest) {
    player.paid[key] = right;
    player.cloudPoints += gained * 10;
    if (!player.over) Game.apply(player, { [stat]: gained * (stat === 'hype' ? 1 : 0.5) });
    Career.save(player); hud(leave('Leave', quit));
  }
  if (right === 4) court.party('PERFECT!');
  const reward = guest ? 'Make a player and this knowledge will come with you.' : gained ? `+${gained * 10} cloud points and +${gained * (stat === 'hype' ? 1 : 0.5)} ${STAT_NAMES[stat]}.` : 'No new points this time, but the practice counts.';
  const next = await choose('', [coachSays(`${right} of 4 right, ${plural(made, 'shot')} made. ${reward}${right < 4 ? ' The ones you missed are in the film room.' : ''}`)],
    [level < 2 ? { label: `Next: ${COURSE[topic].levels[level + 1].title}`, className: 'main', value: 'next' } : { label: 'Interview practice', className: 'main', value: 'talk' }, { label: 'Run it again', value: 'again' }, { label: 'Back to the playbook', value: 'back' }], true);
  if (guest) player = Career.load();
  if (next === 'next') drill(topic, level + 1); else if (next === 'again') drill(topic, level); else if (next === 'talk') interviewPage(topic); else topicPage(topic);
}

// Only the questions you got wrong
async function filmRoom() {
  flow += 1;
  court.go('locker'); court.dress(look()); hud(leave());
  const list = missed().slice(0, 5);
  let right = 0;
  for (const [i, id] of list.entries()) {
    const done = await ask({ id }, `Film ${i + 1} of ${list.length}: ${COURSE[BANK[id].topic].title}`, () => go(i === list.length - 1 ? 'Finish' : 'Next'));
    if (done.right) right += 1;
  }
  await choose('', [coachSays(list.length ? `You fixed ${right} of ${list.length}. Get one right twice in a row and I will count it as known.` : 'Nothing here. When you miss a question, it lands in this room.')], go('Back to the locker room'));
  home();
}

// Write your own answer first, then compare it with a strong one
const FINAL = ['Design a photo-sharing app for 100,000 users. Explain where each part runs, how it survives a failure, how it is kept safe, and what it costs when nobody is using it.',
  'Users load the site from a CDN backed by S3. The browser asks the API for a short-lived signed upload link, then sends the photo straight to a private S3 bucket, so large files never pass through a server. The upload event goes on a queue, and Lambda workers make thumbnails; the work is idempotent because events can arrive twice, and a dead-letter queue catches bad files. Photo details live in a database with a partition key that spreads users evenly, or in PostgreSQL with a standby in a second zone. Each function has its own role with only the access it needs. Alarms watch error rate, p99 latency and queue age. With no visitors, the cost is mostly storage. Everything is described in Terraform, so it can be rebuilt.',
  ['CDN and S3 for files', 'Signed links for uploads', 'Queue and idempotent workers', 'Database choice with a reason', 'More than one zone', 'A narrow role for each part', 'What to alarm on', 'Idle cost']];
function interviewPage(topic) {
  openBook();
  const [question, model, points] = topic === 'final' ? FINAL : COURSE[topic].interview;
  const note = el('textarea');
  note.rows = 7; note.value = Career.read(`note-${topic}`) || ''; note.setAttribute('aria-label', 'Your answer');
  note.placeholder = 'Answer as if you were in the interview. A few full sentences is enough.';
  const said = el('p', 'quiet', 'Saved in this browser as you type.');
  note.addEventListener('input', () => Career.write(`note-${topic}`, note.value));
  const answer = el('section', 'part read');
  answer.hidden = true;
  const compare = press('Compare with a strong answer', () => {
    if (note.value.trim().length < 60) { said.textContent = 'Write at least a couple of sentences first. Recalling it yourself is what makes it stick.'; note.focus(); return; }
    answer.hidden = false;
    if (player && !player.paid[`iv-${topic}`]) { player.paid[`iv-${topic}`] = 1; player.cloudPoints += 20; Career.save(player); said.textContent = 'Saved. +20 cloud points for writing it out.'; }
    answer.scrollIntoView({ block: 'start' });
  }, { className: 'main' });
  answer.append(el('h3', '', 'Tick what your answer covered'),
    el('div', 'checks', ...points.map((p) => { const box = el('input'); box.type = 'checkbox'; return el('label', '', box, p); })),
    el('h3', '', 'A strong answer'), el('p', '', model));
  show('book', el('span', 'tag', topic === 'final' ? 'The Finals' : `Interview practice: ${COURSE[topic].title}`), el('h3', '', question), note, said,
    el('div', 'menu two', compare, press('Back', () => (topic === 'final' ? playbook() : topicPage(topic)))), answer);
}

// ---------- Keyboard: arrows move the cursor, A B C pick an answer
window.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const buttons = [...panel.querySelectorAll('button:not(:disabled)')];
  const letter = buttons.find((b) => b.dataset.key === e.key.toUpperCase());
  if (letter) return letter.click();
  const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (!by || !buttons.length || e.defaultPrevented) return;
  e.preventDefault();
  buttons[(buttons.indexOf(document.activeElement) + by + buttons.length) % buttons.length].focus();
});

const asked = location.hash.slice(1);
if (asked === 'final') interviewPage('final'); else if (COURSE[asked]) topicPage(asked); else title();
