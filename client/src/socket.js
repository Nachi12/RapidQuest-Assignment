import io from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export const socket = io(SOCKET_URL, {
  auth: (cb) => {
    const token = localStorage.getItem('token');
    cb({ token });
  },
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5001,
  reconnectionAttempts: 5,
});

socket.on('connect_error', (error) => {
  console.error('Socket connection error:', error);
});

socket.on('disconnect', (reason) => {
  console.log('Socket disconnected:', reason);
});

export const subscribeToAlerts = (callback) => {
  socket.emit('subscribe_alerts', {});
  socket.on('new_alert', callback);
};

export const subscribeToBrand = (brand, callback) => {
  socket.emit('subscribe_brand', brand);
  socket.on('brand_alert', callback);
};

export const unsubscribeFromAlerts = () => {
  socket.off('new_alert');
};

export default socket;
