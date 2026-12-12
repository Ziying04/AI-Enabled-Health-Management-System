import { useState, useEffect } from "react";
import {
  getRecords, createRecord, deleteRecord,
  getRecordFileUrl, getRecordById, editRecord as editRecordApi, uploadFile,
} from "../../../api/records";

export function useRecords(token, toast) {
  const [records, setRecords] = useState([]);

  // Initial fetch
  useEffect(() => {
    const load = async () => {
      try {
        const data = await getRecords(token);
        setRecords(formatRecords(data));
      } catch {
        toast({ title: "Error", description: "Failed to fetch records.", variant: "destructive" });
      }
    };
    load();
  }, []);

  // Polling for processing records
  useEffect(() => {
    const hasProcessing = records.some(r => r.processing_status === "processing");
    if (!hasProcessing) return;

    const interval = setInterval(async () => {
      try {
        const data = await getRecords(token);
        setRecords(formatRecords(data));
      } catch (err) {
        console.error("Failed to poll records:", err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [records, token]);

  const formatRecords = (data) =>
    data
      .filter(r => r.title)
      .map(r => ({ ...r, tags: r.tags ? r.tags.split(",").map(t => t.trim()) : [] }));

  const handleSaved = (saved, mode) => {
    if (mode === "edit") {
      setRecords(prev => prev.map(r => r.id === saved.id ? saved : r));
      toast({ title: "Updated", description: "Record saved." });
    } else {
      setRecords(prev => [saved, ...prev]);
      toast({ title: "Created", description: "Record added. The AI is now reading it…" });
    }
  };

  const deleteRecordById = async (id, title) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    try {
      await deleteRecord(token, id);
      setRecords(prev => prev.filter(r => r.id !== id));
      toast({ title: "Deleted", description: "Record removed." });
    } catch {
      toast({ title: "Error", description: "Delete failed.", variant: "destructive" });
    }
  };

  const openPreviewTab = async (record) => {
    const newTab = window.open("", "_blank");
    if (newTab) {
      newTab.document.write(loadingTabHTML(record.title));
      newTab.document.close();
    }
    try {
      const res = await getRecordFileUrl(token, record.id);
      const blob = new Blob([res.data], { type: record.file_type || "application/pdf" });
      const blobUrl = URL.createObjectURL(blob);
      if (newTab) newTab.location.href = blobUrl;
      else window.open(blobUrl, "_blank");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch {
      if (newTab) newTab.close();
      toast({ title: "Error", description: "Failed to open preview.", variant: "destructive" });
    }
  };

  const downloadFile = async (record) => {
    try {
      const res = await getRecordFileUrl(token, record.id);
      const blob = new Blob([res.data], { type: record.file_type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = record.title || "file";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast({ title: "Error", description: "Download failed.", variant: "destructive" });
    }
  };

  const loadRecordForEdit = async (record, toast) => {
    try {
      return await getRecordById(token, record.id);
    } catch {
      toast({ title: "Error", description: "Could not load record for editing.", variant: "destructive" });
      return null;
    }
  };

  return {
    records,
    handleSaved,
    deleteRecordById,
    openPreviewTab,
    downloadFile,
    loadRecordForEdit,
  };
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function loadingTabHTML(title) {
  return `<!DOCTYPE html>
<html>
<head>
  <title>Loading ${title}...</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { margin:0; height:100vh; display:flex; align-items:center; justify-content:center; background:#f8fafc; font-family:'Inter',system-ui,sans-serif; }
    .card { text-align:center; background:white; padding:2.5rem; border-radius:1rem; box-shadow:0 10px 15px -3px rgba(0,0,0,.1); border:1px solid #e2e8f0; max-width:350px; width:90%; }
    .spinner { width:40px; height:40px; color:#6366f1; animation:spin 1s linear infinite; margin:0 auto 1.25rem; }
    h2 { font-size:1.125rem; font-weight:700; color:#0f172a; margin:0 0 .5rem; }
    p { font-size:.875rem; color:#64748b; margin:0; line-height:1.5; }
    @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
  </style>
</head>
<body>
  <div class="card">
    <svg class="spinner" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" stroke-opacity=".2"/>
      <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
    </svg>
    <h2>Securely Downloading</h2>
    <p>Retrieving <strong>${title}</strong>. This will just take a moment...</p>
  </div>
</body>
</html>`;
}