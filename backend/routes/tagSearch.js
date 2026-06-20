import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const ARTICLES = [
  { id: 'a1', title: 'Getting Started with Valkey', tags: ['valkey', 'tutorial', 'beginner'] },
  { id: 'a2', title: 'Redis vs Valkey: A Deep Dive', tags: ['valkey', 'redis', 'comparison'] },
  { id: 'a3', title: 'Building Real-Time Apps with Socket.IO', tags: ['react', 'nodejs', 'realtime'] },
  { id: 'a4', title: 'Caching Strategies for Production', tags: ['valkey', 'caching', 'performance'] },
  { id: 'a5', title: 'React Hooks Deep Dive', tags: ['react', 'javascript', 'tutorial'] },
  { id: 'a6', title: 'Distributed Systems with Valkey', tags: ['valkey', 'distributed', 'advanced'] },
  { id: 'a7', title: 'Node.js Performance Tips', tags: ['nodejs', 'performance', 'advanced'] },
  { id: 'a8', title: 'Hackathon Winning Strategies', tags: ['hackathon', 'tutorial', 'beginner'] },
  { id: 'a9', title: 'Stream Processing with XADD', tags: ['valkey', 'streams', 'advanced'] },
  { id: 'a10', title: 'React + Valkey Full Stack App', tags: ['react', 'valkey', 'tutorial'] },
];

// POST /seed  — index all articles by tag
router.post('/seed', async (req, res) => {
  const v = getValkeyClient();
  // Clear old
  const [, old] = await v.scan(0, 'MATCH', 'tag:*', 'COUNT', 100);
  if (old.length) await v.del(...old);
  await v.del('articles:all');

  for (const article of ARTICLES) {
    await v.hset(`article:${article.id}`, 'title', article.title, 'tags', article.tags.join(','));
    await v.sadd('articles:all', article.id);
    for (const tag of article.tags) {
      await v.sadd(`tag:${tag}`, article.id);
    }
  }
  const tags = [...new Set(ARTICLES.flatMap(a => a.tags))];
  res.json({ ok: true, articles: ARTICLES.length, tags });
});

// GET /tags  — all available tags
router.get('/tags', async (req, res) => {
  const v = getValkeyClient();
  const [, tagKeys] = await v.scan(0, 'MATCH', 'tag:*', 'COUNT', 50);
  const tags = await Promise.all(tagKeys.map(async k => {
    const tag = k.replace('tag:', '');
    const count = await v.scard(k);
    return { tag, count };
  }));
  tags.sort((a, b) => b.count - a.count);
  res.json({ tags });
});

// GET /search?tags=valkey,react  — SINTER multi-tag
router.get('/search', async (req, res) => {
  const { tags } = req.query;
  if (!tags) return res.status(400).json({ error: 'tags required' });
  const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);
  if (!tagList.length) return res.status(400).json({ error: 'at least one tag' });

  const v = getValkeyClient();
  const tagKeys = tagList.map(t => `tag:${t}`);

  let articleIds;
  if (tagKeys.length === 1) {
    articleIds = await v.smembers(tagKeys[0]);
  } else {
    // SINTER — articles matching ALL tags
    articleIds = await v.sinter(...tagKeys);
  }

  const articles = await Promise.all(articleIds.map(async id => {
    const data = await v.hgetall(`article:${id}`);
    return data ? { id, ...data } : null;
  }));

  res.json({
    tags: tagList,
    operation: tagKeys.length > 1 ? 'SINTER' : 'SMEMBERS',
    count: articles.filter(Boolean).length,
    articles: articles.filter(Boolean),
  });
});

// GET /union?tags=react,nodejs  — SUNION — articles matching ANY tag
router.get('/union', async (req, res) => {
  const { tags } = req.query;
  if (!tags) return res.status(400).json({ error: 'tags required' });
  const tagKeys = tags.split(',').map(t => `tag:${t.trim()}`);
  const v = getValkeyClient();
  const articleIds = await v.sunion(...tagKeys);
  const articles = await Promise.all(articleIds.map(async id => {
    const data = await v.hgetall(`article:${id}`);
    return data ? { id, ...data } : null;
  }));
  res.json({ tags: tags.split(','), operation: 'SUNION', count: articles.filter(Boolean).length, articles: articles.filter(Boolean) });
});

export default router;
