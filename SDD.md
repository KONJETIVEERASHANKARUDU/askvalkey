# Software Design Document (SDD)
# AskValkey — Real-Time AI Knowledge Assistant

**Hackathon:** Build Beyond Limits 2.0 — React Hyderabad x Valkey  
**Problem Statement:** Track B #66 — Valkey for AI  
**Date:** June 20, 2026  
**Author:** Veera Shankarudu  

---

## 1. Project Overview

### 1.1 What Is AskValkey?
AskValkey is a real-time AI-powered Q&A platform that demonstrates Valkey's
capabilities in AI workloads. Users ask questions, Breeth AI answers them,
and Valkey makes the system fast, smart, and scalable by caching answers
semantically, searching vectors, rate limiting, managing conversations, and
broadcasting events live.

### 1.2 Problem It Solves
Every company using AI APIs (OpenAI, Gemini, etc.) faces:
- **High cost** — every question = money spent
- **Slow repeated answers** — same question asked 1000 times = 1000 AI calls
- **No real-time collaboration** — one user asks, others don't benefit

AskValkey solves all three using Valkey.

### 1.3 Mandatory Requirements
| Requirement | How We Meet It |
|-------------|---------------|
| ✅ Valkey | Used in 6 different ways |
| ✅ Breeth AI | Core AI engine for answering questions |
| ✅ React.js | Frontend UI |

---

## 2. Architecture

### 2.1 High-Level Architecture
```
┌─────────────────────────────────────────────────────┐
│                  React Frontend                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────────┐ │
│  │ Chat UI  │ │Live Feed │ │  Stats Dashboard     │ │
│  └──────────┘ └──────────┘ └──────────────────────┘ │
└────────────────────┬────────────────────────────────┘
                     │ HTTP + WebSocket (Socket.IO)
┌────────────────────▼────────────────────────────────┐
│              Node.js + Express Backend               │
│  ┌──────────────────────────────────────────────┐   │
│  │              API Routes                      │   │
│  │  POST /api/ask    GET /api/stats             │   │
│  │  GET /api/history GET /api/leaderboard       │   │
│  └──────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────┐   │
│  │           Socket.IO Server                   │   │
│  │  Events: question, answer, cache_hit, stats  │   │
│  └──────────────────────────────────────────────┘   │
│  ┌─────────────┐  ┌──────────────────────────────┐  │
│  │  Breeth AI  │  │       Valkey Client           │  │
│  │  Service    │  │   (ioredis compatible)        │  │
│  └─────────────┘  └──────────────────────────────┘  │
└────────────────────┬────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────┐
│                    Valkey                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │ Semantic │ │ Sorted   │ │  Hash    │            │
│  │  Cache   │ │  Sets    │ │  Store   │            │
│  │ (String) │ │(Leaderbd)│ │ (Chat)   │            │
│  └──────────┘ └──────────┘ └──────────┘            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │ Pub/Sub  │ │ Counters │ │ Streams  │            │
│  │(Socket.IO│ │  (Rate   │ │(Analytics│            │
│  │ Adapter) │ │  Limit)  │ │   Log)   │            │
│  └──────────┘ └──────────┘ └──────────┘            │
└─────────────────────────────────────────────────────┘
```

### 2.2 Data Flow — Ask a Question
```
User types question
        ↓
React sends POST /api/ask
        ↓
Backend generates vector embedding for question
        ↓
Search Valkey semantic cache (cosine similarity)
        ↓
    Found?
   YES ──→ Return cached answer (CACHE HIT, ~0.03s)
   NO  ──→ Call Breeth AI API (~2s)
            ↓
           Store answer + embedding in Valkey cache
            ↓
           Increment AI call counter
        ↓
Publish event to Valkey pub/sub channel
        ↓
Socket.IO broadcasts to ALL connected clients
        ↓
All React frontends update live feed + stats
```

---

