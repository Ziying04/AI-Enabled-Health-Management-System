// features/dashboard/components/ProfileSummaryCard.jsx
import { User, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function ProfileSummaryCard({ profile, bmi, age }) {
  const navigate = useNavigate();
  const p = profile || {};
  const initial = p.full_name ? p.full_name[0].toUpperCase() : "?";
  const goals = p.health_goals ? (Array.isArray(p.health_goals) ? p.health_goals : p.health_goals.split(",")) : [];

  return (
    <div className="dash-card profile-card dash-animate-in">
      <div className="profile-avatar">{initial}</div>
      <div className="profile-name">{p.full_name || "Complete Profile"}</div>

      <div className="profile-stats">
        {age && (
          <div className="profile-stat">
            <div className="profile-stat-value">{age}</div>
            <div className="profile-stat-label">Age</div>
          </div>
        )}
        {bmi && (
          <div className="profile-stat">
            <div className="profile-stat-value">{bmi}</div>
            <div className="profile-stat-label">BMI</div>
          </div>
        )}
        {p.blood_type && (
          <div className="profile-stat">
            <div className="profile-stat-value">{p.blood_type}</div>
            <div className="profile-stat-label">Blood</div>
          </div>
        )}
      </div>

      {goals.length > 0 && (
        <div className="profile-tags">
          {goals.slice(0, 3).map((g, i) => (
            <span key={i} className="profile-tag">{g.trim()}</span>
          ))}
        </div>
      )}

      <button className="profile-edit-link" onClick={() => navigate("/profile")}>
        Edit Profile <ArrowRight size={14} />
      </button>
    </div>
  );
}
