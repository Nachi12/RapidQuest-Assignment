import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ['pdf', 'docx', 'pptx', 'image', 'text'],
      required: true,
    },
    mimeType: String,
    size: Number,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    filePath: String,
    gridfsId: String, // If using GridFS
    textContent: {
      type: String,
      default: '',
    },
    vector: [Number], // Embedding vector
    metadata: {
      topic: String,
      team: String,
      docType: String,
      project: String,
      tags: [String],
    },
    preview: {
      type: String,
      default: '',
    },
    summary: String,
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    processingError: String,
  },
  { timestamps: true }
);

documentSchema.index({ textContent: 'text' });
documentSchema.index({ 'metadata.team': 1 });
documentSchema.index({ 'metadata.topic': 1 });
documentSchema.index({ createdAt: -1 });

export const Document = mongoose.model('Document', documentSchema);
