import React, { useState, useEffect } from 'react';
import { socket } from '../socket.js';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export default function MentionsFeed({ brand, limit = 20 }) {
  const [mentions, setMentions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMentions = async () => {
      try {
        const token = localStorage.getItem('token');
        const url = brand
          ? `${API_URL}/api/mentions?brand=${brand}&limit=${limit}&page=1`
          : `${API_URL}/api/mentions?limit=${limit}&page=1`;

        const response = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setMentions(response.data.mentions);
      } catch (err) {
        console.error('Failed to load mentions:', err);
      } finally {
        setLoading(false);
      }
    };

    loadMentions();
  }, [brand, limit]);

  // Listen for new mentions via Socket.io
  useEffect(() => {
    socket.emit('subscribe_mentions', {});

    const handleNewMention = (mention) => {
      setMentions((prev) => [mention, ...prev.slice(0, limit - 1)]);
    };

    socket.on('new_mention', handleNewMention);

    return () => {
      socket.off('new_mention', handleNewMention);
    };
  }, [limit]);

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return 'bg-green-50 border-green-200';
      case 'negative':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getSentimentEmoji = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return '😊';
      case 'negative':
        return '😞';
      default:
        return '😐';
    }
  };

  const getSourceColor = (source) => {
    const colors = {
      twitter: 'bg-blue-100 text-blue-800',
      reddit: 'bg-orange-100 text-orange-800',
      news: 'bg-purple-100 text-purple-800',
      blog: 'bg-green-100 text-green-800',
      forum: 'bg-yellow-100 text-yellow-800',
      internal: 'bg-gray-100 text-gray-800',
    };
    return colors[source] || colors.internal;
  };

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading mentions feed...</div>;
  }

  if (mentions.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        {brand ? `No mentions for ${brand}` : 'No mentions yet'}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {mentions.map((mention) => (
        <div
          key={mention._id}
          className={`border rounded-lg p-4 ${getSentimentColor(mention.sentiment)}`}
        >
          <div className="flex items-start gap-4">
            {/* Sentiment emoji */}
            <div className="text-3xl mt-1">{getSentimentEmoji(mention.sentiment)}</div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              {/* Header */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h4 className="font-semibold text-gray-900">{mention.brand}</h4>
                  <p className="text-sm text-gray-600">@{mention.author}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded ${getSourceColor(mention.source)}`}>
                  {mention.source.toUpperCase()}
                </span>
              </div>

              {/* Mention text */}
              <p className="text-gray-700 mb-3 line-clamp-3">{mention.text}</p>

              {/* Topics */}
              {mention.topics && mention.topics.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {mention.topics.map((topic) => (
                    <span
                      key={topic}
                      className="inline-block bg-white bg-opacity-60 text-gray-700 text-xs px-2 py-1 rounded"
                    >
                      #{topic}
                    </span>
                  ))}
                </div>
              )}

              {/* Engagement + Time */}
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex gap-4">
                  {mention.engagement?.likes > 0 && <span>👍 {mention.engagement.likes}</span>}
                  {mention.engagement?.shares > 0 && <span>🔗 {mention.engagement.shares}</span>}
                  {mention.engagement?.comments > 0 && <span>💬 {mention.engagement.comments}</span>}
                </div>
                <span>
                  {new Date(mention.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