## 3. Tech Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| Frontend | React.js | 19 | UI |
| Frontend | Socket.IO Client | 4.x | Real-time connection |
| Frontend | Axios | 1.x | HTTP requests |
| Frontend | TailwindCSS | 3.x | Styling |
| Backend | Node.js | 20+ | Runtime |
| Backend | Express | 4.x | HTTP server |
| Backend | Socket.IO | 4.x | WebSocket server |
| Backend | ioredis | 5.x | Valkey client |
| AI | Breeth AI API | - | Question answering |
| AI | @xenova/transformers | 3.x | Vector embeddings (local) |
| Cache | Valkey | 8.x | All caching + pub/sub |
| DevOps | Docker + docker-compose | 29.x | Run Valkey locally |

---

## 4. Valkey Usage — 6 Features

### 4.1 Semantic Cache (String + JSON)
**Key pattern:** `cache:semantic:<hash_of_embedding>`  
**TTL:** 1 hour  
**Purpose:** Store AI answers. Similar questions return same cached answer.

```
SET cache:semantic:abc123 '{"question":"What is Valkey?","answer":"Valkey is...","timestamp":1234}' EX 3600
GET cache:semantic:abc123
```

### 4.2 Vector Search (Similarity Matching)
**Purpose:** Find semantically similar cached questions  
**How:** Generate embedding → compare cosine similarity with stored embeddings  
**Key pattern:** `embedding:<hash>` → stores float array  

```
// Store embedding
SET embedding:abc123 '[0.12, 0.34, 0.56, ...]' EX 3600

// On new question: fetch all embeddings, compute cosine similarity
// If similarity > 0.85 → CACHE HIT
```

### 4.3 Pub/Sub (Real-Time Broadcasting)
**Channel:** `askvalkey:events`  
**Purpose:** Broadcast question/answer events to all connected Socket.IO servers  
**Used by:** Socket.IO adapter for multi-server support  

```
PUBLISH askvalkey:events '{"type":"answer","question":"...","source":"cache"}'
SUBSCRIBE askvalkey:events
```

### 4.4 Sorted Sets (Leaderboard)
**Key:** `leaderboard:questions`  
**Purpose:** Track most asked questions  
**TTL:** None (persistent)

```
ZINCRBY leaderboard:questions 1 "What is Valkey?"
ZREVRANGE leaderboard:questions 0 9 WITHSCORES
```

### 4.5 Counters with TTL (Rate Limiting)
**Key pattern:** `ratelimit:<userId>:<minute>`  
**Purpose:** Max 5 AI calls per user per minute  
**TTL:** 60 seconds

```
INCR ratelimit:user123:202506201430
EXPIRE ratelimit:user123:202506201430 60
GET ratelimit:user123:202506201430  // if > 5 → block
```

### 4.6 Hashes (Conversation Memory)
**Key pattern:** `conversation:<sessionId>`  
**Purpose:** Store full conversation history per user session  
**TTL:** 30 minutes

```
HSET conversation:sess456 messages '[{"role":"user","content":"..."},...]'
HGET conversation:sess456 messages
EXPIRE conversation:sess456 1800
```

---

## 5. API Design

### 5.1 REST Endpoints

#### POST /api/ask
Ask a question to Breeth AI (or get from cache)

**Request:**
```json
{
  "question": "What is semantic caching?",
  "sessionId": "sess_abc123"
}
```

**Response:**
```json
{
  "answer": "Semantic caching is...",
  "source": "cache",
  "responseTime": 32,
  "similarity": 0.94,
  "cacheKey": "cache:semantic:abc123"
}
```

**Source values:** `"cache"` | `"ai"`

---

#### GET /api/stats
Get global platform statistics

**Response:**
```json
{
  "totalQuestions": 47,
  "cacheHits": 32,
  "aiCalls": 15,
  "hitRate": 68.1,
  "costSaved": 0.030,
  "avgResponseTime": {
    "cache": 31,
    "ai": 1840
  }
}
```

