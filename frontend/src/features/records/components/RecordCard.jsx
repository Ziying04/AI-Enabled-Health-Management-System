import { useState } from "react";
import {
  Calendar, Edit2, Download, Eye, Trash2, Bot, Sparkles,
  ChevronDown, ChevronUp, AlertCircle, Loader2,
} from "lucide-react";
import { getTypeConfig } from "../constants/recordTypes";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function RecordCard({
  record, token,
  activeChatId, setActiveChatId,
  onPreview, onEdit, onDelete, onDownload,
  previewing,
}) {
  const cfg = getTypeConfig(record.record_type);
  const Icon = cfg.icon;
  const isChatOpen = activeChatId === record.id;
  const [summaryExpanded, setSummaryExpanded] = useState(false);

  const statusBadge = () => {
    if (record.processing_status === "processing") {
      return (
        <span className="rec-status-badge processing">
          <Loader2 className="w-3 h-3 animate-spin" /> AI Reading…
        </span>
      );
    }
    if (record.tags?.includes("Pure Image")) {
      return (
        <span className="rec-status-badge pure-image">
          <AlertCircle className="w-3 h-3" /> Pure Image
        </span>
      );
    }
    if (record.processing_status === "done" && record.ai_summary) {
      return (
        <span className="rec-status-badge done">
          <Sparkles className="w-3 h-3" /> AI Summary Ready
        </span>
      );
    }
    if (record.processing_status === "error") {
      return (
        <span className="rec-status-badge error">
          <AlertCircle className="w-3 h-3" /> Summary Failed
        </span>
      );
    }
    return null;
  };

  return (
    <div
      className={`rec-card ${isChatOpen ? "rec-card--active" : ""}`}
      style={{ "--type-color": cfg.color, "--type-bg": cfg.bg, "--type-border": cfg.border }}
    >
      <div className="rec-card-accent" />

      <div className="rec-card-body">
        {/* Left: Icon + Meta */}
        <div className="rec-card-left">
          <div className="rec-type-icon">
            <Icon className="w-6 h-6" style={{ color: cfg.color }} />
          </div>
          <div className="rec-meta">
            <div className="rec-meta-top">
              <h3 className="rec-title">{record.title}</h3>
              <span
                className="rec-type-badge"
                style={{ color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.border}` }}
              >
                {record.record_type}
              </span>
            </div>
            <div className="rec-meta-row">
              <span className="rec-date">
                <Calendar className="w-3.5 h-3.5" />
                {record.date
                  ? new Date(record.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
                  : "—"}
              </span>
              {statusBadge()}
            </div>
            {record.tags?.length > 0 && (
              <div className="rec-tags">
                {record.tags.map(t => <span key={t} className="rec-tag">{t}</span>)}
              </div>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="rec-actions">
          <button
            id={`rec-ask-ai-${record.id}`}
            className={`rec-action-btn ai ${isChatOpen ? "active" : ""}`}
            onClick={() => setActiveChatId(isChatOpen ? null : record.id)}
            title="Ask AI about this record"
          >
            <Bot className="w-4 h-4" />
            <span>Ask AI</span>
          </button>
          {record.file_path && (
            <button
              id={`rec-preview-${record.id}`}
              className="rec-action-btn"
              onClick={() => onPreview(record)}
              title="Preview in new tab"
              disabled={previewing}
            >
              {previewing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
            </button>
          )}
          <button id={`rec-edit-${record.id}`} className="rec-action-btn" onClick={() => onEdit(record)} title="Edit">
            <Edit2 className="w-4 h-4" />
          </button>
          {record.file_path && (
            <button id={`rec-download-${record.id}`} className="rec-action-btn" onClick={() => onDownload(record)} title="Download">
              <Download className="w-4 h-4" />
            </button>
          )}
          <button id={`rec-delete-${record.id}`} className="rec-action-btn danger" onClick={() => onDelete(record.id, record.title)} title="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* AI Summary skeleton while processing */}
      {record.processing_status === "processing" && (
        <div className="rec-summary-skeleton">
          <Sparkles className="w-4 h-4 text-indigo-400 flex-shrink-0" />
          <div className="rec-skeleton-lines">
            <div className="rec-skeleton-line w-full" />
            <div className="rec-skeleton-line w-4/5" />
            <div className="rec-skeleton-line w-3/5" />
          </div>
        </div>
      )}

      {/* AI Summary */}
      {record.ai_summary && record.processing_status === "done" && (
        <div className="rec-summary-block">
          <div className="rec-summary-header">
            <div className="rec-summary-badge">
              <Sparkles className="w-3 h-3" /> AI Summary
            </div>
            <button
              className="rec-summary-toggle"
              onClick={() => setSummaryExpanded(e => !e)}
              id={`rec-summary-toggle-${record.id}`}
            >
              {summaryExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
          
          {/* 2. Wrap the Markdown in a div with Tailwind prose formatting */}
          <div 
            className={`rec-summary-text prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0 prose-strong:text-indigo-900 ${summaryExpanded ? "expanded" : ""}`}
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {record.ai_summary}
            </ReactMarkdown>
          </div>
        </div>
      )}

    </div>
  );
}