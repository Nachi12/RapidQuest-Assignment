import express from 'express';
import { uploadMiddleware } from '../middleware.js';
import { Document } from '../models/Document.js';
import { addProcessingJob } from '../queue/processor.js';
import { processDocumentFallback } from '../queue/fallbackProcessor.js';
import config from '../config.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

router.post('/document', uploadMiddleware.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { topic, team, project } = req.body;
    const fileType = getFileType(req.file.mimetype);

    const document = new Document({
      filename: req.file.filename,
      originalName: req.file.originalname,
      fileType,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.userId,
      filePath: req.file.path,
      metadata: {
        topic: topic || '',
        team: team || '',
        project: project || '',
      },
      processingStatus: 'pending',
    });

    await document.save();

    // Add to queue or process immediately
    if (config.useRedis) {
      await addProcessingJob(document._id.toString());
    } else {
      // Fallback: process inline
      processDocumentFallback(document._id.toString()).catch((err) => {
        logger.error('Fallback processing error:', err);
      });
    }

    res.status(201).json({
      id: document._id,
      filename: document.originalName,
      status: 'pending',
      message: 'File queued for processing',
    });
  } catch (err) {
    logger.error('Upload error:', err);
    next(err);
  }
});

router.post('/batch', uploadMiddleware.array('files', 10), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const { team, project } = req.body;
    const results = [];

    for (const file of req.files) {
      const fileType = getFileType(file.mimetype);
      const document = new Document({
        filename: file.filename,
        originalName: file.originalname,
        fileType,
        mimeType: file.mimetype,
        size: file.size,
        uploadedBy: req.userId,
        filePath: file.path,
        metadata: {
          team: team || '',
          project: project || '',
        },
        processingStatus: 'pending',
      });

      await document.save();

      if (config.useRedis) {
        await addProcessingJob(document._id.toString());
      } else {
        processDocumentFallback(document._id.toString()).catch((err) => {
          logger.error('Fallback processing error:', err);
        });
      }

      results.push({
        id: document._id,
        filename: document.originalName,
        status: 'pending',
      });
    }

    res.status(201).json({
      count: results.length,
      documents: results,
    });
  } catch (err) {
    logger.error('Batch upload error:', err);
    next(err);
  }
});

function getFileType(mimeType) {
  if (mimeType.includes('pdf')) return 'pdf';
  if (mimeType.includes('wordprocessingml')) return 'docx';
  if (mimeType.includes('presentationml')) return 'pptx';
  if (mimeType.includes('image')) return 'image';
  return 'text';
}

export default router;
