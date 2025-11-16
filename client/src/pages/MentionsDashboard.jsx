import React, { useState, useEffect } from 'react';
import BrandSelector from '../components/BrandSelector.jsx';
import SentimentSummary from '../components/SentimentSummary.jsx';
import MentionsChart from '../components/MentionsChart.jsx';
import TopicClusters from '../components/TopicClusters.jsx';
import MentionsFeed from '../components/MentionsFeed.jsx';
import AlertNotification from '../components/AlertNotification.jsx';

export default function MentionsDashboard() {
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [hoursBack, setHoursBack] = useState(24);
  const [intervalMinutes, setIntervalMinutes] = useState(60);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-brand-900">📊 Brand Mention Tracker</h1>
          <div className="flex items-center gap-4">
            <AlertNotification brand={selectedBrand} />
            <a href="/" className="text-gray-600 hover:text-brand-600 font-medium">
              Back to Dashboard
            </a>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Controls */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <BrandSelector selectedBrand={selectedBrand} onBrandChange={setSelectedBrand} />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Time Range</label>
              <select
                value={hoursBack}
                onChange={(e) => setHoursBack(parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-600"
              >
                <option value={1}>Last 1 Hour</option>
                <option value={6}>Last 6 Hours</option>
                <option value={24}>Last 24 Hours</option>
                <option value={72}>Last 3 Days</option>
                <option value={168}>Last Week</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Chart Interval</label>
              <select
                value={intervalMinutes}
                onChange={(e) => setIntervalMinutes(parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-600"
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>1 hour</option>
                <option value={360}>6 hours</option>
              </select>
            </div>
          </div>
        </div>

        {selectedBrand && (
          <>
            {/* Sentiment Summary Cards */}
            <div className="mb-8">
              <SentimentSummary brand={selectedBrand} hoursBack={hoursBack} />
            </div>

            {/* Mentions Chart */}
            <div className="mb-8">
              <MentionsChart
                brand={selectedBrand}
                intervalMinutes={intervalMinutes}
                periods={Math.ceil(hoursBack / (intervalMinutes / 60))}
              />
            </div>

            {/* Topic Clusters */}
            <div className="mb-8">
              <TopicClusters brand={selectedBrand} hoursBack={hoursBack} />
            </div>
          </>
        )}

        {/* Mentions Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">📢 Live Mention Feed</h2>
              <MentionsFeed brand={selectedBrand} limit={30} />
            </div>
          </div>

          <div>
            <div className="bg-white rounded-lg border border-gray-200 p-6 sticky top-20">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">ℹ️ Dashboard Info</h3>
              <div className="space-y-3 text-sm text-gray-600">
                <div>
                  <p className="font-medium text-gray-900">Selected Brand</p>
                  <p>{selectedBrand || 'None selected'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-900">Time Range</p>
                  <p>Last {hoursBack} hours</p>
                </div>
                <div>
                  <p className="font-medium text-gray-900">Auto-Refresh</p>
                  <p>Every 30 seconds</p>
                </div>
                <div className="pt-4 border-t border-gray-200">
                  <p className="font-medium text-gray-900 mb-2">Features</p>
                  <ul className="space-y-1 text-xs">
                    <li>✅ Real-time spike detection</li>
                    <li>✅ Sentiment analysis</li>
                    <li>✅ Topic clustering</li>
                    <li>✅ Time-series charts</li>
                    <li>✅ Live mention stream</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
