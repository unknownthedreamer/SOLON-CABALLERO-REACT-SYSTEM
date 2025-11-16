import { useState, useCallback, useRef } from 'react';

export const useNotification = () => {
  const [notifications, setNotifications] = useState([]);

  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Use ref to store removeNotification so it can be accessed in the callback
  const removeNotificationRef = useRef(removeNotification);
  removeNotificationRef.current = removeNotification;

  const showNotification = useCallback((type, message, duration = 3000) => {
    const id = Date.now() + Math.random();
    const notification = { id, type, message, duration };

    setNotifications((prev) => [...prev, notification]);

    // Auto-remove after duration
    setTimeout(() => {
      removeNotificationRef.current(id);
    }, duration);

    return id;
  }, []);

  const success = useCallback((message, duration) => {
    return showNotification('success', message, duration);
  }, [showNotification]);

  const error = useCallback((message, duration) => {
    return showNotification('error', message, duration);
  }, [showNotification]);

  const warning = useCallback((message, duration) => {
    return showNotification('warning', message, duration);
  }, [showNotification]);

  const info = useCallback((message, duration) => {
    return showNotification('info', message, duration);
  }, [showNotification]);

  return {
    notifications,
    success,
    error,
    warning,
    info,
    removeNotification,
  };
};

