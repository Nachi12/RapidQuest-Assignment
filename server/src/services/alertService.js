import { Alert } from '../models/Alert.js';
import { Mention } from '../models/Mention.js';
import { logger } from '../utils/logger.js';

let io = null;

export function setupSocketIO(ioInstance) {
  io = ioInstance;

  io.on('connection', (socket) => {
    logger.info('Socket client connected:', socket.id);

    socket.on('disconnect', () => {
      logger.info('Socket client disconnected:', socket.id);
    });

    socket.on('subscribe_alerts', (data) => {
      socket.join('alerts');
    });

    socket.on('subscribe_brand', (brand) => {
      socket.join(`brand:${brand}`);
    });
  });
}

export async function detectAnomalies() {
  try {
    // Get brands from last mentions
    const recentMentions = await Mention.find({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    }).select('brand');

    const brands = [...new Set(recentMentions.map((m) => m.brand))];

    for (const brand of brands) {
      await checkBrandSpike(brand);
    }
  } catch (err) {
    logger.error('Anomaly detection error:', err);
  }
}

async function checkBrandSpike(brand) {
  try {
    // Get mention counts for last 10 periods (hours)
    const now = new Date();
    const periods = [];

    for (let i = 0; i < 10; i++) {
      const periodStart = new Date(now.getTime() - (i + 1) * 60 * 60 * 1000);
      const periodEnd = new Date(now.getTime() - i * 60 * 60 * 1000);

      const count = await Mention.countDocuments({
        brand,
        createdAt: { $gte: periodStart, $lt: periodEnd },
      });

      periods.push(count);
    }

    // Calculate z-score for current period
    const mean = periods.reduce((a, b) => a + b, 0) / periods.length;
    const variance = periods.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / periods.length;
    const stdDev = Math.sqrt(variance);

    const currentCount = periods[0];
    const zScore = stdDev === 0 ? 0 : (currentCount - mean) / stdDev;

    if (zScore > 2) {
      // Anomaly detected
      const alert = new Alert({
        brand,
        alertType: 'spike',
        severity: zScore > 3 ? 'critical' : 'high',
        message: `Unusual spike in mentions for "${brand}" (${currentCount} mentions)`,
        data: {
          previousCount: periods[1] || 0,
          currentCount,
          zScore: Math.round(zScore * 100) / 100,
        },
      });

      await alert.save();

      if (io) {
        io.to('alerts').emit('new_alert', {
          id: alert._id,
          brand: alert.brand,
          message: alert.message,
          severity: alert.severity,
          timestamp: alert.createdAt,
        });

        io.to(`brand:${brand}`).emit('brand_alert', alert);
      }
    }
  } catch (err) {
    logger.error(`Error checking spike for brand ${brand}:`, err);
  }
}

export function emitAlert(alert) {
  if (io) {
    io.to('alerts').emit('new_alert', alert);
    io.to(`brand:${alert.brand}`).emit('brand_alert', alert);
  }
}
