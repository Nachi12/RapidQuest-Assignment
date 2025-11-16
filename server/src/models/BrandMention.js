import mongoose from 'mongoose';

const brandMentionSchema = new mongoose.Schema(
  {
    brand: {
      type: String,
      required: true,
      index: true,
    },
    text: {
      type: String,
      required: true,
    },
    source: {
      type: String,
      enum: ['twitter', 'reddit', 'news', 'blog', 'forum', 'internal'],
      default: 'internal',
    },
    sourceUrl: String,
    sentiment: {
      type: String,
      enum: ['positive', 'negative', 'neutral'],
      default: 'neutral',
    },
    sentimentScore: {
      type: Number,
      min: -1,
      max: 1,
      default: 0,
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5,
    },
    topics: [String], // ['pricing', 'delivery', 'quality', etc]
    engagement: {
      likes: { type: Number, default: 0 },
      shares: { type: Number, default: 0 },
      comments: { type: Number, default: 0 },
      retweets: { type: Number, default: 0 },
    },
    author: String,
    isProcessed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Indexes for efficient querying
brandMentionSchema.index({ brand: 1, createdAt: -1 });
brandMentionSchema.index({ sentiment: 1 });
brandMentionSchema.index({ source: 1 });
brandMentionSchema.index({ topics: 1 });

export const BrandMention = mongoose.model('BrandMention', brandMentionSchema);
