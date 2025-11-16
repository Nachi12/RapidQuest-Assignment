import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import { extractTextFromPDF, extractTextFromDocx } from '../src/services/extractor.js';

describe('Text Extraction', () => {
  it('should have extraction functions defined', () => {
    expect(typeof extractTextFromPDF).toBe('function');
    expect(typeof extractTextFromDocx).toBe('function');
  });

  it('should handle missing files gracefully', async () => {
    try {
      await extractTextFromPDF('/nonexistent/file.pdf');
      expect(true).toBe(false); // Should throw
    } catch (err) {
      expect(err.message).toContain('Failed to extract');
    }
  });
});
