// features/dashboard/components/QuickActions.jsx
import { FileText, Pill, Activity, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { QUICK_ACTIONS } from "../constants";

const ICON_MAP = {
  FileText,
  Pill,
  Activity,
  Sparkles,
  Heart: Sparkles, // fallback
};

export default function QuickActions() {
  const navigate = useNavigate();

  return (
    <div className="dash-animate-in">
      <div className="quick-actions-grid">
        {QUICK_ACTIONS.map((action) => {
          const Icon = ICON_MAP[action.icon] || Activity;
          return (
            <button
              key={action.id}
              className="quick-action-btn"
              onClick={() => navigate(action.route)}
            >
              <div className={`quick-action-icon ${action.gradient}`}>
                <Icon size={20} />
              </div>
              <span className="quick-action-label">{action.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}