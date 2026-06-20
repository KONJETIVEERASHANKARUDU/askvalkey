import { Router } from 'express';

const router = Router();

// Map of SQL patterns to Valkey command translations
const TRANSLATIONS = [
  // ── SELECT ───────────────────────────────────────────────────────────────────
  {
    pattern: /^SELECT\s+\*\s+FROM\s+(\w+)\s+WHERE\s+id\s*=\s*['"]?(\w+)['"]?/i,
    translate: (m) => ({
      command: `HGETALL ${m[1]}:${m[2]}`,
      explanation: `Fetch all fields of the hash key "${m[1]}:${m[2]}"`,
      dataStructure: 'Hash',
      valkey_doc: 'https://valkey.io/commands/hgetall/',
    }),
  },
  {
    pattern: /^SELECT\s+(\w+)\s+FROM\s+(\w+)\s+WHERE\s+id\s*=\s*['"]?(\w+)['"]?/i,
    translate: (m) => ({
      command: `HGET ${m[2]}:${m[3]} ${m[1]}`,
      explanation: `Fetch field "${m[1]}" from hash "${m[2]}:${m[3]}"`,
      dataStructure: 'Hash',
      valkey_doc: 'https://valkey.io/commands/hget/',
    }),
  },
  {
    pattern: /^SELECT\s+\*\s+FROM\s+(\w+)\s+ORDER\s+BY\s+score\s+DESC\s+LIMIT\s+(\d+)/i,
    translate: (m) => ({
      command: `ZREVRANGE ${m[1]}:leaderboard 0 ${parseInt(m[2]) - 1} WITHSCORES`,
      explanation: `Top ${m[2]} entries from sorted set leaderboard`,
      dataStructure: 'Sorted Set',
      valkey_doc: 'https://valkey.io/commands/zrevrange/',
    }),
  },
  {
    pattern: /^SELECT\s+COUNT\(\*\)\s+FROM\s+(\w+)/i,
    translate: (m) => ({
      command: `GET ${m[1]}:count`,
      explanation: `Counter stored as a string key (use INCR to increment)`,
      dataStructure: 'String (Counter)',
      valkey_doc: 'https://valkey.io/commands/get/',
    }),
  },
  {
    pattern: /^SELECT\s+\*\s+FROM\s+(\w+)/i,
    translate: (m) => ({
      command: `KEYS ${m[1]}:*`,
      explanation: `List all keys matching pattern "${m[1]}:*" (use SCAN in production)`,
      dataStructure: 'String / Any',
      valkey_doc: 'https://valkey.io/commands/scan/',
    }),
  },

  // ── INSERT ───────────────────────────────────────────────────────────────────
  {
    pattern: /^INSERT\s+INTO\s+(\w+)\s*\(([^)]+)\)\s+VALUES\s*\(([^)]+)\)/i,
    translate: (m) => {
      const cols = m[2].split(',').map((c) => c.trim());
      const vals = m[3].split(',').map((v) => v.trim().replace(/['"]/g, ''));
      const idIdx = cols.findIndex((c) => c.toLowerCase() === 'id');
      const id = idIdx >= 0 ? vals[idIdx] : 'new_id';
      const pairs = cols
        .filter((_, i) => i !== idIdx)
        .flatMap((c, i) => [c, vals[idIdx >= 0 ? (i >= idIdx ? i + 1 : i) : i]]);
      return {
        command: `HSET ${m[1]}:${id} ${pairs.join(' ')}`,
        explanation: `Store row as a hash. Each column = hash field.`,
        dataStructure: 'Hash',
        valkey_doc: 'https://valkey.io/commands/hset/',
      };
    },
  },

  // ── UPDATE ───────────────────────────────────────────────────────────────────
  {
    pattern: /^UPDATE\s+(\w+)\s+SET\s+(\w+)\s*=\s*['"]?([^'"]+)['"]?\s+WHERE\s+id\s*=\s*['"]?(\w+)['"]?/i,
    translate: (m) => ({
      command: `HSET ${m[1]}:${m[4]} ${m[2]} ${m[3]}`,
      explanation: `Update field "${m[2]}" in hash "${m[1]}:${m[4]}"`,
      dataStructure: 'Hash',
      valkey_doc: 'https://valkey.io/commands/hset/',
    }),
  },

  // ── DELETE ───────────────────────────────────────────────────────────────────
  {
    pattern: /^DELETE\s+FROM\s+(\w+)\s+WHERE\s+id\s*=\s*['"]?(\w+)['"]?/i,
    translate: (m) => ({
      command: `DEL ${m[1]}:${m[2]}`,
      explanation: `Delete hash key "${m[1]}:${m[2]}"`,
      dataStructure: 'Any',
      valkey_doc: 'https://valkey.io/commands/del/',
    }),
  },
  {
    pattern: /^DELETE\s+FROM\s+(\w+)/i,
    translate: (m) => ({
      command: `UNLINK ${m[1]}:*  # use SCAN + UNLINK in production`,
      explanation: `Delete all keys matching "${m[1]}:*" pattern. Never use KEYS in prod.`,
      dataStructure: 'Any',
      valkey_doc: 'https://valkey.io/commands/unlink/',
    }),
  },

  // ── JOIN ─────────────────────────────────────────────────────────────────────
  {
    pattern: /^SELECT.+JOIN.+/i,
    translate: () => ({
      command: `# Multi-key pipeline:\nMGET user:1 profile:1 settings:1`,
      explanation: `Valkey doesn't do JOINs. Denormalize data into hashes or pipeline multiple GETs.`,
      dataStructure: 'Pipeline / Hash',
      valkey_doc: 'https://valkey.io/commands/mget/',
    }),
  },

  // ── GROUP BY / aggregate ─────────────────────────────────────────────────────
  {
    pattern: /^SELECT.+GROUP\s+BY.+/i,
    translate: () => ({
      command: `ZREVRANGEBYSCORE leaderboard:scores +inf -inf WITHSCORES`,
      explanation: `Use Sorted Sets for grouped/ranked aggregations. Score = aggregate value.`,
      dataStructure: 'Sorted Set',
      valkey_doc: 'https://valkey.io/commands/zrangebyscore/',
    }),
  },

  // ── CREATE TABLE ─────────────────────────────────────────────────────────────
  {
    pattern: /^CREATE\s+TABLE\s+(\w+)/i,
    translate: (m) => ({
      command: `# No schema needed! Suggested patterns:\nHSET ${m[1]}:id field1 val1 field2 val2  # Hash = row\nZADD ${m[1]}:index score member  # Sorted set = indexed lookup`,
      explanation: `Valkey is schemaless. Model rows as hashes, indexes as sorted sets.`,
      dataStructure: 'Hash + Sorted Set',
      valkey_doc: 'https://valkey.io/topics/data-types/',
    }),
  },

  // ── WHERE IN (set membership) ─────────────────────────────────────────────────
  {
    pattern: /^SELECT.+WHERE\s+\w+\s+IN\s*\(/i,
    translate: () => ({
      command: `SMEMBERS myset  # or SISMEMBER myset value`,
      explanation: `Use Sets for membership checks. SISMEMBER is O(1).`,
      dataStructure: 'Set',
      valkey_doc: 'https://valkey.io/commands/sismember/',
    }),
  },
];

router.post('/', (req, res) => {
  const { sql } = req.body;
  if (!sql || typeof sql !== 'string') {
    return res.status(400).json({ error: 'sql field required' });
  }

  const trimmed = sql.trim();

  for (const rule of TRANSLATIONS) {
    const match = trimmed.match(rule.pattern);
    if (match) {
      try {
        const result = rule.translate(match);
        return res.json({ input: trimmed, ...result });
      } catch {}
    }
  }

  // Fallback
  return res.json({
    input: trimmed,
    command: '# Could not auto-translate this query',
    explanation:
      'Try simpler patterns: SELECT, INSERT, UPDATE, DELETE, CREATE TABLE. Valkey models data as Strings, Hashes, Lists, Sets, Sorted Sets, and Streams.',
    dataStructure: 'N/A',
    valkey_doc: 'https://valkey.io/topics/data-types/',
  });
});

export default router;
