// src/pages/ProfileSetup.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { updateProfile } from "../api/profile";
import {
  User, Calendar, Heart, Ruler, Scale, AlertCircle,
  Activity, Target, ChevronRight, ChevronLeft, CheckCircle2, Loader2
} from "lucide-react";

const HEALTH_GOAL_CHIPS = [
  "Lose weight", "Build muscle", "Improve sleep", "Reduce stress",
  "Better nutrition", "Increase energy", "Manage chronic condition", "Quit smoking",
];

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];

const STEPS = [
  { label: "Personal Info", icon: User },
  { label: "Body & Health", icon: Activity },
  { label: "Your Goals",    icon: Target },
];

export default function ProfileSetup({ token }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    date_of_birth: "",
    gender: "",
    blood_type: "",
    height_cm: "",
    weight_kg: "",
    allergies: "",
    medical_conditions: "",
    health_goals: "",
  });

  const [selectedGoals, setSelectedGoals] = useState([]);

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const toggleGoal = (goal) => {
    setSelectedGoals(prev =>
      prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal]
    );
  };

  const canProceed = () => {
    if (step === 0) return form.full_name.trim() && form.date_of_birth && form.gender;
    if (step === 1) return true; // body info is optional
    return true;
  };

  const handleFinish = async () => {
    setSaving(true);
    setError("");
    try {
      const goals = [
        ...selectedGoals,
        ...(form.health_goals.trim() ? [form.health_goals.trim()] : []),
      ].join(", ");

      await updateProfile(token, {
        full_name: form.full_name || null,
        date_of_birth: form.date_of_birth || null,
        gender: form.gender || null,
        blood_type: form.blood_type || null,
        height_cm: form.height_cm ? parseFloat(form.height_cm) : null,
        weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : null,
        allergies: form.allergies || null,
        medical_conditions: form.medical_conditions || null,
        health_goals: goals || null,
      });
      navigate("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-setup-bg">
      {/* Floating blobs for a premium feel */}
      <div className="setup-blob setup-blob-1" />
      <div className="setup-blob setup-blob-2" />

      <div className="setup-card">
        {/* Header */}
        <div className="setup-header">
          <div className="setup-logo">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <h1 className="setup-title">Set Up Your Health Profile</h1>
          <p className="setup-subtitle">
            Help your AI assistant understand you better for personalized insights
          </p>
        </div>

        {/* Progress Steps */}
        <div className="setup-steps">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isCompleted = i < step;
            const isActive = i === step;
            return (
              <div key={i} className="setup-step-item">
                <div className={`setup-step-circle ${isCompleted ? "completed" : isActive ? "active" : "inactive"}`}>
                  {isCompleted ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                </div>
                <span className={`setup-step-label ${isActive ? "active" : ""}`}>{s.label}</span>
                {i < STEPS.length - 1 && (
                  <div className={`setup-step-line ${i < step ? "completed" : ""}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="setup-progress-track">
          <div
            className="setup-progress-fill"
            style={{ width: `${((step) / (STEPS.length - 1)) * 100}%` }}
          />
        </div>

        {/* Step Content */}
        <div className="setup-body">
          {/* Step 0 — Personal Info */}
          {step === 0 && (
            <div className="setup-fields">
              <h2 className="setup-step-title">Tell us about yourself</h2>
              <p className="setup-step-desc">This helps the AI address you directly and calculate health metrics.</p>

              <div className="setup-field">
                <label className="setup-label">
                  <User className="w-4 h-4" /> Full Name <span className="required">*</span>
                </label>
                <input
                  id="setup-full-name"
                  className="setup-input"
                  placeholder="e.g. Sarah Johnson"
                  value={form.full_name}
                  onChange={e => set("full_name", e.target.value)}
                />
              </div>

              <div className="setup-row">
                <div className="setup-field">
                  <label className="setup-label">
                    <Calendar className="w-4 h-4" /> Date of Birth <span className="required">*</span>
                  </label>
                  <input
                    id="setup-dob"
                    type="date"
                    className="setup-input"
                    value={form.date_of_birth}
                    onChange={e => set("date_of_birth", e.target.value)}
                  />
                </div>

                <div className="setup-field">
                  <label className="setup-label">Gender <span className="required">*</span></label>
                  <div className="setup-gender-group">
                    {["Male", "Female", "Other", "Prefer not to say"].map(g => (
                      <button
                        key={g}
                        type="button"
                        id={`setup-gender-${g.toLowerCase().replace(/\s+/g, "-")}`}
                        className={`setup-gender-btn ${form.gender === g ? "selected" : ""}`}
                        onClick={() => set("gender", g)}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 1 — Body & Health */}
          {step === 1 && (
            <div className="setup-fields">
              <h2 className="setup-step-title">Body & health background</h2>
              <p className="setup-step-desc">All fields are optional but help the AI give more accurate advice.</p>

              <div className="setup-row">
                <div className="setup-field">
                  <label className="setup-label">
                    <Ruler className="w-4 h-4" /> Height (cm)
                  </label>
                  <input
                    id="setup-height"
                    type="number"
                    className="setup-input"
                    placeholder="e.g. 170"
                    min="50" max="250"
                    value={form.height_cm}
                    onChange={e => set("height_cm", e.target.value)}
                  />
                </div>

                <div className="setup-field">
                  <label className="setup-label">
                    <Scale className="w-4 h-4" /> Weight (kg)
                  </label>
                  <input
                    id="setup-weight"
                    type="number"
                    className="setup-input"
                    placeholder="e.g. 65"
                    min="10" max="400"
                    value={form.weight_kg}
                    onChange={e => set("weight_kg", e.target.value)}
                  />
                </div>
              </div>

              {/* BMI Preview */}
              {form.height_cm && form.weight_kg && (
                <div className="setup-bmi-card">
                  <span className="setup-bmi-label">Your BMI</span>
                  <span className="setup-bmi-value">
                    {(parseFloat(form.weight_kg) / ((parseFloat(form.height_cm) / 100) ** 2)).toFixed(1)}
                  </span>
                </div>
              )}

              <div className="setup-field">
                <label className="setup-label">Blood Type</label>
                <div className="setup-blood-group">
                  {BLOOD_TYPES.map(bt => (
                    <button
                      key={bt}
                      type="button"
                      id={`setup-blood-${bt.replace("+", "pos").replace("-", "neg")}`}
                      className={`setup-blood-btn ${form.blood_type === bt ? "selected" : ""}`}
                      onClick={() => set("blood_type", bt)}
                    >
                      {bt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setup-field">
                <label className="setup-label">
                  <AlertCircle className="w-4 h-4" /> Known Allergies
                </label>
                <input
                  id="setup-allergies"
                  className="setup-input"
                  placeholder="e.g. Penicillin, Peanuts, Shellfish"
                  value={form.allergies}
                  onChange={e => set("allergies", e.target.value)}
                />
              </div>

              <div className="setup-field">
                <label className="setup-label">
                  <Heart className="w-4 h-4" /> Chronic Conditions / Pre-existing Conditions
                </label>
                <input
                  id="setup-conditions"
                  className="setup-input"
                  placeholder="e.g. Hypertension, Type 2 Diabetes, Asthma"
                  value={form.medical_conditions}
                  onChange={e => set("medical_conditions", e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Step 2 — Goals */}
          {step === 2 && (
            <div className="setup-fields">
              <h2 className="setup-step-title">What are your health goals?</h2>
              <p className="setup-step-desc">Select all that apply — your AI coach will tailor recommendations around these.</p>

              <div className="setup-chips">
                {HEALTH_GOAL_CHIPS.map(goal => (
                  <button
                    key={goal}
                    type="button"
                    id={`setup-goal-${goal.toLowerCase().replace(/\s+/g, "-")}`}
                    className={`setup-chip ${selectedGoals.includes(goal) ? "selected" : ""}`}
                    onClick={() => toggleGoal(goal)}
                  >
                    {goal}
                  </button>
                ))}
              </div>

              <div className="setup-field" style={{ marginTop: "1rem" }}>
                <label className="setup-label">Anything else? (Optional)</label>
                <input
                  id="setup-goals-custom"
                  className="setup-input"
                  placeholder="Other goals..."
                  value={form.health_goals}
                  onChange={e => set("health_goals", e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* Error */}
        {error && <p className="setup-error">{error}</p>}

        {/* Navigation */}
        <div className="setup-footer">
          {step > 0 && (
            <button
              type="button"
              id="setup-back"
              className="setup-btn-secondary"
              onClick={() => setStep(s => s - 1)}
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          )}

          <div style={{ flex: 1 }} />

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              id="setup-next"
              className="setup-btn-primary"
              disabled={!canProceed()}
              onClick={() => setStep(s => s + 1)}
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              id="setup-finish"
              className="setup-btn-primary"
              disabled={saving}
              onClick={handleFinish}
            >
              {saving ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
              ) : (
                <><CheckCircle2 className="w-4 h-4" /> Complete Setup</>
              )}
            </button>
          )}
        </div>

        {/* Skip link */}
        <div className="setup-skip">
          <button
            type="button"
            id="setup-skip"
            onClick={() => navigate("/dashboard")}
            className="setup-skip-btn"
          >
            Skip for now — I'll complete this later
          </button>
        </div>
      </div>

      <style>{`
        .profile-setup-bg {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
          padding: 2rem 1rem;
          position: relative;
          overflow: hidden;
        }
        .setup-blob {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.08;
          pointer-events: none;
        }
        .setup-blob-1 {
          width: 500px; height: 500px;
          background: radial-gradient(circle, #6366f1, #8b5cf6);
          top: -150px; left: -150px;
        }
        .setup-blob-2 {
          width: 400px; height: 400px;
          background: radial-gradient(circle, #0ea5e9, #06b6d4);
          bottom: -100px; right: -100px;
        }
        .setup-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 1.5rem;
          width: 100%;
          max-width: 680px;
          padding: 2.5rem;
          position: relative;
          z-index: 1;
          box-shadow: 0 20px 40px rgba(0,0,0,0.06);
        }
        .setup-header {
          text-align: center;
          margin-bottom: 2rem;
        }
        .setup-logo {
          width: 52px; height: 52px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border-radius: 1rem;
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 1rem;
          box-shadow: 0 8px 20px rgba(99,102,241,0.3);
        }
        .setup-title {
          font-size: 1.6rem;
          font-weight: 700;
          color: #0f172a;
          margin: 0 0 0.4rem;
        }
        .setup-subtitle {
          color: #475569;
          font-size: 0.9rem;
          margin: 0;
        }

        /* Steps */
        .setup-steps {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0;
          margin-bottom: 0.75rem;
        }
        .setup-step-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .setup-step-circle {
          width: 40px; height: 40px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.3s ease;
          flex-shrink: 0;
        }
        .setup-step-circle.completed {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: white;
        }
        .setup-step-circle.active {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: white;
          box-shadow: 0 0 0 3px rgba(99,102,241,0.2);
        }
        .setup-step-circle.inactive {
          background: #f1f5f9;
          color: #64748b;
          border: 1px solid #e2e8f0;
        }
        .setup-step-label {
          font-size: 0.78rem;
          color: #64748b;
          white-space: nowrap;
        }
        .setup-step-label.active { color: #6366f1; font-weight: 600; }
        .setup-step-line {
          width: 60px; height: 2px;
          background: #e2e8f0;
          margin: 0 0.5rem;
          transition: background 0.3s;
        }
        .setup-step-line.completed { background: linear-gradient(90deg, #6366f1, #8b5cf6); }

        /* Progress */
        .setup-progress-track {
          height: 4px;
          background: #e2e8f0;
          border-radius: 2px;
          margin-bottom: 2rem;
          overflow: hidden;
        }
        .setup-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #6366f1, #8b5cf6);
          border-radius: 2px;
          transition: width 0.4s cubic-bezier(0.4,0,0.2,1);
        }

        /* Body */
        .setup-body { margin-bottom: 1.5rem; }
        .setup-fields { display: flex; flex-direction: column; gap: 1.25rem; }
        .setup-step-title {
          font-size: 1.15rem;
          font-weight: 600;
          color: #1e293b;
          margin: 0 0 0.2rem;
        }
        .setup-step-desc {
          font-size: 0.85rem;
          color: #64748b;
          margin: 0 0 0.25rem;
        }
        .setup-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }
        @media (max-width: 560px) { .setup-row { grid-template-columns: 1fr; } }
        .setup-field { display: flex; flex-direction: column; gap: 0.4rem; }
        .setup-label {
          display: flex; align-items: center; gap: 0.4rem;
          font-size: 0.82rem;
          font-weight: 600;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .required { color: #f87171; }
        .setup-input {
          background: #f8fafc;
          border: 1.5px solid #e2e8f0;
          border-radius: 0.75rem;
          color: #1e293b;
          padding: 0.75rem 1rem;
          font-size: 0.95rem;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
          width: 100%;
          box-sizing: border-box;
        }
        .setup-input::placeholder { color: #94a3b8; }
        .setup-input:focus {
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99,102,241,0.12);
        }
        .setup-input[type="date"]::-webkit-calendar-picker-indicator { filter: none; }

        /* Gender group */
        .setup-gender-group {
          display: flex; flex-wrap: wrap; gap: 0.5rem;
        }
        .setup-gender-btn {
          padding: 0.45rem 0.9rem;
          border-radius: 2rem;
          background: #f1f5f9;
          border: 1.5px solid #e2e8f0;
          color: #475569;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .setup-gender-btn:hover { border-color: #6366f1; color: #6366f1; }
        .setup-gender-btn.selected {
          background: rgba(99,102,241,0.1);
          border-color: #6366f1;
          color: #6366f1;
          font-weight: 600;
        }

        /* Blood type */
        .setup-blood-group { display: flex; flex-wrap: wrap; gap: 0.4rem; }
        .setup-blood-btn {
          padding: 0.4rem 0.75rem;
          border-radius: 0.5rem;
          background: #f1f5f9;
          border: 1.5px solid #e2e8f0;
          color: #475569;
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .setup-blood-btn:hover { border-color: #f43f5e; color: #f43f5e; }
        .setup-blood-btn.selected {
          background: rgba(244,63,94,0.1);
          border-color: #f43f5e;
          color: #f43f5e;
        }

        /* BMI Card */
        .setup-bmi-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: linear-gradient(135deg, rgba(16,185,129,0.05), rgba(6,182,212,0.05));
          border: 1px solid rgba(16,185,129,0.2);
          border-radius: 0.75rem;
          padding: 0.75rem 1.25rem;
        }
        .setup-bmi-label { font-size: 0.85rem; color: #065f46; }
        .setup-bmi-value { font-size: 1.5rem; font-weight: 700; color: #047857; }

        /* Goal chips */
        .setup-chips { display: flex; flex-wrap: wrap; gap: 0.6rem; }
        .setup-chip {
          padding: 0.5rem 1rem;
          border-radius: 2rem;
          background: #f1f5f9;
          border: 1.5px solid #e2e8f0;
          color: #475569;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .setup-chip:hover { border-color: #8b5cf6; color: #7c3aed; }
        .setup-chip.selected {
          background: rgba(139,92,246,0.1);
          border-color: #8b5cf6;
          color: #7c3aed;
          font-weight: 600;
        }

        /* Error */
        .setup-error {
          color: #f87171;
          font-size: 0.85rem;
          text-align: center;
          margin-bottom: 1rem;
        }

        /* Footer */
        .setup-footer {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .setup-btn-primary {
          display: flex; align-items: center; gap: 0.5rem;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: white;
          border: none;
          border-radius: 0.75rem;
          padding: 0.75rem 1.5rem;
          font-size: 0.95rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 15px rgba(99,102,241,0.3);
        }
        .setup-btn-primary:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(99,102,241,0.4);
        }
        .setup-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
        .setup-btn-secondary {
          display: flex; align-items: center; gap: 0.5rem;
          background: #f1f5f9;
          border: 1.5px solid #e2e8f0;
          color: #475569;
          border-radius: 0.75rem;
          padding: 0.75rem 1.25rem;
          font-size: 0.95rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .setup-btn-secondary:hover { background: #e2e8f0; color: #1e293b; }

        /* Skip */
        .setup-skip { text-align: center; margin-top: 1.25rem; }
        .setup-skip-btn {
          background: none; border: none;
          color: #64748b;
          font-size: 0.82rem;
          cursor: pointer;
          transition: color 0.2s;
          text-decoration: underline;
        }
        .setup-skip-btn:hover { color: #1e293b; }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin { animation: spin 1s linear infinite; }
      `}</style>
    </div>
  );
}
