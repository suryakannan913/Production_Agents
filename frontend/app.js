const skillInput = document.getElementById('skill-input');
const notesInput = document.getElementById('notes-input');
const startSessionBtn = document.getElementById('start-session-btn');

const outputSkillLabel = document.getElementById('output-skill-label');
const overallScoreShell = document.getElementById('overall-score-shell');
const overallScoreValue = document.getElementById('overall-score-value');
const outputLoading = document.getElementById('output-loading');
const outputEmpty = document.getElementById('output-empty');
const outputContent = document.getElementById('output-content');
const idealCuesList = document.getElementById('ideal-cues-list');
const criteriaScoresList = document.getElementById('criteria-scores-list');
const strengthsList = document.getElementById('strengths-list');
const improvementsList = document.getElementById('improvements-list');
const coachingScriptEl = document.getElementById('coaching-script');

const isFileOrigin = typeof window !== 'undefined' && window.location.origin.startsWith('file');
const API_BASE = isFileOrigin ? 'http://localhost:4000' : '';

function setLoading(isLoading) {
  if (isLoading) {
    outputLoading.classList.remove('hidden');
    outputEmpty.classList.add('hidden');
    outputContent.classList.add('hidden');
    startSessionBtn.disabled = true;
  } else {
    outputLoading.classList.add('hidden');
    startSessionBtn.disabled = false;
  }
}

function renderIdealTechnique(idealTechnique) {
  idealCuesList.innerHTML = '';

  (idealTechnique.cues || []).forEach((cue) => {
    const li = document.createElement('li');
    li.className = 'cue-item';
    li.innerHTML = `
      <div class="cue-name">${cue.name}</div>
      <div class="cue-desc">${cue.description}</div>
      <div class="cue-tags">
        ${(cue.visualIndicators || [])
          .map((indicator) => `<span class="cue-tag">${indicator}</span>`)
          .join('')}
      </div>
    `;
    idealCuesList.appendChild(li);
  });
}

function scoreLabelClass(score) {
  if (score >= 80) return 'good';
  if (score >= 60) return 'ok';
  return 'bad';
}

function scoreLabelText(score) {
  if (score >= 80) return 'Strong';
  if (score >= 60) return 'Developing';
  return 'Opportunity';
}

function renderEvaluation(evaluation) {
  const overall = evaluation.overallScore;
  overallScoreValue.textContent = Number.isFinite(overall) ? overall : '--';
  overallScoreShell.dataset.score = overall;

  criteriaScoresList.innerHTML = '';
  (evaluation.criteriaScores || []).forEach((c) => {
    const li = document.createElement('li');
    const cls = scoreLabelClass(c.score);
    li.className = 'score-item';
    li.innerHTML = `
      <div class="score-meta">
        <div class="score-label">${c.criterion}</div>
        <div class="score-comment">${c.comment}</div>
      </div>
      <div class="score-chip ${cls}">
        ${c.score} · ${scoreLabelText(c.score)}
      </div>
    `;
    criteriaScoresList.appendChild(li);
  });

  strengthsList.innerHTML = '';
  (evaluation.strengths || []).forEach((s) => {
    const li = document.createElement('li');
    li.textContent = s;
    strengthsList.appendChild(li);
  });

  improvementsList.innerHTML = '';
  (evaluation.improvements || []).forEach((i) => {
    const li = document.createElement('li');
    li.textContent = i;
    improvementsList.appendChild(li);
  });

  coachingScriptEl.textContent = evaluation.coachingScript || '';
}

async function runSession({ skill, performanceNotes }) {
  setLoading(true);
  try {
    const res = await fetch(`${API_BASE}/api/coach/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        skill,
        performanceNotes
      })
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Request failed: ${res.status} – ${text}`);
    }

    const data = await res.json();
    outputSkillLabel.textContent = `Skill: ${data.skill}`;
    renderIdealTechnique(data.idealTechnique);
    renderEvaluation(data.evaluation);

    outputContent.classList.remove('hidden');
    outputEmpty.classList.add('hidden');
  } catch (err) {
    console.error(err);
    outputSkillLabel.textContent =
      'Unable to run coaching pipeline. Ensure backend is running and API keys are configured.';
  } finally {
    setLoading(false);
  }
}

startSessionBtn.addEventListener('click', () => {
  const skill = skillInput.value.trim();
  const performanceNotes = notesInput.value.trim();
  if (!skill) {
    skillInput.focus();
    return;
  }
  runSession({ skill, performanceNotes });
});

const skillInput = document.getElementById('skill-input');
const notesInput = document.getElementById('notes-input');
const startSessionBtn = document.getElementById('start-session-btn');
const demoSessionBtn = document.getElementById('demo-session-btn');

