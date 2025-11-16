import { BrandMention } from '../models/BrandMention.js';
import { logger } from '../utils/logger.js';

// Simulated data for demo/testing
const mockBrands = ['TechCorp', 'InnovateLabs', 'FutureBrand', 'CloudSync'];

const mockSources = {
  twitter: {
    positive: [
      'Just got my new {brand} product - absolutely amazing! #love',
      '{brand} customer service is outstanding! Resolved issue in minutes.',
      'Best purchase ever! {brand} exceeds expectations every time.',
      'The quality from {brand} is unbeatable. Highly recommend!',
      '{brand} just launched the coolest feature. Game changer! 🎉',
    ],
    negative: [
      'Disappointed with {brand}. Product broke after 2 weeks.',
      '{brand} support is non-existent. Very frustrated.',
      'Overpriced and underperforming. Not worth it.',
      '{brand} keeps raising prices. Need to find alternatives.',
      'Terrible experience with {brand} customer service.',
    ],
    neutral: [
      '{brand} announced new pricing updates today.',
      '{brand} releases quarterly report showing growth.',
      'New {brand} product lineup coming next month.',
      '{brand} partnership with tech giant announced.',
      'Industry analyst reviews {brand} performance.',
    ],
  },
  reddit: {
    positive: [
      'Anyone else love {brand}? Best decision ever.',
      '{brand} really nailed this. Quality is top tier.',
      'Been using {brand} for years. Never disappointed.',
      'The new {brand} update is fantastic!',
      '{brand} support actually cares. Great company.',
    ],
    negative: [
      'Avoid {brand}. Too many issues.',
      '{brand} quality has gone downhill lately.',
      'Switched from {brand} to competitor. Much happier.',
      'Can\'t believe how expensive {brand} is now.',
      '{brand} just lost a customer over poor service.',
    ],
    neutral: [
      'Anyone considering {brand}? Thoughts?',
      '{brand} pricing discussion thread',
      'Comparing {brand} vs competitors',
      '{brand} usage statistics for 2024',
      'New {brand} feature discussion',
    ],
  },
  news: {
    positive: [
      '{brand} wins industry award for innovation',
      '{brand} reports record profits this quarter',
      'Market analysts praise {brand} expansion strategy',
      '{brand} CEO recognized as business leader of year',
      '{brand} launches groundbreaking new service',
    ],
    negative: [
      '{brand} faces regulatory investigation',
      '{brand} stock price drops amid competition',
      'Class action lawsuit filed against {brand}',
      '{brand} executive ousted over scandal',
      'Major data breach at {brand} impacts millions',
    ],
    neutral: [
      '{brand} announces quarterly earnings',
      '{brand} opens new headquarters location',
      'Industry report ranks {brand} in top 10',
      '{brand} partnership strengthens market position',
      'Analyst note: {brand} guidance updated',
    ],
  },
};

const topicKeywords = {
  pricing: ['price', 'expensive', 'cheap', 'cost', 'afford', 'deal', 'discount'],
  delivery: ['delivery', 'shipping', 'fast', 'slow', 'late', 'arrive', 'package'],
  quality: ['quality', 'durable', 'break', 'defect', 'excellent', 'poor', 'premium'],
  support: ['support', 'service', 'help', 'respond', 'customer', 'care', 'assist'],
  praise: ['amazing', 'love', 'great', 'best', 'excellent', 'fantastic', 'awesome'],
};

export async function generateMockMention(brand = null) {
  const selectedBrand = brand || mockBrands[Math.floor(Math.random() * mockBrands.length)];
  const sources = Object.keys(mockSources);
  const source = sources[Math.floor(Math.random() * sources.length)];
  const sentiments = ['positive', 'negative', 'neutral'];
  const sentiment = sentiments[Math.floor(Math.random() * sentiments.length)];

  const sourceTexts = mockSources[source][sentiment];
  const text = sourceTexts[Math.floor(Math.random() * sourceTexts.length)].replace(
    /{brand}/g,
    selectedBrand
  );

  // Determine topics based on text
  const topics = [];
  for (const [topic, keywords] of Object.entries(topicKeywords)) {
    if (keywords.some((kw) => text.toLowerCase().includes(kw))) {
      topics.push(topic);
    }
  }

  const mention = new BrandMention({
    brand: selectedBrand,
    text,
    source,
    sourceUrl: `https://${source}.com/example`,
    sentiment,
    sentimentScore: sentiment === 'positive' ? 0.7 : sentiment === 'negative' ? -0.7 : 0,
    confidence: 0.85 + Math.random() * 0.15,
    topics: topics.length > 0 ? topics : ['general'],
    engagement: {
      likes: Math.floor(Math.random() * 1000),
      shares: Math.floor(Math.random() * 500),
      comments: Math.floor(Math.random() * 200),
      retweets: Math.floor(Math.random() * 300),
    },
    author: `user_${Math.floor(Math.random() * 10000)}`,
    isProcessed: true,
  });

  return await mention.save();
}

export async function generateBatchMentions(count = 10, brand = null) {
  const mentions = [];
  for (let i = 0; i < count; i++) {
    const mention = await generateMockMention(brand);
    mentions.push(mention);
  }
  logger.info(`Generated ${count} mock mentions`);
  return mentions;
}

export async function clearOldMentions(hoursAgo = 24) {
  const cutoff = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
  const result = await BrandMention.deleteMany({ createdAt: { $lt: cutoff } });
  logger.info(`Cleared ${result.deletedCount} old mentions`);
  return result;
}
