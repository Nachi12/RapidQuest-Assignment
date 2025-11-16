import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import { createServer } from 'http';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import uploadRoutes from './routes/upload.js';
import searchRoutes from './routes/search.js';
import documentRoutes from './routes/documents.js';
import alertRoutes from './routes/alerts.js';
import mentionRoutes from './routes/mentions.js';  // ← ADD THIS
import { jwtMiddleware } from './utils/jwt.js';
import { logger } from './utils/logger.js';
import config from './config.js';
import { initializeQueue } from './queue/processor.js';
import { setupSocketIO } from './services/alertService.js';
import { setupMentionSocketEvents } from './utils/socketEvents.js';  // ← ADD THIS
import {
  setupMentionSocketEvents,
  startSpikeDetection,
  startMentionSimulation,
  stopMentionSimulation,
  stopSpikeDetection,
  emitNewMention,
  emitSpikeAlert,
  getSocketStats,
} from './utils/socketEvents.js';


dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: config.frontendUrl,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Static files for uploads
app.use('/uploads', express.static(config.uploadDir));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/upload', jwtMiddleware, uploadRoutes);
app.use('/api/search', jwtMiddleware, searchRoutes);
app.use('/api/documents', jwtMiddleware, documentRoutes);
app.use('/api/alerts', jwtMiddleware, alertRoutes);
app.use('/api/mentions', mentionRoutes);  // ← ADD THIS

// Error handling
app.use((err, req, res, next) => {
  logger.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// Socket.io setup
setupSocketIO(io);
setupMentionSocketEvents(io);  // ← ADD THIS

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(config.mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    logger.info('MongoDB connected');
  } catch (err) {
    logger.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
};

// Initialize queue and start server
const startServer = async () => {
  await connectDB();
  
  if (config.useRedis) {
    await initializeQueue();
  }

  const port = config.port;
  httpServer.listen(port, () => {
    logger.info(`BrandPulse server running on port ${port}`);
  });
};

startServer().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});

export { app, httpServer, io };
