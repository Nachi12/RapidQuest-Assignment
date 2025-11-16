import React from 'react';
import { formatDistanceToNow } from 'date-fns';

export default function ResultsGrid({
  results,
  loading,
  selectedDocument,
  onSelectDocument,
  pagination,
  onPageChange,
}) {
  const getFileIcon = (fileType) => {
    const icons = {
      pdf: '📄',
      docx: '📝',
      pptx: '🎯',
      image: '🖼️',
      text: '📋',
    };
    return icons[fileType] || '📦';
  };

  if (loading && results.length === 0) {
    return <div className="text-center py-12 text-gray-500">Searching...</div>;
  }

  if (!loading && results.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-lg">No documents found</p>
        <p className="text-sm">Try adjusting your search or upload new documents</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {results.map((doc) => (
        <div
          key={doc._id}
          onClick={() => onSelectDocument(doc)}
          className={`p-4 rounded-lg border-2 cursor-pointer transition ${
            selectedDocument?._id === doc._id
              ? 'border-brand-600 bg-brand-50'
              : 'border-gray-200 bg-white hover:border-brand-300'
          }`}
        >
          <div className="flex items-start gap-4">
            <span className="text-3xl mt-1">{getFileIcon(doc.fileType)}</span>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 truncate">{doc.originalName}</h3>
              <p className="text-sm text-gray-500 mt-1">
                {doc.metadata?.topic && `Topic: ${doc.metadata.topic}`}
                {doc.metadata?.team && ` • Team: ${doc.metadata.team}`}
              </p>
              <p className="text-sm text-gray-600 mt-2 line-clamp-2">{doc.preview}</p>
              <div className="flex items-center justify-between mt-3">
                <span className="inline-block bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded">
                  {doc.fileType.toUpperCase()}
                </span>
                <span className="text-xs text-gray-400">
                  {formatDistanceToNow(new Date(doc.createdAt), { addSuffix: true })}
                </span>
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          <button
            disabled={pagination.page === 1}
            onClick={() => onPageChange(pagination.page - 1)}
            className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"
          >
            ← Previous
          </button>
          <span className="px-4 py-2 text-gray-600">
            {pagination.page} / {pagination.pages}
          </span>
          <button
            disabled={pagination.page === pagination.pages}
            onClick={() => onPageChange(pagination.page + 1)}
            className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
