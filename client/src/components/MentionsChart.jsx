import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export default function MentionsChart({ brand, intervalMinutes = 60, periods = 24 }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTimeseries = async () => {
      if (!brand) {
        setLoading(false);
        return;
      }

      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(
          `${API_URL}/api/mentions/timeseries/${brand}?intervalMinutes=${intervalMinutes}&periods=${periods}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setData(response.data.data);
      } catch (err) {
        console.error('Failed to load timeseries:', err);
      } finally {
        setLoading(false);
      }
    };

    loadTimeseries();
    const interval = setInterval(loadTimeseries, 60000); // Refresh every minute

    return () => clearInterval(interval);
  }, [brand, intervalMinutes, periods]);

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading chart data...</div>;
  }

  if (!brand || data.length === 0) {
    return <div className="text-center py-8 text-gray-500">No data available</div>;
  }

  // Simple ASCII chart fallback (no recharts dependency)
  const maxTotal = Math.max(...data.map((d) => d.total), 1);
  const chartHeight = 10;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Mentions Over Time</h3>

      <div className="space-y-2 text-xs text-gray-600 font-mono">
        {/* Simple ASCII bar chart */}
        {data.map((point, idx) => {
          const barLength = Math.round((point.total / maxTotal) * 50);
          const bar = '█'.repeat(Math.max(barLength, 1));
          const timeStr = new Date(point.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });

          return (
            <div key={idx} className="flex items-center gap-3">
              <span className="w-12">{timeStr}</span>
              <span className="flex-1">{bar}</span>
              <span className="w-8 text-right">{point.total}</span>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-4 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 bg-green-500 rounded"></span>
            <span>Positive: {data.reduce((sum, d) => sum + d.positive, 0)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 bg-blue-500 rounded"></span>
            <span>Neutral: {data.reduce((sum, d) => sum + d.neutral, 0)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 bg-red-500 rounded"></span>
            <span>Negative: {data.reduce((sum, d) => sum + d.negative, 0)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-600">Total: {data.reduce((sum, d) => sum + d.total, 0)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
