export function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

export function validateFilename(filename) {
  // Remove path traversal attempts
  const sanitized = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  return sanitized;
}

export function validateFileSize(sizeBytes, maxSizeBytes) {
  return sizeBytes <= maxSizeBytes;
}

export function validateMimeType(mimeType, allowed = []) {
  return allowed.length === 0 || allowed.includes(mimeType);
}
