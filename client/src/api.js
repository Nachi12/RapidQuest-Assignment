import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  register: (username, email, password, team) =>
    api.post('/auth/register', { username, email, password, team }),
};

export const uploadAPI = {
  uploadDocument: (file, metadata) => {
    const formData = new FormData();
    formData.append('file', file);
    if (metadata) {
      Object.keys(metadata).forEach((key) => {
        formData.append(key, metadata[key]);
      });
    }
    return api.post('/upload/document', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        return percentCompleted;
      },
    });
  },

  uploadBatch: (files, metadata) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    if (metadata) {
      Object.keys(metadata).forEach((key) => {
        formData.append(key, metadata[key]);
      });
    }
    return api.post('/upload/batch', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const searchAPI = {
  keywordSearch: (query, filters = {}, page = 1, limit = 20) =>
    api.get('/search/keyword', {
      params: { q: query, ...filters, page, limit },
    }),

  semanticSearch: (query, k = 10, filters = {}) =>
    api.post('/search/semantic', {
      query,
      k,
      ...filters,
    }),

  searchMentions: (brand, page = 1, limit = 20) =>
    api.get('/search/mentions', {
      params: { brand, page, limit },
    }),
};

export const documentsAPI = {
  getDocuments: (filters = {}, page = 1, limit = 20) =>
    api.get('/documents', {
      params: { ...filters, page, limit },
    }),

  getDocument: (id) => api.get(`/documents/${id}`),

  deleteDocument: (id) => api.delete(`/documents/${id}`),

  downloadDocument: (id) => api.get(`/documents/${id}/download`, { responseType: 'blob' }),
};

export const alertsAPI = {
  getAlerts: (filters = {}, page = 1, limit = 20) =>
    api.get('/alerts', {
      params: { ...filters, page, limit },
    }),

  acknowledgeAlert: (id) => api.put(`/alerts/${id}/acknowledge`),
};

export default api;
