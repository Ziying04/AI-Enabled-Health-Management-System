import React, { useMemo } from 'react';
import { AreaChart, Area, Tooltip, ResponsiveContainer } from 'recharts';
import { Sparkles, Footprints, Heart, Flame, Timer, Moon, MapPin, TrendingUp, TrendingDown } from 'lucide-react';

const METRICS = [
  { key: 'steps', label: 'Steps', icon: Footprints, color: '#3b82f6', unit: '', fmt: v => Math.round(v).toLocaleString() },
  { key: 'calories', label: 'Calories', icon: Flame, color: '#f97316', unit: 'kcal', fmt: v => Math.round(v).toLocaleString() },
  { key: 'distance_km', label: 'Distance', icon: MapPin, color: '#14b8a6', unit: 'km', fmt: v => Number(v || 0).toFixed(1) },
  { key: 'active_minutes', label: 'Active Min', icon: Timer, color: '#10b981', unit: 'min', fmt: v => String(Math.round(v)) },
  { key: 'resting_heart_rate', label: 'Heart Rate', icon: Heart, color: '#ef4444', unit: 'bpm', fmt: v => String(Math.round(v)) },
  { key: 'sleep_hours', label: 'Sleep', icon: Moon, color: '#8b5cf6', unit: 'hrs', fmt: v => Number(v || 0).toFixed(1) },
];

function MiniTooltip({ active, payload, color, unit, fmt }) {
  if (!active || !payload?.[0]) return null;
  return (
    <div className="bg-white/95 backdrop-blur px-2.5 py-1.5 rounded-lg shadow-lg border border-slate-100 text-[11px]">
      <p className="text-slate-400">{payload[0].payload.displayDate}</p>
      <p className="font-bold" style={{ color }}>{fmt(payload[0].value)} {unit}</p>
    </div>
  );
}

function MiniChart({ metric, chartData }) {
  const Icon = metric.icon;
  const vals = chartData.map(d => d.value).filter(v => v > 0);
  const latest = vals.length > 0 ? vals[vals.length - 1] : 0;
  const avg = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  const hasData = vals.length > 0;
  const trendUp = latest > avg;
  const trendDown = latest < avg && latest > 0;

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-md transition-all duration-200">
      <div className="absolute -top-6 -right-6 w-16 h-16 rounded-full opacity-[0.07] blur-xl pointer-events-none" style={{ backgroundColor: metric.color }} />

      <div className="px-3 pt-3 pb-1">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white shadow-sm" style={{ backgroundColor: metric.color }}>
              <Icon className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] font-medium text-slate-500">{metric.label}</span>
          </div>
          {hasData && (
            <div className="flex items-center gap-1">
              {trendUp && <TrendingUp className="w-3 h-3 text-emerald-500" />}
              {trendDown && <TrendingDown className="w-3 h-3 text-red-400" />}
            </div>
          )}
        </div>
        <p className="text-xl font-bold text-slate-900 leading-tight">
          {hasData ? metric.fmt(latest) : '—'}
          {hasData && <span className="text-[10px] font-medium text-slate-400 ml-1">{metric.unit}</span>}
        </p>
      </div>

      <div className="h-[70px] px-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id={`mg-${metric.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={metric.color} stopOpacity={0.25} />
                <stop offset="95%" stopColor={metric.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Tooltip content={<MiniTooltip color={metric.color} unit={metric.unit} fmt={metric.fmt} />} />
            <Area type="monotone" dataKey="value" stroke={metric.color} strokeWidth={2} fillOpacity={1} fill={`url(#mg-${metric.key})`} dot={false} activeDot={{ r: 3, strokeWidth: 0, fill: metric.color }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="px-3 pb-2 pt-0.5">
        <p className="text-[10px] text-slate-400">
          Avg: <span className="font-medium text-slate-500">{hasData ? metric.fmt(avg) : '—'} {metric.unit}</span>
        </p>
      </div>
    </div>
  );
}

export default function WearablesAnalytics({ dateRange, data }) {
  const metricsData = useMemo(() => {
    return METRICS.map(metric => {
      const chartData = dateRange.map(d => {
        const match = (data || []).find(s => {
          const dk = s.date_logged || s.date || '';
          return dk.split('T')[0].split(' ')[0] === d.date;
        });
        return { ...d, value: match ? (match[metric.key] || 0) : 0 };
      });
      const hasAny = chartData.some(d => d.value > 0);
      return { metric, chartData, hasAny };
    }).filter(m => m.hasAny);
  }, [dateRange, data]);

  const insightText = useMemo(() => {
    if (!data || data.length === 0) return "Connect your Fitbit and sync to see activity insights here.";
    const recent = data.slice(0, 7);
    const avgSteps = recent.reduce((s, d) => s + (d.steps || 0), 0) / (recent.length || 1);
    const avgCal = recent.reduce((s, d) => s + (d.calories || 0), 0) / (recent.length || 1);
    const avgSleep = recent.reduce((s, d) => s + (d.sleep_hours || 0), 0) / (recent.filter(d => d.sleep_hours > 0).length || 1);
    let txt = `You're averaging ${Math.round(avgSteps).toLocaleString()} steps and burning ${Math.round(avgCal).toLocaleString()} calories daily.`;
    if (avgSleep > 0) {
      txt += avgSleep >= 7
        ? ` Great sleep at ${avgSleep.toFixed(1)} hrs/night!`
        : ` Sleep is ${avgSleep.toFixed(1)} hrs/night — aim for 7-8 hrs for better recovery.`;
    }
    if (avgSteps > 10000) txt += " Excellent activity level! 🏆";
    else if (avgSteps > 7000) txt += " Good momentum — push for 10k! 💪";
    return txt;
  }, [data]);

  return (
    <>
      <InsightBox text={insightText} />
      {metricsData.length === 0 ? (
        <p className="text-center text-sm text-slate-400 py-6">No wearable data available for this period.</p>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {metricsData.map(({ metric, chartData }) => (
            <MiniChart key={metric.key} metric={metric} chartData={chartData} />
          ))}
        </div>
      )}
    </>
  );
}

export function InsightBox({ text }) {
  return (
    <div className="bg-gradient-to-r from-indigo-50/80 to-violet-50/80 rounded-xl p-3.5 mb-5 border border-indigo-100/50 flex gap-3 items-start">
      <div className="mt-0.5 w-6 h-6 rounded-full bg-white flex justify-center items-center shrink-0 shadow-sm border border-indigo-100">
        <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
      </div>
      <p className="text-sm text-indigo-900 leading-relaxed font-medium">{text}</p>
    </div>
  );
}

