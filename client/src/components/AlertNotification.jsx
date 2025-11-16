import React, { useState, useEffect } from 'react';
import { socket } from '../socket.js';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export default function AlertNotification({ brand }) {
  const [alerts, setAlerts] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showPanel, setShowPanel] = useState(false);

  useEffect(() => {
    const loadAlerts = async () => {
      try {
        const token = localStorage.getItem('token');
        const url = brand
          ? `${API_URL}/api/mentions/alerts?brand=${brand}&limit=10`
          : `${API_URL}/api/mentions/alerts?limit=10`;

        const response = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAlerts(response.data.alerts);
      } catch (err) {
        console.error('Failed to load alerts:', err);
      }
    };

    loadAlerts();
  }, [brand]);

  useEffect(() => {
    socket.emit('subscribe_mentions', {});

    const handleSpikeAlert = (alert) => {
      setAlerts((prev) => [alert, ...prev]);
      setUnreadCount((prev) => prev + 1);

      // Play notification sound
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`🔔 Spike Alert: ${alert.brand}`, {
          body: alert.message,
          icon: '🚨',
        });
      }
    };

    socket.on('spike_alert', handleSpikeAlert);

    return () => {
      socket.off('spike_alert', handleSpikeAlert);
    };
  }, []);

  const getSeverityColor = (severity) => {
    const colors = {
      critical: 'bg-red-50 border-red-200 text-red-900',
      high: 'bg-orange-50 border-orange-200 text-orange-900',
      medium: 'bg-yellow-50 border-yellow-200 text-yellow-900',
      low: 'bg-blue-50 border-blue-200 text-blue-900',
    };
    return colors[severity] || colors.medium;
  };

  const getSeverityIcon = (severity) => {
    const icons = { critical: '🚨', high: '⚠️', medium: '📢', low: 'ℹ️' };
    return icons[severity] || icons.medium;
  };

  return (
    <div className="relative">
      {/* Bell Button */}
      <button
        onClick={() => {
          setShowPanel(!showPanel);
          setUnreadCount(0);
        }}
        className="relative p-2 text-gray-600 hover:text-brand-600 transition"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
            {Math.min(unreadCount, 9)}
          </span>
        )}
      </button>

      {/* Alert Panel */}
      {showPanel && (
        <div className="absolute right-0 top-12 w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-96 overflow-auto">
          <div className="sticky top-0 bg-gray-50 border-b border-gray-200 p-4 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">🔔 Spike Alerts</h3>
            <button
              onClick={() => setShowPanel(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>

          <div className="divide-y divide-gray-200">
            {alerts.length === 0 ? (
              <div className="p-4 text-center text-gray-500">No alerts yet</div>
            ) : (
              alerts.map((alert) => (
                <div key={alert._id} className={`p-4 border-l-4 ${getSeverityColor(alert.severity)}`}>
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">{getSeverityIcon(alert.severity)}</span>
                    <div className="flex-1">
                      <h4 className="font-semibold">{alert.brand}</h4>
                      <p className="text-sm mt-1">{alert.message}</p>

                      {alert.data && (
                        <div className="mt-2 text-xs space-y-1 bg-white bg-opacity-50 p-2 rounded">
                          <div>
                            Z-Score: <span className="font-mono font-bold">{alert.data.zScore}</span>
                          </div>
                          <div>
                            Current: {alert.data.currentCount} | Baseline:{' '}
                            {alert.data.previousCount}
                          </div>
                          {alert.data.sentimentBreakdown && (
                            <div>
                              Sentiment: 😊 {alert.data.sentimentBreakdown.positive || 0} | 😐{' '}
                              {alert.data.sentimentBreakdown.neutral || 0} | 😞{' '}
                              {alert.data.sentimentBreakdown.negative || 0}
                            </div>
                          )}
                        </div>
                      )}

                      <p className="text-xs text-gray-500 mt-2">
                        {new Date(alert.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
