import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

import { getValkeyClient, getPubClient, getSubClient } from './services/valkeyClient.js';
import { seedKnowledgeBase } from './services/breethService.js';

import askRouter from './routes/ask.js';
import statsRouter from './routes/stats.js';
import historyRouter from './routes/history.js';
import leaderboardRouter from './routes/leaderboard.js';
import suggestionsRouter from './routes/suggestions.js';
import agentMemoryRouter from './routes/agentMemory.js';
import aiToggleRouter from './routes/aiToggle.js';
import cacheRouter from './routes/cache.js';
import adminRouter from './routes/admin.js';
import sqlTranslateRouter from './routes/sqlTranslate.js';
import quizRouter from './routes/quiz.js';
import urlShortenRouter from './routes/urlShorten.js';
import pollRouter from './routes/poll.js';
import queueRouter from './routes/queue.js';
import adclickRouter from './routes/adclick.js';
import chatRouter from './routes/chat.js';
import metricsRouter from './routes/metrics.js';
import ratelimitRouter from './routes/ratelimit.js';
import walletRouter from './routes/wallet.js';
import lockRouter from './routes/lock.js';
import streamsRouter from './routes/streams.js';
import hllRouter from './routes/hll.js';
import geoRouter from './routes/geo.js';
import autocompleteRouter from './routes/autocomplete.js';
import sessionRouter from './routes/session.js';
import flagsRouter from './routes/flags.js';
import jobsRouter from './routes/jobs.js';
import bitmapRouter from './routes/bitmap.js';
import socialRouter from './routes/social.js';
import cartRouter from './routes/cart.js';
import otpRouter from './routes/otp.js';
import inventoryRouter from './routes/inventory.js';
import pubsubRouter from './routes/pubsub.js';
import timeleaderRouter from './routes/timeleader.js';
import consumerGroupsRouter from './routes/consumerGroups.js';
import keyScannerRouter from './routes/keyScanner.js';
import bitfieldRouter from './routes/bitfield.js';
import serverConfigRouter from './routes/serverConfig.js';
import objectEncodingRouter from './routes/objectEncoding.js';
import trendingRouter from './routes/trending.js';
import circuitBreakerRouter from './routes/circuitBreaker.js';
import presenceRouter from './routes/presence.js';
import tagSearchRouter from './routes/tagSearch.js';
import ttlManagerRouter from './routes/ttlManager.js';
import transactionsRouter from './routes/transactions.js';
import luaScriptsRouter from './routes/luaScripts.js';
import memoryStatsRouter from './routes/memoryStats.js';
import randomSamplingRouter from './routes/randomSampling.js';
import atomicOpsRouter from './routes/atomicOps.js';
import keyMigrationRouter from './routes/keyMigration.js';
import aclManagerRouter from './routes/aclManager.js';
import pipelineDemoRouter from './routes/pipelineDemo.js';
import clientInfoRouter from './routes/clientInfo.js';
import lolwutRouter from './routes/lolwut.js';
import commandDocsRouter from './routes/commandDocs.js';
import blockingOpsRouter from './routes/blockingOps.js';
import listExtRouter from './routes/listExtended.js';
import setAlgebraRouter from './routes/setAlgebra.js';
import zsetExtRouter from './routes/zsetExtended.js';
import latencyRouter from './routes/latencyMonitor.js';
import bulkStringsRouter from './routes/bulkStrings.js';
import valkeyFunctionsRouter from './routes/valkeyFunctions.js';
import streamAdvancedRouter from './routes/streamAdvanced.js';
import objectIntroRouter from './routes/objectIntrospection.js';
import stringRangeRouter from './routes/stringRange.js';
import keyspaceEventsRouter from './routes/keyspaceEvents.js';
import sortDemoRouter from './routes/sortDemo.js';
import slowlogRouter from './routes/slowlog.js';
import dumpRestoreRouter from './routes/dumpRestore.js';
import copyDemoRouter from './routes/copyDemo.js';
import randomFieldsRouter from './routes/randomFields.js';
import setCardinalityRouter from './routes/setCardinality.js';
import expirySuiteRouter from './routes/expirySuite.js';
import replicationInfoRouter from './routes/replicationInfo.js';
import geoSearchRouter from './routes/geoSearch.js';
import helloProtoRouter from './routes/helloProto.js';
import pubsubStatsRouter from './routes/pubsubStats.js';
import objectFullRouter from './routes/objectFull.js';
import bitfieldRoRouter from './routes/bitfieldRo.js';
import xreadPullRouter from './routes/xreadPull.js';
import waitSyncRouter from './routes/waitSync.js';
import clientControlRouter from './routes/clientControl.js';
import commandInspectRouter from './routes/commandInspect.js';
import multiViewKeysRouter from './routes/multiViewKeys.js';

