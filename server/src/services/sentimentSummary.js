import { BrandMention } from '../models/BrandMention.js';
import { logger } from '../utils/logger.js';

export async function getSentimentSummary(brand, hoursBack = 24) {
  try {
    const cutoff = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

    const summary = await BrandMention.aggregate([
      {
        $match: {
          brand,
          createdAt: { $gte: cutoff },
        },
      },
      {
        $group: {
          _id: '$sentiment',
          count: { $sum: 1 },
          avgEngagement: { $avg: { $add: ['$engagement.likes', '$engagement.shares'] } },
        },
      },
    ]);

    const result = {
      brand,
      positive: 0,
      neutral: 0,
      negative: 0,
      total: 0,
      trend: 'stable',
    };

    for (const item of summary) {
      if (item._id === 'positive') result.positive = item.count;
      if (item._id === 'neutral') result.neutral = item.count;
      if (item._id === 'negative') result.negative = item.count;
    }

    result.total = result.positive + result.neutral + result.negative;

    // Calculate trend
    const previousCutoff = new Date(cutoff.getTime() - hoursBack * 60 * 60 * 1000);
    const previousPositive = await BrandMention.countDocuments({
      brand,
      sentiment: 'positive',
      createdAt: { $gte: previousCutoff, $lt: cutoff },
    });

    if (result.positive > previousPositive * 1.1) result.trend = 'up';
    if (result.positive < previousPositive * 0.9) result.trend = 'down';

    return result;
  } catch (err) {
    logger.error('Sentiment summary error:', err);
    throw err;
  }
}

export async function getMultiBrandSentiment(hoursBack = 24) {
  try {
    const cutoff = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

    const brands = await BrandMention.distinct('brand', {
      createdAt: { $gte: cutoff },
    });

    const summaries = [];
    for (const brand of brands) {
      const summary = await getSentimentSummary(brand, hoursBack);
      summaries.push(summary);
    }

    return summaries;
  } catch (err) {
    logger.error('Multi-brand sentiment error:', err);
    throw err;
  }
}
