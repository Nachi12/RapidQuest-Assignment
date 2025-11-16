import { logger } from './logger.js';
import { checkAndEmitSpikes } from '../services/spikeDetector.js';
import { generateMockMention } from '../services/mentionGenerator.js';

let mentionSimulationInterval = null;
let spikeDetectionInterval = null;

/**
 * Setup all Socket.io events for mentions and alerts
 * @param {SocketIO.Server} io - Socket.io server instance
 */
export function setupMentionSocketEvents(io) {
  logger.info('Setting up mention socket events');

  io.on('connection', (socket) => {
    logger.info('User connected:', socket.id);

    // ============================================================
    // SUBSCRIPTION EVENTS
    // ============================================================

    /**
     * Subscribe to general mentions feed
     * Joins the 'mentions' room to receive all mention updates
     */
    socket.on('subscribe_mentions', (data) => {
      socket.join('mentions');
      logger.info('User subscribed to mentions:', socket.id);

      // Optionally send confirmation
      socket.emit('subscribed_mentions', {
        status: 'ok',
        message: 'You are now subscribed to mentions feed',
      });
    });

    /**
     * Unsubscribe from general mentions feed
     */
    socket.on('unsubscribe_mentions', () => {
      socket.leave('mentions');
      logger.info('User unsubscribed from mentions:', socket.id);

      socket.emit('unsubscribed_mentions', {
        status: 'ok',
        message: 'You are now unsubscribed from mentions',
      });
    });

    /**
     * Subscribe to brand-specific updates
     * Joins a brand-specific room: "brand:{brandName}"
     */
    socket.on('subscribe_brand', (data) => {
      if (!data || !data.brand) {
        socket.emit('error', { message: 'Brand name required' });
        return;
      }

      const brandRoom = `brand:${data.brand}`;
      socket.join(brandRoom);
      logger.info(`User subscribed to brand ${data.brand}:`, socket.id);

      socket.emit('subscribed_brand', {
        status: 'ok',
        brand: data.brand,
        message: `You are now subscribed to ${data.brand} updates`,
      });
    });

    /**
     * Unsubscribe from brand-specific updates
     */
    socket.on('unsubscribe_brand', (data) => {
      if (!data || !data.brand) {
        socket.emit('error', { message: 'Brand name required' });
        return;
      }

      const brandRoom = `brand:${data.brand}`;
      socket.leave(brandRoom);
      logger.info(`User unsubscribed from brand ${data.brand}:`, socket.id);

      socket.emit('unsubscribed_brand', {
        status: 'ok',
        brand: data.brand,
        message: `You are now unsubscribed from ${data.brand}`,
      });
    });

    /**
     * Subscribe to alerts
     * Joins the 'alerts' room to receive alert notifications
     */
    socket.on('subscribe_alerts', (data) => {
      socket.join('alerts');
      logger.info('User subscribed to alerts:', socket.id);

      socket.emit('subscribed_alerts', {
        status: 'ok',
        message: 'You are now subscribed to alerts',
      });
    });

    /**
     * Unsubscribe from alerts
     */
    socket.on('unsubscribe_alerts', () => {
      socket.leave('alerts');
      logger.info('User unsubscribed from alerts:', socket.id);

      socket.emit('unsubscribed_alerts', {
        status: 'ok',
        message: 'You are now unsubscribed from alerts',
      });
    });

    // ============================================================
    // INFO/STATUS EVENTS
    // ============================================================

    /**
     * Get current connection info
     */
    socket.on('get_connection_info', () => {
      const rooms = Array.from(socket.rooms);
      socket.emit('connection_info', {
        socketId: socket.id,
        connectedAt: new Date().toISOString(),
        rooms,
        roomCount: rooms.length,
      });
    });

    /**
     * Heartbeat/ping to keep connection alive
     */
    socket.on('ping', () => {
      socket.emit('pong', {
        timestamp: new Date().toISOString(),
      });
    });

    // ============================================================
    // DISCONNECT EVENT
    // ============================================================

    socket.on('disconnect', (reason) => {
      logger.info('User disconnected:', socket.id, 'Reason:', reason);

      // Optional: Clean up any user-specific data
      // e.g., remove from tracking, save last activity, etc.
    });

    // ============================================================
    // ERROR HANDLING
    // ============================================================

    socket.on('error', (error) => {
      logger.error('Socket error:', socket.id, error);
    });
  });

  logger.info('Mention socket events setup complete');
}

