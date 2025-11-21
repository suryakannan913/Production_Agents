const Anthropic = require('@anthropic-ai/sdk');

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

if (!ANTHROPIC_API_KEY) {
  console.warn(
    '[Claude] ANTHROPIC_API_KEY is not set. Claude calls will fail until it is provided.'
  );
}

const anthropic = ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: ANTHROPIC_API_KEY })
  : null;

async function createJsonCompletion({ system, messages, maxTokens = 1024 }) {
  if (!anthropic) {
    throw new Error('Missing ANTHROPIC_API_KEY');
  }

  const response = await anthropic.messages.create({
    model: process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022',
    max_tokens: maxTokens,
    system,
    messages,
    response_format: { type: 'json_object' }
  });

  const content = response.content?.[0]?.text || '{}';
  return JSON.parse(content);
}

module.exports = {
  createJsonCompletion
};


