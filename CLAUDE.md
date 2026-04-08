# CLAUDE.md — Day 001: AI Thought Structurer

## What This Project Does

Takes unstructured user thoughts (≤500 chars) and returns a structured breakdown:
**Core Idea**, **Key Points**, and **Next Actions** — all streamed in real-time.

No database. No auth. Pure input → structured output, as fast as possible.

---

## Clearfly Connection

This is the **core input parsing engine** of Clearfly.

Every Clearfly interaction begins with a raw human thought.
Before anything else can happen — memory storage, action execution, collaboration —
that thought must be parsed and structured.

Day 001 isolates and perfects this single transformation:

```
raw messy thought → { coreIdea, keyPoints[], nextActions[] }
```

This schema becomes the universal input contract for all future Clearfly projects.

---

## Stack

| Layer     | Technology                       |
|-----------|----------------------------------|
| Frontend  | Next.js 14 (App Router), React   |
| Styling   | Tailwind CSS                     |
| API Route | Next.js Route Handler (Edge-ready)|
| AI        | Groq Cloud — llama-3.3-70b-versatile |
| AI Client | OpenAI Node SDK (baseURL swap)   |
| Streaming | SSE via ReadableStream            |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        BROWSER                               │
│                                                              │
│  ┌──────────────────┐      ┌───────────────────────────┐   │
│  │   Input Panel    │      │      Output Panel          │   │
│  │   (fixed 370px)  │      │      (flex)                │   │
│  │                  │      │                            │   │
│  │  [textarea]      │─────▶│  CORE IDEA:  ████████     │   │
│  │  [expand button] │      │  KEY POINTS: ██████        │   │
│  │  char counter    │      │  NEXT ACTIONS: ████        │   │
│  └──────────────────┘      └───────────────────────────┘   │
│           │                           ▲                      │
│           │ POST /api/expand          │ tokens stream in     │
│           │ { thought: "..." }        │ (regex parsed)       │
└───────────┼───────────────────────────┼──────────────────────┘
            │                           │
            ▼                           │
┌─────────────────────────────────────────────────────────────┐
│               NEXT.JS API ROUTE  /app/api/expand            │
│                                                              │
│  1. Validate request body (thought ≤ 500 chars)             │
│  2. Build prompt with structured output format               │
│  3. Call Groq via OpenAI SDK (baseURL swap)                 │
│  4. Pipe ReadableStream directly → zero buffering            │
└─────────────────────────────────────────────────────────────┘
            │                           ▲
            │ HTTPS (OpenAI API format) │ streaming tokens (SSE)
            ▼                           │
┌─────────────────────────────────────────────────────────────┐
│                      GROQ CLOUD                              │
│                                                              │
│  Model: llama-3.3-70b-versatile                             │
│  Returns: OpenAI-compatible SSE stream                       │
└─────────────────────────────────────────────────────────────┘
```

---

## Data Flow

```
User types thought
        │
        ▼
[Client] char count validated (≤500)
        │
        ▼
POST /api/expand
Body: { "thought": "I want to build a startup that..." }
        │
        ▼
[API Route] validates body, builds system prompt
        │
        ▼
[Groq] streams tokens → SSE chunks
        │
        ▼
[API Route] pipes ReadableStream → Response (no buffer)
        │
        ▼
[Client] fetch() + getReader() → reads chunks
        │
        ▼
[Client] regex parser scans accumulating text:
  /CORE IDEA:(.*?)(?=KEY POINTS:|$)/s
  /KEY POINTS:(.*?)(?=NEXT ACTIONS:|$)/s
  /NEXT ACTIONS:(.*?)$/s
        │
        ▼
Sections populate progressively as tokens arrive
```

---

## API Contract

### Endpoint

```
POST /api/expand
Content-Type: application/json
```

### Request Body

```json
{
  "thought": "string (required, max 500 chars)"
}
```

### Response

```
Content-Type: text/event-stream (streaming)
Transfer-Encoding: chunked
```

Streamed plain text in this format:

```
CORE IDEA:
One concise sentence capturing the essence of the thought.

KEY POINTS:
- First key point
- Second key point
- Third key point

NEXT ACTIONS:
- First concrete action step
- Second concrete action step
- Third concrete action step
```

### Error Responses

```json
{ "error": "Thought is required" }          // 400
{ "error": "Thought must be ≤500 chars" }   // 400
{ "error": "Internal server error" }         // 500
```

---

## Key Design Decisions

### Why Groq, not OpenAI?
Groq's LPU inference hardware delivers significantly lower time-to-first-token.
For a streaming UX, TTFT is the metric that matters. The OpenAI SDK is used as the
client (just a `baseURL` swap) — so switching providers costs one line of config.

### Why stream at all?
A 500-char thought produces a ~150-token response. At normal speeds that's 2-4 seconds
of blank screen. Streaming turns that into progressive loading — users see output
immediately and read as it arrives. The perceived speed difference is substantial.

### Why client-side parsing?
Structured JSON can't be streamed safely mid-token (a `}` arriving late breaks
JSON.parse). Regex over the accumulating text string is robust, simple, and
requires zero extra API calls or post-processing steps.

### Why no database?
This project proves the transformation layer in isolation. Auth, persistence,
and session management are separate architectural concerns — each will get their
own day.

### Why 500 char limit?
Forces users to distill their thought before submitting. Input quality directly
affects output quality. The constraint is a feature, not a limitation.

---

## File Structure

```
day-001-thought-structurer/
├── CLAUDE.md
├── README.md
├── .env.example
├── package.json
├── next.config.js
├── tailwind.config.js
├── app/
│   ├── layout.js
│   ├── page.js              ← Two-panel UI
│   └── api/
│       └── expand/
│           └── route.js     ← Streaming API route
└── components/
    ├── InputPanel.jsx
    └── OutputPanel.jsx
```

---

## Environment Variables

```bash
# .env.local
GROQ_API_KEY=your_groq_api_key_here
```

---

## Setup

```bash
cd projects/day-001-thought-structurer
cp .env.example .env.local
# Add your GROQ_API_KEY to .env.local

npm install
npm run dev
# → http://localhost:3000
```

---

## What I Learned

- Piping a `ReadableStream` from an upstream API directly into a `Response` is the
  cleanest way to handle streaming — no intermediate buffering, no extra complexity.
- The OpenAI SDK's `baseURL` pattern makes provider switching trivial. Build vendor-agnostic from Day 1.
- Regex parsing on streaming text requires accumulating the full received string and
  re-running the regex on each chunk — not parsing chunk-by-chunk.
- Client-side structured output parsing is underrated. It removes the need for
  structured output APIs, JSON mode, or multi-step prompting.
- Constraining input (500 chars) produces better AI output. Prompt engineering
  starts with input design.