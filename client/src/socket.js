import io from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export const socket = io(SOCKET_URL, {
  auth: (cb) => {
    const token = localStorage.getItem('token');
    cb({ token });
  },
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
