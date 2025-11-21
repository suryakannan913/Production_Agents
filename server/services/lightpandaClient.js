const fetch = require('node-fetch');

const LIGHTPANDA_API_KEY = process.env.LIGHTPANDA_API_KEY;
const LIGHTPANDA_BASE_URL =
  process.env.LIGHTPANDA_BASE_URL || 'https://api.lightpanda.ai';

if (!LIGHTPANDA_API_KEY) {
  console.warn(
    '[LightPanda] LIGHTPANDA_API_KEY is not set. Ideal technique retrieval will fail until it is provided.'
  );
}

/**
 * Calls LightPanda headless browser to search and scrape high-signal pages
 * about the target skill. The exact endpoint may differ depending on your
 * LightPanda account; adjust LIGHTPANDA_BASE_URL accordingly.
 *
 * Returns a concatenated text corpus from top results.
 */
async function fetchSkillCorpus(skill) {
  if (!LIGHTPANDA_API_KEY) {
    throw new Error('Missing LIGHTPANDA_API_KEY');
  }

  const url = `${LIGHTPANDA_BASE_URL}/v1/headless/search-and-scrape`;

  const body = {
    query: `how to perform ideal technique for ${skill}, coaching cues, proper form, visual indicators`,
    maxPages: 5,
    // tweak these according to your LightPanda plan
    waitUntil: 'networkidle0',
    mobile: false
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${LIGHTPANDA_API_KEY}`
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `LightPanda request failed: ${res.status} ${res.statusText} – ${text}`
    );
  }

  const data = await res.json();

  // Shape this to whatever LightPanda actually returns.
  // Here we assume an array of { url, content }.
  const documents = Array.isArray(data.documents) ? data.documents : [];
  const joined = documents.map((d) => d.content || '').join('\n\n');

  return joined.slice(0, 12000); // keep prompt size sane
}

module.exports = {
  fetchSkillCorpus
};


