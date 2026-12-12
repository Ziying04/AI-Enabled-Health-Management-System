import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import { useNotifications } from "../contexts/NotificationContext";
import { useToast } from "./use-toast";
import { useEffect, useRef } from "react";

export default function Layout({ token, setToken }) {
  const { unreadCount } = useNotifications();
  const { toast, Toasts } = useToast();
  const hasNotified = useRef(false);

  useEffect(() => {
    if (unreadCount > 0 && !hasNotified.current) {
      toast({
        title: "You have new notifications",
        description: `You have ${unreadCount} unread notification(s).`,
        variant: "default"
      });
      hasNotified.current = true;
    }
  }, [unreadCount, toast]);

  return (
    <div className="w-screen h-screen flex overflow-hidden bg-background">
      <Toasts />
      {/* Pass token and setToken to Sidebar so it can handle user data and logout */}
      <Sidebar token={token} setToken={setToken} />
      
      <div className="flex-1 flex flex-col h-screen min-w-0">
        {/* Navbar is removed */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}