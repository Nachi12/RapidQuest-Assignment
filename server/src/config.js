import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5001,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/brandpulse',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  jwtSecret: process.env.JWT_SECRET || 'ba97226dd128d5b461a6308b9e1f1691f448a21743ad1fece289126e230f91a3e42a104dafe7efb1a72d5fb0c6a518d9075e015e6827af84bf0c8ad2fab24826',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  storageMode: process.env.STORAGE_MODE || 'fs', // 'fs' or 'gridfs'
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 10485760, // 10MB
  localFallback: process.env.LOCAL_FALLBACK === 'true',
  useRedis: process.env.USE_REDIS === 'true',
  logLevel: process.env.LOG_LEVEL || 'info',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  rootDir: path.join(__dirname, '..'),
};

export default config;
