// features/dashboard/components/HabitProgressCard.jsx
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

function ProgressRing({ progress, color, size = 36 }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(progress, 1) * c);
  return (
    <div className="habit-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle className="ring-bg" cx={size/2} cy={size/2} r={r} fill="none" strokeWidth="4" />
        <circle cx={size/2} cy={size/2} r={r} fill="none" strokeWidth="4"
          stroke={color} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s ease-out" }}
        />
      </svg>
    </div>
  );
}

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899"];

export default function HabitProgressCard({ habits }) {
  const navigate = useNavigate();
  const displayHabits = (habits || []).slice(0, 5);
  const totalCompleted = displayHabits.filter(h => h.completed).length;
  const pct = displayHabits.length > 0 ? Math.round((totalCompleted / displayHabits.length) * 100) : 0;

  return (
    <div className="dash-card section-card dash-animate-in">
      <div className="section-card-header">
        <div className="section-card-title">
          <div className="section-icon habits">✦</div>
          <div>
            <h3>Habits</h3>
            <span style={{ fontSize: "0.7rem", color: "var(--dash-text-muted)" }}>{pct}% today</span>
          </div>
        </div>
        <button className="section-link" onClick={() => navigate("/habittracker/habits")}>
          View All <ArrowRight size={12} />
        </button>
      </div>

      {displayHabits.length === 0 ? (
        <div className="dash-empty">
          <p>No habits tracked yet</p>
        </div>
      ) : (
        <div>
          {displayHabits.map((h, i) => {
            const progress = h.target > 0 ? h.current / h.target : 0;
            return (
              <div key={h.id} className="habit-row">
                <ProgressRing progress={progress} color={COLORS[i % COLORS.length]} />
                <div className="habit-info">
                  <div className="habit-name">{h.name}</div>
                  <div className="habit-meta">{h.current}/{h.target} {h.unit}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
