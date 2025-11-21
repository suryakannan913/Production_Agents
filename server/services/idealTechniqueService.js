const { fetchSkillCorpus } = require('./lightpandaClient');
const redis = require('./redisClient');
const { createJsonCompletion } = require('./claudeClient');

const REDIS_PREFIX = 'ideal-technique:';

function normalizeKey(skill) {
  return skill.trim().toLowerCase();
}

/**
 * Uses LightPanda + Claude to synthesize a structured "ideal technique"
 * object for a given skill, then caches it in Redis.
 */
async function generateIdealTechnique(skill) {
  const corpus = await fetchSkillCorpus(skill);

  const system = `
You are a world-class technique coach. You see scraped reference material
about how to perform a given visually-verifiable skill with proper form.

Your job is to normalize that noisy reference material into a clean JSON
object that describes the ideal technique in a way that can be used for
automated video evaluation.

Return ONLY valid JSON with this shape:
{
  "title": string,
  "skillCategory": string,
  "cues": [
    {
      "id": string,            // short, URL-safe identifier
      "name": string,          // human-readable cue title
      "description": string,   // what “good” looks like
      "visualIndicators": [    // 3–6 concrete visual checks
        string
      ]
    }
  ]
}

Avoid including any personally identifying information or example names.
If the source material is noisy or mixed, still produce your best,
generalized version of ideal technique.
`.trim();

  const messages = [
    {
      role: 'user',
      content: [
        {
          type: 'text',
          text: `Skill: ${skill}\n\nScraped reference material:\n${corpus}`
        }
      ]
    }
  ];

  const json = await createJsonCompletion({
    system,
    messages,
    maxTokens: 1024
  });

  return json;
}

async function getOrCreateIdealTechnique(skill) {
  const key = REDIS_PREFIX + normalizeKey(skill);

  const cached = await redis.get(key);
  if (cached) {
    return cached;
  }

  const technique = await generateIdealTechnique(skill);

  await redis.set(key, technique, 60 * 60 * 24); // cache for 24h

  return technique;
}

module.exports = {
  getOrCreateIdealTechnique
};

// This module represents the "LightPanda + web search" layer that discovers
// and normalizes ideal technique criteria for a given skill.
// For the hackathon prototype we use curated templates and a generic fallback.

const redis = require('./redisClient');

const REDIS_PREFIX = 'ideal-technique:';

const curatedSkills = {
  'push ups': {
    title: 'Ideal Push-Up Technique',
    skillCategory: 'fitness',
    cues: [
      {
        id: 'body-line',
        name: 'Straight body line',
        description: 'Head, shoulders, hips, knees, and ankles form a straight line with no sagging or piking.',
        visualIndicators: [
          'Core engaged',
          'Glutes squeezed',
          'Neck neutral (not craned up)'
        ]
      },
      {
        id: 'elbow-path',
        name: 'Elbow path',
        description: 'Elbows track about 30–45° from the torso, not flared directly out to the sides.',
        visualIndicators: [
          'Upper arms not parallel to shoulders',
          'Wrists stacked under shoulders'
        ]
      },
      {
        id: 'range-of-motion',
        name: 'Full range of motion',
        description: 'Chest lowers to about a fist from the floor and arms extend fully at the top.',
        visualIndicators: [
          'Top: elbows fully extended without locking out painfully',
          'Bottom: shoulders below elbows'
        ]
      },
      {
        id: 'tempo',
        name: 'Controlled tempo',
        description: 'Moves with control rather than bouncing or collapsing.',
        visualIndicators: [
          '1–2 seconds down, 1 second up',
          'No rebounding off the floor'
        ]
      }
    ]
  },
  'basketball shooting': {
    title: 'Ideal Basketball Shooting Form',
    skillCategory: 'sports',
    cues: [
      {
        id: 'stance',
        name: 'Balanced stance',
        description: 'Feet shoulder-width apart, shooting-side foot slightly ahead, knees softly bent.',
        visualIndicators: [
          'Weight evenly distributed',
          'Toes roughly pointing toward the hoop'
        ]
      },
      {
        id: 'set-point',
        name: 'Consistent set point',
        description: 'Ball brought to a repeatable set point around eye/forehead level.',
        visualIndicators: [
          'Shooting elbow under the ball',
          'Guide hand on the side, relaxed'
        ]
      },
      {
        id: 'release',
        name: 'High, relaxed release',
        description: 'Smooth extension through legs and arm with a relaxed wrist flick.',
        visualIndicators: [
          'Follow-through “gooseneck” held briefly',
          'Ball leaves fingers with backspin'
        ]
      },
      {
        id: 'body-control',
        name: 'Vertical body control',
        description: 'Body moves mostly up and down, not drifting excessively forward/back or sideways.',
        visualIndicators: [
          'Feet land close to where they started',
          'Core engaged to reduce wobble'
        ]
      }
    ]
  },
  'job interview': {
    title: 'Ideal Job Interview Body Language',
    skillCategory: 'professional',
    cues: [
      {
        id: 'posture',
        name: 'Open, confident posture',
        description: 'Upright posture with open shoulders and relaxed arms.',
        visualIndicators: [
          'Not slouching or leaning too far back',
          'Hands visible, not hidden'
        ]
      },
      {
        id: 'eye-contact',
        name: 'Comfortable eye contact',
        description: 'Natural, periodic eye contact without staring.',
        visualIndicators: [
          'Looks at interviewer when speaking',
          'Glances away occasionally to think'
        ]
      },
      {
        id: 'fidgeting',
        name: 'Minimal fidgeting',
        description: 'Hands and legs relatively still, no repetitive movements.',
        visualIndicators: [
          'No pen-clicking or foot-tapping',
          'Gestures are purposeful'
        ]
      },
      {
        id: 'facial-expression',
        name: 'Warm facial expression',
        description: 'Light, authentic smiles and responsive expressions.',
        visualIndicators: [
          'Expressions match the tone of conversation',
          'Avoids flat or tense expression for long periods'
        ]
      }
    ]
  }
};

function normalizeKey(skill) {
  return skill.trim().toLowerCase();
}

function buildGenericTechnique(skill) {
  return {
    title: `Ideal Technique for ${skill}`,
    skillCategory: 'general',
    cues: [
      {
        id: 'alignment',
        name: 'Body alignment',
        description: 'Maintain stable, efficient body alignment throughout the movement.',
        visualIndicators: [
          'Avoids unnecessary twisting or collapsing',
          'Keeps head and spine in a safe, neutral position'
        ]
      },
      {
        id: 'range-control',
        name: 'Range and control',
        description: 'Uses an appropriate range of motion with control, avoiding jerky movements.',
        visualIndicators: [
          'Starts and finishes each rep in a consistent position',
          'No uncontrolled swinging or dropping'
        ]
      },
      {
        id: 'rhythm-breathing',
        name: 'Rhythm and breathing',
        description: 'Moves with an even rhythm and coordinated breathing.',
        visualIndicators: [
          'Breath not held for long periods',
          'Movement speed is deliberate, not rushed'
        ]
      }
    ]
  };
}

async function getOrCreateIdealTechnique(skill) {
  const key = REDIS_PREFIX + normalizeKey(skill);

  const cached = await redis.get(key);
  if (cached) {
    return cached;
  }

  // In a real system, this is where LightPanda + web search + LLM synthesis would run.
  const normalized = normalizeKey(skill);
  const curated = curatedSkills[normalized];
  const technique = curated || buildGenericTechnique(skill);

  await redis.set(key, technique);
  return technique;
}

module.exports = {
  getOrCreateIdealTechnique
};