/**
 * Emit a new mention to subscribed clients
 * @param {SocketIO.Server} io - Socket.io server instance
 * @param {Object} mention - The mention document from MongoDB
 */
export async function emitNewMention(io, mention) {
  try {
    // Emit to general mentions room
    io.to('mentions').emit('new_mention', {
      ...mention,
      eventType: 'new_mention',
      emittedAt: new Date().toISOString(),
    });

    // Emit to brand-specific room
    if (mention.brand) {
      io.to(`brand:${mention.brand}`).emit('brand_mention', {
        ...mention,
        eventType: 'brand_mention',
        emittedAt: new Date().toISOString(),
      });
    }

    logger.info(`New mention emitted: ${mention.brand}`);
  } catch (err) {
    logger.error('Error emitting mention:', err);
  }
}

/**
 * Emit a spike alert to subscribed clients
 * @param {SocketIO.Server} io - Socket.io server instance
 * @param {Object} alert - The alert document from MongoDB
 */
export async function emitSpikeAlert(io, alert) {
  try {
    // Emit to alerts room
    io.to('alerts').emit('spike_alert', {
      ...alert,
      eventType: 'spike_alert',
      emittedAt: new Date().toISOString(),
    });

    // Emit to brand-specific room
    if (alert.brand) {
      io.to(`brand:${alert.brand}`).emit('brand_spike', {
        ...alert,
        eventType: 'brand_spike',
        emittedAt: new Date().toISOString(),
      });
    }

    logger.info(`Spike alert emitted: ${alert.brand}`);
  } catch (err) {
    logger.error('Error emitting spike alert:', err);
  }
}

/**
 * Emit sentiment update to subscribed clients
 * @param {SocketIO.Server} io - Socket.io server instance
 * @param {string} brand - Brand name
 * @param {Object} sentimentData - Sentiment summary object
 */
export async function emitSentimentUpdate(io, brand, sentimentData) {
  try {
    io.to('mentions').emit('sentiment_update', {
      brand,
      ...sentimentData,
      eventType: 'sentiment_update',
      emittedAt: new Date().toISOString(),
    });

    io.to(`brand:${brand}`).emit('brand_sentiment', {
      brand,
      ...sentimentData,
      eventType: 'brand_sentiment',
      emittedAt: new Date().toISOString(),
    });

    logger.info(`Sentiment update emitted: ${brand}`);
  } catch (err) {
    logger.error('Error emitting sentiment update:', err);
  }
}

/**
 * Emit topic cluster update to subscribed clients
 * @param {SocketIO.Server} io - Socket.io server instance
 * @param {string} brand - Brand name
 * @param {Object} clusterData - Topic cluster object
 */
export async function emitTopicUpdate(io, brand, clusterData) {
  try {
    io.to('mentions').emit('topic_update', {
      brand,
      clusters: clusterData,
      eventType: 'topic_update',
      emittedAt: new Date().toISOString(),
    });

    io.to(`brand:${brand}`).emit('brand_topics', {
      brand,
      clusters: clusterData,
      eventType: 'brand_topics',
      emittedAt: new Date().toISOString(),
    });

    logger.info(`Topic update emitted: ${brand}`);
  } catch (err) {
    logger.error('Error emitting topic update:', err);
  }
}

/**
 * Start periodic spike detection and emit alerts
 * @param {SocketIO.Server} io - Socket.io server instance
 * @param {number} intervalSeconds - Interval in seconds (default 5 minutes)
 */
