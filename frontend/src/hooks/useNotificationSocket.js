import { useEffect, useRef } from 'react';
import { createRealtimeSocket, readStoredToken } from '../services/socket';

const NOTIFICATION_EVENT = 'v1:notification:new';

const useNotificationSocket = ({ userId, onNotification }) => {
  const callbackRef = useRef(onNotification);

  useEffect(() => {
    callbackRef.current = onNotification;
  }, [onNotification]);

  useEffect(() => {
    if (!userId) return undefined;
    const token = readStoredToken();
    if (!token) return undefined;

    let socket;
    try {
      socket = createRealtimeSocket(token);
    } catch {
      // Realtime URL may be unset in static previews; notifications still work via HTTP.
      return undefined;
    }

    const handleNotification = (notification) => {
      if (notification?.recipientId && String(notification.recipientId) !== String(userId)) {
        return;
      }
      callbackRef.current?.(notification);
    };

    socket.on(NOTIFICATION_EVENT, handleNotification);
    socket.connect();

    return () => {
      socket.off(NOTIFICATION_EVENT, handleNotification);
      socket.disconnect();
    };
  }, [userId]);
};

export default useNotificationSocket;
