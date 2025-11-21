const { createClient } = require('redis');

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

const client = createClient({
  url: REDIS_URL
});

client.on('error', (err) => {
  console.error('Redis client error:', err);
});

let isReady = false;

async function ensureConnected() {
  if (!isReady) {
    await client.connect();
    isReady = true;
  }
}

async function get(key) {
  await ensureConnected();
  const raw = await client.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function set(key, value, ttlSeconds = 60 * 60 * 6) {
  await ensureConnected();
  const payload = JSON.stringify(value);
  if (ttlSeconds) {
    await client.set(key, payload, { EX: ttlSeconds });
  } else {
    await client.set(key, payload);
  }
}

async function del(key) {
  await ensureConnected();
  await client.del(key);
}

module.exports = {
  get,
  set,
  del
};

// Lightweight in-memory stand-in for Redis for hackathon/demo purposes.
// The API is intentionally Promise-based so it can be swapped with a real Redis client later.

const store = new Map();

async function get(key) {
  return store.get(key) || null;
}

async function set(key, value) {
  store.set(key, value);
  return 'OK';
}

async function del(key) {
  store.delete(key);
  return 1;
}

module.exports = {
  get,
  set,
  del
};


