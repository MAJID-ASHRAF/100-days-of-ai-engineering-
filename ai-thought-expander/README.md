# 100-days-of-ai-engineering
# Day 001 — AI Thought Structurer

> Part of [100 Days / 100 Projects → Building Clearfly](../../README.md)

---

## What It Does

Takes a raw, unstructured thought (≤500 characters) and returns a structured breakdown —
**Core Idea**, **Key Points**, and **Next Actions** — streamed token-by-token in real-time.

No login. No database. Type a thought, get structure immediately.

---

## Clearfly Connection

This is the **input parsing engine** — the first and most fundamental layer of Clearfly.

Every Clearfly feature downstream (memory, search, collaboration, execution) depends on
raw human thought being transformed into structured data first. Day 001 isolates and
perfects this single transformation. The output schema established here:

```
{ coreIdea, keyPoints[], nextActions[] }
```

becomes the universal input contract that all future Clearfly projects consume.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          BROWSER                                 │
│                                                                  │
│   ┌────────────────────┐        ┌──────────────────────────┐   │
│   │    Input Panel      │        │      Output Panel         │   │
│   │    (fixed 370px)    │        │      (flex)               │   │
│   │                     │        │                           │   │
│   │  ┌───────────────┐  │        │  CORE IDEA               │   │
│   │  │   textarea    │  │        │  ─────────────────────   │   │
│   │  │  ≤500 chars   │  │──────▶ │  Streaming text here...  │   │
│   │  └───────────────┘  │        │                           │   │
│   │  [Expand Thought]   │        │  KEY POINTS               │   │
│   │  123 / 500          │        │  • Point one...           │   │
│   └────────────────────┘        │  • Point two...           │   │
│                                  │                           │   │
│                                  │  NEXT ACTIONS             │   │
│                                  │  • Action one...          │   │
│                                  └──────────────────────────┘   │
│                                                                  │
│   fetch(POST /api/expand)  ──────────────────────────────────▶  │
│   ReadableStream.getReader() ◀── streaming tokens (SSE)         │
│   Regex parser on accumulating text → sections populate live     │
└─────────────────────────────────────────────────────────────────┘
                    │                          ▲
                    │  POST /api/expand        │  ReadableStream
                    │  { thought: "..." }      │  piped directly
                    ▼                          │
┌─────────────────────────────────────────────────────────────────┐
│              NEXT.JS API ROUTE  /app/api/expand/route.js         │
│                                                                  │
│  ① Validate body: thought exists, length ≤ 500 chars            │
│  ② Build system prompt with required output format               │
│  ③ Call Groq via OpenAI Node SDK (baseURL swap only)            │
│  ④ Pipe upstream ReadableStream → new Response()                │
│     Zero buffering. Zero transformation. Pure pass-through.      │
└─────────────────────────────────────────────────────────────────┘
                    │                          ▲
                    │  HTTPS POST              │  SSE token stream
                    │  OpenAI-compatible body  │  OpenAI-compatible format
                    ▼                          │
┌─────────────────────────────────────────────────────────────────┐
│                         GROQ CLOUD                               │
│                                                                  │
│  Model: llama-3.3-70b-versatile                                 │
│  API:   OpenAI-compatible (/v1/chat/completions)                │
│  Mode:  stream: true                                             │
│  Output: structured plain text (CORE IDEA / KEY POINTS / ...)   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow

```
1. User types thought in textarea
           │
           ▼
2. Client validates: length ≤ 500 chars (enforced before submit)
           │
           ▼
3. fetch("POST /api/expand", { body: JSON.stringify({ thought }) })
           │
           ▼
4. API Route: validates body → rejects 400 if invalid
           │
           ▼
5. API Route: builds prompt
   system: "Structure the following thought into: CORE IDEA, KEY POINTS, NEXT ACTIONS"
   user:   "<the thought>"
           │
           ▼
6. Groq SDK call: openai.chat.completions.create({ stream: true, ... })
           │
           ▼
7. API Route: pipes Groq's ReadableStream → Response(stream)
   [No await. No buffering. No transformation.]
           │
           ▼
8. Browser: response.body.getReader() → reads Uint8Array chunks → decode to text
           │
           ▼
9. Client accumulates full received text string
           │
           ▼
10. Regex runs on accumulated string after each chunk:

    CORE IDEA section:    /CORE IDEA:(.*?)(?=KEY POINTS:|$)/s
    KEY POINTS section:   /KEY POINTS:(.*?)(?=NEXT ACTIONS:|$)/s
    NEXT ACTIONS section: /NEXT ACTIONS:(.*?)$/s
           │
           ▼
11. React state updates → panels re-render with partial content
    [User sees text appear progressively as tokens arrive]
```

---

## API Contract

### `POST /api/expand`

**Request**

```http
POST /api/expand HTTP/1.1
Content-Type: application/json

{
  "thought": "I want to build a productivity app for developers..."
}
```

**Constraints**
- `thought` — required string, max 500 characters

**Response (streaming)**

