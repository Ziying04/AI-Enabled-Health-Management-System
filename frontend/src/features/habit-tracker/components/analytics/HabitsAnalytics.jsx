import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Target, Flame, CheckCircle2 } from 'lucide-react';
import { InsightBox } from './WearablesAnalytics';

const PALETTE = ['#8b5cf6', '#3b82f6', '#10b981', '#f97316', '#ef4444', '#ec4899', '#14b8a6', '#6366f1', '#84cc16', '#06b6d4'];

function HabitTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/95 backdrop-blur px-3 py-2 rounded-lg shadow-lg border border-slate-100 text-[11px] max-w-[200px]">
      <p className="text-slate-500 font-medium mb-1">{label}</p>
      {payload.filter(p => p.value > 0).map((p, i) => (
        <p key={i} className="flex items-center gap-1.5 truncate">
          <span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: p.color }} />
          <span className="text-slate-600 truncate">{p.name}: <strong>{p.value}</strong></span>
        </p>
      ))}
    </div>
  );
}

export default function HabitsAnalytics({ dateRange, data, contextData }) {
  const templates = contextData?.templates || [];

  const { chartData, habitEntries, stats } = useMemo(() => {
    if (!templates.length) return { chartData: [], habitEntries: [], stats: {} };

    // Build map of habit_id -> template info
    const tplMap = {};
    templates.forEach((t, i) => {
      tplMap[t.id] = { name: t.name, color: PALETTE[i % PALETTE.length], idx: i };
    });

    // Only show habits that have logs in the date range
    const dateSet = new Set(dateRange.map(d => d.date));
    const activeHabitIds = new Set();
    (data || []).forEach(log => {
      if (dateSet.has(log.date) && tplMap[log.habit_id]) activeHabitIds.add(log.habit_id);
    });

    const entries = [...activeHabitIds].map(id => ({
      id,
      name: tplMap[id]?.name || `Habit #${id}`,
      color: tplMap[id]?.color || PALETTE[0],
    }));

    // Build chart data: each date has a field per active habit
    const chart = dateRange.map(d => {
      const point = { displayDate: d.displayDate, date: d.date };
      entries.forEach(e => { point[e.name] = 0; });
      return point;
    });

    (data || []).forEach(log => {
      if (!tplMap[log.habit_id] || !activeHabitIds.has(log.habit_id)) return;
      const name = tplMap[log.habit_id].name;
      const point = chart.find(p => p.date === log.date);
      if (point) point[name] = (point[name] || 0) + log.value;
    });

    // Stats
    let totalCompletions = 0;
    const perHabit = {};
    entries.forEach(e => { perHabit[e.name] = { logged: 0, total: dateRange.length }; });

    chart.forEach(d => {
      entries.forEach(e => {
        if (d[e.name] > 0) {
          totalCompletions++;
          perHabit[e.name].logged++;
        }
      });
    });

    const bestHabit = entries.length > 0
      ? entries.reduce((best, e) => {
          const pct = (perHabit[e.name].logged / perHabit[e.name].total) * 100;
          return pct > best.pct ? { name: e.name, pct } : best;
        }, { name: '', pct: 0 })
      : null;

    return {
      chartData: chart,
      habitEntries: entries,
      stats: { totalCompletions, perHabit, bestHabit },
    };
  }, [dateRange, data, templates]);

  const insightText = useMemo(() => {
    if (habitEntries.length === 0) return "Start logging habits to see your performance trends here.";
    const { totalCompletions, bestHabit } = stats;
    let txt = `You logged ${totalCompletions} habit completions over this period.`;
    if (bestHabit && bestHabit.pct > 0) {
      txt += ` "${bestHabit.name}" is your most consistent at ${Math.round(bestHabit.pct)}% adherence.`;
    }
    if (totalCompletions > dateRange.length * habitEntries.length * 0.7) {
      txt += " Outstanding consistency! 🌟";
    } else {
      txt += " Keep building those streaks — consistency compounds! 🔥";
    }
    return txt;
  }, [habitEntries, stats, dateRange]);

  return (
    <>
      <InsightBox text={insightText} />

      {habitEntries.length === 0 ? (
        <p className="text-center text-sm text-slate-400 py-6">No habit data available for this period.</p>
      ) : (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-white rounded-xl border border-slate-100 p-3 text-center">
              <CheckCircle2 className="w-5 h-5 mx-auto mb-1 text-emerald-500" />
              <p className="text-xl font-bold text-slate-900">{stats.totalCompletions}</p>
              <p className="text-[10px] text-slate-400 font-medium">Total Entries</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-100 p-3 text-center">
              <Target className="w-5 h-5 mx-auto mb-1 text-blue-500" />
              <p className="text-xl font-bold text-slate-900">{habitEntries.length}</p>
              <p className="text-[10px] text-slate-400 font-medium">Active Habits</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-100 p-3 text-center">
              <Flame className="w-5 h-5 mx-auto mb-1 text-orange-500" />
              <p className="text-xl font-bold text-slate-900">{stats.bestHabit ? `${Math.round(stats.bestHabit.pct)}%` : '—'}</p>
              <p className="text-[10px] text-slate-400 font-medium">Best Adherence</p>
            </div>
          </div>

          {/* Multi-line area chart */}
          <div className="bg-white rounded-xl border border-slate-100 p-3">
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    {habitEntries.map(e => (
                      <linearGradient key={e.id} id={`hg-${e.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={e.color} stopOpacity={0.2} />
                        <stop offset="95%" stopColor={e.color} stopOpacity={0} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="displayDate" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} minTickGap={15} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} allowDecimals={false} />
                  <Tooltip content={<HabitTooltip />} />
                  {habitEntries.map(e => (
                    <Area key={e.id} type="monotone" dataKey={e.name} stroke={e.color} strokeWidth={2} fillOpacity={1} fill={`url(#hg-${e.id})`} dot={false} activeDot={{ r: 3, strokeWidth: 0, fill: e.color }} />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-3 mt-3 pt-3 border-t border-slate-50">
              {habitEntries.map(e => (
                <div key={e.id} className="flex items-center gap-1.5 text-[11px] text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: e.color }} />
                  <span className="font-medium truncate max-w-[120px]">{e.name}</span>
                  <span className="text-slate-400">
                    ({stats.perHabit[e.name] ? Math.round((stats.perHabit[e.name].logged / stats.perHabit[e.name].total) * 100) : 0}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
