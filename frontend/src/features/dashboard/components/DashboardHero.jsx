// features/dashboard/components/DashboardHero.jsx
import { Sparkles } from "lucide-react";
import { getGreeting, computeHealthScore } from "../constants";

export default function DashboardHero({ profile, habits, medications, wearable, aiStatus }) {
  const name = profile?.profile?.full_name?.split(" ")[0] || "";
  const greeting = getGreeting(name);
  const score = computeHealthScore({
    habits,
    medications,
    wearable: wearable?.wearableData,
  });

  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="dash-hero dash-animate-in">
      <div className="dash-hero-content">
        <h1>{greeting}</h1>
        <p>
          {score >= 75
            ? "You're doing great today! Keep up the excellent momentum."
            : score >= 50
            ? "Good progress so far. A few more steps and you'll be on track!"
            : "Let's get started — every small step counts toward better health."}
        </p>
        <div style={{ marginTop: 14 }}>
          <span className={`ai-status-badge ${aiStatus === "syncing" ? "syncing" : ""}`}>
            <span className="pulse-dot"></span>
            {aiStatus === "syncing" ? "AI Analyzing..." : aiStatus === "ready" ? "AI Insights Ready" : "AI Assistant"}
          </span>
        </div>
      </div>

      <div className="dash-hero-right">
        {/* Health Score Ring */}
        <div className="health-score-ring">
          <svg width="100" height="100" viewBox="0 0 100 100">
            <circle className="ring-bg" cx="50" cy="50" r="40" fill="none" strokeWidth="6" />
            <circle
              className="ring-fg"
              cx="50" cy="50" r="40" fill="none" strokeWidth="6"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
            />
          </svg>
          <div className="health-score-label">
            <span className="score-value">{score}</span>
            <span className="score-text">Health</span>
          </div>
        </div>
      </div>
    </div>
  );
}
