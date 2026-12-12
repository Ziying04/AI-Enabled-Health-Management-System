import { useState, useEffect, useRef } from "react";
import { Bot, X, Send, Sparkles, User } from "lucide-react";
import { askAiQuestion } from "../../../api/aichat";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function AIChatPanel({ record, token, onClose }) {
  const [messages, setMessages] = useState([
    {
      id: "intro",
      role: "assistant",
      text: `I've loaded **${record.title}**. Ask me anything about this record — key findings, what values mean, recommendations, or anything else.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Reset conversation when the selected record changes
  useEffect(() => {
    setMessages([{
      id: "intro",
      role: "assistant",
      text: `I've loaded **${record.title}**. Ask me anything about this record — key findings, what values mean, recommendations, or anything else.`,
    }]);
    setInput("");
  }, [record.id]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMessages(prev => [...prev, { id: Date.now(), role: "user", text }]);
    setLoading(true);
    try {
      const data = await askAiQuestion(text, token, String(record.id));
      setMessages(prev => [...prev, { id: Date.now() + 1, role: "assistant", text: data.answer }]);
    } catch {
      setMessages(prev => [...prev, {
        id: Date.now() + 1, role: "assistant",
        text: "Sorry, I couldn't connect to the AI right now. Please try again.",
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <div className="rec-chat-sidebar-panel">
      {/* Header */}
      <div className="rec-chat-sidebar-header">
        <div className="rec-chat-sidebar-header-left">
          <div className="rec-chat-bot-icon">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="rec-chat-title">AI Assistant</p>
            <p className="rec-chat-sub truncate" title={record.title}>{record.title}</p>
          </div>
        </div>
        <button className="rec-chat-close" onClick={onClose} id="rec-chat-close">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="rec-chat-sidebar-messages">
        {messages.map(msg => (
          <div key={msg.id} className={`rec-chat-sidebar-msg ${msg.role}`}>
            <div className="rec-chat-sidebar-avatar">
              {msg.role === "assistant"
                ? <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                : <User className="w-3.5 h-3.5 text-slate-500" />}
            </div>
            <div className={`rec-chat-sidebar-bubble ${msg.role}`}>
              <div className="prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="rec-chat-sidebar-msg assistant">
            <div className="rec-chat-sidebar-avatar">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            </div>
            <div className="rec-chat-sidebar-bubble assistant rec-chat-thinking">
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="rec-chat-sidebar-input-row">
        <textarea
          id="rec-chat-input"
          className="rec-chat-sidebar-input"
          rows={1}
          placeholder="Ask about this record…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
        />
        <button
          id="rec-chat-send"
          className="rec-chat-send"
          onClick={send}
          disabled={!input.trim() || loading}
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}