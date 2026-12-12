// features/dashboard/components/VitalsStrip.jsx
import { Footprints, Heart, Flame, Moon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AreaChart, Area, ResponsiveContainer } from "recharts";
import { useState, useEffect, useRef } from "react";

// Animated counter hook
function useCountUp(target, duration = 1200) {
  const [value, setValue] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    if (target == null || isNaN(target)) { setValue(0); return; }
    const num = Number(target);
    let start = 0;
    const startTime = performance.now();
    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * num));
      if (progress < 1) ref.current = requestAnimationFrame(animate);
    };
    ref.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(ref.current);
  }, [target, duration]);
  return value;
}

const VITALS = [
  { key: "steps", label: "Steps", icon: Footprints, color: "#3b82f6", trendKey: "stepsTrend", format: v => v?.toLocaleString() ?? "0" },
  { key: "heartRate", label: "Heart Rate", icon: Heart, color: "#ef4444", unit: "bpm", trendKey: "heartTrend", format: v => v ?? "--" },
  { key: "calories", label: "Calories", icon: Flame, color: "#f59e0b", trendKey: "caloriesTrend", format: v => v?.toLocaleString() ?? "0" },
  { key: "sleepHours", label: "Sleep", icon: Moon, color: "#8b5cf6", unit: "hrs", trendKey: "sleepTrend", format: v => v ?? "--" },
];

function MiniSparkline({ data, color }) {
  if (!data || data.length < 2) return null;
  const chartData = data.map((v, i) => ({ v: typeof v === 'number' ? v : 0 }));
  return (
    <div className="vital-sparkline">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#grad-${color})`} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function VitalsStrip({ wearableData, isConnected }) {
  const navigate = useNavigate();

  if (!isConnected || !wearableData) {
    return (
      <div className="dash-grid-4 dash-animate-in">
        {VITALS.map(v => (
          <div key={v.key} className={`vital-card ${v.key === "heartRate" ? "heart" : v.key}`}>
            <div className="vital-card-header">
              <div className={`vital-icon ${v.key === "heartRate" ? "heart" : v.key}`}>
                <v.icon size={18} />
              </div>
              <span className="vital-label">{v.label}</span>
            </div>
            <div className="vital-value" style={{ opacity: 0.3 }}>--</div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="dash-grid-4 dash-animate-in" onClick={() => navigate("/habittracker/wearables")} style={{ cursor: "pointer" }}>
      {VITALS.map(v => {
        const raw = wearableData[v.key];
        const trend = wearableData[v.trendKey];
        return (
          <VitalCard key={v.key} vital={v} rawValue={raw} trendData={trend} />
        );
      })}
    </div>
  );
}

function VitalCard({ vital, rawValue, trendData }) {
  const numVal = typeof rawValue === 'number' ? rawValue : null;
  const animated = useCountUp(numVal, 1400);
  const cssClass = vital.key === "heartRate" ? "heart" : vital.key === "sleepHours" ? "sleep" : vital.key;

  return (
    <div className={`vital-card ${cssClass}`}>
      <div className="vital-card-header">
        <div className={`vital-icon ${cssClass}`}>
          <vital.icon size={18} />
        </div>
        <span className="vital-label">{vital.label}</span>
      </div>
      <div className="vital-value">
        {numVal != null ? animated.toLocaleString() : "--"}
        {vital.unit && <span className="vital-unit"> {vital.unit}</span>}
      </div>
      <MiniSparkline data={trendData} color={vital.color} />
    </div>
  );
}
