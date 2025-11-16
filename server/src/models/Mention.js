import mongoose from 'mongoose';

const mentionSchema = new mongoose.Schema(
  {
    brand: {
      type: String,
      required: true,
      index: true,
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: true,
    },
    context: String,
    sentiment: {
      type: String,
      enum: ['positive', 'negative', 'neutral'],
      default: 'neutral',
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.5,
    },
    count: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true }
);

mentionSchema.index({ brand: 1, createdAt: -1 });
mentionSchema.index({ documentId: 1 });

export const Mention = mongoose.model('Mention', mentionSchema);
