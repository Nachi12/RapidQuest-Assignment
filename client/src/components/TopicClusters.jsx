import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export default function TopicClusters({ brand, hoursBack = 24 }) {
  const [clusters, setClusters] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadClusters = async () => {
      if (!brand) {
        setLoading(false);
        return;
      }

      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(
          `${API_URL}/api/mentions/topics/${brand}?hoursBack=${hoursBack}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setClusters(response.data);
      } catch (err) {
        console.error('Failed to load topic clusters:', err);
      } finally {
        setLoading(false);
      }
    };

    loadClusters();
    const interval = setInterval(loadClusters, 60000); // Refresh every minute

    return () => clearInterval(interval);
  }, [brand, hoursBack]);

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading topics...</div>;
  }

  if (!brand || Object.keys(clusters).length === 0) {
    return <div className="text-center py-8 text-gray-500">No topics found</div>;
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Topic Clusters</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {Object.entries(clusters).map(([topicName, cluster]) => (
          <div key={topicName} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
            <div className="flex items-start justify-between mb-2">
              <h4 className="font-semibold text-gray-900 capitalize">{topicName}</h4>
              <span className="text-2xl">{cluster.emoji}</span>
            </div>

            <div className="space-y-2">
              {/* Total mentions for this topic */}
              <div className="text-3xl font-bold text-brand-600">{cluster.count}</div>

              {/* Sentiment breakdown */}
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-green-600">Positive:</span>
                  <span className="font-medium">{cluster.sentimentBreakdown?.positive || 0}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-blue-600">Neutral:</span>
                  <span className="font-medium">{cluster.sentimentBreakdown?.neutral || 0}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-red-600">Negative:</span>
                  <span className="font-medium">{cluster.sentimentBreakdown?.negative || 0}%</span>
                </div>
              </div>

              {/* Mini sentiment bar */}
              <div className="flex h-2 rounded-full overflow-hidden bg-gray-200 mt-2">
                <div
                  className="bg-green-500"
                  style={{ width: `${cluster.sentimentBreakdown?.positive || 0}%` }}
                ></div>
                <div
                  className="bg-blue-500"
                  style={{ width: `${cluster.sentimentBreakdown?.neutral || 0}%` }}
                ></div>
                <div
                  className="bg-red-500"
                  style={{ width: `${cluster.sentimentBreakdown?.negative || 0}%` }}
                ></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
