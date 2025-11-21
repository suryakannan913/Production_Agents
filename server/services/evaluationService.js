const { createJsonCompletion } = require('./claudeClient');

/**
 * Uses Claude to compare the user's current performance against the
 * ideal technique object and produce a structured evaluation.
 *
 * The evaluation is fully model-driven; no hard-coded criteria scores.
 */
async function evaluateWithClaude({ skill, idealTechnique, performanceNotes, videoContext }) {
  const system = `
You are an AI skill coach that evaluates a user's performance of a
visually-verifiable skill using an "ideal technique" spec.

You will receive:
- The skill name
- A JSON object describing ideal technique (cues + visual indicators)
- Optional text notes from the user about how it felt
- Optional structured videoContext (e.g., pose metrics, repetition counts) – may be empty in this prototype.

Your job is to return ONLY JSON with this shape:
{
  "overallScore": number,          // 0–100, integer
  "criteriaScores": [
    {
      "id": string,                // match the cue id where possible
      "criterion": string,         // human name of the criterion
      "score": number,             // 0–100, integer
      "comment": string,           // 1–2 sentence explanation
      "microAction": string        // single high-leverage practice action
    }
  ],
  "strengths": [ string ],         // bullet-style strength statements
  "improvements": [ string ],      // bullet-style improvement statements
  "coachingScript": string         // 3–6 sentence spoken-style summary
}

Scoring rubric:
- 90–100: technically strong, minor refinements
- 75–89: solid but maturing
- 60–74: emerging, needs focused practice on specific cues
- 40–59: early-stage, several major issues
- 0–39: very early or inconsistent execution

Be honest but supportive and actionable. Do not output anything
other than the JSON object.
`.trim();

  const messages = [
    {
      role: 'user',
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              skill,
              idealTechnique,
              performanceNotes,
              videoContext
            },
            null,
            2
          )
        }
      ]
    }
  ];

  const json = await createJsonCompletion({
    system,
    messages,
    maxTokens: 1536
  });

  return json;
}

module.exports = {
  evaluateWithClaude
};

// This module plays the role of the "Claude evaluation + feedback synthesis" layer.
// For now it uses deterministic heuristics plus a bit of randomness to simulate
// nuanced scoring and coaching language without needing an external model.

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function inferEffortScore(performanceNotes) {
  if (!performanceNotes) return 0.7;
  const text = performanceNotes.toLowerCase();
  let score = 0.6;
  if (text.includes('practice') || text.includes('reps') || text.includes('drill')) score += 0.1;
  if (text.includes('first time') || text.includes('beginner')) score -= 0.05;
  if (text.includes('confident') || text.includes('comfortable')) score += 0.05;
  return clamp(score, 0.4, 0.9);
}

function buildCriterionFeedback(cue, baseScore) {
  const high = baseScore >= 0.8;
  const mid = baseScore >= 0.55 && baseScore < 0.8;

  let comment;
  if (high) {
    comment = `Your ${cue.name.toLowerCase()} looks strong. Keep reinforcing this habit as a foundation for more advanced work.`;
  } else if (mid) {
    comment = `Your ${cue.name.toLowerCase()} is partially there, but there are a couple of details to tighten up. Re-watch your recording focusing just on this cue.`;
  } else {
    comment = `This is one of the biggest opportunities. Rebuild your ${cue.name.toLowerCase()} slowly and deliberately, using the visual indicators as a checklist.`;
  }

  const microAction = `Pick one indicator for ${cue.name.toLowerCase()} and practice 5 slow, perfect reps focusing only on that detail.`;

  return { comment, microAction };
}

function synthesizeCoachingScript({ skill, idealTechnique, criteriaScores, overallScore, performanceNotes }) {
  const scorePercent = Math.round(overallScore * 100);
  const topStrength = criteriaScores.reduce((best, c) => (c.score > best.score ? c : best), criteriaScores[0]);
  const topOpportunity = criteriaScores.reduce((worst, c) => (c.score < worst.score ? c : worst), criteriaScores[0]);

  const level =
    scorePercent >= 85 ? 'strong, well-developed' :
    scorePercent >= 70 ? 'solid but still maturing' :
    scorePercent >= 55 ? 'emerging and ready for focused practice' :
    'early-stage and needs deliberate rebuilding';

  const toneHint = performanceNotes && performanceNotes.toLowerCase().includes('nervous')
    ? 'You mentioned feeling nervous, which is completely normal. '
    : '';

  return (
    `${toneHint}For ${skill}, your current technique looks ${level}. ` +
    `The biggest strength I see is your ${topStrength.criterion.toLowerCase()}, which is scoring well above your other areas. ` +
    `Your highest-impact improvement right now is ${topOpportunity.criterion.toLowerCase()}. ` +
    `Over your next 2–3 short practice blocks, zoom in on that single component while briefly reviewing the other cues so your overall form stays coherent.`
  );
}

async function evaluatePerformance({ skill, idealTechnique, performanceNotes }) {
  const effortFactor = inferEffortScore(performanceNotes);

  const base = 0.5 + (effortFactor - 0.6); // around 0.5–0.8

  const criteriaScores = idealTechnique.cues.map((cue) => {
    const jitter = randomBetween(-0.15, 0.15);
    const score = clamp(base + jitter, 0.2, 0.97);
    const { comment, microAction } = buildCriterionFeedback(cue, score);
    return {
      id: cue.id,
      criterion: cue.name,
      score: Math.round(score * 100),
      comment,
      microAction
    };
  });

  const overallScore =
    criteriaScores.reduce((sum, c) => sum + c.score, 0) / (criteriaScores.length || 1);

  const strengths = criteriaScores
    .filter((c) => c.score >= 75)
    .map((c) => `Your ${c.criterion.toLowerCase()} is a clear strength.`);

  const improvements = criteriaScores
    .filter((c) => c.score < 75)
    .map((c) => `Improve your ${c.criterion.toLowerCase()} by: ${c.microAction.toLowerCase()}`);

  const coachingScript = synthesizeCoachingScript({
    skill,
    idealTechnique,
    criteriaScores,
    overallScore: overallScore / 100,
    performanceNotes
  });

  return {
    overallScore: Math.round(overallScore),
    criteriaScores,
    strengths,
    improvements,
    coachingScript
  };
}

module.exports = {
  evaluatePerformance
};