export function startSpikeDetection(io, intervalSeconds = 300) {
  if (spikeDetectionInterval) {
    logger.warn('Spike detection already running');
    return;
  }

  logger.info(`Starting spike detection every ${intervalSeconds} seconds`);

  spikeDetectionInterval = setInterval(async () => {
    try {
      const results = await checkAndEmitSpikes(io, 60, 2.0);
      logger.info(`Spike detection cycle complete: ${results.length} brands checked`);
    } catch (err) {
      logger.error('Spike detection error:', err);
    }
  }, intervalSeconds * 1000);
}

/**
 * Stop spike detection
 */
export function stopSpikeDetection() {
  if (spikeDetectionInterval) {
    clearInterval(spikeDetectionInterval);
    spikeDetectionInterval = null;
    logger.info('Spike detection stopped');
  }
}

/**
 * Start mention simulation for demo/testing
 * Generates mock mentions at regular intervals
 * @param {SocketIO.Server} io - Socket.io server instance
 * @param {number} intervalSeconds - Interval in seconds (default 15)
 */
export function startMentionSimulation(io, intervalSeconds = 15) {
  if (mentionSimulationInterval) {
    logger.warn('Mention simulation already running');
    return;
  }

  logger.info(`Starting mention simulation every ${intervalSeconds} seconds`);

  mentionSimulationInterval = setInterval(async () => {
    try {
      const mention = await generateMockMention();

      // Emit the new mention
      await emitNewMention(io, mention);

      logger.info(`Mock mention generated: ${mention.brand}`);
    } catch (err) {
      logger.error('Mention simulation error:', err);
    }
  }, intervalSeconds * 1000);

  return mentionSimulationInterval;
}

/**
 * Stop mention simulation
 */
export function stopMentionSimulation() {
  if (mentionSimulationInterval) {
    clearInterval(mentionSimulationInterval);
    mentionSimulationInterval = null;
    logger.info('Mention simulation stopped');
  }
}

/**
 * Get current active connections count
 * @param {SocketIO.Server} io - Socket.io server instance
 */
export function getActiveConnections(io) {
  return io.engine.clientsCount || 0;
}

/**
 * Get active rooms and connection count per room
 * @param {SocketIO.Server} io - Socket.io server instance
 */
export function getActiveRooms(io) {
  const rooms = io.sockets.adapter.rooms;
  const roomStats = {};

  for (const [room, sockets] of rooms.entries()) {
    // Skip private socket rooms (socket IDs)
    if (!room.startsWith('brand:') && room !== 'mentions' && room !== 'alerts') {
      continue;
    }

    roomStats[room] = sockets.size;
  }

  return roomStats;
}

/**
 * Broadcast message to specific room
 * @param {SocketIO.Server} io - Socket.io server instance
 * @param {string} room - Room name
 * @param {string} event - Event name
 * @param {Object} data - Data to emit
 */
export function broadcastToRoom(io, room, event, data) {
  try {
    io.to(room).emit(event, {
      ...data,
      emittedAt: new Date().toISOString(),
    });

    logger.info(`Broadcast to ${room}: ${event}`);
  } catch (err) {
    logger.error('Broadcast error:', err);
  }
}

/**
 * Broadcast to all connected clients
 * @param {SocketIO.Server} io - Socket.io server instance
 * @param {string} event - Event name
 * @param {Object} data - Data to emit
 */
export function broadcastAll(io, event, data) {
  try {
    io.emit(event, {
      ...data,
      emittedAt: new Date().toISOString(),
    });

    logger.info(`Broadcast to all: ${event}`);
  } catch (err) {
    logger.error('Broadcast error:', err);
  }
}

/**
 * Get statistics about mentions and alerts
 * Used for dashboard stats
 * @param {SocketIO.Server} io - Socket.io server instance
 */
export function getSocketStats(io) {
  return {
    activeConnections: getActiveConnections(io),
    activeRooms: getActiveRooms(io),
    timestamp: new Date().toISOString(),
  };
}
