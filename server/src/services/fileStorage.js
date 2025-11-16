import fs from 'fs';
import path from 'path';
import config from '../config.js';
import { logger } from '../utils/logger.js';

export function getStorageMode() {
  return config.storageMode;
}

export function ensureUploadDir() {
  if (config.storageMode === 'fs' && !fs.existsSync(config.uploadDir)) {
    fs.mkdirSync(config.uploadDir, { recursive: true });
    logger.info('Upload directory created:', config.uploadDir);
  }
}

export function deleteFile(filePath) {
  if (!filePath) return;

  try {
    if (config.storageMode === 'fs' && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      logger.info('File deleted:', filePath);
    }
  } catch (err) {
    logger.error('Error deleting file:', err);
  }
}

export function getFileUrl(filename) {
  if (config.storageMode === 'fs') {
    return `/uploads/${filename}`;
  }
  return `/api/documents/${filename}/download`;
}
