import { BrandMention } from '../models/BrandMention.js';
import { Alert } from '../models/Alert.js';
import { logger } from '../utils/logger.js';

export async function detectSpikes(brand, windowSizeMinutes = 60, threshold = 2.0) {
  try {
    const now = new Date();
    const periods = 10; // Check last 10 periods

    // Get mention counts for each period
    const counts = [];
    const periodData = [];

    for (let i = 0; i < periods; i++) {
      const periodStart = new Date(now.getTime() - (i + 1) * windowSizeMinutes * 60 * 1000);
      const periodEnd = new Date(now.getTime() - i * windowSizeMinutes * 60 * 1000);

      const count = await BrandMention.countDocuments({
        brand,
        createdAt: { $gte: periodStart, $lt: periodEnd },
      });

      counts.push(count);
      periodData.push({
        period: periodStart.toISOString(),
        count,
      });
    }

    // Calculate z-score for current period
    const currentCount = counts[0];
    const historicalCounts = counts.slice(1);

    const mean = historicalCounts.reduce((a, b) => a + b, 0) / historicalCounts.length;
    const variance =
      historicalCounts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / historicalCounts.length;
    const stdDev = Math.sqrt(variance);

    const zScore = stdDev === 0 ? 0 : (currentCount - mean) / stdDev;

    const spikeDetected = zScore > threshold;

    if (spikeDetected) {
      // Get sentiment breakdown
      const currentPeriodStart = new Date(now.getTime() - windowSizeMinutes * 60 * 1000);
      const sentimentBreakdown = await BrandMention.aggregate([
        {
          $match: {
            brand,
            createdAt: { $gte: currentPeriodStart },
          },
        },
        {
          $group: {
            _id: '$sentiment',
            count: { $sum: 1 },
          },
        },
      ]);

      const sentiment = {};
      for (const item of sentimentBreakdown) {
        sentiment[item._id] = item.count;
      }

      const alert = new Alert({
        brand,
        alertType: 'spike',
        severity: zScore > 3 ? 'critical' : zScore > 2.5 ? 'high' : 'medium',
        message: `Unusual spike in ${brand} mentions: ${currentCount} mentions (baseline: ${Math.round(mean)})`,
        data: {
          previousCount: Math.round(mean),
          currentCount,
          zScore: Math.round(zScore * 100) / 100,
          sentimentBreakdown: sentiment,
          periodWindowMinutes: windowSizeMinutes,
        },
      });

      await alert.save();
      logger.info(`Spike detected for ${brand}: z-score ${zScore}`);

      return {
        spikeDetected: true,
        alert,
        zScore,
        currentCount,
        baseline: Math.round(mean),
      };
    }

    return {
      spikeDetected: false,
      zScore,
      currentCount,
      baseline: Math.round(mean),
    };
  } catch (err) {
    logger.error('Spike detection error:', err);
    throw err;
  }
}

export async function detectAllSpikes(windowSizeMinutes = 60, threshold = 2.0) {
  try {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const brands = await BrandMention.distinct('brand', {
      createdAt: { $gte: cutoff },
    });

    const results = [];
    for (const brand of brands) {
      const result = await detectSpikes(brand, windowSizeMinutes, threshold);
      results.push({ brand, ...result });
    }

    return results;
  } catch (err) {
    logger.error('Multi-brand spike detection error:', err);
    throw err;
  }
}

export async function checkAndEmitSpikes(io, windowSizeMinutes = 60, threshold = 2.0) {
  try {
    const results = await detectAllSpikes(windowSizeMinutes, threshold);

    for (const result of results) {
      if (result.spikeDetected) {
        io.to('mentions').emit('spike_alert', {
          brand: result.brand,
          severity: result.alert.severity,
          message: result.alert.message,
          currentCount: result.currentCount,
          baseline: result.baseline,
          zScore: result.zScore,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return results;
  } catch (err) {
    logger.error('Check and emit spikes error:', err);
    throw err;
  }
}
