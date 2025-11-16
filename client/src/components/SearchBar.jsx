import React, { useState, useEffect } from 'react';

export default function SearchBar({
  query,
  onQueryChange,
  onSearch,
  searchMode,
  onSearchModeChange,
  loading,
}) {
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      if (query.trim()) {
        onSearch(query);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, onSearch]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <input
          type="text"
          placeholder="Search documents, brands, or topics..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          className="w-full px-4 py-3 pl-12 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
        />
        <span className="absolute left-4 top-3 text-2xl">🔍</span>
        {loading && <span className="absolute right-4 top-3 animate-spin">⏳</span>}
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => onSearchModeChange('keyword')}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            searchMode === 'keyword'
              ? 'bg-blue-600 text-white'
              : 'bg-blue-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Keyword
        </button>
        <button
          onClick={() => onSearchModeChange('semantic')}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            searchMode === 'semantic'
              ? 'bg-blue-600 text-white'
              : 'bg-blue-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Semantic
        </button>
      </div>
    </div>
  );
}
