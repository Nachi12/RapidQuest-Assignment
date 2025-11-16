import express from 'express';
import { Document } from '../models/Document.js';
import { Mention } from '../models/Mention.js';
import { vectorSearch } from '../services/vectorSearch.js';
import { getEmbedding } from '../services/embeddings.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

// Keyword search
router.get('/keyword', async (req, res, next) => {
  try {
    const { q, team, topic, type, page = 1, limit = 20 } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Query parameter required' });
    }

    const query = {
      processingStatus: 'completed',
      $text: { $search: q },
    };

    if (team) query['metadata.team'] = team;
    if (topic) query['metadata.topic'] = topic;
    if (type) query.fileType = type;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const documents = await Document.find(query)
      .skip(skip)
      .limit(parseInt(limit, 10))
      .populate('uploadedBy', 'username email')
      .lean();

    const total = await Document.countDocuments(query);

    res.json({
      results: documents.map((doc) => ({
        ...doc,
        preview: doc.textContent.substring(0, 400),
      })),
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (err) {
    logger.error('Keyword search error:', err);
    next(err);
  }
});

// Semantic search
router.post('/semantic', async (req, res, next) => {
  try {
    const { query, k = 10, team, topic, type, page = 1 } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query required' });
    }

    // Get query embedding
    let queryVector;
    try {
      queryVector = await getEmbedding(query);
    } catch (err) {
      logger.warn('Failed to get embedding, using local search:', err.message);
      // Fallback to keyword search
      return res.json({
        results: [],
        message: 'Embedding service unavailable, try keyword search',
      });
    }

    // Build filter
    const filter = { processingStatus: 'completed', vector: { $exists: true } };
    if (team) filter['metadata.team'] = team;
    if (topic) filter['metadata.topic'] = topic;
    if (type) filter.fileType = type;

    // Vector search
    const results = await vectorSearch(queryVector, filter, k, parseInt(page, 10));

    res.json({
      results: results.map((doc) => ({
        ...doc,
        preview: doc.textContent.substring(0, 400),
      })),
      totalCount: results.length,
    });
  } catch (err) {
    logger.error('Semantic search error:', err);
    next(err);
  }
});

// Brand mentions search
router.get('/mentions', async (req, res, next) => {
  try {
    const { brand, page = 1, limit = 20 } = req.query;

    if (!brand) {
      return res.status(400).json({ error: 'Brand parameter required' });
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const mentions = await Mention.find({ brand: new RegExp(brand, 'i') })
      .populate('documentId', 'originalName fileType')
      .skip(skip)
      .limit(parseInt(limit, 10))
      .sort({ createdAt: -1 })
      .lean();

    const total = await Mention.countDocuments({ brand: new RegExp(brand, 'i') });

    res.json({
      mentions,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
      },
    });
  } catch (err) {
    logger.error('Mentions search error:', err);
    next(err);
  }
});

export default router;
