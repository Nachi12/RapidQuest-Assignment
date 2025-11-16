import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import config from '../config.js';
import { Document } from '../models/Document.js';
import { extractTextFromFile } from '../services/extractor.js';
import { getEmbedding } from '../services/embeddings.js';
import { categorizeDocument } from '../services/categorizer.js';
import { analyzeSentiment } from '../services/sentiment.js';
import { logger } from '../utils/logger.js';

let processingQueue = null;
let worker = null;
let redis = null;

export async function initializeQueue() {
  try {
    redis = new Redis(config.redisUrl);

    processingQueue = new Queue('document-processing', {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
      },
    });

    worker = new Worker('document-processing', processDocumentJob, {
      connection: redis,
      concurrency: 2,
    });

    worker.on('completed', (job) => {
      logger.info(`Job ${job.id} completed`);
    });

    worker.on('failed', (job, err) => {
      logger.error(`Job ${job.id} failed:`, err.message);
    });

    logger.info('Document processing queue initialized');
  } catch (err) {
    logger.error('Failed to initialize queue:', err);
    throw err;
  }
}

export async function addProcessingJob(documentId) {
  if (!processingQueue) {
    throw new Error('Queue not initialized');
  }

  const job = await processingQueue.add('process', { documentId });
  logger.info('Job added:', job.id, 'for document:', documentId);
  return job;
}

async function processDocumentJob(job) {
  const { documentId } = job.data;

  try {
    const document = await Document.findById(documentId);

    if (!document) {
      throw new Error('Document not found');
    }

    logger.info('Processing document:', document.originalName);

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

    // Analyze sentiment
    const sentiment = await analyzeSentiment(textContent);

    // Generate summary
    document.summary = textContent.substring(0, 200) + '...';

    // Mark as completed
    document.processingStatus = 'completed';
    await document.save();

    logger.info('Document processed:', document.originalName);
    return { success: true, documentId };
  } catch (err) {
    logger.error('Document processing error:', err);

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

export async function closeQueue() {
  if (worker) await worker.close();
  if (processingQueue) await processingQueue.close();
  if (redis) await redis.quit();
}
