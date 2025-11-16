import express from 'express';
import { Document } from '../models/Document.js';
import { logger } from '../utils/logger.js';
import fs from 'fs';
import path from 'path';

const router = express.Router();

// Get all documents
router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, team, topic, type } = req.query;

    const query = { processingStatus: 'completed' };
    if (team) query['metadata.team'] = team;
    if (topic) query['metadata.topic'] = topic;
    if (type) query.fileType = type;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const documents = await Document.find(query)
      .skip(skip)
      .limit(parseInt(limit, 10))
      .populate('uploadedBy', 'username email')
      .sort({ createdAt: -1 })
      .lean();

    const total = await Document.countDocuments(query);

    res.json({
      documents,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (err) {
    logger.error('Get documents error:', err);
    next(err);
  }
});

// Get single document
router.get('/:id', async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('uploadedBy', 'username email')
      .lean();

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    res.json(document);
  } catch (err) {
    logger.error('Get document error:', err);
    next(err);
  }
});

// Download document
router.get('/:id/download', async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (!document.filePath || !fs.existsSync(document.filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    res.download(document.filePath, document.originalName);
  } catch (err) {
    logger.error('Download error:', err);
    next(err);
  }
});

// Delete document
router.delete('/:id', async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Delete file
    if (document.filePath && fs.existsSync(document.filePath)) {
      fs.unlinkSync(document.filePath);
    }

    await Document.findByIdAndDelete(req.params.id);

    res.json({ message: 'Document deleted' });
  } catch (err) {
    logger.error('Delete error:', err);
    next(err);
  }
});

export default router;
