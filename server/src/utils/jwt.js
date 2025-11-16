import jwt from 'jsonwebtoken';
import config from '../config.js';
import { logger } from './logger.js';

export function signToken(userId, role = 'user') {
  const payload = {
    userId,
    role,
  };

  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: '7d',
  });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch (err) {
    logger.error('Token verification failed:', err.message);
    return null;
  }
}

export function jwtMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  req.userId = decoded.userId;
  req.userRole = decoded.role;
  next();
}
