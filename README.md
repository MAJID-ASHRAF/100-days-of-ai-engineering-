# 100 Days of AI Engineering

100 days. 100 projects. Each one focused, independently deployable, and production-level.

The goal is simple: build something real every single day. No toy demos. No tutorials. Each project isolates one concept — a backend pattern, an AI integration, an auth system, a real-time feature — and ships it end to end.

By day 100, I will have built every layer of a full-stack AI application from scratch.

---

## Rules

1. One project per day — no skipping, no batching
2. Every project must run locally with a single command
3. No copying boilerplate — every line is written and understood
4. Each project must solve a real problem, not demonstrate a concept in isolation

---

## Stack

Projects pull from this toolkit depending on what the day demands:

| Layer | Tools |
|-------|-------|
| Frontend | Next.js 14, Tailwind CSS |
| Backend | Flask, Node.js |
| AI | Groq (llama-3.3-70b), OpenAI SDK |
| Database | PostgreSQL, SQLAlchemy |
| Auth | JWT |
| Streaming | SSE, ReadableStream |

---

## Projects

| Day | Project | What it builds |
|-----|---------|---------------|
| 001 | [ai-thought-expander](./ai-thought-expander) | Streams a structured breakdown of raw text input in real-time using Groq |
| 002 | [founders-feedback](./founders-feedback) | Platform where founders post test missions and testers apply to give feedback |

---

## Structure

Each project lives in its own folder at the root:

```
100-days-of-ai-engineering-/
├── ai-thought-expander/     ← Day 001
├── founders-feedback/       ← Day 002
│   ├── backend/             ← Flask API
│   └── frontend/            ← Next.js UI
└── day-003-.../             ← and so on
```

Every project has its own `README.md` with setup instructions, architecture breakdown, and what I learned.
