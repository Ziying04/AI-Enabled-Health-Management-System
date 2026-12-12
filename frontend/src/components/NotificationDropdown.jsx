import { Bell, CheckCheck, Trash2, ExternalLink, X } from "lucide-react";
import { Button } from "./ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./ui/popover";
import { ScrollArea } from "./ui/scroll-area";
import { useNotifications } from "../contexts/NotificationContext";
import { useNavigate } from "react-router-dom";
import { cn } from "../lib/utils";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";

const getTypeStyles = (type) => {
  switch (type) {
    case 'success':
      return 'bg-emerald-50 border-emerald-100 text-emerald-700';
    case 'warning':
      return 'bg-amber-50 border-amber-100 text-amber-700';
    case 'error':
      return 'bg-rose-50 border-rose-100 text-rose-700';
    default:
      return 'bg-blue-50 border-blue-100 text-blue-700';
  }
};

const getTypeDot = (type) => {
  switch (type) {
    case 'success':
      return 'bg-emerald-500';
    case 'warning':
      return 'bg-amber-500';
    case 'error':
      return 'bg-rose-500';
    default:
      return 'bg-blue-500';
  }
};

export function NotificationDropdown({ children }) {
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification } = useNotifications();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);

  const handleNotificationClick = (notification) => {
    markAsRead(notification.id);
    setSelectedNotification(notification);
  };

  const handleAction = (notification) => {
    if (notification.actionUrl) {
      setOpen(false);
      setSelectedNotification(null);
      navigate(notification.actionUrl);
    }
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    deleteNotification(id);
    if (selectedNotification?.id === id) {
      setSelectedNotification(null);
    }
  };

  const handleBack = () => {
    setSelectedNotification(null);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {children ? children : (
          <Button variant="ghost" size="sm" className="relative">
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 text-white rounded-full text-xs flex items-center justify-center font-bold shadow-sm">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Button>
        )}
      </PopoverTrigger>
      
      <PopoverContent className="w-80 p-0 bg-white border border-gray-200 shadow-xl rounded-2xl overflow-hidden" align="end" sideOffset={10}>
        {selectedNotification ? (
          // Detail View
          <div className="flex flex-col bg-white">
            <div className="flex items-center justify-between p-3 border-b border-gray-100 bg-gray-50/50">
              <Button variant="ghost" size="sm" onClick={handleBack} className="h-8 px-3 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg text-xs font-semibold">
                ← Back
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => handleDelete(e, selectedNotification.id)}
                className="h-8 w-8 p-0 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
            <div className="p-4 space-y-3">
              <div className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase tracking-wider", getTypeStyles(selectedNotification.type))}>
                <span className={cn("w-1.5 h-1.5 rounded-full", getTypeDot(selectedNotification.type))} />
                {selectedNotification.type}
              </div>
              <h4 className="font-bold text-gray-800 text-sm leading-snug">{selectedNotification.title}</h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                {selectedNotification.message}
              </p>
              <p className="text-[10px] text-gray-400 font-medium">
                {formatDistanceToNow(selectedNotification.createdAt, { addSuffix: true })}
              </p>
              {selectedNotification.actionUrl && (
                <Button
                  onClick={() => handleAction(selectedNotification)}
                  className="w-full mt-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm font-semibold transition"
                  size="sm"
                >
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                  {selectedNotification.actionLabel || 'View Details'}
                </Button>
              )}
            </div>
          </div>
        ) : (
          // List View
          <div className="flex flex-col bg-white">
            <div className="flex items-center justify-between p-3.5 border-b border-gray-100 bg-gray-50/50">
              <h3 className="font-bold text-gray-850 text-sm">Notifications</h3>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={markAllAsRead}
                  className="h-7 text-xs px-2.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md font-semibold"
                >
                  <CheckCheck className="w-3.5 h-3.5 mr-1" />
                  Mark all read
                </Button>
              )}
            </div>
            
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                <Bell className="w-10 h-10 mx-auto mb-2 opacity-20" />
                <p className="text-xs font-medium">No notifications yet</p>
              </div>
            ) : (
              <ScrollArea className="h-[320px] bg-white">
                <div className="divide-y divide-gray-50">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      onClick={() => handleNotificationClick(notification)}
                      className={cn(
                        "p-3.5 cursor-pointer transition-colors relative group",
                        !notification.read ? "bg-blue-50/20 hover:bg-blue-50/40" : "hover:bg-gray-50/80 bg-white"
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className={cn("w-1.5 h-1.5 rounded-full mt-1.5 shrink-0", getTypeDot(notification.type))} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className={cn(
                              "text-xs truncate",
                              !notification.read ? "font-bold text-gray-800" : "font-medium text-gray-500"
                            )}>
                              {notification.title}
                            </h4>
                            {!notification.read && (
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500 line-clamp-2 mt-0.5 leading-relaxed">
                            {notification.message}
                          </p>
                          <p className="text-[10px] text-gray-400 mt-1 font-medium">
                            {formatDistanceToNow(notification.createdAt, { addSuffix: true })}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => handleDelete(e, notification.id)}
                          className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 hover:bg-gray-100 rounded-md"
                        >
                          <X className="w-3 h-3 text-gray-400 hover:text-gray-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}