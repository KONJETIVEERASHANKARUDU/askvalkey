import 'dotenv/config';
import { createHash } from 'crypto';
import { getValkeyClient } from './valkeyClient.js';
import { generateEmbedding, cosineSimilarity } from './embeddingService.js';

export function normalizeQuestion(q) {
  return q.toLowerCase().trim().replace(/\s+/g, ' ');
}

export function hashQuestion(normalized) {
  return createHash('sha256').update(normalized).digest('hex').substring(0, 16);
}

export async function searchCache(question) {
  const valkey = getValkeyClient();
  const normalized = normalizeQuestion(question);
  const embedding = await generateEmbedding(normalized);
  const threshold = parseFloat(process.env.SIMILARITY_THRESHOLD) || 0.85;

  const keys = await valkey.keys('embedding:*');
  if (keys.length === 0) return null;

  let bestSimilarity = 0;
  let bestHash = null;

  for (const key of keys) {
    const raw = await valkey.get(key);
    if (!raw) continue;
    try {
      const stored = JSON.parse(raw);
      const sim = cosineSimilarity(embedding, stored);
      if (sim > bestSimilarity) {
        bestSimilarity = sim;
        bestHash = key.replace('embedding:', '');
      }
    } catch { /* skip corrupt entries */ }
  }

  if (bestSimilarity < threshold) return null;

  const cacheKey = `cache:qa:${bestHash}`;
  const cached = await valkey.get(cacheKey);
  if (!cached) return null;

  const ttl = await valkey.ttl(cacheKey);
  return { ...JSON.parse(cached), similarity: bestSimilarity, ttl, cacheKey };
}

export async function storeCache(question, answer, model = 'breeth') {
  const valkey = getValkeyClient();
  const ttl = parseInt(process.env.CACHE_TTL) || 3600;
  const normalized = normalizeQuestion(question);
  const hash = hashQuestion(normalized);
  const embedding = await generateEmbedding(normalized);

  await valkey.set(`embedding:${hash}`, JSON.stringify(embedding), 'EX', ttl);
  await valkey.set(
    `cache:qa:${hash}`,
    JSON.stringify({ question: normalized, answer, model, timestamp: Date.now() }),
    'EX', ttl
  );
  return hash;
}
