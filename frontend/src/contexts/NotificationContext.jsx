// src/contexts/NotificationContext.jsx
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { getProfile } from '../api/profile';
import { getReminders } from '../api/reminders';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children, token }) => {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!token) {
      setNotifications([]);
      return;
    }

    const fetchNotifications = async () => {
      try {
        // Fetch profile and reminders concurrently
        const [profileResult, remindersResult] = await Promise.allSettled([
          getProfile(token),
          getReminders(token)
        ]);

        const newNotifications = [];

        // Incomplete profile notification — shown until the user completes it
        if (profileResult.status === "fulfilled" && !profileResult.value.is_profile_complete) {
          newNotifications.push({
            id: 'incomplete-profile',
            title: 'Your profile is incomplete!',
            message: 'Complete your health profile so your AI assistant can give personalized advice.',
            type: 'warning',
            read: false,
            createdAt: new Date(),
            actionUrl: '/profile-setup',
            actionLabel: 'Complete Now',
            persistent: true,
          });
        }

        // Add Habit and Medication Reminders
        if (remindersResult.status === "fulfilled" && Array.isArray(remindersResult.value)) {
          const reminders = remindersResult.value.map(rem => ({
            ...rem,
            read: false,
            createdAt: new Date(),
          }));
          newNotifications.push(...reminders);
        }

        setNotifications(newNotifications);
      } catch (err) {
        console.error("Failed to fetch notifications", err);
      }
    };

    fetchNotifications();
  }, [token]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const addNotification = useCallback((notification) => {
      const newNotification = {
        ...notification,
        id: Date.now().toString(),
        read: false,
        createdAt: new Date(),
      };
      setNotifications((prev) => [newNotification, ...prev]);
    }, []
  );

  const markAsRead = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const deleteNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const value = {
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};