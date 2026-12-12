// features/dashboard/components/MedicationAdherenceCard.jsx
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

const STATUS_COLORS = { taken: "#10b981", missed: "#ef4444", pending: "#f59e0b" };

export default function MedicationAdherenceCard({ medications }) {
  const navigate = useNavigate();
  const meds = medications || [];

  const counts = { taken: 0, missed: 0, pending: 0 };
  meds.forEach(m => { counts[m.status] = (counts[m.status] || 0) + 1; });
  const total = meds.length;
  const chartData = Object.entries(counts)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }));

  return (
    <div className="dash-card section-card dash-animate-in">
      <div className="section-card-header">
        <div className="section-card-title">
          <div className="section-icon meds">💊</div>
          <div>
            <h3>Medications</h3>
            <span style={{ fontSize: "0.7rem", color: "var(--dash-text-muted)" }}>
              {counts.taken}/{total} taken
            </span>
          </div>
        </div>
        <button className="section-link" onClick={() => navigate("/habittracker/medications")}>
          View All <ArrowRight size={12} />
        </button>
      </div>

      {total === 0 ? (
        <div className="dash-empty"><p>No medications added</p></div>
      ) : (
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          {/* Donut Chart */}
          <div style={{ width: 90, height: 90, minWidth: 90, minHeight: 90, position: "relative", flexShrink: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartData} innerRadius={28} outerRadius={40} paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270} stroke="none">
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <span className="donut-value">{Math.round((counts.taken / total) * 100)}%</span>
            </div>
          </div>

          {/* Med List */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {meds.slice(0, 4).map(m => (
              <div key={m.id} className="med-item">
                <div className={`med-status-dot ${m.status}`} />
                <span className="med-name">{m.name}</span>
                <span className={`med-status-label ${m.status}`}>{m.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
