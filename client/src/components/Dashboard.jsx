import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import SearchBar from "./SearchBar.jsx";
import ResultsGrid from "./ResultsGrid.jsx";
import PreviewPanel from "./PreviewPanel.jsx";
import UploadFlow from "./UploadFlow.jsx";
import AlertsPanel from "./AlertsPanel.jsx";
import FilterPanel from "./FilterPanel.jsx";
import { searchAPI, documentsAPI } from "../api.js";
import { subscribeToAlerts, unsubscribeFromAlerts } from "../socket.js";

export default function Dashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchMode, setSearchMode] = useState("keyword"); // 'keyword' or 'semantic'
  const [filters, setFilters] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [query, setQuery] = useState("");
  const [pagination, setPagination] = useState({ page: 1, limit: 20 });

  // Subscribe to alerts
  useEffect(() => {
    subscribeToAlerts((alert) => {
      setAlerts((prev) => [alert, ...prev]);
    });

    return () => unsubscribeFromAlerts();
  }, []);

  const performSearch = useCallback(
    async (searchQuery, page = 1) => {
      if (!searchQuery.trim()) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        let response;
        if (searchMode === "keyword") {
          response = await searchAPI.keywordSearch(
            searchQuery,
            filters,
            page,
            pagination.limit
          );
          setResults(response.data.results);
          setPagination({
            page,
            limit: pagination.limit,
            total: response.data.pagination.total,
            pages: response.data.pagination.pages,
          });
        } else {
          response = await searchAPI.semanticSearch(searchQuery, 10, filters);
          setResults(response.data.results);
        }
      } catch (err) {
        console.error("Search error:", err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [searchMode, filters, pagination.limit]
  );

  const loadAllDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const response = await documentsAPI.getDocuments(
        filters,
        pagination.page,
        pagination.limit
      );
      setResults(response.data.documents);
      setPagination({
        page: pagination.page,
        limit: pagination.limit,
        total: response.data.pagination.total,
        pages: response.data.pagination.pages,
      });
    } catch (err) {
      console.error("Load error:", err);
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.page, pagination.limit]);

  useEffect(() => {
    if (!query.trim()) {
      loadAllDocuments();
    }
  }, [filters, pagination.page]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center">
            

            <h1 className="text-2xl font-bold text-brand-900">BrandPulse</h1>
            <span className="ml-4 text-gray-600">{user?.username}</span>
          </div>
          <button
              onClick={() => navigate("/mentions")}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-black rounded-lg font-medium transition"
            >
              📊 Mentions Tracker
            </button>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowAlerts(!showAlerts)}
              className="relative p-2 text-gray-600 hover:text-brand-600"
            >
              🔔
              {alerts.length > 0 && (
                <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {alerts.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setShowUpload(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
            >
              ⬆️ Upload
            </button>
            <button
              onClick={onLogout}
              className="px-4 py-2 text-gray-700 hover:text-brand-600 font-medium transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          <div className="lg:col-span-3">
            <SearchBar
              query={query}
              onQueryChange={setQuery}
              onSearch={(q) => performSearch(q, 1)}
              searchMode={searchMode}
              onSearchModeChange={setSearchMode}
              loading={loading}
            />
          </div>
          <FilterPanel filters={filters} onFiltersChange={setFilters} />
        </div>

        {/* Alerts Panel */}
        {showAlerts && (
          <AlertsPanel alerts={alerts} onClose={() => setShowAlerts(false)} />
        )}

        {/* Upload Modal */}
        {showUpload && (
          <UploadFlow
            onClose={() => setShowUpload(false)}
            onUploadComplete={() => {
              setShowUpload(false);
              loadAllDocuments();
            }}
          />
        )}

        {/* Results and Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ResultsGrid
              results={results}
              loading={loading}
              selectedDocument={selectedDocument}
              onSelectDocument={setSelectedDocument}
              pagination={pagination}
              onPageChange={(page) => {
                if (query.trim()) {
                  performSearch(query, page);
                } else {
                  setPagination((prev) => ({ ...prev, page }));
                }
              }}
            />
          </div>
          {selectedDocument && (
            <div className="lg:col-span-1">
              <PreviewPanel
                document={selectedDocument}
                onViewDetails={() =>
                  navigate(`/document/${selectedDocument._id}`)
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
