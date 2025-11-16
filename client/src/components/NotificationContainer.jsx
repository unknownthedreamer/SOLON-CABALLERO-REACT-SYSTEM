import React from 'react';
import Notification from './Notification';

const NotificationContainer = ({ notifications, onRemove }) => {
  return (
    <>
      {notifications.map((notification, index) => (
        <div key={notification.id} style={{ position: 'relative' }}>
          <Notification
            type={notification.type}
            message={notification.message}
            duration={notification.duration}
            onClose={() => onRemove(notification.id)}
          />
        </div>
      ))}
    </>
  );
};

export default NotificationContainer;