const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: FRONTEND_URL, methods: ['GET', 'POST'] },
});

app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json());

// Share io + pubClient with routes
const pubClient = getPubClient();
app.set('io', io);
app.set('pubClient', pubClient);

// Routes
app.use('/api/ask', askRouter);
app.use('/api/stats', statsRouter);
app.use('/api/history', historyRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/suggestions', suggestionsRouter);
app.use('/api/agent-memory', agentMemoryRouter);
app.use('/api/ai-toggle', aiToggleRouter);
app.use('/api/cache', cacheRouter);
app.use('/api/admin', adminRouter);
app.use('/api/sql-translate', sqlTranslateRouter);
app.use('/api/quiz', quizRouter);
app.use('/api/urlshorten', urlShortenRouter);
app.use('/api/poll', pollRouter);
app.use('/api/queue', queueRouter);
app.use('/api/adclick', adclickRouter);
app.use('/api/chat', chatRouter);
app.use('/api/metrics', metricsRouter);
app.use('/api/ratelimit', ratelimitRouter);
app.use('/api/wallet', walletRouter);
app.use('/api/lock', lockRouter);
app.use('/api/streams', streamsRouter);
app.use('/api/hll', hllRouter);
app.use('/api/geo', geoRouter);
app.use('/api/autocomplete', autocompleteRouter);
app.use('/api/session', sessionRouter);
app.use('/api/flags', flagsRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/bitmap', bitmapRouter);
app.use('/api/social', socialRouter);
app.use('/api/cart', cartRouter);
app.use('/api/otp', otpRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/pubsub', pubsubRouter);
app.use('/api/timeleader', timeleaderRouter);
app.use('/api/consumer-groups', consumerGroupsRouter);
app.use('/api/key-scanner', keyScannerRouter);
app.use('/api/bitfield', bitfieldRouter);
app.use('/api/server-config', serverConfigRouter);
app.use('/api/object-encoding', objectEncodingRouter);
app.use('/api/trending', trendingRouter);
app.use('/api/circuit-breaker', circuitBreakerRouter);
app.use('/api/presence', presenceRouter);
app.use('/api/tag-search', tagSearchRouter);
app.use('/api/ttl-manager', ttlManagerRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/lua', luaScriptsRouter);
app.use('/api/memory-stats', memoryStatsRouter);
app.use('/api/random', randomSamplingRouter);
app.use('/api/atomic', atomicOpsRouter);
app.use('/api/key-migration', keyMigrationRouter);
app.use('/api/acl', aclManagerRouter);
app.use('/api/pipeline', pipelineDemoRouter);
app.use('/api/client-info', clientInfoRouter);
app.use('/api/lolwut', lolwutRouter);
app.use('/api/command-docs', commandDocsRouter);
app.use('/api/blocking', blockingOpsRouter);
app.use('/api/list-ext', listExtRouter);
app.use('/api/set-algebra', setAlgebraRouter);
app.use('/api/zset-ext', zsetExtRouter);
app.use('/api/latency', latencyRouter);
app.use('/api/bulk-strings', bulkStringsRouter);
app.use('/api/functions', valkeyFunctionsRouter);
app.use('/api/stream-advanced', streamAdvancedRouter);
app.use('/api/object-intro', objectIntroRouter);
app.use('/api/string-range', stringRangeRouter);
app.use('/api/keyspace-events', keyspaceEventsRouter);
app.use('/api/sort', sortDemoRouter);
app.use('/api/slowlog', slowlogRouter);
app.use('/api/dump-restore', dumpRestoreRouter);
app.use('/api/copy', copyDemoRouter);
app.use('/api/random-fields', randomFieldsRouter);
app.use('/api/set-cardinality', setCardinalityRouter);
app.use('/api/expiry', expirySuiteRouter);
app.use('/api/replication', replicationInfoRouter);
app.use('/api/geo', geoSearchRouter);
app.use('/api/hello', helloProtoRouter);
app.use('/api/pubsub-stats', pubsubStatsRouter);
app.use('/api/object-full', objectFullRouter);
app.use('/api/bitfield-ro', bitfieldRoRouter);
app.use('/api/xread', xreadPullRouter);
app.use('/api/wait', waitSyncRouter);
app.use('/api/client', clientControlRouter);
app.use('/api/command-inspect', commandInspectRouter);
app.use('/api/multiview', multiViewKeysRouter);

app.get('/api/health', async (req, res) => {
  try {
    await getValkeyClient().ping();
    res.json({ status: 'ok', valkey: 'connected', timestamp: Date.now() });
  } catch {
    res.status(503).json({ status: 'degraded', valkey: 'disconnected', timestamp: Date.now() });
  }
});

// ─── Socket.IO ────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('[Socket] Connected:', socket.id);
  socket.on('join', ({ sessionId }) => socket.join(sessionId));
  socket.on('leave', ({ sessionId }) => socket.leave(sessionId));
  socket.on('disconnect', () => console.log('[Socket] Disconnected:', socket.id));
});

// ─── Valkey Pub/Sub → Socket.IO ───────────────────────────────────────────────
const subClient = getSubClient();
subClient.subscribe('askvalkey:events', (err) => {
  if (err) console.error('[Sub] Subscribe error:', err);
  else console.log('[Sub] Subscribed to askvalkey:events');
});

subClient.on('message', (channel, message) => {
  if (channel !== 'askvalkey:events') return;
  try {
    const event = JSON.parse(message);
    io.emit('live_event', event);
    if (event.type === 'stats_update') io.emit('stats_update', event);

    if (event.type === 'answer' || event.type === 'cache_hit') {
      const v = getValkeyClient();
      v.zrevrange('leaderboard:questions', 0, 9, 'WITHSCORES').then((raw) => {
        const leaderboard = [];
        for (let i = 0; i < raw.length; i += 2) {
          leaderboard.push({ rank: Math.floor(i / 2) + 1, question: raw[i], count: parseInt(raw[i + 1]) });
        }
        io.emit('leaderboard_update', { leaderboard });
      });
    }
  } catch (err) {
    console.error('[Sub] Parse error:', err.message);
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
async function start() {
  const valkey = getValkeyClient();
  try {
    await valkey.ping();
    console.log('[Valkey] Reachable');
  } catch (err) {
    console.error('[Valkey] Not reachable:', err.message);
    console.error('Start Valkey first: docker-compose up -d valkey');
    process.exit(1);
  }

  httpServer.listen(PORT, () => {
    console.log(`\n⚡ AskValkey Backend → http://localhost:${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health\n`);
  });

  // Seed Breeth knowledge base in background (after 3s)
  if (process.env.BREETH_API_KEY) {
    setTimeout(() => seedKnowledgeBase().catch((e) => console.error('[Seed]', e.message)), 3000);
  }
}

start().catch(console.error);
