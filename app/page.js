"use client";

import { useState, useRef, useMemo } from "react";
import styles from "./page.module.css";

// ── Logo Icon ──────────────────────────────────────────────────────────────
const ClearflyIcon = () => (
  <svg width="30" height="22" viewBox="0 0 30 22" fill="none">
    <ellipse cx="11" cy="11" r="9.5" stroke="url(#g1)" strokeWidth="1.6" />
    <ellipse cx="19" cy="11" r="9.5" stroke="url(#g2)" strokeWidth="1.6" />
    <defs>
      <linearGradient id="g1" x1="1.5" y1="1.5" x2="20.5" y2="20.5" gradientUnits="userSpaceOnUse">
        <stop stopColor="#a78bfa" />
        <stop offset="1" stopColor="#6366f1" />
      </linearGradient>
      <linearGradient id="g2" x1="9.5" y1="1.5" x2="28.5" y2="20.5" gradientUnits="userSpaceOnUse">
        <stop stopColor="#818cf8" />
        <stop offset="1" stopColor="#4f46e5" />
      </linearGradient>
    </defs>
  </svg>
);

// ── Output parser ──────────────────────────────────────────────────────────
// Matches the prompt format:
//   CORE IDEA: ...
//   KEY POINTS:\n- ...\n- ...
//   NEXT ACTIONS:\n1. ...\n2. ...
function parseOutput(text) {
  const result = { coreIdea: "", keyPoints: [], nextActions: [] };
  if (!text) return result;

  const lines = text.split("\n");
  let section = null;

  for (const line of lines) {
    const t = line.trim();
    if (!t) continue;

    // Section headers
    if (/^CORE IDEA\s*:/i.test(t)) {
      section = "coreIdea";
      // Inline value after the colon
      const inline = t.replace(/^CORE IDEA\s*:\s*/i, "").trim();
      if (inline) result.coreIdea = inline;
      continue;
    }
    if (/^KEY POINTS\s*:/i.test(t)) { section = "keyPoints"; continue; }
    if (/^NEXT ACTIONS\s*:/i.test(t)) { section = "nextActions"; continue; }

    // Content lines
    if (section === "coreIdea" && !result.coreIdea) {
      result.coreIdea = t;
    } else if (section === "keyPoints" && t.startsWith("- ")) {
      result.keyPoints.push(t.slice(2).trim());
    } else if (section === "nextActions" && /^\d+\.\s/.test(t)) {
      result.nextActions.push(t.replace(/^\d+\.\s*/, "").trim());
    }
  }

  return result;
}

// ── Constants ──────────────────────────────────────────────────────────────
const STARTERS = ["I'm stuck on...", "I need to decide...", "I'm thinking about..."];
const MAX_CHARS = 500;

// ── Component ──────────────────────────────────────────────────────────────
export default function Home() {
  const [thought, setThought] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef(null);

  const parsed = useMemo(() => parseOutput(output), [output]);
  const hasOutput = output.length > 0;

  async function handleClarify() {
    if (!thought.trim() || loading) return;
    setOutput("");
    setError("");
    setLoading(true);
    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/expand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thought }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const { error: msg } = await res.json().catch(() => ({}));
        throw new Error(msg || `Server error ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setOutput((prev) => prev + decoder.decode(value, { stream: true }));
      }
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message || "Failed to clarify.");
    } finally {
      setLoading(false);
    }
  }

  function handleStop() { abortRef.current?.abort(); }

  function handleStarter(s) { setThought(s.replace("...", " ")); }

  function handleNew() { setThought(""); setOutput(""); setError(""); }

  return (
    <div className={styles.app}>

      {/* ── Left Panel ── */}
      <div className={styles.leftPanel}>

        <div className={styles.header}>
          <ClearflyIcon />
          <span className={styles.logoText}>clearfly</span>
        </div>

        <div className={styles.textareaCard}>
          <textarea
            className={styles.textarea}
            placeholder="What's on your mind..."
            value={thought}
            onChange={(e) => setThought(e.target.value.slice(0, MAX_CHARS))}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleClarify(); }}
          />
        </div>

        {error && <div className={styles.errorBox}>{error}</div>}

        <div className={styles.starters}>
          {STARTERS.map((s) => (
            <button key={s} className={styles.starterBtn} onClick={() => handleStarter(s)}>
              {s}
            </button>
          ))}
        </div>

        <div className={styles.footer}>
          <span className={styles.charCount}>{thought.length} / {MAX_CHARS}</span>
          <div className={styles.footerBtns}>
            {loading && (
              <button className={styles.stopBtn} onClick={handleStop}>Stop</button>
            )}
            <button
              className={styles.clarifyBtn}
              onClick={handleClarify}
              disabled={!thought.trim() || loading}
            >
              {loading ? <><span className={styles.loadingDot} /> Clarifying</> : "Clarify"}
            </button>
          </div>
        </div>

      </div>

      {/* ── Right Panel ── */}
      <div className={styles.rightPanel}>

        <button className={styles.menuBtn} aria-label="Menu">
          <span />
          <span />
          <span />
        </button>

        {!hasOutput ? (
          <div className={styles.emptyState}>
            <div className={styles.orb} />
            <p className={styles.emptyText}>your structured clarity<br />appears here</p>
          </div>
        ) : (
          <div className={styles.outputArea}>

            {parsed.coreIdea && (
              <section className={styles.outSection}>
                <span className={styles.outLabel}>CORE IDEA</span>
                <div className={styles.coreCard}>
                  <p>{parsed.coreIdea}</p>
                </div>
              </section>
            )}

            {parsed.keyPoints.length > 0 && (
              <section className={styles.outSection}>
                <span className={styles.outLabel}>KEY POINTS</span>
                <div className={styles.keyList}>
                  {parsed.keyPoints.map((pt, i) => (
                    <div key={i} className={styles.keyItem}>
                      <span className={styles.keyBullet} />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {parsed.nextActions.length > 0 && (
              <section className={styles.outSection}>
                <span className={styles.outLabel}>NEXT ACTIONS</span>
                <div className={styles.actionList}>
                  {parsed.nextActions.map((act, i) => (
                    <div key={i} className={styles.actionItem}>
                      <span className={styles.actionNum}>0{i + 1}</span>
                      <span>{act}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

          </div>
        )}

        <button className={styles.addBtn} onClick={handleNew} aria-label="New clarity">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M9 3.5v11M3.5 9h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>

      </div>
    </div>
  );
}
