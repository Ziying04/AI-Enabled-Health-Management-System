import { useState } from "react";
import { Upload, Edit2, X, Loader2, TriangleAlert, AlertCircle } from "lucide-react";
import { createRecord, editRecord as editRecordApi } from "../../../api/records";

export default function RecordFormModal({ mode, record, token, recordTypes, onClose, onSaved, toast }) {
  const [form, setForm] = useState({
    title: record?.title || "",
    record_type: record?.record_type || "",
    date: record?.date ? record.date.split("T")[0] : new Date().toISOString().split("T")[0],
    tags: Array.isArray(record?.tags) ? record.tags.join(", ") : (record?.tags || ""),
    description: record?.description || "",
    file: null,
    file_type: null,
  });
  
  const [saving, setSaving] = useState(false);
  // NEW: State to track validation errors
  const [errors, setErrors] = useState({ title: false, record_type: false });

  const set = (k, v) => {
    setForm(p => ({ ...p, [k]: v }));
    // Clear the error for this field as soon as the user starts typing/selecting
    if (errors[k]) {
      setErrors(p => ({ ...p, [k]: false }));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      const allowed = ["application/pdf", "image/jpeg", "image/png"];
      if (!allowed.includes(file.type)) {
        toast({ title: "Invalid file", description: "Only PDF, JPG, PNG allowed.", variant: "destructive" });
        e.target.value = "";
        return;
      }
    }
    set("file", file);
    set("file_type", file?.type || null);
  };

  const handleSave = async () => {
    // 1. Check for errors
    const newErrors = {
      title: !form.title.trim(),
      record_type: !form.record_type,
    };

    // 2. If there are errors, update state and stop submission
    if (newErrors.title || newErrors.record_type) {
      setErrors(newErrors);
      toast({ title: "Missing info", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      let saved;
      if (mode === "edit" && record) {
        saved = await editRecordApi(token, record.id, form);
      } else {
        saved = await createRecord(token, form);
      }
      saved.tags = saved.tags ? saved.tags.split(",").map(t => t.trim()) : [];
      onSaved(saved, mode);
      onClose();
    } catch {
      toast({ title: "Save failed", description: "Could not save record.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rec-modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="rec-modal">
        <div className="rec-modal-header">
          <h2 className="rec-modal-title">
            {mode === "edit"
              ? <><Edit2 className="w-5 h-5" /> Edit Record</>
              : <><Upload className="w-5 h-5" /> Add Health Record</>}
          </h2>
          <button className="rec-modal-close" onClick={onClose} id="rec-modal-close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rec-modal-body">
          <div className="rec-file-zone">
            <p className="rec-file-hint">
              <TriangleAlert className="w-4 h-4 inline mb-0.5 mr-1" />
              PDF, JPG, PNG only
            </p>
            <label className="rec-file-label" htmlFor="rec-file-input">
              <Upload className="w-5 h-5 text-indigo-400" />
              <span>
                {form.file
                  ? form.file.name
                  : record?.file_path
                  ? record.file_path.split("/").pop()
                  : "Click to upload"}
              </span>
              <input id="rec-file-input" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div className="rec-fields">
              <div className="rec-field-row">
                <div className="rec-field">
                  <label className={`rec-field-label ${errors.title ? "text-red-500" : ""}`} htmlFor="rec-title">
                    Title *
                  </label>
                  <input 
                    id="rec-title" 
                    // Add red border dynamically if there is an error
                    className={`rec-input ${errors.title ? "!border-red-500 !bg-red-50/50" : ""}`} 
                    style={errors.title ? { borderColor: '#ef4444' } : {}}
                    value={form.title} 
                    onChange={e => set("title", e.target.value)} 
                    placeholder="e.g. Blood Test Results" 
                  />
                  {/* Error Message */}
                  {errors.title && (
                    <div className="flex items-center gap-1 text-red-500 text-xs mt-1 font-medium">
                      <AlertCircle className="w-3 h-3" /> Title is required
                    </div>
                  )}
                </div>

                <div className="rec-field">
                  <label className={`rec-field-label ${errors.record_type ? "text-red-500" : ""}`} htmlFor="rec-type">
                    Type *
                  </label>
                  <select 
                    id="rec-type" 
                    className={`rec-input ${errors.record_type ? "!border-red-500 !bg-red-50/50" : ""}`} 
                    style={errors.record_type ? { borderColor: '#ef4444' } : {}}
                    value={form.record_type} 
                    onChange={e => set("record_type", e.target.value)}
                  >
                    <option value="">Select type…</option>
                    {recordTypes.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  {/* Error Message */}
                  {errors.record_type && (
                    <div className="flex items-center gap-1 text-red-500 text-xs mt-1 font-medium">
                      <AlertCircle className="w-3 h-3" /> Record type is required
                    </div>
                  )}
                </div>
              </div>
              
              <div className="rec-field-row">
                <div className="rec-field">
                  <label className="rec-field-label" htmlFor="rec-date">Date</label>
                  <input id="rec-date" type="date" className="rec-input" value={form.date} onChange={e => set("date", e.target.value)} />
                </div>
                <div className="rec-field">
                  <label className="rec-field-label" htmlFor="rec-tags">Tags</label>
                  <input id="rec-tags" className="rec-input" value={form.tags} onChange={e => set("tags", e.target.value)} placeholder="blood test, annual, cholesterol" />
                </div>
              </div>
              <div className="rec-field">
                <label className="rec-field-label" htmlFor="rec-desc">Description</label>
                <textarea id="rec-desc" className="rec-input" rows={3} value={form.description} onChange={e => set("description", e.target.value)} placeholder="Additional notes…" />
              </div>
          </div>
        </div>

        <div className="rec-modal-footer">
            <button id="rec-form-cancel" className="rec-btn-secondary" onClick={onClose}>Cancel</button>
            <button id="rec-form-save" className="rec-btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : "Save Record"}
            </button>
        </div>
      </div>
    </div>
  );
}