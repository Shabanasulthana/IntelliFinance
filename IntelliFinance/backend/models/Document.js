import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    },
    mimeType: {
      type: String,
      required: true
    },
    fileSize: {
      type: Number,
      required: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    userId: {
      type: String,
      required: true
    },
    filePath: {
      type: String,
      required: true
    },
    documentType: {
      type: String,
      enum: ['excel', 'csv', 'pdf', 'image'],
      required: true
    },
    status: {
      type: String,
      enum: ['uploaded', 'processing', 'completed', 'failed'],
      default: () => 'uploaded'
    },
    metadata: {
      sheets: [String],
      columns: [String],
      rowCount: Number,
      imageFormat: String,
      validationErrors: [String],
      validationWarnings: [String],
      dataType: String
    },
    processedData: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    vectorEmbeddings: [{
      text: String,
      embedding: [Number],
      chunkIndex: Number
    }],
    aiSummary: {
      type: String,
      default: null
    },
    forecastData: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    errorMessage: {
      type: String,
      default: null
    },
    processingStartedAt: Date,
    processingCompletedAt: Date,
    tags: [String],
    description: String
  },
  { timestamps: true }
);

documentSchema.index({ userId: 1, uploadedAt: -1 });
documentSchema.index({ status: 1 });
documentSchema.index({ documentType: 1 });

const Document = mongoose.model('Document', documentSchema);
export default Document;
