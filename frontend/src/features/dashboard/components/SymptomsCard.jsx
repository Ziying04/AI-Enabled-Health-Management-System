// features/dashboard/components/SymptomsCard.jsx
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function SymptomsCard({ symptoms }) {
  const navigate = useNavigate();
  const items = symptoms || [];

  const formatDate = (d) => {
    if (!d) return "";
    const dt = new Date(d);
    const now = new Date();
    const diff = Math.floor((now - dt) / 86400000);
    if (diff === 0) return "Today";
    if (diff === 1) return "Yesterday";
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getSeverityLabel = (severity) => {
    if (typeof severity === 'number') {
      if (severity <= 3) return 'mild';
      if (severity <= 6) return 'moderate';
      return 'severe';
    }
    return severity?.toLowerCase?.() || 'mild';
  };

  return (
    <div className="dash-card section-card dash-animate-in">
      <div className="section-card-header">
        <div className="section-card-title">
          <div className="section-icon symptoms">⚡</div>
          <div>
            <h3>Symptoms</h3>
            <span style={{ fontSize: "0.7rem", color: "var(--dash-text-muted)" }}>
              {items.length} recent
            </span>
          </div>
        </div>
        <button className="section-link" onClick={() => navigate("/habittracker/medications")}>
          View All <ArrowRight size={12} />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="dash-empty"><p>No symptoms logged</p></div>
      ) : (
        <div>
          {items.map(s => (
            <div key={s.id} className="symptom-item">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--dash-text)" }}>{s.name}</div>
                <div style={{ fontSize: "0.7rem", color: "var(--dash-text-muted)" }}>{formatDate(s.date)}</div>
              </div>
              <span className={`severity-badge ${getSeverityLabel(s.severity)}`}>{getSeverityLabel(s.severity)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
