import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { alertsAPI } from '../api.js';

export default function AlertsPanel({ alerts, onClose }) {
  const handleAcknowledge = async (alertId) => {
    try {
      await alertsAPI.acknowledgeAlert(alertId);
    } catch (err) {
      console.error('Failed to acknowledge alert:', err);
    }
  };

  const getSeverityColor = (severity) => {
    const colors = {
      low: 'bg-blue-100 text-blue-700',
      medium: 'bg-yellow-100 text-yellow-700',
      high: 'bg-orange-100 text-orange-700',
      critical: 'bg-red-100 text-red-700',
    };
    return colors[severity] || colors.medium;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end justify-end z-50">
      <div className="bg-white rounded-l-lg shadow-xl max-w-md w-full h-screen flex flex-col">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Alerts</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-auto space-y-3 p-4">
          {alerts.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No alerts</p>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id || alert._id}
                className={`p-4 rounded-lg border-l-4 ${getSeverityColor(alert.severity)}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="font-medium">{alert.brand}</p>
                    <p className="text-sm mt-1">{alert.message}</p>
                    <p className="text-xs opacity-75 mt-2">
                      {formatDistanceToNow(new Date(alert.timestamp || alert.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
