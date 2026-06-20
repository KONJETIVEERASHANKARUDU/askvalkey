# Spec-Driven Development Document
## AskValkey — Real-Time AI Knowledge Assistant
### Build Beyond Limits 2.0 | React Hyderabad x Valkey | June 2026

---

## Table of Contents
1. [Problem Overview](#1-problem-overview)
2. [Goals & Non-Goals](#2-goals--non-goals)
3. [Actors & Roles](#3-actors--roles)
4. [User Stories](#4-user-stories)
5. [System Architecture](#5-system-architecture)
6. [Valkey Integration Spec](#6-valkey-integration-spec)
7. [Functional Requirements](#7-functional-requirements)
8. [Non-Functional Requirements](#8-non-functional-requirements)
9. [REST API Contracts](#9-rest-api-contracts)
10. [Socket.IO Event Contracts](#10-socketio-event-contracts)
11. [Frontend Component Spec](#11-frontend-component-spec)
12. [Breeth AI Integration Spec](#12-breeth-ai-integration-spec)
13. [Semantic Cache Logic Spec](#13-semantic-cache-logic-spec)
14. [Rate Limiting Spec](#14-rate-limiting-spec)
15. [Data Models](#15-data-models)
16. [Business Rules & Validations](#16-business-rules--validations)
17. [Error Handling Strategy](#17-error-handling-strategy)
18. [Security Spec](#18-security-spec)
19. [Test Scenarios](#19-test-scenarios)
20. [Build Phases](#20-build-phases)
21. [Submission Spec](#21-submission-spec)
22. [Demo Script](#22-demo-script)

---

## 1. Problem Overview

### Background
Every company using AI APIs (OpenAI, Gemini, Anthropic, Breeth) faces three core problems:

1. **Cost explosion** — Every question asked = money spent on AI API calls
2. **Repeated work** — Same question asked 1000 times hits the AI 1000 times
3. **No real-time collaboration** — One user gets an answer, others don't benefit

### Real-World Impact
| Scale | Without Cache | With AskValkey |
|-------|--------------|----------------|
| 1,000 questions/day | $2.00/day | $0.64/day (68% cache) |
| 100,000 questions/day | $200/day | $64/day |
| 1,000,000 questions/day | $2,000/day | $640/day |

### Solution
**AskValkey** — A real-time AI Q&A platform that:
- Uses **Breeth AI** to answer questions intelligently
- Uses **Valkey** in 6 different ways to make it fast, scalable, and smart
- Uses **React + Socket.IO** so all users benefit from every answer in real-time

### Hackathon Alignment
| Mandatory Requirement | How AskValkey Meets It |
|-----------------------|------------------------|
| ✅ Valkey | Used in 6 different ways (cache, vector, pub/sub, sorted sets, counters, hashes) |
| ✅ Breeth AI | Core AI engine — answers all cache-miss questions |
| ✅ React.js | Full React frontend with real-time UI |
| ✅ Problem Statement #66 | "Build AI-powered applications showcasing Valkey's vector search, semantic caching, and agent memory" |

---

## 2. Goals & Non-Goals

### Goals
- [x] Ask any question → get AI answer via Breeth AI
- [x] Semantic cache — similar questions return cached answers instantly
- [x] Vector search — cosine similarity matching for cache lookup
- [x] Real-time live feed — all users see questions/answers as they happen
- [x] Leaderboard — top questions ranked by frequency (Valkey sorted sets)
- [x] Rate limiting — max 5 AI calls per user per minute (Valkey counters)
- [x] Conversation memory — full chat history per session (Valkey hashes)
- [x] Stats dashboard — hit rate, cost saved, response times
- [x] Socket.IO powered by Valkey pub/sub for multi-server support
- [x] **Answer confidence score** — show similarity % on every cache hit
- [x] **Live cost saved counter** — big "$X.XX saved so far" updating in real time
- [x] **Question suggestions** — as user types, suggest similar past questions from Valkey
- [x] **Agent memory** — Valkey remembers context across sessions for smarter follow-up answers
- [x] **Topic clustering** — group similar questions into topics using vector similarity
- [x] **Cache TTL display** — show "answer expires in X min" on cached responses
- [x] **Kill AI toggle** — demo button to disable Breeth AI to prove cache serves all answers
- [x] **Before/After cost comparison** — live "$2.00/day → $0.64/day" updating as questions are asked

### Non-Goals (Out of Scope)
- [ ] User authentication / login system
- [ ] Persistent database (PostgreSQL/MySQL) — Valkey only
- [ ] Mobile app
- [ ] Admin panel for managing users
- [ ] PDF/document upload (stretch goal only)
- [ ] Multi-language support

---

## 3. Actors & Roles

| Actor | Description | What They Do |
|-------|-------------|-------------|
| **User** | Anyone who opens the app | Asks questions, sees answers, views live feed |
| **System (Backend)** | Node.js server | Routes questions, manages cache, calls Breeth AI |
| **Valkey** | In-memory data store | Caches, searches, rate-limits, publishes events |
| **Breeth AI** | External AI API | Answers questions on cache miss |
| **Socket.IO** | Real-time layer | Broadcasts events to all connected React clients |

---

## 4. User Stories

### Core Q&A
- **US-001**: As a user, I want to type a question and get an answer so that I can learn quickly.
- **US-002**: As a user, I want to see whether my answer came from cache or AI so that I understand the system.
- **US-003**: As a user, I want to see how fast the answer was so that I can appreciate the speed difference.
- **US-004**: As a user, I want to see my full conversation history so that I can refer back to past answers.

### Real-Time Features
- **US-101**: As a user, I want to see a live feed of all questions being asked so that I benefit from others' questions.
- **US-102**: As a user, I want answers to appear instantly if someone already asked the same thing so that I don't wait.
- **US-103**: As a user, I want to see "X is typing..." when Breeth AI is processing so that I know it's working.

### Stats & Leaderboard
- **US-201**: As a user, I want to see the global cache hit rate so that I understand the system's efficiency.
- **US-202**: As a user, I want to see total cost saved from caching so that I understand the business value.
- **US-203**: As a user, I want to see the top 10 most asked questions so that I see trending topics.

### Rate Limiting
- **US-301**: As a user, I want to be warned when I'm approaching the rate limit so that I can slow down.
- **US-302**: As a user, I want a clear error message when I'm rate limited so that I know when to retry.

---

## 5. System Architecture

### 5.1 High-Level Diagram
```
┌─────────────────────────────────────────────────────┐
│                  React Frontend                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────────┐ │
│  │ Chat UI  │ │Live Feed │ │  Stats + Leaderboard │ │
│  └──────────┘ └──────────┘ └──────────────────────┘ │
└────────────────────┬────────────────────────────────┘
          HTTP (Axios) + WebSocket (Socket.IO)
┌────────────────────▼────────────────────────────────┐
│              Node.js + Express Backend               │
│  ┌───────────────────────────────────────────────┐  │
│  │  Routes: /api/ask  /api/stats                 │  │
│  │          /api/history  /api/leaderboard       │  │
│  └───────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────┐  │
│  │  Socket.IO Server (Valkey pub/sub adapter)    │  │
│  └───────────────────────────────────────────────┘  │
│  ┌─────────────────┐  ┌────────────────────────┐    │
│  │  Breeth AI Svc  │  │    Valkey Client        │    │
│  │  (HTTP calls)   │  │    (ioredis)            │    │
│  └─────────────────┘  └────────────────────────┘    │
└────────────────────┬────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────┐
│                    Valkey 8.x                        │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────┐  │
│  │ Semantic     │  │ Sorted Sets  │  │  Hashes   │  │
│  │ Cache        │  │ (Leaderboard)│  │  (Chat)   │  │
│  │ (String+JSON)│  │              │  │           │  │
│  └──────────────┘  └──────────────┘  └───────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────┐  │
│  │  Pub/Sub     │  │  Counters    │  │  Streams  │  │
│  │ (Socket.IO   │  │  (Rate       │  │(Analytics)│  │
│  │  Adapter)    │  │   Limit)     │  │           │  │
│  └──────────────┘  └──────────────┘  └───────────┘  │
└─────────────────────────────────────────────────────┘
```

### 5.2 Request Flow — Ask a Question
```
User types question → React
        ↓
POST /api/ask { question, sessionId }
        ↓
Generate vector embedding (local, @xenova/transformers)
        ↓
Search Valkey semantic cache (cosine similarity)
        ↓
    Similarity > 0.85?
    YES → Return cached answer
          Source: "cache", responseTime: ~30ms
    NO  → Check rate limit (Valkey counter)
              ↓
          Rate limited? YES → 429 error
          NO → Call Breeth AI API
                   ↓
               Store answer + embedding in Valkey
               Increment stats counters
        ↓
Store message in conversation hash (Valkey)
Increment leaderboard (Valkey sorted set)
Publish event to Valkey pub/sub channel
        ↓
Socket.IO receives pub/sub event
Broadcasts to ALL connected React clients
        ↓
All React frontends update live
```

---

## 6. Valkey Integration Spec

### 6.1 Feature 1 — Semantic Cache (String)
**Purpose:** Store AI answers, return them for similar future questions
**Key Pattern:** `cache:qa:<sha256_of_question>`
**TTL:** 3600 seconds (1 hour)

```
SET cache:qa:abc123 '{"question":"What is Valkey?","answer":"Valkey is...","timestamp":1750000000,"model":"breeth-v1"}' EX 3600
GET cache:qa:abc123
DEL cache:qa:*  (admin clear)
```

**Acceptance Criteria:**
- AC-6.1.1: Exact same question must always return cached answer
- AC-6.1.2: Cache expires after 1 hour
- AC-6.1.3: Admin can clear all cache via DELETE /api/cache
- AC-6.1.4: Cache hit must be logged to stats

---

### 6.2 Feature 2 — Vector Embeddings (String)
**Purpose:** Enable semantic/similarity search — "What is Valkey?" matches "Explain Valkey"
**Key Pattern:** `embedding:<sha256_of_question>`
**TTL:** 3600 seconds (same as cache)

```
SET embedding:abc123 '[0.123, 0.456, 0.789, ...]' EX 3600
```

**Algorithm:**
1. Generate 384-dim embedding using `@xenova/transformers` (all-MiniLM-L6-v2)
2. On new question: generate embedding
3. Fetch all stored embeddings (KEYS embedding:*)
4. Compute cosine similarity with each
5. If max similarity > threshold (0.85) → CACHE HIT → return paired answer
6. Else → CACHE MISS → call Breeth AI

**Acceptance Criteria:**
- AC-6.2.1: "What is Valkey?" and "Explain Valkey to me" must produce similarity > 0.85
- AC-6.2.2: "What is Valkey?" and "What is the weather?" must produce similarity < 0.5
- AC-6.2.3: Embeddings must expire with their paired cache entry

---

### 6.3 Feature 3 — Pub/Sub (Real-Time Broadcasting)
**Purpose:** Broadcast events to all connected Socket.IO clients across multiple servers
**Channel:** `askvalkey:events`

```
PUBLISH askvalkey:events '{"type":"answer","question":"...","source":"cache","responseTime":31,"timestamp":1750000000}'
SUBSCRIBE askvalkey:events
```

**Event Types:**
| Type | When | Payload |
|------|------|---------|
| `question` | User submits question | `{ question, sessionId, timestamp }` |
| `answer` | Answer ready | `{ question, answer, source, responseTime }` |
| `cache_hit` | Cache returned answer | `{ question, similarity, responseTime }` |
| `rate_limited` | User rate limited | `{ sessionId, retryAfter }` |
| `stats_update` | Stats changed | `{ hitRate, totalQuestions, costSaved }` |

**Acceptance Criteria:**
- AC-6.3.1: Event published on Valkey must appear in ALL connected React clients within 100ms
- AC-6.3.2: If backend has 2 server instances, both must receive the pub/sub event
- AC-6.3.3: Events must be JSON serializable

---

### 6.4 Feature 4 — Sorted Sets (Leaderboard)
**Purpose:** Track most-asked questions, ranked by frequency
**Key:** `leaderboard:questions`

```
ZINCRBY leaderboard:questions 1 "What is Valkey?"
ZREVRANGE leaderboard:questions 0 9 WITHSCORES
ZCARD leaderboard:questions
```

**Acceptance Criteria:**
- AC-6.4.1: Every question asked (cache hit or miss) increments leaderboard
- AC-6.4.2: GET /api/leaderboard returns top 10 questions with scores
- AC-6.4.3: Leaderboard updates in real-time via Socket.IO after each question

---

### 6.5 Feature 5 — Counters with TTL (Rate Limiting)
**Purpose:** Prevent AI API abuse — max N calls per user per time window
**Key Pattern:** `ratelimit:<sessionId>:<YYYYMMDDHHII>`

```
INCR ratelimit:sess123:202506201430
EXPIRE ratelimit:sess123:202506201430 60
GET ratelimit:sess123:202506201430
```

**Config (from .env):**
- `RATE_LIMIT_MAX=5` — max AI calls per window
- `RATE_LIMIT_WINDOW=60` — window in seconds

**Logic:**
1. Generate key from sessionId + current minute
2. INCR the counter
3. If new key (first call this minute): set EXPIRE
4. If counter > RATE_LIMIT_MAX: return 429 with TTL(key) as retryAfter

**Acceptance Criteria:**
- AC-6.5.1: 6th AI call within 60 seconds must return 429
- AC-6.5.2: Cache hits are NOT counted against rate limit
- AC-6.5.3: Counter resets exactly at next minute boundary
- AC-6.5.4: Response must include `retryAfter` seconds remaining

---

### 6.6 Feature 6 — Hashes (Conversation Memory)
**Purpose:** Store full conversation history per user session
**Key Pattern:** `conversation:<sessionId>`
**TTL:** 1800 seconds (30 minutes)

```
HSET conversation:sess123 messages '[{"role":"user","content":"...","ts":1234},{"role":"assistant","content":"...","source":"ai","ts":1235}]'
HGET conversation:sess123 messages
EXPIRE conversation:sess123 1800
HDEL conversation:sess123 messages
```

**Acceptance Criteria:**
- AC-6.6.1: Each session has isolated conversation history
- AC-6.6.2: GET /api/history/:sessionId returns full ordered message list
- AC-6.6.3: History expires after 30 minutes of inactivity
- AC-6.6.4: Max 50 messages per session (trim oldest if exceeded)

---

## 7. Functional Requirements

### FR-01: Question & Answer
- FR-01.1: User must be able to type a question (max 500 characters) and submit
- FR-01.2: System must check semantic cache before calling Breeth AI
- FR-01.3: Answer must show source: "⚡ From Cache" or "🤖 Breeth AI"
- FR-01.4: Answer must show response time in milliseconds
- FR-01.5: Question and answer must be stored in conversation history (Valkey hash)
- FR-01.6: Empty question must not be submitted (client-side validation)
- FR-01.7: While AI is processing, "AI is thinking..." indicator must show

### FR-02: Semantic Cache
- FR-02.1: Exact duplicate questions must always return cached answer
- FR-02.2: Semantically similar questions (similarity > 0.85) must return cached answer
- FR-02.3: Cache miss must call Breeth AI and store result in Valkey
- FR-02.4: Cache TTL must be configurable via environment variable

### FR-03: Real-Time Live Feed
- FR-03.1: All connected users must see every question asked in the live feed
- FR-03.2: Live feed must show: question text, source (cache/AI), timestamp
- FR-03.3: Live feed must show max 20 recent events (auto-scroll, oldest removed)
- FR-03.4: Live feed must update without page refresh

### FR-04: Stats Dashboard
- FR-04.1: Stats bar must show: Total Questions, Cache Hit Rate (%), AI Calls, Cost Saved ($)
- FR-04.2: Stats must update in real-time via Socket.IO
- FR-04.3: Cost saved calculated as: (cache hits × $0.002) where $0.002 = avg AI call cost
- FR-04.4: Average response times for cache vs AI must be shown

### FR-05: Leaderboard
- FR-05.1: Leaderboard must show top 10 most asked questions
- FR-05.2: Each entry shows: rank, question text (truncated to 40 chars), count
- FR-05.3: Leaderboard must update live after each question

### FR-06: Rate Limiting
- FR-06.1: Max 5 AI calls per session per 60 seconds
- FR-06.2: Cache hits do NOT count toward rate limit
- FR-06.3: Rate limit error must show "Try again in X seconds"
- FR-06.4: UI must show remaining AI calls (5/5 → 4/5 → ... → 0/5)

### FR-07: Conversation History
- FR-07.1: Chat panel must show full conversation history for current session
- FR-07.2: Each message shows: role (user/AI), content, source, timestamp
- FR-07.3: History persists for 30 minutes from last activity
- FR-07.4: "Clear Chat" button clears history for current session

### FR-08: Answer Confidence Score
- FR-08.1: Every cache hit response must display the similarity score as a percentage (e.g. "94% match")
- FR-08.2: Score must be color-coded: green >= 95%, yellow >= 85%, orange >= 70%
- FR-08.3: Tooltip on hover must explain "How similar this question is to the cached question"

### FR-09: Live Cost Counter
- FR-09.1: Stats bar must show a live "Total Saved" counter formatted as `$X.XXXX`
- FR-09.2: Counter must visually animate (flash green) each time it increases
- FR-09.3: A "Without AskValkey" vs "With AskValkey" side-by-side cost projection must be shown below the stats bar
- FR-09.4: Projection formula: withoutCost = totalQuestions × $0.002, withCost = aiCalls × $0.002

### FR-10: Question Suggestions (Autocomplete)
- FR-10.1: As user types (after 3 chars, 300ms debounce), fetch top 5 similar past questions from Valkey
- FR-10.2: Suggestions shown as a dropdown below the input bar
- FR-10.3: Clicking a suggestion fills the input and highlights it as "pre-cached" (green border)
- FR-10.4: Suggestions sourced from leaderboard sorted set + embedding similarity in Valkey

### FR-11: Agent Memory (Cross-Session Context)
- FR-11.1: System must store a user's topic interests in Valkey (key: `agent:memory:<sessionId>`)
- FR-11.2: When calling Breeth AI, include top 3 topics from agent memory as context
- FR-11.3: Memory updated after every AI answer (extract keywords, store in hash)
- FR-11.4: Agent memory TTL: 24 hours

### FR-12: Topic Clustering
- FR-12.1: After every AI answer, assign the question to a topic cluster (e.g. "Valkey", "Caching", "AI")
- FR-12.2: Clusters stored in Valkey sorted set `clusters:<topic>` keyed by question hash
- FR-12.3: Stats bar must show top 3 active topics as small badges
- FR-12.4: Leaderboard panel must have a topic filter dropdown

### FR-13: Cache TTL Display
- FR-13.1: Every cached answer must show "Expires in X min" below the source badge
- FR-13.2: TTL fetched via `TTL cache:qa:<hash>` at answer time
- FR-13.3: Expired indicator shown if TTL returns -2 (key deleted)

### FR-14: Kill AI Toggle (Demo Mode)
- FR-14.1: Header must have a toggle switch "AI Enabled / Cache Only"
- FR-14.2: When toggled to "Cache Only": POST /api/ask skips Breeth AI entirely
- FR-14.3: Cache miss in "Cache Only" mode returns: "No cached answer found — AI is disabled"
- FR-14.4: Toggle state stored in localStorage and sent as header `X-AI-Disabled: true`

---

## 8. Non-Functional Requirements

### Performance
- NFR-01: Cache hit response time must be < 50ms (p99)
- NFR-02: AI call response time target < 3000ms
- NFR-03: Socket.IO event delivery to all clients < 100ms
- NFR-04: Frontend must load in < 2 seconds

### Scalability
- NFR-05: Valkey pub/sub must support multiple backend instances
- NFR-06: Semantic cache must scale to 10,000+ cached questions

### Reliability
- NFR-07: If Breeth AI is unavailable, system must return graceful error (not crash)
- NFR-08: If Valkey is unavailable, system must fall through to AI (no caching)
- NFR-09: Valkey connection must auto-reconnect on disconnect

### Developer Experience
- NFR-10: All config via .env file — no hardcoded values
- NFR-11: Docker compose must start Valkey with one command

---

## 9. REST API Contracts

### POST /api/ask
Ask a question (checks cache first, then Breeth AI)

**Request:**
```json
{
  "question": "What is semantic caching?",
  "sessionId": "sess_abc123"
}
```

**Response 200 — Cache Hit:**
```json
{
  "answer": "Semantic caching is the process of...",
  "source": "cache",
  "responseTime": 31,
  "similarity": 0.94,
  "cacheKey": "cache:qa:abc123"
}
```

**Response 200 — AI Answer:**
```json
{
  "answer": "Semantic caching is the process of...",
  "source": "ai",
  "responseTime": 1842,
  "similarity": null,
  "cacheKey": null
}
```

**Response 429 — Rate Limited:**
```json
{
  "error": "Rate limit exceeded",
  "retryAfter": 47,
  "message": "You can ask 5 AI questions per minute. Try again in 47 seconds."
}
```

**Response 400 — Validation Error:**
```json
{
  "error": "Validation failed",
  "message": "Question cannot be empty"
}
```

---

### GET /api/stats
Global platform statistics from Valkey

**Response 200:**
```json
{
  "totalQuestions": 47,
  "cacheHits": 32,
  "aiCalls": 15,
  "hitRate": 68.1,
  "costSaved": 0.064,
  "avgResponseTime": {
    "cache": 31,
    "ai": 1840
  }
}
```

---

### GET /api/history/:sessionId
Conversation history for a session from Valkey hash

**Response 200:**
```json
{
  "sessionId": "sess_abc123",
  "messages": [
    {
      "role": "user",
      "content": "What is Valkey?",
      "timestamp": 1750000000
    },
    {
      "role": "assistant",
      "content": "Valkey is an open-source...",
      "source": "ai",
      "responseTime": 1842,
      "timestamp": 1750000002
    }
  ]
}
```

---

### GET /api/leaderboard
Top 10 most asked questions from Valkey sorted set

**Response 200:**
```json
{
  "leaderboard": [
    { "rank": 1, "question": "What is Valkey?", "count": 12 },
    { "rank": 2, "question": "What is semantic caching?", "count": 8 },
    { "rank": 3, "question": "How does pub/sub work?", "count": 5 }
  ]
}
```

---

### DELETE /api/cache
Clear all semantic cache (demo/admin use)

**Response 200:**
```json
{
  "cleared": true,
  "keysDeleted": 47
}
```

---

### GET /api/health
Health check — confirms backend + Valkey are running

**Response 200:**
```json
{
  "status": "ok",
  "valkey": "connected",
  "timestamp": 1750000000
}
```

---

### GET /api/suggestions
Autocomplete — top 5 similar past questions as user types

**Request:** `GET /api/suggestions?q=what+is+val`

**Response 200:**
```json
{
  "suggestions": [
    { "question": "What is Valkey?", "count": 12, "cached": true },
    { "question": "What is Valkey pub/sub?", "count": 4, "cached": true },
    { "question": "What is Valkey sorted sets?", "count": 3, "cached": true }
  ]
}
```

---

### GET /api/agent-memory/:sessionId
Retrieve agent memory (topics/interests) for a session

**Response 200:**
```json
{
  "sessionId": "sess_abc123",
  "topics": ["Valkey", "Caching", "Semantic Search"],
  "questionCount": 7,
  "expiresIn": 86341
}
```

---

### POST /api/ai-toggle
Enable or disable Breeth AI (demo/cache-only mode)

**Request:**
```json
{ "enabled": false }
```

**Response 200:**
```json
{ "aiEnabled": false, "message": "Cache-only mode activated" }
```

---

## 10. Socket.IO Event Contracts

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `join` | `{ sessionId: string }` | Client connects and registers session |
| `leave` | `{ sessionId: string }` | Client disconnects gracefully |

### Server → Client (Broadcast to ALL)
| Event | Payload | Description |
|-------|---------|-------------|
| `live_event` | `{ type, question, source, responseTime, timestamp }` | Live feed update |
| `stats_update` | `{ totalQuestions, hitRate, cacheHits, aiCalls, costSaved }` | Updated global stats |
| `leaderboard_update` | `{ leaderboard: [{rank, question, count}] }` | Updated top 10 |

### Server → Client (Targeted — sender only)
| Event | Payload | Description |
|-------|---------|-------------|
| `answer` | `{ question, answer, source, responseTime, similarity }` | Answer for this user |
| `typing` | `{}` | AI is processing |
| `rate_limited` | `{ retryAfter: number }` | This user hit rate limit |
| `remaining_calls` | `{ remaining: number, max: number }` | AI calls left this minute |

---

## 11. Frontend Component Spec

### 11.1 Component Tree
```
App.js
├── Header.jsx              — Title + connection dot + Kill AI toggle
├── StatsBar.jsx            — Top: 4 stat tiles
├── CostComparison.jsx      — NEW: Without vs With AskValkey live cost bar
├── MainLayout.jsx          — 2-column grid
│   ├── ChatPanel.jsx       — Left col (flex: 2)
│   │   ├── MessageList.jsx — Scrollable, auto-scroll to bottom
│   │   │   └── MessageBubble.jsx  — includes confidence score + TTL display
│   │   ├── TypingIndicator.jsx
│   │   ├── InputBar.jsx           — includes suggestion dropdown
│   │   │   └── SuggestionDropdown.jsx  — NEW
│   │   └── AgentMemoryBadge.jsx   — NEW: shows top topics remembered
│   └── RightPanel.jsx      — Right col (flex: 1)
│       ├── LiveFeed.jsx
│       │   └── FeedItem.jsx
│       └── Leaderboard.jsx — includes topic filter dropdown
```

### 11.2 Component Specs

#### Header.jsx
- Shows: "⚡ AskValkey" title
- Shows: connection status dot — green = connected, red = disconnected
- Shows: **Kill AI toggle** — "🤖 AI On / 🚫 Cache Only" switch (right side of header)
- Toggle state synced to backend via POST /api/ai-toggle
- No props required; reads socket connection state from context

#### StatsBar.jsx
- 4 tiles in a row:
  1. **Total Questions** — number
  2. **Cache Hit Rate** — percentage with color (green >60%, yellow >30%, red <30%)
  3. **AI Calls Saved** — number (= cacheHits)
  4. **Cost Saved** — `$X.XXX`
- Updates via Socket.IO `stats_update` event

#### MessageBubble.jsx
Props: `{ role, content, source, responseTime, similarity, ttl, timestamp }`
- User messages: right-aligned, dark background
- AI messages: left-aligned, light background
- Source badge: `⚡ Cache 31ms` (green) or `🤖 AI 1842ms` (blue)
- **Confidence score** (cache hits only): `94% match` badge — green >= 95%, yellow >= 85%
- **TTL display** (cache hits only): `Expires in 58 min` in small gray text below badge
- Timestamp: relative (e.g., "2 minutes ago")

#### CostComparison.jsx (NEW)
- Two-column bar below StatsBar
- Left: "❌ Without AskValkey: $X.XXX/session"
- Right: "✅ With AskValkey: $X.XXX/session"
- Savings percentage in the center: "You saved 68%"
- Both numbers update live via Socket.IO `stats_update`

#### SuggestionDropdown.jsx (NEW)
- Rendered inside InputBar, below textarea
- Appears after 3 chars typed, 300ms debounce
- Shows up to 5 suggestions with a green "⚡ cached" badge next to each
- Keyboard navigable (up/down arrows, Enter to select, Escape to close)
- Fetches from GET /api/suggestions?q=...

#### AgentMemoryBadge.jsx (NEW)
- Small row of topic pills above the MessageList
- Shows up to 3 topics: e.g. `🧠 Valkey` `🧠 Caching` `🧠 Semantic Search`
- Tooltip: "I remember you're interested in these topics"
- Updates after every AI answer

#### InputBar.jsx
- Textarea (max 500 chars)
- Character counter: "450/500"
- Submit on Enter (Shift+Enter = new line)
- Disabled + spinner while waiting for answer
- Shows remaining AI calls: "4 AI calls left"

#### LiveFeed.jsx
- Header: "📡 Live Feed"
- Max 20 items, newest at top
- Each FeedItem: icon + question (truncated 40 chars) + source badge + time
- Icons: ❓ for question, ⚡ for cache, 🤖 for AI, 🚦 for rate limit

#### Leaderboard.jsx
- Header: "🏆 Top Questions"
- List of 10 items: `#1  What is Valkey?  ×12`
- Updates live via Socket.IO

### 11.3 Color Coding
| Color | Hex | Meaning |
|-------|-----|---------|
| Green | #10b981 | Cache HIT |
| Blue | #3b82f6 | AI Answer |
| Yellow | #f59e0b | Warning / rate limit approaching |
| Red | #ef4444 | Error / rate limited |
| Gray | #6b7280 | System messages |

### 11.4 Page Layout (Desktop)
```
┌──────────────────────────────────────────────────────────────┐
│  ⚡ AskValkey              🤖 AI On [toggle]      🟢 Connected│
├──────────────────────────────────────────────────────────────┤
│  📊 47 Questions  |  68.1% Hit Rate  |  32 Saved  |  $0.064  │
├──────────────────────────────────────────────────────────────┤
│  ❌ Without: $0.094/session    ✅ With: $0.030/session  68% ↓ │
├─────────────────────────────┬────────────────────────────────┤
│  🧠 Valkey  🧠 Caching       │  📡 Live Feed                  │
│   Chat Panel                │  ──────────────────────────    │
│  ┌───────────────────────┐  │  ⚡ "What is Valkey?" 31ms     │
│  │                       │  │  🤖 "Explain caching" 1.8s    │
│  │  Message bubbles...   │  │  ⚡ "Redis vs Valkey?" 28ms   │
│  │  [⚡ Cache 31ms]       │  ├────────────────────────────────┤
│  │  [94% match]          │  │  🏆 Top Questions [All ▼]      │
│  │  [Expires in 58 min]  │  │  #1 What is Valkey?      ×12  │
│  └───────────────────────┘  │  #2 Semantic caching?    ×8   │
│  AI calls left: ████░ 4/5   │  #3 How does pub/sub?    ×5   │
│  [Type question... ] [Ask]  │                                │
│  ┌─ Suggestions ──────────┐ │                                │
│  │ ⚡ What is Valkey?     │ │                                │
│  │ ⚡ What is pub/sub?    │ │                                │
│  └───────────────────────┘ │                                │
└─────────────────────────────┴────────────────────────────────┘
```

---

## 12. Breeth AI Integration Spec

### 12.1 API Call
```javascript
// POST to Breeth AI endpoint
const response = await axios.post(process.env.BREETH_API_URL + '/chat', {
  message: question,
  context: conversationHistory  // last 5 messages for context
}, {
  headers: {
    'Authorization': `Bearer ${process.env.BREETH_API_KEY}`,
    'Content-Type': 'application/json'
  },
  timeout: 10000  // 10 second timeout
});
```

### 12.2 Fallback Behavior
| Scenario | Behavior |
|----------|---------|
| Breeth AI timeout (>10s) | Return error: "AI is taking too long, please try again" |
| Breeth AI 429 | Return error: "AI service busy, please try again in 30s" |
| Breeth AI 500 | Return error: "AI service unavailable" |
| Breeth AI key missing | Return error: "AI not configured — cache only mode" |

### 12.3 Context Window
- Send last 5 messages from conversation history as context
- Include role (user/assistant) and content only (not metadata)

---

## 13. Semantic Cache Logic Spec

### 13.1 Similarity Algorithm
```
function computeCosineSimilarity(vecA, vecB):
  dotProduct = sum(vecA[i] * vecB[i] for i in range(len))
  magnitudeA = sqrt(sum(a^2 for a in vecA))
  magnitudeB = sqrt(sum(b^2 for b in vecB))
  return dotProduct / (magnitudeA * magnitudeB)
```

### 13.2 Cache Lookup Flow
```
1. Normalize question (lowercase, trim whitespace)
2. Generate 384-dim embedding using all-MiniLM-L6-v2
3. Fetch all keys matching "embedding:*" from Valkey
4. For each stored embedding:
   a. Compute cosine similarity with new embedding
   b. Track (key, similarity) pairs
5. Find max similarity
6. If max similarity >= SIMILARITY_THRESHOLD (0.85):
   a. Extract question hash from embedding key
   b. GET cache:qa:<hash>
   c. Return cached answer with similarity score
7. Else: proceed to Breeth AI
```

### 13.3 Cache Storage Flow
```
After Breeth AI answers:
1. hash = sha256(normalizedQuestion)
2. SET embedding:<hash> = JSON.stringify(embedding) EX CACHE_TTL
3. SET cache:qa:<hash> = JSON.stringify({question, answer, timestamp, model}) EX CACHE_TTL
4. Increment stats:total_ai_calls
5. Increment stats:total_questions
```

### 13.4 Thresholds
| Similarity | Action |
|-----------|--------|
| >= 0.95 | Near-exact match — definitely cache hit |
| >= 0.85 | Semantic match — cache hit (default threshold) |
| 0.70–0.84 | Partial match — still call AI (too risky to serve wrong answer) |
| < 0.70 | Different question — always call AI |

---

## 14. Rate Limiting Spec

### 14.1 Algorithm
```
function checkRateLimit(sessionId):
  minute = getCurrentMinute()  // format: YYYYMMDDHHMM
  key = "ratelimit:" + sessionId + ":" + minute
  
  count = INCR key
  if count == 1:
    EXPIRE key 60  // only set expiry on first call
  
  remaining = RATE_LIMIT_MAX - count
  
  if count > RATE_LIMIT_MAX:
    ttl = TTL key
    throw RateLimitError(retryAfter: ttl)
  
  return remaining
```

### 14.2 Rules
- Cache hits: NOT counted
- AI calls: counted
- Window resets: every 60 seconds (minute boundary)
- Limit: 5 AI calls per session per minute (configurable)

---

## 15. Data Models

### 15.1 Valkey Key Schema

| Key Pattern | Type | TTL | Purpose |
|------------|------|-----|---------|
| `cache:qa:<hash>` | String (JSON) | 3600s | Cached AI answers |
| `embedding:<hash>` | String (JSON array) | 3600s | Vector embeddings |
| `conversation:<sessionId>` | Hash | 1800s | Chat history |
| `ratelimit:<sessionId>:<YYYYMMDDHHMM>` | String (int) | 60s | Rate limit counter |
| `leaderboard:questions` | Sorted Set | None | Top questions |
| `stats:total_questions` | String (int) | None | Total questions counter |
| `stats:total_ai_calls` | String (int) | None | Total AI calls |
| `stats:total_cache_hits` | String (int) | None | Total cache hits |
| `stats:total_response_time_cache` | String (int) | None | Sum of cache response times |
| `stats:total_response_time_ai` | String (int) | None | Sum of AI response times |

### 15.2 Message Object
```json
{
  "role": "user | assistant",
  "content": "string",
  "source": "cache | ai | null",
  "responseTime": "number | null",
  "similarity": "number | null",
  "timestamp": "unix epoch ms"
}
```

### 15.3 Live Event Object
```json
{
  "type": "question | answer | cache_hit | rate_limited | stats_update",
  "question": "string",
  "source": "cache | ai | null",
  "responseTime": "number | null",
  "timestamp": "unix epoch ms"
}
```

---

## 16. Business Rules & Validations

| Rule | Description |
|------|-------------|
| BR-01 | Question max 500 characters |
| BR-02 | Empty question rejected client-side |
| BR-03 | sessionId auto-generated (UUID) on first visit, stored in localStorage |
| BR-04 | Cache hits bypass rate limiter |
| BR-05 | Cost saved = cacheHits × $0.002 |
| BR-06 | Stats counters never reset (persistent in Valkey) |
| BR-07 | Conversation history max 50 messages (trim oldest) |
| BR-08 | Leaderboard tracks normalized questions (lowercase, trimmed) |
| BR-09 | Similarity threshold configurable in .env (default 0.85) |
| BR-10 | AI timeout = 10 seconds (hard limit) |

---

## 17. Error Handling Strategy

| Layer | Error | Handling |
|-------|-------|---------|
| Frontend | Network error | Show "Connection error. Retrying..." |
| Frontend | Socket disconnect | Show red dot, auto-reconnect |
| Frontend | Rate limited | Show yellow banner with countdown |
| Backend | Breeth AI timeout | Return 503 with "AI unavailable" |
| Backend | Valkey connection lost | Log error, fallback to AI-only mode |
| Backend | Invalid request | Return 400 with field-level error |
| Backend | Unexpected error | Return 500 with generic message (no stack trace) |

---

## 18. Security Spec

- SEC-01: BREETH_API_KEY stored in .env only — never logged or returned to client
- SEC-02: All user input sanitized before storing in Valkey (trim, limit length)
- SEC-03: CORS restricted to localhost:3000 in development
- SEC-04: Rate limiting protects against AI API abuse
- SEC-05: No SQL — all data in Valkey (no injection risk)
- SEC-06: Socket.IO origin validation enabled
- SEC-07: No user PII stored — sessions identified by UUID only

---

## 19. Test Scenarios

### Cache Hit Tests
| ID | Scenario | Expected |
|----|----------|---------|
| T-01 | Ask same question twice | Second = cache hit, < 50ms |
| T-02 | Ask "What is Valkey?" then "Explain Valkey" | Second = cache hit (similarity > 0.85) |
| T-03 | Ask "What is Valkey?" then "What is the weather?" | Second = AI call (similarity < 0.5) |
| T-04 | Wait 61 minutes, ask same question | Cache expired → AI call |

### Rate Limit Tests
| ID | Scenario | Expected |
|----|----------|---------|
| T-05 | Ask 5 AI questions in 60s | All succeed |
| T-06 | Ask 6th AI question in same 60s | 429 with retryAfter |
| T-07 | Ask 5 cache hits then 6 AI questions | No rate limit triggered (cache doesn't count) |
| T-08 | Wait for next minute after rate limit | AI calls work again |

### Real-Time Tests
| ID | Scenario | Expected |
|----|----------|---------|
| T-09 | Open 2 tabs, ask from tab 1 | Tab 2 live feed updates within 100ms |
| T-10 | Open 2 tabs, check leaderboard | Both tabs show same leaderboard |
| T-11 | Ask question, check stats | Hit rate updates on both tabs |

### API Tests
| ID | Endpoint | Input | Expected |
|----|----------|-------|---------|
| T-12 | POST /api/ask | Empty question | 400 error |
| T-13 | POST /api/ask | Valid question | 200 with answer |
| T-14 | GET /api/stats | - | 200 with stats object |
| T-15 | GET /api/leaderboard | - | 200 with top 10 |
| T-16 | GET /api/health | - | 200 with status: ok |

---

## 20. Build Phases

| Phase | What | Deliverable | Est. Time |
|-------|------|-------------|-----------|
| **Phase 1** | Docker + Valkey + backend scaffold + health endpoint | Valkey running, GET /api/health returns 200 | 45 min |
| **Phase 2** | Breeth AI service + POST /api/ask (AI only, no cache) | Questions answered by Breeth AI | 45 min |
| **Phase 3** | Embedding service + semantic cache (Valkey features 1 & 2) | Cache hits working, similarity matching | 45 min |
| **Phase 4** | Rate limiter + stats + leaderboard (Valkey features 4, 5, stats) | Rate limiting enforced, stats tracked | 30 min |
| **Phase 5** | Socket.IO server + Valkey pub/sub (Valkey feature 3) | Live events broadcasting | 30 min |
| **Phase 6** | React app scaffold + Chat panel + InputBar | Frontend talking to backend | 45 min |
| **Phase 7** | Live feed + Stats bar + Leaderboard in React | Full UI working | 30 min |
| **Phase 8** | Polish + README + submission file + PR | Ready to present | 30 min |
| **TOTAL** | | **All features working** | **~5.5 hours** |

---

## 21. Submission Spec

**File:** `submissions/askvalkey_veera-shankarudu.md` (in fork of reacthyderabad/build-beyond-limits-2.0)
**PR Title:** `Submission: AskValkey - Veera Shankarudu`
**Problem Statement:** Track B #66 — Valkey for AI
**Your Repo:** https://github.com/YOUR_GITHUB/askvalkey
**Fork of:** https://github.com/reacthyderabad/build-beyond-limits-2.0

### Tech Stack for Submission Template
```
Frontend:    React 19, Socket.IO Client, Axios, TailwindCSS
Backend:     Node.js 20, Express 4, Socket.IO 4
Database:    Valkey 8 (semantic cache, vector search, pub/sub, sorted sets, counters, hashes)
AI Tools:    Breeth AI API, @xenova/transformers (local embeddings)
Other Tools: Docker, docker-compose, GitHub Copilot, Cursor
```

### 6 Valkey Features (Core) + 3 Power-Up Keys
1. Semantic Cache (String) — instant answers for similar questions
2. Vector Embeddings (String) — cosine similarity search
3. Pub/Sub — real-time broadcasting via Socket.IO adapter
4. Sorted Sets — live leaderboard of top questions
5. Counters + TTL — rate limiting per user per minute
6. Hashes — conversation memory per session
7. *(Power-Up)* Agent Memory Hash — cross-session topic interests
8. *(Power-Up)* Topic Cluster Sorted Sets — question grouping by topic
9. *(Power-Up)* AI Toggle String — global cache-only mode flag

---

## 22. Demo Script

### Setup
```bash
# Open 2 browser windows side by side
# Window 1: http://localhost:3000 (your machine)
# Window 2: http://localhost:3000 (same or another browser)
```

### 6-Step Demo (30 seconds each step)

**Step 1 — Show empty state**
> "Fresh start. Zero questions, zero cache hits. Watch the stats bar and the cost comparison."

**Step 2 — First question (AI call)**
> Ask: "What is Valkey?"
> Show: "🤖 Breeth AI answered in 1.8 seconds"
> Both windows see it in the live feed
> Point to agent memory pills: "Already remembering your interest in Valkey"

**Step 3 — Semantic cache hit + confidence score**
> Ask: "Explain Valkey to me"
> Show: "⚡ Cache HIT — 28 milliseconds — **94% match**"
> Show: "Expires in 59 min" on the message bubble
> Point to stats: "50% hit rate. Cost comparison already shows savings."

**Step 4 — Autocomplete suggestion**
> Start typing "What is Val..." — pause
> Show: suggestion dropdown appears with "⚡ What is Valkey?" and "⚡ What is Valkey pub/sub?"
> Click a suggestion: instant cache hit

**Step 5 — Kill AI toggle**
> Toggle "🤖 AI On" → "🚫 Cache Only"
> Ask 3 more questions that were previously cached
> Show: ALL answered instantly from cache, zero AI calls
> "Valkey is serving every answer. AI is completely off."

**Step 6 — Rate limiting**
> Toggle AI back on
> Ask 5 more AI questions rapidly
> 6th question: "🚦 Rate limit — try again in 47 seconds"
> "Valkey counter protects the AI API from abuse"

**Step 7 — Business case close**
> Point to cost comparison bar: "$0.XX without AskValkey → $0.0X with AskValkey — **68% saved**"
> "At 1 million questions per day — that's $800 saved every single day"
> "Agent memory, semantic cache, vector search, pub/sub, rate limiting, leaderboard — all Valkey."

---

## 23. Power-Up Features

These features are added on top of the base spec to maximize hackathon impact.

### PU-01: Answer Confidence Score
**What:** Show the cosine similarity % on every cache hit response  
**Why:** Proves vector search is working — judges can see the numbers  
**Valkey key used:** `embedding:<hash>` (already stored)  
**UI:** `94% match` badge on MessageBubble, color-coded green/yellow  

### PU-02: Live Cost Counter with Before/After Comparison
**What:** A live "$X.XX saved so far" counter + side-by-side projection  
**Why:** Biggest business argument — judges and audiences immediately get the value  
**Formula:**
```
costWithout = totalQuestions × $0.002
costWith    = aiCalls × $0.002
savedAmount = costWithout - costWith
savedPercent = (savedAmount / costWithout) × 100
```
**UI:** `CostComparison.jsx` — updates on every `stats_update` Socket.IO event  

### PU-03: Question Suggestions (Autocomplete)
**What:** As user types, dropdown suggests similar cached questions  
**Why:** Encourages users to pick cached questions → higher hit rate → better demo  
**Valkey used:** Leaderboard sorted set prefix match + embedding similarity  
**Endpoint:** `GET /api/suggestions?q=<partial>`  
**UI:** `SuggestionDropdown.jsx` with green "⚡ cached" badges  

### PU-04: Agent Memory (Cross-Session Context)
**What:** Valkey remembers each user's topic interests; sent as context to Breeth AI  
**Why:** Demonstrates "agent memory" — directly named in Problem Statement #66  
**Valkey key:** `agent:memory:<sessionId>` (Hash, TTL 24h)  
**Fields:** `{ topics: string[], questionCount: number, lastSeen: timestamp }`  
**Backend logic:** After every AI answer, extract keywords → update hash  

### PU-05: Topic Clustering
**What:** Auto-tag every question into a topic cluster (Valkey, Caching, AI, etc.)  
**Why:** Shows intelligent organization of knowledge — premium feature feel  
**Valkey key:** `clusters:<topic>` sorted set  
**UI:** Topic badges in leaderboard filter + AgentMemoryBadge pills  

### PU-06: Cache TTL Display
**What:** Show "Expires in X min" on every cached answer  
**Why:** Demonstrates Valkey TTL feature explicitly — educational for judges  
**Backend:** `TTL cache:qa:<hash>` fetched alongside the cached answer  
**UI:** Small gray text below source badge in MessageBubble  

### PU-07: Kill AI Toggle (Demo Mode)
**What:** Header toggle to disable Breeth AI — cache-only mode  
**Why:** Live demo superpower — turn off AI, keep asking questions, all still answered from cache  
**Backend:** `X-AI-Disabled: true` header bypasses Breeth AI call  
**UI:** `🤖 AI On / 🚫 Cache Only` toggle in Header  

### PU-08: Two-Tab Live Demo Enhancement
**What:** Both tabs show live confidence scores + cost savings updating together  
**Why:** Visual proof that Valkey pub/sub broadcasts to all clients simultaneously  
**No extra code needed** — natural result of Socket.IO + Valkey pub/sub already built  

---

*SPEC Complete — All acceptance criteria defined — Ready to build*