```http
HTTP/1.1 200 OK
Content-Type: text/event-stream
Transfer-Encoding: chunked

CORE IDEA:
A developer productivity app that reduces context-switching by centralizing task management.

KEY POINTS:
- Developers lose significant time switching between tools
- A unified interface can reduce cognitive load
- Integration with existing workflows is essential for adoption

NEXT ACTIONS:
- Define the top 3 tools developers use that you want to integrate
- Sketch the core UI flow (input → task list → focus mode)
- Research existing solutions and identify your differentiation
```

**Error Responses**

```json
// 400 — missing thought
{ "error": "Thought is required" }

// 400 — too long
{ "error": "Thought must be 500 characters or less" }

// 500 — upstream failure
{ "error": "Failed to process thought" }
```

---

## Tech Stack

| Layer      | Technology                    | Why                                                  |
|------------|-------------------------------|------------------------------------------------------|
| Framework  | Next.js 14 (App Router)       | File-based API routes, Edge-ready, production-grade  |
| Styling    | Tailwind CSS                  | Utility-first, zero runtime, consistent design system |
| AI Model   | llama-3.3-70b-versatile       | High quality, fast at this size, open weights        |
| AI Host    | Groq Cloud                    | Lowest TTFT of any hosted inference available        |
| AI Client  | OpenAI Node SDK               | Vendor-agnostic pattern — swap provider in one line  |
| Streaming  | Web Streams API (ReadableStream) | Native browser API, no library needed             |
| Parsing    | Client-side regex             | No JSON streaming issues, robust to partial tokens   |
| State      | Stateless                     | No DB needed, simplest correct architecture          |

---

## Key Design Decisions

### Groq over OpenAI
Groq's LPU hardware delivers the lowest time-to-first-token of any hosted inference.
For streaming UX, TTFT is the metric that actually determines how responsive the app
feels. The OpenAI SDK is used as the HTTP client (a single `baseURL` swap) — so
the codebase stays fully vendor-portable.

### End-to-end streaming with zero buffering
The Next.js API route pipes Groq's `ReadableStream` directly into `new Response()`.
No `await`, no string accumulation, no JSON serialization on the server.
Result: the first token arrives at the browser in under 200ms from when Groq starts.

### Client-side regex parsing
Streaming JSON fails when token boundaries land mid-brace. Regex over the accumulating
received string is robust by design — it runs on whatever has arrived so far and
extracts what it can. Incomplete sections simply show partial content, which is
exactly the progressive UX we want.

### 500 character input limit
The constraint forces users to distill their thinking before submitting.
Cleaner input produces cleaner AI output. The limit is enforced at both the
UI layer (char counter + disabled button) and the API layer (request validation).

### Stateless architecture
No session. No user. No DB. One request in, one streamed response out.
Complexity is added only when features explicitly require it — not by default.

---

## Project Structure

```
day-001-thought-structurer/
├── CLAUDE.md                  ← AI context for this project
├── README.md                  ← This file
├── .env.example               ← Required env vars (no secrets)
├── package.json
├── next.config.js
├── tailwind.config.js
│
├── app/
│   ├── layout.js              ← Root layout, font setup
│   ├── page.js                ← Two-panel page (input + output)
│   │
│   └── api/
│       └── expand/
│           └── route.js       ← Streaming POST handler
│
└── components/
    ├── InputPanel.jsx          ← Textarea, char counter, submit
    └── OutputPanel.jsx         ← Streaming output renderer
```

---

## Setup

```bash
# 1. Navigate to this project
cd projects/day-001-thought-structurer

# 2. Copy environment template
cp .env.example .env.local

# 3. Add your Groq API key
# Get one free at: https://console.groq.com
echo "GROQ_API_KEY=your_key_here" >> .env.local

# 4. Install dependencies
npm install

# 5. Run development server
npm run dev

# → Open http://localhost:3000
```

**Requirements:** Node.js 18+, npm 9+

---

## What I Learned

- Piping a `ReadableStream` directly into `new Response()` is the cleanest streaming pattern in Next.js. No intermediate transforms, no buffering — just wire the streams together.
- The OpenAI SDK's `baseURL` option makes every hosted AI provider instantly accessible. Building vendor-agnostic from day one is essentially free.
- Regex on accumulated streaming text is more robust than trying to parse per-chunk. The key insight: always regex the full received string, not the latest chunk.
- The 500-char constraint improved output quality noticeably. Prompt design starts before the AI is ever called.
- Client-side structured output parsing removes an entire class of complexity around JSON streaming, function calling, and structured output APIs.

---

## Part of Clearfly

This project is **Day 001** of building [Clearfly](../../clearfly-core/vision.md) —
a full-stack AI productivity platform built one focused project at a time.

| Component              | Status  | Day  |
|------------------------|---------|------|
| Input parsing engine   | ✅ Done | 001  |
| Context memory         | 🔜 Soon | —    |
| Action executor        | 🔜 Soon | —    |
| Auth + sessions        | 🔜 Soon | —    |
| Real-time collab       | 🔜 Soon | —    |