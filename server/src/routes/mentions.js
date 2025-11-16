import express from 'express';
import { BrandMention } from '../models/BrandMention.js';
import { Alert } from '../models/Alert.js';
import { jwtMiddleware } from '../utils/jwt.js';
import { getSentimentSummary, getMultiBrandSentiment } from '../services/sentimentSummary.js';
import { clusterByTopic, getTopicsForAllBrands } from '../services/topicCluster.js';
import { detectSpikes, detectAllSpikes } from '../services/spikeDetector.js';
import { generateMockMention, generateBatchMentions } from '../services/mentionGenerator.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

// Get all mentions with filters
router.get('/', jwtMiddleware, async (req, res, next) => {
  try {
    const { brand, sentiment, source, topic, search, page = 1, limit = 50 } = req.query;

    const query = {};
    if (brand) query.brand = brand;
    if (sentiment) query.sentiment = sentiment;
    if (source) query.source = source;
    if (topic) query.topics = topic;
    if (search) {
      query.$text = { $search: search };
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const mentions = await BrandMention.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit, 10))
      .lean();

    const total = await BrandMention.countDocuments(query);

    res.json({
      mentions,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (err) {
    logger.error('Get mentions error:', err);
    next(err);
  }
});

// Get sentiment summary for a brand
router.get('/sentiment/:brand', jwtMiddleware, async (req, res, next) => {
  try {
    const { brand } = req.params;
    const { hoursBack = 24 } = req.query;

    const summary = await getSentimentSummary(brand, parseInt(hoursBack, 10));

    res.json(summary);
  } catch (err) {
    logger.error('Sentiment summary error:', err);
    next(err);
  }
});

// Get sentiment summary for all brands
router.get('/sentiment-all', jwtMiddleware, async (req, res, next) => {
  try {
    const { hoursBack = 24 } = req.query;

    const summaries = await getMultiBrandSentiment(parseInt(hoursBack, 10));

    res.json(summaries);
  } catch (err) {
    logger.error('Multi-brand sentiment error:', err);
    next(err);
  }
});

// Get topic clusters for a brand
router.get('/topics/:brand', jwtMiddleware, async (req, res, next) => {
  try {
    const { brand } = req.params;
    const { hoursBack = 24 } = req.query;

    const clusters = await clusterByTopic(brand, parseInt(hoursBack, 10));

    res.json(clusters);
  } catch (err) {
    logger.error('Topic clustering error:', err);
    next(err);
  }
});

// Get mention count time-series
router.get('/timeseries/:brand', jwtMiddleware, async (req, res, next) => {
  try {
    const { brand } = req.params;
    const { intervalMinutes = 60, periods = 24 } = req.query;

    const interval = parseInt(intervalMinutes, 10);
    const numPeriods = parseInt(periods, 10);
    const now = new Date();

    const timeseries = [];

    for (let i = numPeriods - 1; i >= 0; i--) {
      const periodStart = new Date(now.getTime() - (i + 1) * interval * 60 * 1000);
      const periodEnd = new Date(now.getTime() - i * interval * 60 * 1000);

      const [total, positive, negative, neutral] = await Promise.all([
        BrandMention.countDocuments({
          brand,
          createdAt: { $gte: periodStart, $lt: periodEnd },
        }),
        BrandMention.countDocuments({
          brand,
          sentiment: 'positive',
          createdAt: { $gte: periodStart, $lt: periodEnd },
        }),
        BrandMention.countDocuments({
          brand,
          sentiment: 'negative',
          createdAt: { $gte: periodStart, $lt: periodEnd },
        }),
        BrandMention.countDocuments({
          brand,
          sentiment: 'neutral',
          createdAt: { $gte: periodStart, $lt: periodEnd },
        }),
      ]);

      timeseries.push({
        timestamp: periodEnd.toISOString(),
        total,
        positive,
        negative,
        neutral,
      });
    }

    res.json({
      brand,
      intervalMinutes: interval,
      data: timeseries,
    });
  } catch (err) {
    logger.error('Timeseries error:', err);
    next(err);
  }
});

// Search mentions
router.get('/search', jwtMiddleware, async (req, res, next) => {
  try {
    const { q, brand, sentiment, source, topic, page = 1, limit = 50 } = req.query;

    const query = {};
    if (q) query.$text = { $search: q };
    if (brand) query.brand = brand;
    if (sentiment) query.sentiment = sentiment;
    if (source) query.source = source;
    if (topic) query.topics = topic;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const mentions = await BrandMention.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit, 10))
      .lean();

    const total = await BrandMention.countDocuments(query);

    res.json({
      mentions,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
      },
    });
  } catch (err) {
    logger.error('Mention search error:', err);
    next(err);
  }
});

// Get all brands
router.get('/brands/list', jwtMiddleware, async (req, res, next) => {
  try {
    const brands = await BrandMention.distinct('brand').sort();

    res.json({ brands });
  } catch (err) {
    logger.error('Get brands error:', err);
    next(err);
  }
});

// Get spike alerts
router.get('/alerts', jwtMiddleware, async (req, res, next) => {
  try {
    const { brand, page = 1, limit = 20 } = req.query;

    const query = { alertType: 'spike' };
    if (brand) query.brand = brand;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const alerts = await Alert.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit, 10))
      .lean();

    const total = await Alert.countDocuments(query);

    res.json({
      alerts,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
      },
    });
  } catch (err) {
    logger.error('Get alerts error:', err);
    next(err);
  }
});

// DEMO: Generate mock mentions
router.post('/generate-demo/:count', jwtMiddleware, async (req, res, next) => {
  try {
    const { count } = req.params;
    const { brand } = req.body;

    const mentions = await generateBatchMentions(parseInt(count, 10), brand || null);

    res.json({
      generated: mentions.length,
      mentions,
    });
  } catch (err) {
    logger.error('Generate demo error:', err);
    next(err);
  }
});

// DEMO: Generate single mock mention
router.post('/generate-one', jwtMiddleware, async (req, res, next) => {
  try {
    const { brand } = req.body;

    const mention = await generateMockMention(brand || null);

    res.json(mention);
  } catch (err) {
    logger.error('Generate one error:', err);
    next(err);
  }
});

export default router;
