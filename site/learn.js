// Lesson pages: the quiz is played on the court, and your notes are saved in this browser.
const quiz = document.querySelector('.quiz');
if (quiz) {
  // The questions live in the page as a plain form; here they become shots.
  const { lesson } = quiz.dataset;
  const gym = Career.GYMS[lesson];
  const questions = [...quiz.querySelectorAll('fieldset')].map((q) => {
    const all = [...q.querySelectorAll('label')].map((x) => x.textContent.trim());
    const answer = all[Number(q.dataset.answer)];
    return { text: q.querySelector('legend').textContent.replace(/^\d+\. /, ''), options: [answer, ...all.filter((x) => x !== answer)], why: q.querySelector('.why').textContent };
  });
  const box = document.getElementById('lesson-game');
  const panel = document.getElementById('lesson-panel');
  const court = document.getElementById('court');
  const arena = Arena.mount(court, `${gym.name} gym`.toUpperCase());
  const hud = document.createElement('div');
  hud.className = 'hud';
  hud.append(Arena.soundButton());
  court.append(hud);
  box.hidden = false;
  quiz.hidden = true;
  document.querySelector('.quiz-title').hidden = true;

  const make = (tag, text, className = '') => {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
  };
  const go = (text, onClick) => {
    const b = make('button', text, 'primary big');
    b.type = 'button';
    b.addEventListener('click', onClick);
    const row = make('div', '', 'actions');
    row.append(b);
    return row;
  };

  // Coach goes through the playbook one idea at a time, then you shoot.
  const ideas = [...document.querySelectorAll('.idea')].map((x) => [x.querySelector('dt').textContent, x.querySelector('dd').textContent]);
  const teach = (i) => {
    const [name, meaning] = ideas[i];
    const card = make('div', '', 'coach');
    const words = make('div', '');
    words.append(make('p', `Coach's playbook · ${i + 1} of ${ideas.length}`, 'eyebrow'), make('h2', name), make('p', meaning, 'play'));
    card.append(make('span', '🧢', 'coach-face'), words);
    panel.replaceChildren(card, i + 1 < ideas.length ? go('GOT IT', () => teach(i + 1)) : go('LET ME SHOOT', play));
    panel.querySelector('button').focus({ preventScroll: true });
  };

  const play = () => {
    let right = 0;
    let made = 0;
    const next = (i) => Arena.possession({
      arena, panel,
      heading: make('p', `Shot ${i + 1} of ${questions.length}`, 'eyebrow'),
      question: questions[i].text, options: questions[i].options, why: questions[i].why,
      skill: (Career.load() || { shooting: 40 }).shooting,
      nextLabel: i + 1 < questions.length ? 'NEXT SHOT' : 'FINISH',
      onAnswer: (ok) => { if (ok) right += 1; },
      onEnd: (shot) => {
        if (shot.made) made += 1;
        if (i + 1 < questions.length) next(i + 1); else done(right, made);
      }
    });
    next(0);
  };

  const done = (right, made) => {
    const gained = Career.recordLesson(lesson, right);
    Career.drawBar();
    if (right === questions.length) arena.celebrate('PERFECT!'); else arena.rest();
    panel.replaceChildren(
      make('h2', `${right} of ${questions.length} questions right, ${made} shots made`),
      make('p', gained
        ? `+${gained * 10} cloud points and +${gained} ${gym.statName} for ${Career.load() ? 'your player' : 'your first player'}!`
        : 'Beat your best score to earn more.', gained ? 'earned' : ''),
      go('PLAY AGAIN', play));
  };

  arena.setPlayer(Career.load() || { stage: 'hs', number: 1, skin: 2 });
  panel.append(make('h2', `Welcome to the ${gym.name} gym`), make('p', 'Learn the plays, answer to get open, then stop the bar in the green.'), go('START', () => teach(0)));
}

document.querySelectorAll('[data-note]').forEach((box) => {
  const key = `note-${box.dataset.note}`;
  box.value = Career.read(key) || '';
  box.addEventListener('input', () => Career.write(key, box.value));
});

// The Finals: write an answer, compare it, then claim the points once.
const claim = document.getElementById('claim-final');
if (claim) {
  const result = document.getElementById('final-result');
  claim.addEventListener('click', () => {
    if (document.getElementById('note').value.trim().length < 60) {
      result.textContent = 'Write at least a couple of sentences first.';
      return;
    }
    document.getElementById('model-answer').open = true;
    const gained = Career.recordLesson('final', 4);
    result.textContent = gained ? '+40 cloud points! Now compare your answer with the model.' : 'Points already earned. Compare your answer again.';
    Career.drawBar();
  });
}
