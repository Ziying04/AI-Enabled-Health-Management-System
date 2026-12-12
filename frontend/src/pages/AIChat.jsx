// pages/AIChat.jsx
import { useAIChat } from "../features/ai-chat/hooks/useAIChat";
import ChatArea from "../features/ai-chat/components/ChatArea";
import "../features/dashboard/Dashboard.css"; // Import Dashboard styling

export default function AIAssistant({ token }) {
  // Initialize chat state
  const chatState = useAIChat(token);

  return (
    <div className="w-full p-6 space-y-6 h-screen overflow-hidden flex flex-col" style={{ paddingBottom: '0' }}>
      
      {/* Header - Fixed at top */}
      <div className="flex justify-between items-center shrink-0 dash-animate-in">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">AI Health Assistant</h1>
          <p className="text-slate-500 text-sm md:text-base mt-1">
            Get personalized health advice and insights powered by AI
          </p>
        </div>
        <div className="ai-status-badge">
          <div className={`pulse-dot ${chatState.isSyncing ? "syncing" : ""}`} />
          {chatState.isSyncing ? "Updating Context" : "AI Online"}
        </div>
      </div>

      {/* Main Layout */}
      <div className="flex-1 min-h-0 dash-animate-in" style={{ animationDelay: '0.1s' }}>
        <ChatArea chat={chatState} />
      </div>

    </div>
  );
}