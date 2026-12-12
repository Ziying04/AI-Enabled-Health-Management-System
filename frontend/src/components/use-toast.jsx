import { useState } from "react";

function useToast() {
  const [messages, setMessages] = useState([]);

  const toast = (msg) => {
    setMessages((prev) => [...prev, { id: Date.now(), ...msg }]);
    setTimeout(() => {
      setMessages((prev) => prev.slice(1));
    }, 3000);
  };

  const Toasts = () => (
    <div className="fixed top-4 right-4 space-y-2 z-50">
      {messages.map((m) => (
        <div
          key={m.id}
          className={`px-4 py-2 rounded-lg shadow ${
            m.variant === "destructive" ? "bg-red-600 text-white" : "bg-green-600 text-white"
          }`}
        >
          <strong>{m.title}</strong>
          <div className="text-sm">{m.description}</div>
        </div>
      ))}
    </div>
  );

  return { toast, Toasts };
}

export { useToast };
