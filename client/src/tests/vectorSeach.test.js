import { describe, it, expect } from '@jest/globals';
import { cosineSimilarity } from '../src/services/vectorSearch.js';

describe('Vector Search', () => {
  it('should calculate cosine similarity correctly', () => {
    const a = [1, 0, 0];
    const b = [1, 0, 0];
    expect(cosineSimilarity(a, b)).toBeCloseTo(1, 5);
  });

  it('should return 0 for orthogonal vectors', () => {
    const a = [1, 0, 0];
    const b = [0, 1, 0];
    expect(cosineSimilarity(a, b)).toBeCloseTo(0, 5);
  });

  it('should handle empty vectors', () => {
    const a = [];
    const b = [];
    expect(cosineSimilarity(a, b)).toBe(0);
  });

  it('should handle different length vectors', () => {
    const a = [1, 2];
    const b = [1, 2, 3];
    expect(cosineSimilarity(a, b)).toBe(0);
  });
});
