// features/dashboard/constants/index.js

export const RECORD_STATUS_COLORS = {
  normal: 'bg-green-100 text-green-800',
  completed: 'bg-blue-100 text-blue-800',
  attention: 'bg-yellow-100 text-yellow-800',
  default: 'bg-muted text-muted-foreground'
};

export const getRecordStatusColor = (status) => {
  return RECORD_STATUS_COLORS[status] || RECORD_STATUS_COLORS.default;
};

export const QUICK_ACTIONS = [
  {
    id: 'upload-record',
    icon: 'FileText',
    label: 'Upload Record',
    route: '/records',
    gradient: 'records',
  },
  {
    id: 'log-medication',
    icon: 'Pill',
    label: 'Log Medication',
    route: '/habittracker/medications',
    gradient: 'meds',
  },
  {
    id: 'log-activity',
    icon: 'Activity',
    label: 'Log Activity',
    route: '/habittracker',
    gradient: 'activity',
  },
  {
    id: 'ask-ai',
    icon: 'Sparkles',
    label: 'Ask AI Assistant',
    route: '/aichat',
    gradient: 'ai',
  }
];

/**
 * Returns a time-of-day aware greeting.
 */
export const getGreeting = (name) => {
  const hour = new Date().getHours();
  let timeGreet;
  if (hour < 12) timeGreet = "Good morning";
  else if (hour < 17) timeGreet = "Good afternoon";
  else timeGreet = "Good evening";
  return name ? `${timeGreet}, ${name}!` : `${timeGreet}!`;
};

/**
 * Compute a simple "health score" 0–100 from available data.
 * This is a heuristic — not medical advice.
 */
export const computeHealthScore = ({ habits, medications, wearable }) => {
  let score = 50; // base
  let factors = 0;

  // Habit completion (up to +25)
  if (habits && habits.length > 0) {
    const completed = habits.filter(h => h.completed).length;
    const ratio = completed / habits.length;
    score += ratio * 25;
    factors++;
  }

  // Medication adherence (up to +25)
  if (medications && medications.length > 0) {
    const taken = medications.filter(m => m.status === "taken").length;
    const ratio = taken / medications.length;
    score += ratio * 25;
    factors++;
  }

  // Wearable activity (up to +25 based on steps reaching 8000 goal)
  if (wearable?.steps) {
    const stepRatio = Math.min(wearable.steps / 8000, 1);
    score += stepRatio * 25;
    factors++;
  }

  // Normalize: if no factors contributed beyond base, keep at 50
  if (factors === 0) return 50;

  return Math.min(Math.round(score), 100);
};