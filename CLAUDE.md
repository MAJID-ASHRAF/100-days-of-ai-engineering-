# CLAUDE.md — 100 Days / 100 Projects: Building Clearfly

## Mission

I am on a 100-day challenge to build **Clearfly** — a full-stack, production-grade AI application —
by decomposing it into 100 focused, independently deployable mini-projects.
Each project isolates one concept, feature, or architectural layer.
At day 100, all pieces align into the complete Clearfly product.

---

## What is Clearfly?

Clearfly is an AI-powered thinking and productivity platform.
It takes raw, unstructured human thought and transforms it into structured, actionable intelligence —
streamed in real-time, with no friction.

**Core value proposition:** You think. Clearfly structures it.

---

## Repository Structure

```
100days-clearfly/
├── CLAUDE.md                          ← You are here (master context)
├── README.md                          ← Challenge overview & progress tracker
├── .gitignore
│
├── projects/
│   ├── day-001-thought-structurer/    ← First app: raw thought → structured output
│   │   ├── CLAUDE.md                  ← Project-specific AI context
│   │   ├── README.md                  ← Full system architecture doc
│   │   ├── frontend/
│   │   ├── backend/ (or app/api/)
│   │   └── .env.example
│   └── day-002-xxx/
│
├── clearfly-core/                     ← Living design documents
│   ├── vision.md
│   ├── architecture.md
│   └── components-map.md              ← How each project maps to Clearfly
│
└── shared/                            ← Reusable code across projects
    ├── ui-components/
    ├── api-utils/
    └── types/
```

---

## Tech Stack (Global Defaults)

| Layer        | Choice                          | Reason                                   |
|--------------|---------------------------------|------------------------------------------|
| Frontend     | Next.js 14 (App Router)         | Production-ready, SSR, streaming support |
| Styling      | Tailwind CSS                    | Utility-first, fast to iterate           |
| AI Inference | Groq Cloud (llama-3.3-70b)      | Fastest open-source inference available  |
| AI SDK       | OpenAI Node SDK (baseURL swap)  | Vendor-agnostic, reusable pattern        |
| Streaming    | SSE via ReadableStream           | Zero-buffer, real-time token delivery    |
| State        | Stateless per request (Day 001) | Simplest correct architecture to start   |
| Auth         | None (Day 001) → add later      | Ship first, secure as features need it   |

> Individual projects may deviate from these defaults — check each project's CLAUDE.md.

---

## Architecture Philosophy

1. **Every project is production-level.** No toy demos. Code quality matters from Day 1.
2. **Each project is independently deployable.** Zero shared runtime dependencies.
3. **Every project maps to a Clearfly component.** See `clearfly-core/components-map.md`.
4. **Streaming by default.** If AI is involved, stream it. No waiting for full responses.
5. **Stateless first, stateful by design.** Add persistence only when the feature demands it.
6. **Client-side parsing for structured output.** Keep the server as a pure pipe.

---

## Established Patterns (Running List)

### Streaming Pattern (Day 001)
```
Browser fetch (POST) → Next.js API Route → Groq Cloud (SSE)
                     ← ReadableStream piped back ←
Browser: getReader() → parse tokens with regex → populate sections progressively
```

### Structured Output Format (Day 001)
```
CORE IDEA: ...
KEY POINTS:
- ...
NEXT ACTIONS:
- ...
```
Parsed client-side using regex on streaming tokens. No JSON parsing mid-stream.

### API Route Pattern (Day 001)
```javascript
// /app/api/[route]/route.js
// 1. Validate body
// 2. Call Groq with OpenAI SDK (baseURL: "https://api.groq.com/openai/v1")
// 3. Pipe ReadableStream directly — no buffering
// 4. Return new Response(stream)
```

---

## Project Naming Convention

```
day-{NNN}-{kebab-case-feature-name}
```

Examples:
- `day-001-thought-structurer`
- `day-002-context-memory`
- `day-015-auth-layer`

---

## Commit Message Format

```
day-{NNN}: {short imperative description}
```

Examples:
- `day-001: stream structured breakdown from raw thought input`
- `day-002: add session-level context memory to thought expander`

---

## README Requirements Per Project

Every project's `README.md` must include:

1. **What It Does** — one paragraph, plain English
2. **Clearfly Connection** — how this piece fits the larger product
3. **System Architecture** — layered breakdown (Browser → API → AI)
4. **Data Flow Diagram** — ASCII art or Mermaid
5. **API Contract** — endpoint, request body, response format
6. **Tech Stack Table** — with reasoning for each choice
7. **Key Design Decisions** — trade-offs made and why
8. **Setup Instructions** — copy-paste ready
9. **What I Learned** — honest reflection

---

## Progress Log

| Day | Project | Feature Area | Clearfly Component |
|-----|---------|--------------|-------------------|
| 001 | Thought Structurer | Input parsing + streaming | Core input engine |
| 002 | — | — | — |

---

## Clearfly Component Map (High Level)

```
[ Raw Thought Input ]         ← Day 001 ✓
[ Context Memory ]            ← Day 00X
[ Semantic Search ]           ← Day 00X
[ Action Executor ]           ← Day 00X
[ Multi-modal Input ]         ← Day 00X
[ Auth + User Sessions ]      ← Day 00X
[ Real-time Collaboration ]   ← Day 00X
[ Output Rendering Engine ]   ← Day 00X
[ Analytics + Feedback Loop ] ← Day 00X
```

---

## Working With Claude On This Repo

When starting a new session on any project:

1. Point Claude to this root `CLAUDE.md` for global context
2. Point Claude to the project-level `CLAUDE.md` for focused context
3. Reference `clearfly-core/components-map.md` when discussing architecture alignment

**Prompt template for new project sessions:**
```
I'm on Day {N} of my 100 Days / Clearfly challenge.
Read CLAUDE.md (root) and projects/day-{NNN}-{name}/CLAUDE.md.
Today's goal: [describe the feature]
Clearfly connection: [how it fits the bigger picture]
```