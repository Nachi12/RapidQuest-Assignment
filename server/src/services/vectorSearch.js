import { Document } from '../models/Document.js';
import { logger } from '../utils/logger.js';

export function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (normA * normB);
}

export async function vectorSearch(queryVector, filter = {}, k = 10, page = 1) {
  try {
    const skip = (page - 1) * k;

    // Fetch all documents matching filter (no native vector search in MongoDB without Atlas)
    const documents = await Document.find(filter)
      .select('originalName fileType textContent vector metadata uploadedBy createdAt')
      .lean();

    // Compute similarity for each document
    const scored = documents
      .map((doc) => {
        if (!doc.vector || !Array.isArray(doc.vector)) {
          return { ...doc, similarity: 0 };
        }
        const similarity = cosineSimilarity(queryVector, doc.vector);
        return { ...doc, similarity };
      })
      .filter((doc) => doc.similarity > 0)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(skip, skip + k);

    return scored;
  } catch (err) {
    logger.error('Vector search error:', err);
    throw err;
  }
}
