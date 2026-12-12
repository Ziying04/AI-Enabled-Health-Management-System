import {
  FlaskConical, Scan, Stethoscope, Pill, Syringe,
  Scissors, Brain, MoreHorizontal,
} from "lucide-react";

export const TYPE_CONFIG = {
  "Lab Results":  { icon: FlaskConical,   color: "#3b82f6", bg: "rgba(59,130,246,0.12)",  border: "rgba(59,130,246,0.3)"  },
  "Imaging":      { icon: Scan,           color: "#a855f7", bg: "rgba(168,85,247,0.12)",  border: "rgba(168,85,247,0.3)"  },
  "Consultation": { icon: Stethoscope,    color: "#10b981", bg: "rgba(16,185,129,0.12)",  border: "rgba(16,185,129,0.3)"  },
  "Prescription": { icon: Pill,           color: "#f59e0b", bg: "rgba(245,158,11,0.12)",  border: "rgba(245,158,11,0.3)"  },
  "Vaccination":  { icon: Syringe,        color: "#06b6d4", bg: "rgba(6,182,212,0.12)",   border: "rgba(6,182,212,0.3)"   },
  "Surgery":      { icon: Scissors,       color: "#ef4444", bg: "rgba(239,68,68,0.12)",   border: "rgba(239,68,68,0.3)"   },
  "Therapy":      { icon: Brain,          color: "#8b5cf6", bg: "rgba(139,92,246,0.12)",  border: "rgba(139,92,246,0.3)"  },
  "Other":        { icon: MoreHorizontal, color: "#6b7280", bg: "rgba(107,114,128,0.12)", border: "rgba(107,114,128,0.3)" },
};

export const RECORD_TYPES = Object.keys(TYPE_CONFIG);

export const getTypeConfig = (type) => TYPE_CONFIG[type] || TYPE_CONFIG["Other"];