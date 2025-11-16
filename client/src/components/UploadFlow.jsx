import React, { useState } from 'react';
import { uploadAPI } from '../api.js';

export default function UploadFlow({ onClose, onUploadComplete }) {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [metadata, setMetadata] = useState({
    team: '',
    project: '',
  });

  const handleFileSelect = (e) => {
    setFiles(Array.from(e.target.files));
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      alert('Please select at least one file');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      if (files.length === 1) {
        await uploadAPI.uploadDocument(files[0], metadata);
      } else {
        await uploadAPI.uploadBatch(files, metadata);
      }

      setProgress(100);
      setTimeout(() => {
        onUploadComplete();
      }, 500);
    } catch (err) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Upload Documents</h2>

        <div className="space-y-4">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-brand-600 transition">
            <input
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              id="file-input"
              accept=".pdf,.docx,.pptx,.jpg,.jpeg,.png,.txt"
              disabled={uploading}
            />
            <label
              htmlFor="file-input"
              className="cursor-pointer text-gray-600 hover:text-brand-600"
            >
              <p className="text-lg font-medium">Choose files or drag and drop</p>
              <p className="text-sm text-gray-500">PDF, DOCX, PPTX, images, or text</p>
            </label>
          </div>

          {files.length > 0 && (
            <div className="space-y-2">
              <p className="font-medium text-gray-900">{files.length} file(s) selected:</p>
              <ul className="text-sm text-gray-600 space-y-1">
                {files.map((file, idx) => (
                  <li key={idx} className="truncate">
                    📦 {file.name}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Team (optional)</label>
            <input
              type="text"
              placeholder="e.g., Marketing"
              value={metadata.team}
              onChange={(e) => setMetadata({ ...metadata, team: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-600"
              disabled={uploading}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Project (optional)</label>
            <input
              type="text"
              placeholder="e.g., Q4 Campaign"
              value={metadata.project}
              onChange={(e) => setMetadata({ ...metadata, project: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-600"
              disabled={uploading}
            />
          </div>

          {uploading && (
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <button
              onClick={onClose}
              disabled={uploading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleUpload}
              disabled={uploading || files.length === 0}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 transition"
            >
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
