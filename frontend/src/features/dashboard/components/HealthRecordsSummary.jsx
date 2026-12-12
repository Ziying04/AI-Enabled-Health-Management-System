// features/dashboard/components/HealthRecordsSummary.jsx
import { FileText, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function HealthRecordsSummary({ records }) {
  const navigate = useNavigate();
  const items = records || [];

  const formatDate = (d) => {
    if (!d) return "";
    return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <div className="dash-card section-card dash-animate-in">
      <div className="section-card-header">
        <div className="section-card-title">
          <div className="section-icon records">📋</div>
          <h3>Health Records</h3>
        </div>
        <button className="section-link" onClick={() => navigate("/records")}>
          View All <ArrowRight size={12} />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="dash-empty"><p>No records uploaded yet</p></div>
      ) : (
        <div>
          {items.map(r => (
            <div key={r.id} className="record-row">
              <div className="record-icon-circle">
                <FileText size={18} />
              </div>
              <div className="record-info">
                <div className="record-title">{r.title}</div>
                {r.summary && <div className="record-summary-text">{r.summary}</div>}
              </div>
              <div className="record-date">{formatDate(r.date)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
