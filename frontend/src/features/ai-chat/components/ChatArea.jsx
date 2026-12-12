// features/ai-chat/components/ChatArea.jsx
import { useRef, useEffect, useState } from "react";
import { Button } from "../../../components/ui/button";
import { Textarea } from "../../../components/ui/textarea";
import { Avatar, AvatarFallback } from "../../../components/ui/avatar";
import { Badge } from "../../../components/ui/badge";
import { Checkbox } from "../../../components/ui/checkbox";
import { ScrollArea } from "../../../components/ui/scroll-area";
import { MessageSquare, Send, Bookmark, Copy, Bot, User, Loader2, Sparkles, Check, Paperclip, FileText, X } from "lucide-react";
import TypewriterMarkdown from "./TypewriterText";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import SuggestionDetailDialog from "../../habit-tracker/components/dialogs/SuggestionDetailDialog";

export default function ChatArea({ chat }) {
  const {
    messages, currentMessage, setCurrentMessage, isLoading, loadingText,
    copiedId, isSyncing, isLocked, handleSendMessage, bookmarkMessage, copyMessage,
    availableRecords, isFetchingRecords, selectedRecordIds, selectedRecords, toggleRecord, removeRecord,
    isRecommendationMode, setIsRecommendationMode, saveRecommendation
  } = chat;

  const messagesEndRef = useRef(null);
  const [showRecordPicker, setShowRecordPicker] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
      setShowRecordPicker(false);
    }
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
    <>
    {isRecommendationMode && (
      <style>{`
        @keyframes amber-border-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(251,191,36,0), 0 0 20px rgba(251,191,36,0.15); }
          50% { box-shadow: 0 0 0 3px rgba(251,191,36,0.25), 0 0 35px rgba(251,191,36,0.3); }
        }
        @keyframes sparkle-rotate {
          0% { transform: rotate(0deg) scale(1); }
          50% { transform: rotate(180deg) scale(1.15); }
          100% { transform: rotate(360deg) scale(1); }
        }
        @keyframes input-glow-pulse {
          0%, 100% { box-shadow: 0 0 0 1px rgba(251,191,36,0.4), 0 0 12px rgba(251,191,36,0.1); }
          50% { box-shadow: 0 0 0 2px rgba(251,191,36,0.6), 0 0 24px rgba(251,191,36,0.25); }
        }
        .rec-mode-card { animation: amber-border-pulse 3s ease-in-out infinite; }
        .rec-mode-textarea { animation: input-glow-pulse 2.5s ease-in-out infinite; }
        .rec-mode-sparkle { animation: sparkle-rotate 4s linear infinite; }
      `}</style>
    )}
    <div className={`dash-card flex flex-col h-[calc(100vh-140px)] relative transition-all duration-500 ${isRecommendationMode ? 'ring-2 ring-amber-300 rec-mode-card' : ''}`}>
      {/* Header */}
      <div className={`px-6 py-4 border-b shrink-0 z-10 flex items-center gap-3 backdrop-blur-md transition-all duration-500 ${isRecommendationMode ? 'border-amber-200 bg-gradient-to-r from-amber-50/90 to-orange-50/80' : 'border-slate-100 bg-white/80'}`}>
        <div className={`p-2 rounded-xl transition-all duration-500 ${isRecommendationMode ? 'bg-amber-100/70 text-amber-600' : 'bg-blue-100/50 text-blue-600'}`}>
          {isRecommendationMode ? <Sparkles className="w-5 h-5 rec-mode-sparkle" /> : <MessageSquare className="w-5 h-5" />}
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900">{isRecommendationMode ? 'Recommendation Mode' : 'Conversation'}</h2>
          <p className={`text-xs transition-colors duration-500 ${isRecommendationMode ? 'text-amber-600 font-medium' : 'text-slate-500'}`}>
            {isRecommendationMode ? '✨ In this mode, the AI listens to your specific requests and converts its advice directly into actionable habit templates. ' : ''}
          </p>
        </div>
        {isRecommendationMode && (
          <span className="ml-auto text-[10px] font-bold uppercase tracking-widest text-amber-600 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200 animate-pulse">
            Active
          </span>
        )}
      </div>

      {/* Status banners — pinned below header, never scroll away */}
      {isLocked && (
        <div className="flex items-center gap-3 bg-yellow-50/95 border-b border-yellow-200 text-yellow-800 px-6 py-3 shrink-0">
          <div className="bg-yellow-200/50 p-1.5 rounded-full shrink-0">
            <Loader2 className="w-4 h-4 text-yellow-600 animate-spin" />
          </div>
          <p className="text-sm font-medium leading-relaxed">
            We are currently processing your newly uploaded health records. The Chatbot will be available in a few moments to ensure maximum accuracy.
          </p>
        </div>
      )}
      {isSyncing && (
        <div className="flex items-center gap-3 bg-blue-50/95 border-b border-blue-100 text-blue-700 px-6 py-3 shrink-0 animate-pulse">
          <div className="bg-blue-200/50 p-1.5 rounded-full shrink-0">
            <Sparkles className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-sm font-medium">
            Updating context: AI is reading your newest health data...
          </p>
        </div>
      )}

      <div className={`flex-1 overflow-y-auto flex flex-col space-y-6 p-6 custom-scrollbar pb-24 transition-all duration-500 ${isRecommendationMode ? 'bg-gradient-to-b from-amber-50/40 via-orange-50/20 to-amber-50/30' : 'bg-slate-50/30'}`}>

        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-start gap-3 ${msg.type === "user" ? "flex-row-reverse" : "flex-row"}`}>
            <Avatar className={`w-8 h-8 shrink-0 mt-1 shadow-sm ${msg.type === "assistant" ? "bg-white border border-blue-100" : "bg-slate-200"}`}>
              <AvatarFallback className={msg.type === "assistant" ? "text-blue-600" : "text-slate-600"}>
                {msg.type === "assistant" ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </AvatarFallback>
            </Avatar>

            <div className={`flex flex-col max-w-[85%] ${msg.type === "user" ? "items-end" : "items-start"}`}>
              <div 
                className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                  msg.type === "user" 
                    ? isRecommendationMode
                      ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white rounded-tr-sm"
                      : "bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-tr-sm"
                    : "bg-white border border-slate-200 text-slate-800 rounded-tl-sm"
                }`}
              >
                
                {/* Attached records inside User Message Bubble */}
                {msg.type === 'user' && msg.attachedRecords && msg.attachedRecords.length > 0 && (
                  <div className="flex overflow-x-auto custom-scrollbar gap-2 mb-3 pb-2 border-b border-blue-400/50 max-w-full">
                    {msg.attachedRecords.map(record => (
                      <div key={record.id} className="flex items-center shrink-0 text-xs bg-white/20 backdrop-blur-sm text-white px-2 py-1 rounded-md">
                        <FileText className="w-3 h-3 mr-1" />
                        <span className="truncate max-w-[200px]">{record.title}</span>
                      </div>
                    ))}
                  </div>
                )}

                {msg.type === "assistant" ? (
                  <div className="prose prose-sm max-w-none prose-p:text-slate-800 prose-headings:text-slate-900 prose-strong:text-slate-900 prose-li:text-slate-800 prose-p:leading-relaxed prose-pre:p-0">
                    {msg.status === "pending" ? (
                      <div className="flex items-center gap-3">
                        <div className="flex gap-1">
                          <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                        <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">{loadingText || "AI is thinking..."}</span>
                      </div>
                    ) : msg.status === "error" ? (
                      <span className="text-red-500">{msg.content}</span>
                    ) : msg.isTyping ? (
                      <TypewriterMarkdown content={msg.content} speed={15} />
                    ) : (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {msg.content}
                      </ReactMarkdown>
                    )}
                  </div>
                ) : (
                  msg.content // User messages stay as plain text
                )}

                {/* Recommendation Cards */}
                {msg.recommendations && msg.recommendations.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {msg.recommendations.map((rec, i) => (
                      <RecommendationCard key={i} recommendation={rec} onSave={saveRecommendation} />
                    ))}
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-3 mt-1.5 px-1">
                <span className="text-[10px] font-medium text-slate-400">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                
                {msg.type === "assistant" && (
                  <div className="flex gap-1.5">
                    <button onClick={() => copyMessage(msg.id, msg.content)} className="p-1 hover:bg-slate-100 rounded transition-colors">
                      {copiedId === msg.id ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3 text-slate-400 hover:text-slate-600" />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-start gap-3">
            <Avatar className="w-8 h-8 bg-white border border-blue-100 shrink-0 mt-1 shadow-sm">
              <AvatarFallback><Bot className="w-4 h-4 text-blue-600"/></AvatarFallback>
            </Avatar>
            <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-sm flex items-center gap-3 shadow-sm">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">{loadingText}</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className={`absolute bottom-0 left-0 right-0 p-4 backdrop-blur-md border-t flex flex-col transition-all duration-500 ${isRecommendationMode ? 'bg-amber-50/90 border-amber-200' : 'bg-white/80 border-slate-100'}`}>
        {/* Selected records pills (above input) */}
        {selectedRecords?.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3 p-2 bg-slate-50/50 border border-slate-200 rounded-xl">
            <Paperclip className="w-3.5 h-3.5 text-slate-400 mt-0.5 ml-1" />
            {selectedRecords.map(record => (
              <Badge key={record.id} variant="secondary" className="text-xs gap-1 pr-1 bg-white border border-slate-200 shadow-sm">
                <FileText className="w-3 h-3 text-blue-500" />
                <span className="max-w-[150px] truncate font-medium text-slate-700">{record.title}</span>
                <Button variant="ghost" size="sm" className="h-4 w-4 p-0 ml-0.5 hover:bg-red-50 hover:text-red-600 rounded-full" onClick={() => removeRecord(record.id)}>
                  <X className="w-3 h-3" />
                </Button>
              </Badge>
            ))}
          </div>
        )}

        {/* Record picker dropdown (Floating above input) */}
        {showRecordPicker && (
          <div className="absolute bottom-full left-4 right-4 mb-2 border border-slate-200 rounded-xl bg-white shadow-[0_8px_30px_rgb(0,0,0,0.12)] z-20 overflow-hidden">
            <div className="p-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Attach Health Records</h4>
                <p className="text-xs text-slate-500">Select up to 2 records for AI context</p>
              </div>
              <Button size="icon" variant="ghost" className="h-7 w-7 rounded-full hover:bg-slate-200" onClick={() => setShowRecordPicker(false)}>
                <X className="w-4 h-4 text-slate-600" />
              </Button>
            </div>
            <div className="max-h-64 overflow-y-auto custom-scrollbar">
              <div className="p-2 space-y-1">
                {isFetchingRecords ? (
                  <div className="flex items-center justify-center p-6 text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    <span className="text-sm">Loading records...</span>
                  </div>
                ) : availableRecords?.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-4">No records found.</p>
                ) : (
                  availableRecords?.map(record => (
                    <label key={record.id} className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors border border-transparent hover:border-slate-100">
                      <Checkbox
                        checked={selectedRecordIds.includes(record.id)}
                        onCheckedChange={() => toggleRecord(record.id)}
                        className="mt-0.5"
                        disabled={selectedRecordIds.length >= 2 && !selectedRecordIds.includes(record.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-800 truncate">{record.title}</span>
                          <Badge className={`${getRecordTypeColor(record.record_type || record.type)} text-[10px] px-1.5 py-0 border-0 shrink-0`}>
                            {record.record_type || record.type}
                          </Badge>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">{new Date(record.date).toLocaleDateString()}</p>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-3 relative items-end">
          <Button
            variant="outline"
            size="icon"
            className={`shrink-0 h-11 w-11 rounded-xl transition-all ${selectedRecords?.length > 0 ? 'border-blue-400 bg-blue-50 text-blue-600 shadow-sm' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}
            onClick={() => setShowRecordPicker(!showRecordPicker)}
            title="Attach health records"
          >
            <Paperclip className="w-5 h-5" />
            {selectedRecords?.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center shadow-sm border border-white">
                {selectedRecords.length}
              </span>
            )}
          </Button>

          <Button
            variant="outline"
            size="icon"
            className={`shrink-0 h-11 w-11 rounded-xl transition-all ${isRecommendationMode ? 'border-amber-400 bg-amber-50 text-amber-600 shadow-sm' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}
            onClick={() => setIsRecommendationMode(!isRecommendationMode)}
            title="Recommendation Mode"
          >
            <Sparkles className="w-5 h-5" />
          </Button>

          <Textarea
            value={currentMessage}
            onChange={(e) => setCurrentMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={isLocked ? "Chat locked while processing records..." : isRecommendationMode ? "✨ Describe the habit you want AI to build for you..." : selectedRecords?.length > 0 ? `Ask about your ${selectedRecords.length} attached record(s)...` : "Ask me anything about your health..."}
            disabled={isLoading || isLocked}
            className={`min-h-[44px] max-h-32 pr-14 py-3 rounded-xl resize-none transition-all disabled:opacity-60 shadow-inner ${
              isRecommendationMode
                ? 'bg-amber-50/80 border-amber-300 focus-visible:ring-amber-400 focus-visible:bg-white rec-mode-textarea'
                : 'bg-slate-50 border-slate-200 focus-visible:ring-blue-500 focus-visible:bg-white'
            }`}
          />
          <Button
            onClick={() => {
              handleSendMessage();
              setShowRecordPicker(false);
            }}
            disabled={isLoading || isLocked || !currentMessage.trim()}
            size="icon"
            className={`absolute right-2 bottom-1.5 h-8 w-8 rounded-lg shadow-sm transition-all disabled:from-slate-300 disabled:to-slate-300 ${
              isRecommendationMode
                ? 'bg-gradient-to-br from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600'
                : 'bg-gradient-to-br from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700'
            }`}
          >
            {isLoading ? <Loader2 className="animate-spin w-4 h-4 text-white" /> : <Send className="w-4 h-4 text-white" />}
          </Button>
        </div>
      </div>
    </div>
    </>
  );
}

function RecommendationCard({ recommendation, onSave }) {
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleSaveClick = async (e) => {
    e.stopPropagation(); // prevent opening the dialog
    if (isSaved || isSaving) return;
    setIsSaving(true);
    const success = await onSave(recommendation);
    if (success) {
      setIsSaved(true);
    }
    setIsSaving(false);
  };

  const handleDialogSave = async (updatedRecommendation) => {
    const success = await onSave(updatedRecommendation);
    if (success) {
      setIsSaved(true);
      setIsDialogOpen(false);
    }
    return success;
  };

  return (
    <>
      <div 
        className={`border rounded-xl p-4 shadow-sm transition-all cursor-pointer ${isSaved ? 'bg-green-50/50 border-green-200' : 'bg-white border-slate-200 hover:border-amber-300 hover:shadow-md'}`}
        onClick={() => !isSaved && setIsDialogOpen(true)}
      >
        <div className="flex justify-between items-start mb-2">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm ${recommendation.color || 'bg-blue-500'}`}>
              {recommendation.icon || '✨'}
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm">{recommendation.name}</h4>
              <div className="flex items-center text-[10px] text-slate-500 font-medium uppercase tracking-wider mt-0.5">
                <span className="bg-slate-100 px-1.5 py-0.5 rounded mr-2">{recommendation.frequency}</span>
                <span>Target: {recommendation.target_value} {recommendation.unit}</span>
              </div>
            </div>
          </div>
          <Button 
            size="sm" 
            variant={isSaved ? "outline" : "default"} 
            className={`h-7 px-3 text-xs rounded-full ${isSaved ? 'text-green-600 border-green-200 bg-green-50 pointer-events-none' : 'bg-slate-900 hover:bg-slate-800'}`}
            onClick={handleSaveClick}
            disabled={isSaved || isSaving}
          >
            {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : isSaved ? <><Check className="w-3 h-3 mr-1" /> Saved</> : 'Save'}
          </Button>
        </div>
        <p className="text-xs text-slate-600 mt-2 mb-1">{recommendation.description}</p>
        <div className="text-[11px] bg-blue-50/50 text-blue-800 p-2 rounded-lg border border-blue-100 italic mt-2">
          <Sparkles className="w-3 h-3 inline mr-1 text-blue-500" /> {recommendation.reason}
        </div>
      </div>

      <SuggestionDetailDialog 
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        suggestion={recommendation}
        onSave={handleDialogSave}
        onDismiss={() => setIsDialogOpen(false)}
      />
    </>
  );
}