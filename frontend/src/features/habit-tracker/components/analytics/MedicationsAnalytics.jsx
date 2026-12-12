import React, { useMemo } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Pill } from 'lucide-react';
import { InsightBox } from './WearablesAnalytics';

const COLORS = { taken: '#10b981', skipped: '#ef4444', pending: '#e2e8f0' };

function BarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/95 backdrop-blur px-3 py-2 rounded-lg shadow-lg border border-slate-100 text-[11px]">
      <p className="text-slate-500 font-medium mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: p.color }} />
          <span className="text-slate-600">{p.name}: <strong>{p.value}</strong></span>
        </p>
      ))}
    </div>
  );
}

export default function MedicationsAnalytics({ dateRange, data, contextData }) {
  const medications = contextData?.medications || [];

  const { barData, ringData, perMedStats, overallPct } = useMemo(() => {
    const counts = {};
    dateRange.forEach(d => { counts[d.date] = { taken: 0, skipped: 0 }; });

    (data || []).forEach(log => {
      if (!counts[log.date]) return;
      if (log.taken) counts[log.date].taken++;
      else if (log.skipped) counts[log.date].skipped++;
    });

    const bars = dateRange.map(d => ({
      displayDate: d.displayDate,
      Taken: counts[d.date].taken,
      Skipped: counts[d.date].skipped,
    }));

    let totalTaken = 0, totalSkipped = 0;
    Object.values(counts).forEach(c => { totalTaken += c.taken; totalSkipped += c.skipped; });
    const total = totalTaken + totalSkipped;
    const pct = total > 0 ? Math.round((totalTaken / total) * 100) : 0;

    const ring = [
      { name: 'Taken', value: pct },
      { name: 'Remaining', value: 100 - pct },
    ];

    // Per-medication breakdown
    const medMap = {};
    (data || []).forEach(log => {
      const name = log.medication_name || `Med #${log.medication_id}`;
      if (!medMap[name]) medMap[name] = { taken: 0, total: 0 };
      medMap[name].total++;
      if (log.taken) medMap[name].taken++;
    });
    const perMed = Object.entries(medMap).map(([name, stats]) => ({
      name,
      pct: stats.total > 0 ? Math.round((stats.taken / stats.total) * 100) : 0,
      taken: stats.taken,
      total: stats.total,
    })).sort((a, b) => b.pct - a.pct);

    return { barData: bars, ringData: ring, perMedStats: perMed, overallPct: pct };
  }, [dateRange, data, medications]);

  const insightText = useMemo(() => {
    if (perMedStats.length === 0) return "Start tracking your medications to see adherence insights here.";
    const best = perMedStats[0];
    const worst = perMedStats[perMedStats.length - 1];
    let txt = `Overall medication adherence is ${overallPct}%.`;
    if (best && best.pct >= 90) txt += ` ${best.name.split(' ')[0]} has excellent adherence at ${best.pct}%.`;
    if (worst && worst.pct < 70 && perMedStats.length > 1) txt += ` ${worst.name.split(' ')[0]} needs attention at ${worst.pct}%.`;
    txt += overallPct >= 80 ? " Great job staying consistent! 💊" : " Try setting reminders to improve consistency.";
    return txt;
  }, [perMedStats, overallPct]);

  return (
    <>
      <InsightBox text={insightText} />

      <div className="flex flex-col lg:flex-row gap-4 mb-4">
        {/* Stacked bar chart */}
        <div className="flex-1 bg-white rounded-xl border border-slate-100 p-3">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Daily Breakdown</p>
          <div className="h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="displayDate" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} minTickGap={15} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} allowDecimals={false} />
                <Tooltip content={<BarTooltip />} />
                <Bar dataKey="Taken" stackId="a" fill={COLORS.taken} radius={[0, 0, 0, 0]} />
                <Bar dataKey="Skipped" stackId="a" fill={COLORS.skipped} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Adherence ring */}
        <div className="w-full lg:w-48 bg-white rounded-xl border border-slate-100 p-3 flex flex-col items-center justify-center">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Adherence</p>
          <div className="relative w-[120px] h-[120px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={ringData} cx="50%" cy="50%" innerRadius={40} outerRadius={55} startAngle={90} endAngle={-270} dataKey="value" stroke="none">
                  <Cell fill={COLORS.taken} />
                  <Cell fill={COLORS.pending} />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-2xl font-bold text-slate-900">{overallPct}%</p>
                <p className="text-[9px] text-slate-400 font-medium">TAKEN</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Per-medication breakdown */}
      {perMedStats.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-100 p-3">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Per Medication</p>
          <div className="space-y-2.5">
            {perMedStats.map((med, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                  <Pill className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-slate-700 truncate">{med.name}</span>
                    <span className={`text-xs font-bold ${med.pct >= 80 ? 'text-emerald-600' : med.pct >= 50 ? 'text-amber-600' : 'text-red-500'}`}>{med.pct}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${med.pct}%`, backgroundColor: med.pct >= 80 ? COLORS.taken : med.pct >= 50 ? '#f59e0b' : COLORS.skipped }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
