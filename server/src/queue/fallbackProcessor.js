import { Document } from '../models/Document.js';
import { extractTextFromFile } from '../services/extractor.js';
import { getEmbedding } from '../services/embeddings.js';
import { categorizeDocument } from '../services/categorizer.js';
import { analyzeSentiment } from '../services/sentiment.js';
import { logger } from '../utils/logger.js';

export async function processDocumentFallback(documentId) {
  try {
    const document = await Document.findById(documentId);

    if (!document) {
      throw new Error('Document not found');
    }

    logger.info('Processing document (fallback):', document.originalName);

    // Update status
    document.processingStatus = 'processing';
    await document.save();

    // Extract text
    const textContent = await extractTextFromFile(document.filePath, document.fileType);
    document.textContent = textContent;
    document.preview = textContent.substring(0, 400);

    // Get embedding
    const vector = await getEmbedding(textContent);
    document.vector = vector;

    // Categorize
    const categories = await categorizeDocument(textContent);
    document.metadata = {
      ...document.metadata,
      ...categories,
    };

    // Analyze sentiment (not used in this context but available)
    await analyzeSentiment(textContent);

    // Generate summary
    document.summary = textContent.substring(0, 200) + '...';

    // Mark as completed
    document.processingStatus = 'completed';
    await document.save();

    logger.info('Document processed (fallback):', document.originalName);
    return { success: true, documentId };
  } catch (err) {
    logger.error('Fallback processing error:', err);

    // Update document with error
    const document = await Document.findById(documentId);
    if (document) {
      document.processingStatus = 'failed';
      document.processingError = err.message;
      await document.save();
    }

    throw err;
  }
}
