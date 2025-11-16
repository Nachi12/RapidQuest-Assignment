import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export default function SentimentSummary({ brand, hoursBack = 24 }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSummary = async () => {
      if (!brand) {
        setLoading(false);
        return;
      }

      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(
          `${API_URL}/api/mentions/sentiment/${brand}?hoursBack=${hoursBack}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setSummary(response.data);
      } catch (err) {
        console.error('Failed to load sentiment summary:', err);
      } finally {
        setLoading(false);
      }
    };

    loadSummary();
    const interval = setInterval(loadSummary, 30000); // Refresh every 30s

    return () => clearInterval(interval);
  }, [brand, hoursBack]);

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading sentiment data...</div>;
  }

  if (!brand || !summary) {
    return (
      <div className="text-center py-8 text-gray-500">Select a brand to view sentiment</div>
    );
  }

  const total = summary.positive + summary.neutral + summary.negative;
  const positivePercent = total > 0 ? ((summary.positive / total) * 100).toFixed(1) : 0;
  const neutralPercent = total > 0 ? ((summary.neutral / total) * 100).toFixed(1) : 0;
  const negativePercent = total > 0 ? ((summary.negative / total) * 100).toFixed(1) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {/* Positive Card */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-green-600 font-medium">Positive</p>
            <p className="text-2xl font-bold text-green-700">{summary.positive}</p>
            <p className="text-xs text-green-600 mt-1">{positivePercent}%</p>
          </div>
          <span className="text-4xl">😊</span>
        </div>
      </div>

      {/* Neutral Card */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-blue-600 font-medium">Neutral</p>
            <p className="text-2xl font-bold text-blue-700">{summary.neutral}</p>
            <p className="text-xs text-blue-600 mt-1">{neutralPercent}%</p>
          </div>
          <span className="text-4xl">😐</span>
        </div>
      </div>

      {/* Negative Card */}
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-red-600 font-medium">Negative</p>
            <p className="text-2xl font-bold text-red-700">{summary.negative}</p>
            <p className="text-xs text-red-600 mt-1">{negativePercent}%</p>
          </div>
          <span className="text-4xl">😞</span>
        </div>
      </div>

      {/* Total & Trend Card */}
      <div className="bg-gradient-to-br from-brand-50 to-brand-100 border border-brand-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-brand-600 font-medium">Total Mentions</p>
            <p className="text-2xl font-bold text-brand-700">{summary.total}</p>
            <p className="text-xs text-brand-600 mt-1">Trend: {summary.trend} {summary.trend === 'up' ? '📈' : '📉'}</p>
          </div>
          <span className="text-4xl">📊</span>
        </div>
      </div>
    </div>
  );
}
