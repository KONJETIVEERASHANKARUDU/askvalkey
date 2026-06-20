import 'dotenv/config';
import axios from 'axios';
import { getValkeyClient } from './valkeyClient.js';

const api = axios.create({
  baseURL: process.env.BREETH_API_URL || 'https://api.thebreeth.com',
  headers: {
    Authorization: `Bearer ${process.env.BREETH_API_KEY}`,
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

const GROUP_ID = process.env.BREETH_GROUP_ID || 'askvalkey';

export async function searchBreeth(query, limit = 8) {
  const res = await api.post('/v1/search', { query, group_id: GROUP_ID, limit });
  return res.data;
}

export async function writeEpisode(content, extractIntent = false) {
  const res = await api.post('/v1/episodes', {
    content,
    group_id: GROUP_ID,
    source_description: 'askvalkey-app',
    extract_intent: extractIntent,
  });
  return res.data;
}

/**
 * Compose a human-readable answer from Breeth search edges.
 * Breeth returns graph edges (subject–predicate–object facts).
 * We join the top facts into a coherent answer.
 */
export function composeAnswer(query, edges) {
  if (!edges || edges.length === 0) {
    return (
      `I don't have specific information about "${query}" yet. ` +
      `This question has been added to my memory — the knowledge base grows with every question asked!`
    );
  }

  const facts = edges
    .filter((e) => e.fact && e.fact.length > 10)
    .slice(0, 5)
    .map((e) => e.fact.trim().replace(/\.+$/, ''));

  if (facts.length === 0) {
    return `I found related concepts in my memory but couldn't form a clear answer for "${query}". Try a more specific question.`;
  }

  return facts.join('. ') + '.';
}

// ─── Knowledge base seeding ──────────────────────────────────────────────────
const SEED_EPISODES = [
  'Valkey is an open-source, high-performance, BSD-licensed in-memory key-value data store. It was forked from Redis 7.2.4 by the Linux Foundation in March 2024 and is fully compatible with the Redis API.',
  'Valkey supports Strings, Lists, Sets, Sorted Sets, Hashes, Streams, Pub/Sub channels, and HyperLogLog data structures. Common use cases include caching, session storage, real-time analytics, leaderboards, and message queuing.',
  'Semantic caching stores AI responses and retrieves them based on semantic (meaning-based) similarity rather than exact string matching. Similar questions return cached answers, reducing AI API costs by 60–80% at scale.',
  'Vector embeddings are dense numerical representations of text in high-dimensional space (e.g. 384 dimensions). Two semantically similar texts will have embeddings with cosine similarity close to 1.0.',
  'Cosine similarity measures the angle between two vectors. A value of 1.0 means identical meaning, 0.0 means unrelated, and -1.0 means opposite. A threshold of 0.85 is used for semantic cache hits in AskValkey.',
  'Pub/Sub (Publish/Subscribe) in Valkey allows services to publish messages to named channels and subscribers to receive them in real-time. AskValkey uses Valkey pub/sub to power Socket.IO broadcasting across all connected browser clients.',
  'Sorted Sets in Valkey are collections of unique strings each scored by a float. ZINCRBY increments score, ZREVRANGE returns top items by score. AskValkey uses sorted sets to maintain a real-time leaderboard of the most-asked questions.',
  'Hashes in Valkey are maps of field-value pairs stored under a single key. AskValkey uses hashes to store full conversation history per session with HSET and HGET commands, with a 30-minute TTL.',
  'Rate limiting with Valkey counters uses INCR to increment a key and EXPIRE to set a time window. If the count exceeds the limit, a 429 response is returned with a retry-after time. AskValkey allows 5 AI calls per user per minute.',
  'Redis and Valkey share nearly identical APIs and are drop-in compatible. Valkey diverged from Redis 7.2.4 when Redis changed from BSD to SSPL license. Valkey uses BSD 3-Clause license and is governed by the Linux Foundation.',
  'AskValkey is a real-time AI knowledge assistant built for Build Beyond Limits 2.0. It uses Valkey for 6 features: semantic cache, vector embeddings, pub/sub, sorted set leaderboard, rate limiting counters, and conversation hashes.',
  'Agent memory in AI systems refers to persistent storage of context, preferences, and knowledge across sessions. Breeth provides intent-aware, graph-structured agent memory with hybrid BM25 + vector + graph traversal retrieval.',
  'Build Beyond Limits 2.0 is a hackathon powered by Valkey and hosted by React Hyderabad at Amazon Hyd13 campus, Hyderabad, on June 21 2026. Problem Statement 66 asks developers to build AI applications showcasing Valkey vector search, semantic caching, and agent memory.',
  'Socket.IO is a real-time bidirectional event library. Combined with Valkey pub/sub, Socket.IO scales across multiple server instances. Every question asked in AskValkey is broadcast to all connected users within 100ms.',
  'Docker Compose is used to run Valkey with a single command. The valkey/valkey:8 image runs on port 6379. AskValkey requires docker-compose up -d to start the Valkey container before the backend.',
];

export async function seedKnowledgeBase() {
  if (!process.env.BREETH_API_KEY) {
    console.log('[Breeth] No API key — skipping seed');
    return;
  }

  // Use Valkey to remember that we seeded (avoid re-seeding every restart)
  const valkey = getValkeyClient();
  const alreadySeeded = await valkey.get('breeth:seeded');
  if (alreadySeeded) {
    console.log('[Breeth] Knowledge base already seeded');
    return;
  }

  console.log('[Breeth] Seeding knowledge base with tech facts...');
  let written = 0;
  for (const content of SEED_EPISODES) {
    try {
      await writeEpisode(content, false);
      written++;
      await new Promise((r) => setTimeout(r, 300)); // gentle rate limiting
    } catch (err) {
      console.error('[Breeth] Seed failed:', err.message);
    }
  }

  // Mark as seeded for 30 days
  await valkey.set('breeth:seeded', '1', 'EX', 60 * 60 * 24 * 30);
  console.log(`[Breeth] Seeded ${written}/${SEED_EPISODES.length} episodes`);
}
