import { BrandMention } from '../models/BrandMention.js';
import { logger } from '../utils/logger.js';

const topicDefinitions = {
  pricing: {
    keywords: ['price', 'expensive', 'cheap', 'cost', 'afford', 'subscription', 'discount'],
    emoji: '💰',
  },
  delivery: {
    keywords: ['delivery', 'shipping', 'fast', 'slow', 'late', 'package', 'arrive'],
    emoji: '🚚',
  },
  quality: {
    keywords: ['quality', 'durable', 'defect', 'excellent', 'poor', 'premium', 'reliable'],
    emoji: '⭐',
  },
  support: {
    keywords: ['support', 'service', 'help', 'respond', 'customer', 'care', 'assist'],
    emoji: '🤝',
  },
  praise: {
    keywords: ['amazing', 'love', 'great', 'best', 'excellent', 'fantastic', 'awesome'],
    emoji: '👏',
  },
};

export async function clusterByTopic(brand, hoursBack = 24) {
  try {
    const cutoff = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

    const mentions = await BrandMention.find({
      brand,
      createdAt: { $gte: cutoff },
    }).lean();

    const clusters = {};

    // Initialize clusters
    for (const topic of Object.keys(topicDefinitions)) {
      clusters[topic] = {
        topic,
        emoji: topicDefinitions[topic].emoji,
        count: 0,
        positiveCount: 0,
        negativeCount: 0,
        neutralCount: 0,
        mentions: [],
      };
    }

    // Classify mentions
    for (const mention of mentions) {
      let assigned = false;

      // Check if mention has pre-assigned topics
      if (mention.topics && mention.topics.length > 0) {
        for (const topic of mention.topics) {
          if (clusters[topic]) {
            clusters[topic].count++;
            clusters[topic][`${mention.sentiment}Count`]++;
            clusters[topic].mentions.push(mention._id);
            assigned = true;
          }
        }
      }

      // If not assigned, use keyword matching
      if (!assigned) {
        for (const [topic, def] of Object.entries(topicDefinitions)) {
          if (def.keywords.some((kw) => mention.text.toLowerCase().includes(kw))) {
            clusters[topic].count++;
            clusters[topic][`${mention.sentiment}Count`]++;
            clusters[topic].mentions.push(mention._id);
            break;
          }
        }
      }
    }

    // Remove empty clusters and calculate sentiment distribution
    const result = {};
    for (const [topic, cluster] of Object.entries(clusters)) {
      if (cluster.count > 0) {
        result[topic] = {
          ...cluster,
          sentimentBreakdown: {
            positive: ((cluster.positiveCount / cluster.count) * 100).toFixed(1),
            neutral: ((cluster.neutralCount / cluster.count) * 100).toFixed(1),
            negative: ((cluster.negativeCount / cluster.count) * 100).toFixed(1),
          },
        };
      }
    }

    return result;
  } catch (err) {
    logger.error('Topic clustering error:', err);
    throw err;
  }
}

export async function getTopicsForAllBrands(hoursBack = 24) {
  try {
    const cutoff = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

    const brands = await BrandMention.distinct('brand', {
      createdAt: { $gte: cutoff },
    });

    const result = {};
    for (const brand of brands) {
      result[brand] = await clusterByTopic(brand, hoursBack);
    }

    return result;
  } catch (err) {
    logger.error('Multi-brand topic clustering error:', err);
    throw err;
  }
}
