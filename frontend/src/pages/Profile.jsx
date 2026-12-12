// src/pages/Profile.jsx
import { useState, useEffect } from "react";
import { getProfile, updateProfile } from "../api/profile";
import {
  User, Calendar, Heart, Ruler, Scale, AlertCircle,
  Activity, Target, Save, Loader2, CheckCircle2, Edit3
} from "lucide-react";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];

const HEALTH_GOAL_CHIPS = [
  "Lose weight", "Build muscle", "Improve sleep", "Reduce stress",
  "Better nutrition", "Increase energy", "Manage chronic condition", "Quit smoking",
];

function InfoCard({ title, icon: Icon, children }) {
  return (
    <div className="profile-card">
      <div className="profile-card-header">
        <Icon className="w-5 h-5 text-indigo-400" />
        <h3 className="profile-card-title">{title}</h3>
      </div>
      <div className="profile-card-body">{children}</div>
    </div>
  );
}

function Field({ label, id, children }) {
  return (
    <div className="profile-field">
      <label className="profile-label" htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

export default function Profile({ token }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({});
  const [selectedGoalChips, setSelectedGoalChips] = useState([]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await getProfile(token);
        setProfile(data);
        setForm({
          full_name: data.full_name || "",
          date_of_birth: data.date_of_birth || "",
          gender: data.gender || "",
          blood_type: data.blood_type || "",
          height_cm: data.height_cm !== null ? String(data.height_cm) : "",
          weight_kg: data.weight_kg !== null ? String(data.weight_kg) : "",
          allergies: data.allergies || "",
          medical_conditions: data.medical_conditions || "",
          health_goals: data.health_goals || "",
        });
        // Pre-select chips that match existing goals
        const existingGoals = (data.health_goals || "").split(",").map(g => g.trim());
        setSelectedGoalChips(HEALTH_GOAL_CHIPS.filter(c => existingGoals.includes(c)));
      } catch (e) {
        setError("Failed to load profile.");
      } finally {
        setLoading(false);
      }
    };
    if (token) fetch();
  }, [token]);

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const toggleGoal = (goal) => {
    setSelectedGoalChips(prev =>
      prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      // Merge chip goals + custom goals text
      const chipGoals = selectedGoalChips;
      const customGoals = form.health_goals
        .split(",")
        .map(g => g.trim())
        .filter(g => g && !HEALTH_GOAL_CHIPS.includes(g));
      const allGoals = [...chipGoals, ...customGoals].join(", ");

      const updated = await updateProfile(token, {
        full_name: form.full_name || null,
        date_of_birth: form.date_of_birth || null,
        gender: form.gender || null,
        blood_type: form.blood_type || null,
        height_cm: form.height_cm ? parseFloat(form.height_cm) : null,
        weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : null,
        allergies: form.allergies || null,
        medical_conditions: form.medical_conditions || null,
        health_goals: allGoals || null,
      });
      setProfile(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      setError(e?.response?.data?.detail || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const bmi =
    form.height_cm && form.weight_kg
      ? (parseFloat(form.weight_kg) / ((parseFloat(form.height_cm) / 100) ** 2)).toFixed(1)
      : null;

  const getBmiCategory = (bmi) => {
    if (!bmi) return null;
    const b = parseFloat(bmi);
    if (b < 18.5) return { label: "Underweight", color: "#38bdf8" };
    if (b < 25)   return { label: "Normal",      color: "#4ade80" };
    if (b < 30)   return { label: "Overweight",  color: "#fb923c" };
    return               { label: "Obese",        color: "#f87171" };
  };
  const bmiInfo = getBmiCategory(bmi);

  if (loading) {
    return (
      <div className="profile-loading">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
        <span>Loading your profile...</span>
      </div>
    );
  }

  return (
    <div className="profile-page">
      {/* Page Header */}
      <div className="profile-page-header">
        <div className="profile-avatar">
          {form.full_name ? form.full_name[0].toUpperCase() : <User className="w-7 h-7" />}
        </div>
        <div>
          <h1 className="profile-page-title">
            {form.full_name || "Your Profile"}
          </h1>
          <p className="profile-page-sub">
            {profile?.is_profile_complete
              ? "Your health profile is complete ✓"
              : "⚠️ Complete your profile so the AI can personalize its responses"}
          </p>
        </div>
        <div style={{ flex: 1 }} />
        <button
          id="profile-save"
          className="profile-save-btn"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
          ) : saved ? (
            <><CheckCircle2 className="w-4 h-4" /> Saved!</>
          ) : (
            <><Save className="w-4 h-4" /> Save Changes</>
          )}
        </button>
      </div>

      {error && <div className="profile-error">{error}</div>}

      <div className="profile-grid">
        {/* Personal Info */}
        <InfoCard title="Personal Information" icon={User}>
          <Field label="Full Name" id="profile-full-name">
            <input
              id="profile-full-name"
              className="profile-input"
              value={form.full_name}
              onChange={e => set("full_name", e.target.value)}
              placeholder="Your full name"
            />
          </Field>
          <Field label="Date of Birth" id="profile-dob">
            <input
              id="profile-dob"
              type="date"
              className="profile-input"
              value={form.date_of_birth}
              onChange={e => set("date_of_birth", e.target.value)}
            />
          </Field>
          <Field label="Gender" id="profile-gender">
            <div className="profile-pill-group">
              {["Male", "Female", "Other", "Prefer not to say"].map(g => (
                <button
                  key={g}
                  type="button"
                  id={`profile-gender-${g.toLowerCase().replace(/\s+/g, "-")}`}
                  className={`profile-pill ${form.gender === g ? "selected" : ""}`}
                  onClick={() => set("gender", g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </Field>
        </InfoCard>

        {/* Body & Measurements */}
        <InfoCard title="Body & Measurements" icon={Activity}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <Field label="Height (cm)" id="profile-height">
              <input
                id="profile-height"
                type="number"
                className="profile-input"
                value={form.height_cm}
                onChange={e => set("height_cm", e.target.value)}
                placeholder="e.g. 170"
                min="50" max="250"
              />
            </Field>
            <Field label="Weight (kg)" id="profile-weight">
              <input
                id="profile-weight"
                type="number"
                className="profile-input"
                value={form.weight_kg}
                onChange={e => set("weight_kg", e.target.value)}
                placeholder="e.g. 65"
                min="10" max="400"
              />
            </Field>
          </div>
          {bmi && (
            <div className="profile-bmi-row">
              <span className="profile-bmi-label">BMI</span>
              <span className="profile-bmi-val" style={{ color: bmiInfo?.color }}>{bmi}</span>
              {bmiInfo && (
                <span className="profile-bmi-category" style={{ color: bmiInfo.color }}>
                  {bmiInfo.label}
                </span>
              )}
            </div>
          )}
          <Field label="Blood Type" id="profile-blood-type">
            <div className="profile-pill-group">
              {BLOOD_TYPES.map(bt => (
                <button
                  key={bt}
                  type="button"
                  id={`profile-blood-${bt.replace("+","pos").replace("-","neg")}`}
                  className={`profile-pill blood ${form.blood_type === bt ? "selected-blood" : ""}`}
                  onClick={() => set("blood_type", bt)}
                >
                  {bt}
                </button>
              ))}
            </div>
          </Field>
        </InfoCard>

        {/* Medical Background */}
        <InfoCard title="Medical Background" icon={Heart}>
          <Field label="Known Allergies" id="profile-allergies">
            <input
              id="profile-allergies"
              className="profile-input"
              value={form.allergies}
              onChange={e => set("allergies", e.target.value)}
              placeholder="e.g. Penicillin, Peanuts"
            />
          </Field>
          <Field label="Chronic / Pre-existing Conditions" id="profile-conditions">
            <input
              id="profile-conditions"
              className="profile-input"
              value={form.medical_conditions}
              onChange={e => set("medical_conditions", e.target.value)}
              placeholder="e.g. Hypertension, Type 2 Diabetes"
            />
          </Field>
        </InfoCard>

        {/* Health Goals */}
        <InfoCard title="Health Goals" icon={Target}>
          <p className="profile-hint">Quick select:</p>
          <div className="profile-chips">
            {HEALTH_GOAL_CHIPS.map(goal => (
              <button
                key={goal}
                type="button"
                id={`profile-goal-chip-${goal.toLowerCase().replace(/\s+/g,"-")}`}
                className={`profile-chip ${selectedGoalChips.includes(goal) ? "selected" : ""}`}
                onClick={() => toggleGoal(goal)}
              >
                {goal}
              </button>
            ))}
          </div>
          <Field label="Other goals" id="profile-goals-custom">
            <input
              id="profile-goals-custom"
              className="profile-input"
              value={form.health_goals
                .split(",")
                .map(g => g.trim())
                .filter(g => g && !HEALTH_GOAL_CHIPS.includes(g))
                .join(", ")}
              onChange={e => set("health_goals", e.target.value)}
              placeholder="Anything else you're working towards..."
            />
          </Field>
        </InfoCard>
      </div>

      <style>{`
        .profile-page {
          padding: 2rem;
          width: 100%;
        }
        .profile-loading {
          display: flex; align-items: center; justify-content: center;
          gap: 1rem; height: 60vh; color: #64748b; font-size: 1rem;
        }
        .profile-page-header {
          display: flex;
          align-items: center;
          gap: 1.25rem;
          margin-bottom: 2rem;
          flex-wrap: wrap;
        }
        .profile-avatar {
          width: 60px; height: 60px;
          border-radius: 50%;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          display: flex; align-items: center; justify-content: center;
          color: white; font-size: 1.5rem; font-weight: 700;
          flex-shrink: 0;
          box-shadow: 0 4px 15px rgba(99,102,241,0.35);
        }
        .profile-page-title {
          font-size: 1.4rem; font-weight: 700; color: #1e293b; margin: 0 0 0.2rem;
        }
        .profile-page-sub {
          font-size: 0.85rem; color: #64748b; margin: 0;
        }
        .profile-save-btn {
          display: flex; align-items: center; gap: 0.5rem;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: white; border: none; border-radius: 0.75rem;
          padding: 0.65rem 1.4rem; font-size: 0.9rem; font-weight: 600;
          cursor: pointer; transition: all 0.2s;
          box-shadow: 0 4px 12px rgba(99,102,241,0.3);
        }
        .profile-save-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(99,102,241,0.4);
        }
        .profile-save-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .profile-error {
          background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3);
          border-radius: 0.75rem; padding: 0.75rem 1rem;
          color: #f87171; font-size: 0.88rem; margin-bottom: 1.5rem;
        }
        .profile-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
        }
        @media (max-width: 768px) { .profile-grid { grid-template-columns: 1fr; } }
        .profile-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 1rem;
          padding: 1.5rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }
        .profile-card-header {
          display: flex; align-items: center; gap: 0.6rem;
          margin-bottom: 1.25rem;
          padding-bottom: 0.75rem;
          border-bottom: 1px solid #f1f5f9;
        }
        .profile-card-title {
          font-size: 0.95rem; font-weight: 600; color: #334155; margin: 0;
        }
        .profile-card-body { display: flex; flex-direction: column; gap: 1rem; }
        .profile-field { display: flex; flex-direction: column; gap: 0.4rem; }
        .profile-label {
          font-size: 0.78rem; font-weight: 600; color: #64748b;
          text-transform: uppercase; letter-spacing: 0.05em;
        }
        .profile-input {
          background: #f8fafc; border: 1.5px solid #e2e8f0;
          border-radius: 0.625rem; color: #1e293b;
          padding: 0.65rem 0.9rem; font-size: 0.9rem;
          outline: none; transition: border-color 0.2s, box-shadow 0.2s;
          width: 100%; box-sizing: border-box;
        }
        .profile-input:focus {
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99,102,241,0.12);
        }
        .profile-hint { font-size: 0.8rem; color: #94a3b8; margin: 0 0 0.5rem; }

        /* Pills */
        .profile-pill-group { display: flex; flex-wrap: wrap; gap: 0.4rem; }
        .profile-pill {
          padding: 0.35rem 0.8rem;
          border-radius: 2rem;
          background: #f1f5f9; border: 1.5px solid #e2e8f0;
          color: #64748b; font-size: 0.82rem;
          cursor: pointer; transition: all 0.2s;
        }
        .profile-pill:hover { border-color: #6366f1; color: #6366f1; }
        .profile-pill.selected {
          background: rgba(99,102,241,0.1);
          border-color: #6366f1; color: #6366f1; font-weight: 600;
        }
        .profile-pill.blood:hover { border-color: #f43f5e; color: #f43f5e; }
        .profile-pill.selected-blood {
          background: rgba(244,63,94,0.1);
          border-color: #f43f5e; color: #f43f5e; font-weight: 600;
        }

        /* BMI */
        .profile-bmi-row {
          display: flex; align-items: center; gap: 0.75rem;
          background: #f8fafc; border: 1px solid #e2e8f0;
          border-radius: 0.625rem; padding: 0.6rem 1rem;
        }
        .profile-bmi-label { font-size: 0.8rem; color: #94a3b8; }
        .profile-bmi-val { font-size: 1.3rem; font-weight: 700; }
        .profile-bmi-category { font-size: 0.82rem; font-weight: 600; }

        /* Chips */
        .profile-chips { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.75rem; }
        .profile-chip {
          padding: 0.4rem 0.9rem;
          border-radius: 2rem;
          background: #f1f5f9; border: 1.5px solid #e2e8f0;
          color: #64748b; font-size: 0.82rem;
          cursor: pointer; transition: all 0.2s;
        }
        .profile-chip:hover { border-color: #8b5cf6; color: #7c3aed; }
        .profile-chip.selected {
          background: rgba(139,92,246,0.1);
          border-color: #8b5cf6; color: #7c3aed; font-weight: 600;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin { animation: spin 1s linear infinite; }
      `}</style>
    </div>
  );
}
