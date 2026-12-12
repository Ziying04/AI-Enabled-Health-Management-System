// src/pages/Records.jsx
import { useState } from "react";
import { Plus, Search, FileText } from "lucide-react";
import { useToast } from "../components/use-toast";
import { useRecords } from "../features/records/hooks/useRecords";
import { RECORD_TYPES } from "../features/records/constants/recordTypes";
import RecordCard from "../features/records/components/RecordCard";
import RecordFormModal from "../features/records/components/RecordFormModal";
import AIChatPanel from "../features/records/components/AIChatPanel";
import "../features/records/styles/records.css";
import "../features/records/styles/records-sidebar.css";

export default function Records({ token }) {
  const { toast, Toasts } = useToast();
  const {
    records, handleSaved, deleteRecordById,
    openPreviewTab, downloadFile, loadRecordForEdit,
  } = useRecords(token, toast);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [modalMode, setModalMode] = useState(null); // "create" | "edit" | null
  const [editingRecord, setEditingRecord] = useState(null);
  const [previewingId, setPreviewingId] = useState(null);
  const [activeChatId, setActiveChatId] = useState(null);

  const handlePreview = async (record) => {
    setPreviewingId(record.id);
    await openPreviewTab(record);
    setPreviewingId(null);
  };

  const openEdit = async (record) => {
    const full = await loadRecordForEdit(record, toast);
    if (full) { setEditingRecord(full); setModalMode("edit"); }
  };

  const filtered = records.filter(r => {
    const matchSearch =
      r.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.tags?.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchType = selectedType === "all" || r.record_type === selectedType;
    return matchSearch && matchType;
  })
  .sort((a, b) => new Date(b.date) - new Date(a.date));

  const activeRecord = records.find(r => r.id === activeChatId) || null;

  return (
    <div className="space-y-6 p-6">
      <Toasts />

      {/* Header */}
      <div className="rec-page-header">
        <div>
          <h1 className="rec-page-title">Health Records</h1>
          <p className="rec-page-sub">Upload documents — the AI reads, summarises, and answers your questions about each one.</p>
        </div>
        <button
          id="rec-add-btn"
          className="rec-add-btn"
          onClick={() => { setEditingRecord(null); setModalMode("create"); }}
        >
          <Plus className="w-4 h-4" /> Add Record
        </button>
      </div>

      {/* Search + Filter */}
      <div className="rec-toolbar">
        <div className="rec-search-wrap">
          <Search className="rec-search-icon" />
          <input
            id="rec-search"
            className="rec-search"
            placeholder="Search by title or tag…"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="rec-filter-group">
          {["all", ...RECORD_TYPES].map(t => (
            <button
              key={t}
              id={`rec-filter-${t.toLowerCase().replace(/\s+/g, "-")}`}
              className={`rec-filter-pill ${selectedType === t ? "active" : ""}`}
              onClick={() => setSelectedType(t)}
            >
              {t === "all" ? "All" : t}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="rec-stats">
        <span className="rec-stat">{records.length} total records</span>
        <span className="rec-stat-dot" />
        <span className="rec-stat">{records.filter(r => r.processing_status === "done").length} with AI summaries</span>
        <span className="rec-stat-dot" />
        <span className="rec-stat">{records.filter(r => r.processing_status === "processing").length} processing</span>
      </div>

      {/* Two-column layout: records list + AI chat sidebar */}
      <div className="rec-layout">

        {/* Records list */}
        <div className={`rec-list-col ${activeChatId ? "chat-open" : ""}`}>
          {filtered.length === 0 ? (
            <div className="rec-empty">
              <FileText className="w-12 h-12 text-gray-300 mb-3" />
              <p className="rec-empty-title">No records found</p>
              <p className="rec-empty-sub">
                {searchTerm || selectedType !== "all"
                  ? "Try adjusting your search or filter."
                  : "Upload your first health record to get started."}
              </p>
            </div>
          ) : (
            <div className="rec-list">
              {filtered.map(record => (
                <RecordCard
                  key={record.id}
                  record={record}
                  token={token}
                  activeChatId={activeChatId}
                  setActiveChatId={setActiveChatId}
                  onPreview={handlePreview}
                  onEdit={openEdit}
                  onDelete={deleteRecordById}
                  onDownload={downloadFile}
                  previewing={previewingId === record.id}
                />
              ))}
            </div>
          )}
        </div>

        {/* AI Chat sidebar — slides in when a record is selected */}
        <div className={`rec-chat-sidebar ${activeChatId ? "open" : ""}`}>
          {activeRecord && (
            <AIChatPanel
              record={activeRecord}
              token={token}
              onClose={() => setActiveChatId(null)}
            />
          )}
        </div>

      </div>

      {/* Modal */}
      {modalMode && (
        <RecordFormModal
          mode={modalMode}
          record={editingRecord}
          token={token}
          recordTypes={RECORD_TYPES}
          onClose={() => { setModalMode(null); setEditingRecord(null); }}
          onSaved={handleSaved}
          toast={toast}
        />
      )}

    </div>
  );
}