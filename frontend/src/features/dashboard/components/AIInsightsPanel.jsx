// features/dashboard/components/AIInsightsPanel.jsx
import { useState, useEffect } from "react";
import { Sparkles, MessageCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from 'react-markdown';

export default function AIInsightsPanel({ insightText, clinicalSummary, syncStatus, isLoading }) {
  const navigate = useNavigate();
  const [displayedText, setDisplayedText] = useState("");
  const [showClinical, setShowClinical] = useState(false);
  const [typingDone, setTypingDone] = useState(false);

  // Typewriter effect
  useEffect(() => {
    if (!insightText || isLoading) {
      setDisplayedText("");
      setTypingDone(false);
      return;
    }

    let i = 0;
    setTypingDone(false);
    setDisplayedText("");
    const speed = Math.max(8, Math.min(25, 1500 / insightText.length));

    const timer = setInterval(() => {
      i++;
      setDisplayedText(insightText.slice(0, i));
      if (i >= insightText.length) {
        clearInterval(timer);
        setTypingDone(true);
      }
    }, speed);

    return () => clearInterval(timer);
  }, [insightText, isLoading]);

  return (
    <div className="ai-panel dash-animate-in">
      <div className="ai-panel-header">
        <Sparkles size={20} className="ai-sparkle-icon" />
        <h3>AI Health Intelligence</h3>
      </div>

      <div className="ai-panel-body">
        {isLoading || syncStatus === "syncing" ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div className="dash-skeleton" style={{ width: "100%", height: 14, marginBottom: 8 }} />
          </div>
        ) : insightText ? (
          <>
            <p>
              {displayedText}
              {!typingDone && <span className="typewriter-cursor" />}
            </p>
            {typingDone && clinicalSummary && (
              <div style={{ marginTop: 14 }}>
                <button
                  onClick={() => setShowClinical(!showClinical)}
                  style={{
                    background: "rgba(255,255,255,0.1)",
                    border: "1px solid rgba(255,255,255,0.15)",
                    color: "rgba(255,255,255,0.8)",
                    padding: "4px 12px",
                    borderRadius: 999,
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {showClinical ? "Hide" : "View"} Clinical Summary
                </button>
                {showClinical && (
                  <div className="prose prose-sm prose-invert max-w-none" style={{ marginTop: 12, opacity: 0.9, lineHeight: 1.6 }}>
                    <ReactMarkdown>{clinicalSummary}</ReactMarkdown>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <p style={{ opacity: 0.6 }}>
            No AI insights available yet. Start logging habits and health data, and your AI assistant will generate personalized insights.
          </p>
        )}
      </div>

      <div className="ai-panel-footer">
        <span style={{ fontSize: "0.7rem", opacity: 0.5 }}>
          {syncStatus === "ready" ? "Insights updated" : "Powered by AI"}
        </span>
        <button className="ai-ask-btn" onClick={() => navigate("/aichat")}>
          <MessageCircle size={16} />
          Ask AI
        </button>
      </div>
    </div>
  );
}
