// features/ai-chat/hooks/useAIChat.js
import { useState, useEffect, useRef } from "react";
import { useToast } from "../../../components/use-toast";
import { syncContext, askAiQuestion, askAiAsync, getChatHistory } from "../../../api/aichat"; 
import { getRecords, getRecordById } from "../../../api/records";
import { createTemplate } from "../../../api/habits";

export function useAIChat(token) {
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      type: "assistant",
      content:
        "Hello! I'm your AI Health Assistant. I can help you understand your health records, provide lifestyle tips, answer nutrition questions, and offer general health guidance. How can I assist you today?",
      timestamp: new Date(Date.now() - 1000 * 60 * 5)
    }
  ]);

  const [currentMessage, setCurrentMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null); 
  const [isSyncing, setIsSyncing] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [availableRecords, setAvailableRecords] = useState([]);
  const [isFetchingRecords, setIsFetchingRecords] = useState(false);
  const [selectedRecordIds, setSelectedRecordIds] = useState([]);
  const [isRecommendationMode, setIsRecommendationMode] = useState(false);
  
  const { toast } = useToast();

  const loadingPhrases = [
    "Analyzing your health profile...",
    "Reviewing recent health records...",
    "Formulating personalized response...",
    "Analyzing your recent habit data..."
  ];
  const [loadingText, setLoadingText] = useState(loadingPhrases[0]);

  // Loading text cycler
  useEffect(() => {
    let interval;
    if (isLoading) {
      let i = 0;
      interval = setInterval(() => {
        i = (i + 1) % loadingPhrases.length;
        setLoadingText(loadingPhrases[i]);
      }, 2500); 
    } else {
      setLoadingText(loadingPhrases[0]); 
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  // Context Sync Polling
  useEffect(() => {
    // Also load chat history on mount
    const loadHistory = async () => {
      if (!token) return;
      try {
        const historyData = await getChatHistory(token, 15);
        if (historyData && historyData.length > 0) {
          const mappedMessages = historyData.map(msg => {
            let parsedContent = msg.content;
            let recommendations = null;
            if (msg.mode === "recommendation" && msg.status === "done") {
              try {
                const parsed = JSON.parse(msg.content);
                parsedContent = parsed.answer;
                recommendations = parsed.recommendations;
              } catch (e) {
                // fallback if not JSON
              }
            }
            return {
              id: msg.id.toString(),
              type: msg.role === 'user' ? 'user' : 'assistant',
              content: parsedContent,
              recommendations: recommendations,
              status: msg.status,
              mode: msg.mode,
              timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
              isTyping: msg.status === "pending"
            };
          });
          setMessages(mappedMessages);
          
          // Restore recommendation mode if the last message was a recommendation
          const lastMsg = mappedMessages[mappedMessages.length - 1];
          if (lastMsg && lastMsg.mode === "recommendation") {
            setIsRecommendationMode(true);
          } else {
            setIsRecommendationMode(false);
          }
        }
      } catch (e) {
        console.error("Failed to load history:", e);
      }
    };
    loadHistory();
  }, [token]);

  // Polling for pending messages
  useEffect(() => {
    let intervalId;
    const hasPending = messages.some(msg => msg.status === "pending");

    if (hasPending && token) {
      intervalId = setInterval(async () => {
        try {
          const historyData = await getChatHistory(token, 15);
          if (historyData && historyData.length > 0) {
            const mappedMessages = historyData.map(msg => {
              let parsedContent = msg.content;
              let recommendations = null;
              if (msg.mode === "recommendation" && msg.status === "done") {
                try {
                  const parsed = JSON.parse(msg.content);
                  parsedContent = parsed.answer;
                  recommendations = parsed.recommendations;
                } catch (e) {}
              }
              return {
                id: msg.id.toString(),
                type: msg.role === 'user' ? 'user' : 'assistant',
                content: parsedContent,
                recommendations: recommendations,
                status: msg.status,
                mode: msg.mode,
                timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
                isTyping: msg.status === "pending"
              };
            });
            
            // Check if any previously pending message is now done
            // If we transition from pending -> done, we want the typewriter to work
            // Since we set isTyping: false above when status is done, the message itself will be updated
            // Wait, typewriter triggers when `isTyping` is TRUE.
            // If the message is loaded from history as "done", `isTyping` will be FALSE, 
            // so it won't typewrite unless we specifically trigger it. 
            // Let's set `isTyping` to true if the previous state was pending.
            setMessages(prevMsgs => {
              const prevPendingIds = new Set(prevMsgs.filter(m => m.status === 'pending').map(m => m.id));
              
              return mappedMessages.map(newMsg => {
                // If it transitioned from pending to done in this polling cycle
                if (newMsg.status === 'done' && prevPendingIds.has(newMsg.id)) {
                  return { ...newMsg, isTyping: true };
                }
                return newMsg;
              });
            });
          }
        } catch (e) {
          console.error("Failed polling chat history:", e);
        }
      }, 3000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [messages, token]);

  // Use a ref so the interval callback can always read the latest ID
  const pollingIntervalRef = useRef(null);

  const stopPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  // Context Sync Polling
  useEffect(() => {
    const checkAiContext = async () => {
      try {
        const data = await syncContext(token);
        // console.log("data status: ", data);
        if (data.status === "locked") {
          setIsLocked(true);
          setIsSyncing(false);
        } else if (data.status === "syncing") {
          setIsLocked(false);
          setIsSyncing(true);
        } else {
          // Status is "ready" — stop polling immediately
          setIsLocked(false);
          setIsSyncing(false);
          stopPolling();
        }
      } catch (error) {
        console.error("AI Sync Error:", error);
        setIsLocked(false);
        setIsSyncing(false);
        stopPolling();
      }
    };

    if (token) {
      // Run once immediately, then poll every 5 seconds
      checkAiContext();
      pollingIntervalRef.current = setInterval(checkAiContext, 5000);
    }

    return () => stopPolling();
  }, [token]);


  //fetch records when the page loads
  useEffect(() => {
    const fetchUserRecords = async () => {
      if (!token) return;
      setIsFetchingRecords(true);
      try {
        const data = await getRecords(token);
        // Ensure tags are arrays if backend returns them as comma-separated strings
        // Only include records that have an uploaded file
        const formattedData = data
          .filter(r => r.file_path)
          .map(r => ({
            ...r,
            tags: typeof r.tags === 'string' ? r.tags.split(',') : (r.tags || [])
          }));
        setAvailableRecords(formattedData);
      } catch (error) {
        console.error("Failed to fetch records:", error);
        toast({ title: "Error", description: "Failed to load health records.", variant: "destructive" });
      } finally {
        setIsFetchingRecords(false);
      }
    };

    fetchUserRecords();
    
  }, [token]);

  // Filter selected records from the dynamically fetched list
  const selectedRecords = availableRecords.filter(r => selectedRecordIds.includes(r.id));



  const toggleRecord = (recordId) => {
    setSelectedRecordIds(prev => {
      // If the record is already selected, they are trying to uncheck it.
      // Always allow removing a record.
      if (prev.includes(recordId)) {
        return prev.filter(id => id !== recordId);
      }
      
      // If they are trying to add a new record, check the limit first.
      if (prev.length >= 2) {
        toast({ 
          title: "Limit Reached", 
          description: "You can only attach up to 2 records per message.", 
          variant: "destructive" 
        });
        return prev; // Return the existing array without adding the new ID
      }

      // If under the limit, add the new record.
      return [...prev, recordId];
    });
  };

  const removeRecord = (recordId) => {
    setSelectedRecordIds(prev => prev.filter(id => id !== recordId));
  };

  const handleSendMessage = async (messageText) => {
    const text = messageText || currentMessage.trim();
    if (!text || isLoading) return;

    const attachedRecords = selectedRecords.length > 0 ? [...selectedRecords] : undefined;

    const userMessage = {
      id: Date.now().toString(),
      type: "user",
      content: text,
      timestamp: new Date(),
      attachedRecords,
      status: "done"
    };

    setMessages((prev) => [...prev, userMessage]);
    setCurrentMessage("");
    setIsLoading(true);

    try {
      const recordIdParam = selectedRecordIds.length > 0 ? selectedRecordIds[0] : null;
      const modeParam = isRecommendationMode ? "recommendation" : "chat";
      
      const data = await askAiAsync(text, token, recordIdParam, modeParam);

      if (data.status === "pending") {
        const pendingAssistantMessage = {
          id: data.pending_message_id.toString(),
          type: "assistant",
          content: "",
          timestamp: new Date(),
          status: "pending",
          mode: modeParam
        };
        setMessages((prev) => [...prev, pendingAssistantMessage]);
        setSelectedRecordIds([]);
      }
    } catch (error) {
      console.error("Failed to get AI response:", error);
      setMessages((prev) => [...prev, {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: "I'm sorry, I'm having trouble connecting to my medical database right now. Please try again in a moment.",
        timestamp: new Date(),
        status: "error"
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const bookmarkMessage = (messageId) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId ? { ...msg, isBookmarked: !msg.isBookmarked } : msg
      )
    );
    toast({ title: "Bookmark updated", description: "Bookmark status has been changed." });
  };

  const copyMessage = (id, content) => {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedId(id);
      toast({ title: "Copied", description: "Message copied to clipboard." });
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const saveRecommendation = async (recommendation) => {
    try {
      const templateData = {
        name: recommendation.name,
        description: recommendation.description || "",
        frequency: recommendation.frequency || "daily",
        target_value: recommendation.target_value || 1,
        unit: recommendation.unit || "times",
        color: recommendation.color || "bg-blue-500",
        icon: recommendation.icon || "✨"
      };
      await createTemplate(token, templateData);
      toast({ title: "Template Saved!", description: `Added ${recommendation.name} to your habits.` });
      return true;
    } catch (error) {
      console.error("Failed to save recommendation:", error);
      toast({ title: "Error", description: "Failed to save recommendation.", variant: "destructive" });
      return false;
    }
  };

  return {
    messages,
    currentMessage,
    setCurrentMessage,
    isLoading,
    loadingText,
    copiedId,
    isSyncing,
    isLocked,
    availableRecords,  
    isFetchingRecords, 
    selectedRecordIds, 
    selectedRecords,   
    isRecommendationMode,
    setIsRecommendationMode,
    toggleRecord,      
    removeRecord,
    handleSendMessage,
    bookmarkMessage,
    copyMessage,
    saveRecommendation
  };
}