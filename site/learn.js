// Quizzes and notes. Everything is saved in this browser only.
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } }
};

document.querySelectorAll('.quiz').forEach((form) => {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const questions = form.querySelectorAll('fieldset');
    let right = 0;
    questions.forEach((q) => {
      const picked = q.querySelector('input:checked');
      const correct = picked !== null && picked.value === q.dataset.answer;
      if (correct) right += 1;
      q.classList.toggle('right', correct);
      q.classList.toggle('wrong', !correct);
      // Show the explanation only once the question has an answer.
      q.querySelector('.why').hidden = picked === null;
    });
    const score = `${right} of ${questions.length}`;
    form.querySelector('.score').textContent = `You got ${score}.`;
    store.set(`score-${form.dataset.lesson}`, score);
  });
});

document.querySelectorAll('[data-note]').forEach((box) => {
  const key = `note-${box.dataset.note}`;
  box.value = store.get(key) || '';
  box.addEventListener('input', () => store.set(key, box.value));
});

document.querySelectorAll('[data-card]').forEach((card) => {
  const score = store.get(`score-${card.dataset.card}`);
  if (score) card.querySelector('.done').textContent = `Last quiz: ${score}`;
});
