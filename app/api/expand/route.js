export const runtime = "nodejs";

import OpenAI from "openai";

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const SYSTEM_PROMPT = `You are a thought clarity assistant. Structure the user's raw thought into clear, actionable insight.

Respond in EXACTLY this format — no extra text, no markdown, no preamble:

CORE IDEA: [One clear sentence capturing the central concept]

KEY POINTS:
- [Point 1]
- [Point 2]
- [Point 3]
- [Point 4]

NEXT ACTIONS:
1. [First concrete step]
2. [Second concrete step]
3. [Third concrete step]

Follow the format strictly. Do not add any section outside these three.`;

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { thought } = body;

  if (!thought?.trim()) {
    return new Response(JSON.stringify({ error: "No thought provided" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  let stream;
  try {
    stream = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: thought.trim() },
      ],
      stream: true,
    });
  } catch (err) {
    console.error("[/api/expand] Groq error:", err?.message ?? err);
    return new Response(
      JSON.stringify({ error: err?.message ?? "Groq request failed" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const encoder = new TextEncoder();
  const iterator = stream[Symbol.asyncIterator]();

  const readable = new ReadableStream({
    async pull(controller) {
      try {
        const { value, done } = await iterator.next();
        if (done) {
          controller.close();
        } else {
          const text = value.choices[0]?.delta?.content ?? "";
          if (text) controller.enqueue(encoder.encode(text));
        }
      } catch (err) {
        console.error("[/api/expand] Stream error:", err?.message ?? err);
        controller.error(err);
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
