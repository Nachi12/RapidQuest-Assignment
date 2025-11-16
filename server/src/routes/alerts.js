import express from 'express';
import { Alert } from '../models/Alert.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

// Get alerts
router.get('/', async (req, res, next) => {
  try {
    const { brand, page = 1, limit = 20, acknowledged = false } = req.query;

    const query = {};
    if (brand) query.brand = brand;
    if (acknowledged === 'true') query.isAcknowledged = true;
    else if (acknowledged === 'false') query.isAcknowledged = false;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const alerts = await Alert.find(query)
      .skip(skip)
      .limit(parseInt(limit, 10))
      .sort({ createdAt: -1 })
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

// Acknowledge alert
router.put('/:id/acknowledge', async (req, res, next) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      {
        isAcknowledged: true,
        acknowledgedBy: req.userId,
      },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json(alert);
  } catch (err) {
    logger.error('Acknowledge alert error:', err);
    next(err);
  }
});

export default router;
