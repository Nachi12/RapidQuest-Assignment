import React from 'react';
import { formatDistanceToNow } from 'date-fns';

export default function PreviewPanel({ document, onViewDetails }) {
  return (
    <div className="sticky top-20 bg-white rounded-lg border border-gray-200 p-6 space-y-4">
      <div>
        <h3 className="font-semibold text-gray-900 mb-2">Preview</h3>
        <div className="bg-gray-50 p-4 rounded text-sm text-gray-600 max-h-48 overflow-auto scrollbar-hide">
          {document.preview || 'No preview available'}
        </div>
      </div>

      <div className="space-y-2 border-t pt-4">
        <div>
          <p className="text-xs text-gray-500 uppercase">File Type</p>
          <p className="font-medium text-gray-900">{document.fileType.toUpperCase()}</p>
        </div>

        {document.metadata?.topic && (
          <div>
            <p className="text-xs text-gray-500 uppercase">Topic</p>
            <p className="font-medium text-gray-900">{document.metadata.topic}</p>
          </div>
        )}

        {document.metadata?.team && (
          <div>
            <p className="text-xs text-gray-500 uppercase">Team</p>
            <p className="font-medium text-gray-900">{document.metadata.team}</p>
          </div>
        )}

        <div>
          <p className="text-xs text-gray-500 uppercase">Uploaded</p>
          <p className="font-medium text-gray-900">
            {formatDistanceToNow(new Date(document.createdAt), { addSuffix: true })}
          </p>
        </div>
      </div>

      <button
        onClick={onViewDetails}
        className="w-full bg-brand-600 hover:bg-brand-700 text-white font-medium py-2 rounded-lg transition"
      >
        View Details →
      </button>
    </div>
  );
}
