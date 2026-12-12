// features/habit-tracker/constants/index.js

export const COLORS = [
  { name: "Blue", value: "bg-blue-500" },
  { name: "Green", value: "bg-green-500" },
  { name: "Purple", value: "bg-purple-500" },
  { name: "Orange", value: "bg-orange-500" },
  { name: "Pink", value: "bg-pink-500" },
  { name: "Teal", value: "bg-teal-500" },
];

export const ICONS = ["🏃", "💧", "🫀", "🧘", "🍬", "🩸", "💊", "😴"];

export const SYMPTOM_CATEGORIES = [
  { value: "general", label: "General feeling", icon: "🤒" },
  { value: "head", label: "Head/Neck", icon: "🤕" },
  { value: "stomach", label: "Digestion/Stomach", icon: "🤢" },
  { value: "muscles", label: "Muscles/Joints", icon: "💪" },
  { value: "mood", label: "Mood/Mental", icon: "🧠" },
  { value: "sleep", label: "Sleep Issues", icon: "🥱" },
];

export const INITIAL_DEVICES = [
  { id: "1", name: "Apple Watch", type: "apple_watch", connected: false },
  { id: "2", name: "Fitbit", type: "fitbit", connected: false },
  { id: "3", name: "Garmin", type: "garmin", connected: false },
  { id: "4", name: "Samsung Galaxy Watch", type: "samsung", connected: false },
];

export const COLOR_OPTIONS = ["blue", "green", "yellow", "red", "purple", "orange"];

export const getColorClass = (color) => {
  const colors = {
    blue: "bg-blue-100 text-blue-800 border-blue-200",
    green: "bg-green-100 text-green-800 border-green-200",
    yellow: "bg-yellow-100 text-yellow-800 border-yellow-200",
    red: "bg-red-100 text-red-800 border-red-200",
    purple: "bg-purple-100 text-purple-800 border-purple-200",
    orange: "bg-orange-100 text-orange-800 border-orange-200",
  };
  return colors[color] || colors.blue;
};

export const getDeviceIcon = (type) => {
  switch (type) {
    case 'apple_watch': return '⌚';
    case 'fitbit': return '📱';
    case 'garmin': return '🏃';
    case 'samsung': return '⌚';
    default: return '📟';
  }
};