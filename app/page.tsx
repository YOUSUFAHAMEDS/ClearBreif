 "use client";

import { useState } from "react";

const MAX_LENGTH = 12000;

export default function Home() {
  const [input, setInput] = useState("");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSummarize() {
    setError("");
    setSummary("");

    if (!input.trim()) {
      setError("Please paste some text before generating a summary.");
      return;
    }
    if (input.length > MAX_LENGTH) {
      setError(`Your text is too long. Please keep it under ${MAX_LENGTH.toLocaleString()} characters.`);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Something went wrong. Please try again.");
      }
      if (!response.body) throw new Error("Your browser could not read the response.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setSummary((current) => current + decoder.decode(value, { stream: true }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to generate a summary.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <nav className="topbar">
        <a className="brand" href="#"><span className="brand-mark">C</span> ClearBrief</a>
        <span className="top-note">AI-powered writing assistant</span>
      </nav>

      <section className="hero">
        <div className="eyebrow"><span className="spark">✦</span> LESS READING, MORE UNDERSTANDING</div>
        <h1>Make long text<br /><span>clear and simple.</span></h1>
        <p className="subtitle">Paste an article, notes, or a document. Get the key ideas in a clean, easy-to-read summary.</p>
      </section>

      <section className="workspace">
        <div className="panel input-panel">
          <div className="panel-heading">
            <div><span className="step">01</span><h2>Your text</h2></div>
            <span className="small-label">INPUT</span>
          </div>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Paste your article, meeting notes, or any long text here..."
            maxLength={MAX_LENGTH + 500}
            aria-label="Text to summarize"
          />
          <div className="panel-footer">
            <span>{input.length.toLocaleString()} / {MAX_LENGTH.toLocaleString()} characters</span>
            <button className="clear-button" onClick={() => { setInput(""); setSummary(""); setError(""); }} disabled={loading}>Clear text</button>
          </div>
          <button className="primary-button" onClick={handleSummarize} disabled={loading}>
            {loading ? <><span className="spinner" /> Creating summary...</> : <>Summarize text <span>→</span></>}
          </button>
          {error && <p className="error-message" role="alert">{error}</p>}
        </div>

        <div className="panel output-panel">
          <div className="panel-heading">
            <div><span className="step">02</span><h2>Your summary</h2></div>
            <span className="small-label">AI OUTPUT</span>
          </div>
          <div className={`output-content ${summary ? "has-summary" : ""}`} aria-live="polite">
            {summary ? <p>{summary}</p> : loading ? (
              <div className="waiting"><span className="pulse-dot" /> <span>Waiting for the first words...</span></div>
            ) : (
              <div className="empty-state">
                <div className="document-icon">≡</div>
                <strong>Your summary will appear here</strong>
                <span>Paste your text and select “Summarize text” to get started.</span>
              </div>
            )}
          </div>
          <div className="panel-footer">
            <span>{summary ? `${summary.trim().split(/\s+/).filter(Boolean).length} words` : "Your result streams in live"}</span>
            <button className="clear-button" disabled={!summary || loading} onClick={() => navigator.clipboard.writeText(summary)}>Copy summary</button>
          </div>
        </div>
      </section>

      <footer className="footer">
        <span>ClearBrief</span><span>Simple summaries. Clear thinking.</span>
      </footer>
    </main>
  );
}
