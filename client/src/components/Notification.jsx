import React, { useEffect, useState } from 'react';
import './Notification.css';

const Notification = ({ type = 'success', message, onClose, duration = 3000 }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => {
        if (onClose) onClose();
      }, 300); // Wait for animation to complete
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const getIcon = () => {
    switch (type) {
      case 'success':
        return '✅';
      case 'error':
        return '❌';
      case 'warning':
        return '⚠️';
      case 'info':
        return 'ℹ️';
      default:
        return 'ℹ️';
    }
  };

  return (
    <div className={`notification-panel ${type} ${isVisible ? 'visible' : 'hidden'}`}>
      <div className="notification-badge">
        <span className="notification-dot" />
        <span className="notification-icon">{getIcon()}</span>
        <span className="notification-text">{message}</span>
      </div>
    </div>
  );
};

export default Notification;

