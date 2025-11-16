import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    brand: {
      type: String,
      required: true,
      index: true,
    },
    alertType: {
      type: String,
      enum: ['spike', 'sentiment_change', 'threshold'],
      default: 'spike',
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    message: String,
    data: {
      previousCount: Number,
      currentCount: Number,
      zScore: Number,
    },
    isAcknowledged: {
      type: Boolean,
      default: false,
    },
    acknowledgedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

alertSchema.index({ brand: 1, createdAt: -1 });
alertSchema.index({ isAcknowledged: 1 });

export const Alert = mongoose.model('Alert', alertSchema);
