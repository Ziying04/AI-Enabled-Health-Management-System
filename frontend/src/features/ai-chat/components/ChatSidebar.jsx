// features/ai-chat/components/ChatSidebar.jsx
import { useState } from "react";
import { Checkbox } from "../../../components/ui/checkbox";
import { Badge } from "../../../components/ui/badge";
import { MessageSquare, Sparkles, Heart, Activity, FileText, Paperclip, ChevronUp, ChevronDown, Loader2, Footprints, Flame, Moon } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function ChatSidebar({ chat, dashboard }) {

  const { availableRecords, isFetchingRecords, selectedRecordIds, selectedRecords, toggleRecord, handleSendMessage } = chat;
  const { profile, wearable, ai } = dashboard || {};
  const [recordSectionOpen, setRecordSectionOpen] = useState(true);

  // Check if we have real dashboard data to show
  const hasClinicalSummary = ai?.clinicalSummary && ai.clinicalSummary.trim().length > 0;
  const hasWearableData = wearable?.isConnected && wearable?.wearableData;
  const hasRealData = hasClinicalSummary || hasWearableData;

  const suggestions = [
    { id: "1", text: "Explain my recent blood test results", category: "medical" },
    { id: "2", text: "Suggest a healthy meal plan for this week", category: "nutrition" },
    { id: "3", text: "What exercises are good for my condition?", category: "exercise" },
    { id: "4", text: "Help me understand my medication schedule", category: "medical" },
    { id: "5", text: "How can I improve my sleep quality?", category: "general" },
    { id: "6", text: "Create a stress management routine", category: "general" }
  ];

  const getCategoryStyle = (category) => {
    const styles = {
      general: { color: "bg-blue-100 text-blue-800 hover:bg-blue-200", icon: <MessageSquare className="w-3 h-3" /> },
      nutrition: { color: "bg-green-100 text-green-800 hover:bg-green-200", icon: <Sparkles className="w-3 h-3" /> },
      exercise: { color: "bg-orange-100 text-orange-800 hover:bg-orange-200", icon: <Activity className="w-3 h-3" /> },
      medical: { color: "bg-purple-100 text-purple-800 hover:bg-purple-200", icon: <Heart className="w-3 h-3" /> }
    };
    return styles[category] || styles.general;
  };

  const getRecordTypeColor = (type) => {
    const colors = {
      "Lab Results": "bg-blue-100 text-blue-800",
      "Imaging": "bg-purple-100 text-purple-800",
      "Consultation": "bg-green-100 text-green-800",
      "Prescription": "bg-orange-100 text-orange-800",
    };
    return colors[type] || "bg-slate-100 text-slate-800";
  };

  return (
    <div className="lg:col-span-1 space-y-5 overflow-y-auto pr-2 pb-20 custom-scrollbar">
      
      {/* AI Health Intelligence Panel */}
      {hasClinicalSummary && (
        <div className="dash-card ai-panel">
          <div className="ai-panel-header">
            <Sparkles size={18} className="ai-sparkle-icon shrink-0" />
            <h3>Master Clinical Summary</h3>
          </div>
          <div className="ai-panel-body max-h-64 overflow-y-auto custom-scrollbar pr-2">
             <div className="prose prose-sm prose-invert max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0 prose-strong:text-indigo-200" style={{ fontSize: '0.82rem', lineHeight: '1.5' }}>
               <ReactMarkdown remarkPlugins={[remarkGfm]}>
                 {ai.clinicalSummary}
               </ReactMarkdown>
             </div>
          </div>
        </div>
      )}


      {/* Health Records Attachment */}
      <div className="dash-card section-card">
        <div 
          className="section-card-header cursor-pointer mb-0" 
          onClick={() => setRecordSectionOpen(!recordSectionOpen)}
        >
          <div className="section-card-title">
            <div className="section-icon records" style={{ width: 28, height: 28 }}>
              <Paperclip size={16} />
            </div>
            <div className="flex flex-col">
              <h3 style={{ fontSize: '0.9rem' }}>Attach Records</h3>
              <p className="text-[10px] text-slate-500 mt-0.5">Select up to 2 context files</p>
            </div>
          </div>
          {recordSectionOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
        
        {recordSectionOpen && (
          <div className="mt-4 space-y-2">
            {/* Show loader if fetching from API */}
            {isFetchingRecords ? (
              <div className="flex items-center justify-center p-4 text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                <span className="text-sm">Loading records...</span>
              </div>
            ) : availableRecords.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-2 bg-slate-50 rounded-lg border border-dashed border-slate-200">No records found.</p>
            ) : (
              availableRecords.map(record => (
                <label
                  key={record.id}
                  className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors border border-slate-100 shadow-sm"
                >
                  <Checkbox
                    checked={selectedRecordIds.includes(record.id)}
                    onCheckedChange={() => toggleRecord(record.id)}
                    className="mt-0.5"
                    disabled={selectedRecordIds.length >= 2 && !selectedRecordIds.includes(record.id)}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-tight text-slate-800 truncate">{record.title}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <Badge className={`${getRecordTypeColor(record.record_type || record.type)} text-[10px] px-1.5 py-0 border-0`}>
                        {record.record_type || record.type}
                      </Badge>
                      <span className="text-[10px] text-slate-400">{new Date(record.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                </label>
              ))
            )}

            {selectedRecords.length > 0 && (
              <p className="text-xs text-blue-600 font-medium pt-2 text-center">
                {selectedRecords.length} record(s) attached
              </p>
            )}
          </div>
        )}
      </div>

      {/* Quick Questions (Hidden if we have real data) */}
      {!hasRealData && (
        <div className="dash-card section-card">
          <div className="section-card-header mb-3">
            <div className="section-card-title">
              <div className="section-icon habits" style={{ width: 28, height: 28 }}>
                <MessageSquare size={16} />
              </div>
              <h3 style={{ fontSize: '0.9rem' }}>Quick Questions</h3>
            </div>
          </div>
          <div className="space-y-2">
            {suggestions.map((suggestion) => {
              const style = getCategoryStyle(suggestion.category);
              return (
                <button
                  key={suggestion.id}
                  onClick={() => handleSendMessage(suggestion.text)}
                  className="w-full text-left p-3 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-100 transition-all group flex items-start gap-3"
                >
                  <Badge variant="secondary" className={`shrink-0 mt-0.5 ${style.color}`}>
                    <span className="mr-1">{style.icon}</span>
                    {suggestion.category}
                  </Badge>
                  <span className="text-xs text-slate-700 group-hover:text-slate-900 font-medium line-clamp-2 leading-relaxed">
                    {suggestion.text}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}