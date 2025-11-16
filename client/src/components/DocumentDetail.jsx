import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { documentsAPI } from '../api.js';
import { formatDistanceToNow } from 'date-fns';

export default function DocumentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDocument = async () => {
      try {
        const response = await documentsAPI.getDocument(id);
        setDocument(response.data);
      } catch (err) {
        console.error('Failed to load document:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDocument();
  }, [id]);

  const handleDownload = async () => {
    try {
      const response = await documentsAPI.downloadDocument(id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', document.originalName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      console.error('Download failed:', err);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this document?')) return;

    try {
      await documentsAPI.deleteDocument(id);
      navigate('/');
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p>Document not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="text-gray-600 hover:text-gray-900 text-2xl"
          >
            ← Back
          </button>
          <div className="flex gap-2">
            <button
              onClick={handleDownload}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-medium"
            >
              ⬇️ Download
            </button>
            <button
              onClick={handleDelete}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium"
            >
              🗑️ Delete
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">{document.originalName}</h1>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div>
              <p className="text-sm text-gray-500">Type</p>
              <p className="font-medium text-gray-900">{document.fileType.toUpperCase()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Status</p>
              <p className="font-medium text-gray-900">{document.processingStatus}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Uploaded</p>
              <p className="font-medium text-gray-900">
                {formatDistanceToNow(new Date(document.createdAt), { addSuffix: true })}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Size</p>
              <p className="font-medium text-gray-900">{(document.size / 1024).toFixed(1)} KB</p>
            </div>
          </div>

          {document.metadata && (
            <div className="grid grid-cols-2 gap-4 mb-8 pb-8 border-b border-gray-200">
              {document.metadata.topic && (
                <div>
                  <p className="text-sm text-gray-500">Topic</p>
                  <p className="font-medium text-gray-900">{document.metadata.topic}</p>
                </div>
              )}
              {document.metadata.team && (
                <div>
                  <p className="text-sm text-gray-500">Team</p>
                  <p className="font-medium text-gray-900">{document.metadata.team}</p>
                </div>
              )}
              {document.metadata.docType && (
                <div>
                  <p className="text-sm text-gray-500">Document Type</p>
                  <p className="font-medium text-gray-900">{document.metadata.docType}</p>
                </div>
              )}
            </div>
          )}

          {document.summary && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Summary</h2>
              <p className="text-gray-700">{document.summary}</p>
            </div>
          )}

          {document.textContent && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Content</h2>
              <div className="bg-gray-50 p-6 rounded-lg text-gray-700 whitespace-pre-wrap max-h-96 overflow-auto scrollbar-hide">
                {document.textContent.substring(0, 2000)}
                {document.textContent.length > 2000 && '...'}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