---

#### GET /api/history/:sessionId
Get conversation history for a session

**Response:**
```json
{
  "sessionId": "sess_abc123",
  "messages": [
    { "role": "user", "content": "What is Valkey?", "timestamp": 1234 },
    { "role": "assistant", "content": "Valkey is...", "source": "ai", "timestamp": 1235 }
  ]
}
```

---

#### GET /api/leaderboard
Get top 10 most asked questions

**Response:**
```json
{
  "leaderboard": [
    { "rank": 1, "question": "What is Valkey?", "count": 12 },
    { "rank": 2, "question": "What is semantic caching?", "count": 8 }
  ]
}
```

---

#### DELETE /api/cache
Clear all semantic cache (admin)

**Response:**
```json
{ "cleared": true, "keysDeleted": 47 }
```

---

### 5.2 Socket.IO Events

#### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `join` | `{ sessionId }` | User connects |
| `ask` | `{ question, sessionId }` | User asks a question |
| `leave` | `{ sessionId }` | User disconnects |

#### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `answer` | `{ question, answer, source, responseTime }` | Answer ready |
| `live_event` | `{ type, question, source, timestamp }` | Live feed update |
| `stats_update` | `{ totalQuestions, hitRate, ... }` | Updated stats |
| `rate_limited` | `{ retryAfter }` | User hit rate limit |
| `typing` | `{}` | AI is processing |

---

## 6. Frontend Components

### 6.1 Component Tree
```
App.js
├── Header.jsx              — Logo + connection status
├── ChatPanel.jsx           — Left side: main chat interface
│   ├── MessageList.jsx     — Scrollable message history
│   │   └── MessageBubble.jsx — Single message (user/AI/cache)
│   ├── InputBar.jsx        — Text input + Ask button
│   └── TypingIndicator.jsx — "AI is thinking..."
├── LiveFeed.jsx            — Right side: real-time activity
│   └── FeedItem.jsx        — Single live feed event
├── StatsBar.jsx            — Top: hit rate, cost saved, total Q's
└── Leaderboard.jsx         — Bottom right: top questions
```

### 6.2 Page Layout
```
┌─────────────────────────────────────────────────────┐
│  🔴 AskValkey          Stats: 68% hit | $0.03 saved │  ← Header + StatsBar
├────────────────────────────┬────────────────────────┤
│                            │  📡 Live Feed          │
│     Chat Panel             │  ─────────────────     │
│  ┌────────────────────┐    │  ❓ User asked...       │
│  │ 💬 Bubbles         │    │  ⚡ Cache HIT           │
│  │                    │    │  🤖 AI answered         │
│  │                    │    │  ❓ User asked...       │
│  └────────────────────┘    ├────────────────────────┤
│  [Type question...] [Ask]  │  🏆 Leaderboard        │
│                            │  1. What is Valkey? 12 │
│                            │  2. Explain cache... 8 │
└────────────────────────────┴────────────────────────┘
```

### 6.3 Color Coding
| Color | Meaning |
|-------|---------|
| 🟢 Green | Cache HIT — answered from Valkey |
| 🔵 Blue | AI Answer — answered by Breeth AI |
| 🟡 Yellow | Rate limit warning |
| 🔴 Red | Error |

---

## 7. Folder Structure

