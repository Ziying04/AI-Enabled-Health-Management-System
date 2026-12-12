// features/dashboard/components/NotificationsCard.jsx
import { Bell, ArrowRight } from "lucide-react";
import { useNotifications } from "../../../contexts/NotificationContext";
import { useNavigate } from "react-router-dom";

export default function NotificationsCard() {
  const { notifications, markAsRead } = useNotifications();
  const navigate = useNavigate();
  const items = notifications.slice(0, 4);

  return (
    <div className="dash-card section-card dash-animate-in">
      <div className="section-card-header">
        <div className="section-card-title">
          <div className="section-icon meds" style={{ background: "#dbeafe", color: "#3b82f6" }}>
            <Bell size={16} />
          </div>
          <h3>Notifications</h3>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="dash-empty">
          <p>All caught up! No new notifications.</p>
        </div>
      ) : (
        <div>
          {items.map(n => (
            <div key={n.id} className="notif-item">
              <div className={`notif-dot ${n.read ? "read" : ""}`} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="notif-title">{n.title}</div>
                <div className="notif-msg">{n.message}</div>
                {n.actionUrl && (
                  <span className="notif-action" onClick={() => { markAsRead(n.id); navigate(n.actionUrl); }}>
                    {n.actionLabel || "View"} →
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
