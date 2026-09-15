const questions = [
  { key: 'riddles', number: '01', title: 'Était-il facile de résoudre les énigmes ?', hint: '1 — très difficile, 5 — facile et clair' },
  { key: 'welcome', number: '02', title: 'Comment avez-vous trouvé l’accueil et l’ambiance ?', hint: 'De votre arrivée jusqu’à la fin' },
  { key: 'overall', number: '03', title: 'Votre impression générale', hint: 'Quelle note donneriez-vous à l’ensemble de l’événement ?' }
];

const ratings = { riddles: 0, welcome: 0, overall: 0 };
const questionsRoot = document.querySelector('#questions');
const averageOutput = document.querySelector('#average');
const comment = document.querySelector('#comment');
const count = document.querySelector('#character-count');
const form = document.querySelector('#feedback-form');
const error = document.querySelector('#form-error');
const submitButton = document.querySelector('#submit-button');
const success = document.querySelector('#success');

questionsRoot.innerHTML = questions.map((question) => `
  <section class="question">
    <div class="question-heading">
      <span class="question-number">${question.number}</span>
      <div><h2>${question.title}</h2><p>${question.hint}</p></div>
    </div>
    <div class="stars" role="radiogroup" aria-label="Note de 1 à 5" data-rating="${question.key}">
      ${[1, 2, 3, 4, 5].map(value => `<button class="star" type="button" role="radio" aria-checked="false" aria-label="${value} sur 5" data-value="${value}">★</button>`).join('')}
    </div>
  </section>
`).join('');

function updateAverage() {
  const values = Object.values(ratings).filter(Boolean);
  averageOutput.textContent = values.length ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1) : '—';
}

questionsRoot.addEventListener('click', (event) => {
  const star = event.target.closest('.star');
  if (!star) return;
  const group = star.closest('.stars');
  const value = Number(star.dataset.value);
  ratings[group.dataset.rating] = value;
  group.querySelectorAll('.star').forEach(button => {
    const active = Number(button.dataset.value) <= value;
    button.classList.toggle('active', active);
    button.setAttribute('aria-checked', String(Number(button.dataset.value) === value));
  });
  updateAverage();
});

comment.addEventListener('input', () => { count.textContent = comment.value.length; });

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  error.hidden = true;
  if (Object.values(ratings).some(value => value === 0)) {
    error.textContent = 'Veuillez attribuer une note à chaque question.';
    error.hidden = false;
    return;
  }

  const config = window.SUPABASE_CONFIG || {};
  if (!config.url || !config.anonKey || config.url.includes('YOUR-PROJECT')) {
    error.textContent = 'Supabase n’est pas encore connecté. Complétez le fichier config.js.';
    error.hidden = false;
    return;
  }

  submitButton.disabled = true;
  submitButton.firstChild.textContent = 'Envoi en cours… ';
  const values = Object.values(ratings);
  const payload = {
    riddles_rating: ratings.riddles,
    welcome_rating: ratings.welcome,
    overall_rating: ratings.overall,
    average_rating: Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)),
    comment: comment.value.trim() || null
  };

  try {
    const response = await fetch(`${config.url}/rest/v1/feedback`, {
      method: 'POST',
      headers: { apikey: config.anonKey, Authorization: `Bearer ${config.anonKey}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error('Supabase error');
    form.hidden = true;
    success.hidden = false;
    success.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch {
    error.textContent = 'Impossible d’envoyer votre avis. Veuillez réessayer.';
    error.hidden = false;
  } finally {
    submitButton.disabled = false;
    submitButton.firstChild.textContent = 'Envoyer mon avis ';
  }
});

document.querySelector('#again-button').addEventListener('click', () => {
  form.reset();
  Object.keys(ratings).forEach(key => { ratings[key] = 0; });
  document.querySelectorAll('.star').forEach(star => { star.classList.remove('active'); star.setAttribute('aria-checked', 'false'); });
  count.textContent = '0';
  updateAverage();
  success.hidden = true;
  form.hidden = false;
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
