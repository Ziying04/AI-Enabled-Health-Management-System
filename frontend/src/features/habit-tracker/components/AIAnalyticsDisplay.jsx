import React, { useState, useMemo } from 'react';
import { format, subDays, startOfDay } from 'date-fns';
import { Sparkles, Activity, Pill, Target } from 'lucide-react';
import { Badge } from '../../../components/ui/badge';
import { SelectRoot, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import WearablesAnalytics from './analytics/WearablesAnalytics';
import MedicationsAnalytics from './analytics/MedicationsAnalytics';
import HabitsAnalytics from './analytics/HabitsAnalytics';

const TYPE_CONFIG = {
  wearables: { title: 'Fitness & Activity Overview', color: '#3b82f6', Icon: Activity },
  medications: { title: 'Medication Adherence', color: '#10b981', Icon: Pill },
  habits: { title: 'Habit Performance', color: '#8b5cf6', Icon: Target },
};

function buildDateRange(days) {
  const today = startOfDay(new Date());
  const range = [];
  for (let i = days - 1; i >= 0; i--) {
    range.push({
      date: format(subDays(today, i), 'yyyy-MM-dd'),
      displayDate: format(subDays(today, i), 'MMM d'),
    });
  }
  return range;
}

export default function AIAnalyticsDisplay({ type, data, contextData = {} }) {
  const [timeRange, setTimeRange] = useState('7d');

  const config = TYPE_CONFIG[type] || TYPE_CONFIG.habits;
  const { Icon } = config;

  const daysToLookBack = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
  const dateRange = useMemo(() => buildDateRange(daysToLookBack), [daysToLookBack]);

  return (
    <div className="relative overflow-visible rounded-2xl border border-indigo-100 bg-white shadow-sm mb-6">
      {/* Decorative blobs */}
      <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-indigo-50 blur-3xl pointer-events-none opacity-60" />
      <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-violet-50 blur-3xl pointer-events-none opacity-60" />

      <div className="relative p-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm" style={{ backgroundColor: config.color }}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                {config.title}
                <Badge className="bg-gradient-to-r from-violet-100 to-indigo-100 text-indigo-700 border-indigo-200 text-[10px] px-1.5 py-0 font-semibold gap-1">
                  <Sparkles className="w-3 h-3 text-indigo-500" />
                  AI Insight
                </Badge>
              </h3>
              <p className="text-xs text-slate-500">Intelligent overview of your progress</p>
            </div>
          </div>
          <div className="z-50 bg-white/50 backdrop-blur rounded-lg shadow-sm border border-slate-100">
            <SelectRoot value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-[130px] h-9 text-xs font-medium bg-transparent border-0 ring-0 focus:ring-0">
                <SelectValue placeholder="Select Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
                <SelectItem value="90d">Last 3 Months</SelectItem>
              </SelectContent>
            </SelectRoot>
          </div>
        </div>

        {/* Type-specific analytics */}
        {type === 'wearables' && <WearablesAnalytics dateRange={dateRange} data={data} />}
        {type === 'medications' && <MedicationsAnalytics dateRange={dateRange} data={data} contextData={contextData} />}
        {type === 'habits' && <HabitsAnalytics dateRange={dateRange} data={data} contextData={contextData} />}
      </div>
    </div>
  );
}
