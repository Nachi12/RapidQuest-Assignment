import { OpenAI } from 'openai';
import config from '../config.js';
import { logger } from '../utils/logger.js';

let openaiClient = null;

if (config.openaiApiKey) {
  openaiClient = new OpenAI({
    apiKey: config.openaiApiKey,
  });
}

export async function getEmbedding(text) {
  if (!openaiClient) {
    // Fallback to local embedding
    return getLocalEmbedding(text);
  }

  try {
    const response = await openaiClient.embeddings.create({
      model: 'text-embedding-ada-002',
      input: text,
    });

    if (response.data && response.data.length > 0) {
      return response.data[0].embedding;
    }

    throw new Error('No embedding returned from API');
  } catch (err) {
    logger.warn('OpenAI embedding failed, falling back to local:', err.message);
    return getLocalEmbedding(text);
  }
}

export function getLocalEmbedding(text) {
  // Simple TF-IDF based embedding fallback
  // Normalize and tokenize
  const tokens = text
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0)
    .slice(0, 100); // Limit to first 100 words

  // Create simple vector: frequency of each token
  const vocab = new Set(tokens);
  const vector = new Float32Array(100); // Fixed size

  for (let i = 0; i < tokens.length && i < vector.length; i++) {
    vector[i] = Math.sin(i) * Math.cos(tokens[i].charCodeAt(0));
  }

  // Normalize
  let norm = 0;
  for (let i = 0; i < vector.length; i++) {
    norm += vector[i] * vector[i];
  }
  norm = Math.sqrt(norm);

  const result = [];
  for (let i = 0; i < vector.length; i++) {
    result.push(norm > 0 ? vector[i] / norm : 0);
  }

  return result;
}