const outputSkillLabel = document.getElementById('output-skill-label');
const overallScoreShell = document.getElementById('overall-score-shell');
const overallScoreValue = document.getElementById('overall-score-value');
const outputLoading = document.getElementById('output-loading');
const outputEmpty = document.getElementById('output-empty');
const outputContent = document.getElementById('output-content');
const idealCuesList = document.getElementById('ideal-cues-list');
const criteriaScoresList = document.getElementById('criteria-scores-list');
const strengthsList = document.getElementById('strengths-list');
const improvementsList = document.getElementById('improvements-list');
const coachingScriptEl = document.getElementById('coaching-script');

// If the UI is opened directly from the filesystem (file://),
// default API_BASE to the dev server on localhost:4000.
// When served by Express in production, this will be the empty string.
const isFileOrigin = typeof window !== 'undefined' && window.location.origin.startsWith('file');
const API_BASE = isFileOrigin ? 'http://localhost:4000' : '';

function setLoading(isLoading) {
  if (isLoading) {
    outputLoading.classList.remove('hidden');
    outputEmpty.classList.add('hidden');
    outputContent.classList.add('hidden');
    startSessionBtn.disabled = true;
    demoSessionBtn.disabled = true;
  } else {
    outputLoading.classList.add('hidden');
    startSessionBtn.disabled = false;
    demoSessionBtn.disabled = false;
  }
}

function renderIdealTechnique(idealTechnique) {
  idealCuesList.innerHTML = '';

  idealTechnique.cues.forEach((cue) => {
    const li = document.createElement('li');
    li.className = 'cue-item';
    li.innerHTML = `
      <div class="cue-name">${cue.name}</div>
      <div class="cue-desc">${cue.description}</div>
      <div class="cue-tags">
        ${cue.visualIndicators
          .map((indicator) => `<span class="cue-tag">${indicator}</span>`)
          .join('')}
      </div>
    `;
    idealCuesList.appendChild(li);
  });
}

function scoreLabelClass(score) {
  if (score >= 80) return 'good';
  if (score >= 60) return 'ok';
  return 'bad';
}

function scoreLabelText(score) {
  if (score >= 80) return 'Strong';
  if (score >= 60) return 'Developing';
  return 'Opportunity';
}

function renderEvaluation(evaluation) {
  const overall = evaluation.overallScore;
  overallScoreValue.textContent = Number.isFinite(overall) ? overall : '--';
  overallScoreShell.dataset.score = overall;

  criteriaScoresList.innerHTML = '';
  evaluation.criteriaScores.forEach((c) => {
    const li = document.createElement('li');
    const cls = scoreLabelClass(c.score);
    li.className = 'score-item';
    li.innerHTML = `
      <div class="score-meta">
        <div class="score-label">${c.criterion}</div>
        <div class="score-comment">${c.comment}</div>
      </div>
      <div class="score-chip ${cls}">
        ${c.score} · ${scoreLabelText(c.score)}
      </div>
    `;
    criteriaScoresList.appendChild(li);
  });

  strengthsList.innerHTML = '';
  evaluation.strengths.forEach((s) => {
    const li = document.createElement('li');
    li.textContent = s;
    strengthsList.appendChild(li);
  });

  improvementsList.innerHTML = '';
  evaluation.improvements.forEach((i) => {
    const li = document.createElement('li');
    li.textContent = i;
    improvementsList.appendChild(li);
  });

  coachingScriptEl.textContent = evaluation.coachingScript;
}

async function runSession({ skill, performanceNotes }) {
  setLoading(true);
  try {
    const res = await fetch(`${API_BASE}/api/coach/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        skill,
        performanceNotes
      })
    });

    if (!res.ok) {
      throw new Error(`Request failed: ${res.status}`);
    }

    const data = await res.json();
    outputSkillLabel.textContent = `Skill: ${data.skill}`;
    renderIdealTechnique(data.idealTechnique);
    renderEvaluation(data.evaluation);

    outputContent.classList.remove('hidden');
    outputEmpty.classList.add('hidden');
  } catch (err) {
    console.error(err);
    outputSkillLabel.textContent =
      'Unable to reach the coaching server. Please ensure `npm start` is running on http://localhost:4000 and try again.';
  } finally {
    setLoading(false);
  }
}

startSessionBtn.addEventListener('click', () => {
  const skill = skillInput.value.trim();
  const performanceNotes = notesInput.value.trim();
  if (!skill) {
    skillInput.focus();
    skillInput.classList.add('field-error');
    setTimeout(() => skillInput.classList.remove('field-error'), 600);
    return;
  }
  runSession({ skill, performanceNotes });
});

demoSessionBtn.addEventListener('click', () => {
  const demoSkills = [
    'push ups',
    'basketball shooting',
    'job interview body language'
  ];
  const picked = demoSkills[Math.floor(Math.random() * demoSkills.length)];
  skillInput.value = picked;
  notesInput.value =
    'Felt a bit nervous on camera, but I tried to focus on clean form and consistent rhythm.';
  runSession({ skill: picked, performanceNotes: notesInput.value });
});