```
valkey-react/
├── SDD.md                          ← This file
├── docker-compose.yml              ← Valkey container
├── README.md
│
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── server.js                   ← Entry point
│   ├── src/
│   │   ├── config/
│   │   │   ├── valkey.js           ← Valkey connection
│   │   │   └── breeth.js           ← Breeth AI config
│   │   ├── services/
│   │   │   ├── cacheService.js     ← Semantic cache logic
│   │   │   ├── embeddingService.js ← Vector embeddings
│   │   │   ├── breethService.js    ← Breeth AI calls
│   │   │   ├── rateLimitService.js ← Rate limiting
│   │   │   └── statsService.js     ← Stats from Valkey
│   │   ├── routes/
│   │   │   ├── ask.js              ← POST /api/ask
│   │   │   ├── stats.js            ← GET /api/stats
│   │   │   ├── history.js          ← GET /api/history
│   │   │   └── leaderboard.js      ← GET /api/leaderboard
│   │   └── socket/
│   │       └── handlers.js         ← Socket.IO event handlers
│
└── frontend/
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── App.js
        ├── index.js
        ├── socket.js               ← Socket.IO client setup
        ├── api.js                  ← Axios API calls
        ├── components/
        │   ├── Header.jsx
        │   ├── ChatPanel.jsx
        │   ├── MessageList.jsx
        │   ├── MessageBubble.jsx
        │   ├── InputBar.jsx
        │   ├── TypingIndicator.jsx
        │   ├── LiveFeed.jsx
        │   ├── FeedItem.jsx
        │   ├── StatsBar.jsx
        │   └── Leaderboard.jsx
        └── styles/
            └── index.css
```

---

## 8. Docker Setup

### docker-compose.yml
```yaml
version: '3.8'
services:
  valkey:
    image: valkey/valkey:8
    ports:
      - "6379:6379"
    command: valkey-server --appendonly yes
    volumes:
      - valkey_data:/data

volumes:
  valkey_data:
```

---

## 9. Environment Variables

### backend/.env
```
PORT=5000
VALKEY_HOST=localhost
VALKEY_PORT=6379
BREETH_API_KEY=your_breeth_api_key_here
BREETH_API_URL=https://api.thebreeth.com
SIMILARITY_THRESHOLD=0.85
RATE_LIMIT_MAX=5
RATE_LIMIT_WINDOW=60
SESSION_TTL=1800
CACHE_TTL=3600
```

---

## 10. Build Plan — Tonight's Schedule

| Phase | What | Time |
|-------|------|------|
| **Phase 1** | Docker + Valkey running, backend scaffold | 45 min |
| **Phase 2** | Breeth AI integration + ask endpoint | 45 min |
| **Phase 3** | Semantic cache service | 45 min |
| **Phase 4** | Socket.IO real-time events | 30 min |
| **Phase 5** | React frontend — chat panel | 45 min |
| **Phase 6** | React frontend — live feed + stats | 30 min |
| **Phase 7** | Leaderboard + rate limiter | 30 min |
| **Phase 8** | Polish + submission file | 30 min |
| **Total** | | **~5 hours** |

---

## 11. Submission Details

**File name:** `askvalkey_veera-shankarudu.md`  
**PR title:** `Submission: AskValkey - Veera Shankarudu`  
**Problem Statement:** Track B #66 — Valkey for AI  
**Your repo:** https://github.com/YOUR_USERNAME/askvalkey  
**Fork:** https://github.com/reacthyderabad/build-beyond-limits-2.0  

---

## 12. Demo Script (For Tomorrow's Presentation)

```
Step 1: Show empty stats — 0 questions, 0 cache hits

Step 2: Ask "What is Valkey?"
        → Breeth AI answers in ~2 seconds
        → Live feed updates on second tab
        → Stats: 1 question, 0 cache hits, 1 AI call

Step 3: Ask "Explain Valkey to me"
        → CACHE HIT — 0.03 seconds
        → Green indicator shown
        → Stats: 2 questions, 1 cache hit (50%)

Step 4: Ask 5 questions rapidly
        → Rate limit kicks in
        → "Slow down! Try again in 45 seconds"

Step 5: Show leaderboard
        → Top questions ranked by frequency

Step 6: Show stats
        → "We saved $0.004 in AI API costs with just 5 questions"
        → "At 1 million questions/day that's $800/day saved"
```

---

*SDD Complete — Ready to Build*
