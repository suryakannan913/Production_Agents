require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const { getOrCreateIdealTechnique } = require('./services/idealTechniqueService');
const { evaluateWithClaude } = require('./services/evaluationService');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

// Serve frontend static assets
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'ai-skill-coach',
    timestamp: new Date().toISOString()
  });
});

/**
 * Main coaching endpoint.
 *
 * Body:
 * {
 *   "skill": "push ups",
 *   "performanceNotes": "how it felt / context",
 *   "videoContext": { ... arbitrary metadata ... }
 * }
 */
app.post('/api/coach/session', async (req, res) => {
  try {
    const { skill, performanceNotes, videoContext } = req.body || {};

    if (!skill || typeof skill !== 'string') {
      return res.status(400).json({ error: 'Missing required field: skill' });
    }

    const normalizedSkill = skill.trim();

    const idealTechnique = await getOrCreateIdealTechnique(normalizedSkill);

    const evaluation = await evaluateWithClaude({
      skill: normalizedSkill,
      idealTechnique,
      performanceNotes: performanceNotes || '',
      videoContext: videoContext || {}
    });

    res.json({
      skill: normalizedSkill,
      idealTechnique,
      evaluation
    });
  } catch (err) {
    console.error('Error in /api/coach/session:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fallback to frontend SPA
app.get('*', (_req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`AI Skill Coach server listening on http://localhost:${PORT}`);
});

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const { getOrCreateIdealTechnique } = require('./services/idealTechniqueService');
const { evaluatePerformance } = require('./services/evaluationService');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

// Serve frontend static assets
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ai-skill-coach', timestamp: new Date().toISOString() });
});

// Main coaching endpoint
app.post('/api/coach/session', async (req, res) => {
  try {
    const { skill, performanceNotes, videoUrl, metadata } = req.body || {};

    if (!skill || typeof skill !== 'string') {
      return res.status(400).json({ error: 'Missing required field: skill' });
    }

    const normalizedSkill = skill.trim();

    const idealTechnique = await getOrCreateIdealTechnique(normalizedSkill);

    const evaluation = await evaluatePerformance({
      skill: normalizedSkill,
      idealTechnique,
      performanceNotes: performanceNotes || '',
      videoUrl: videoUrl || null,
      metadata: metadata || {}
    });

    res.json({
      skill: normalizedSkill,
      idealTechnique,
      evaluation
    });
  } catch (err) {
    console.error('Error in /api/coach/session:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fallback to frontend index.html for any non-API route
app.get('*', (_req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`AI Skill Coach server listening on http://localhost:${PORT}`);
});


