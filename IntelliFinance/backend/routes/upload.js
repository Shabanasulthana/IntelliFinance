import express from 'express'
import multer from 'multer'
import upload from '../middleware/upload.js'
import { verifyAuth, errorHandler } from '../middleware/auth.js'
import { createDocumentMetadata, formatFileSize } from '../utils/fileProcessor.js'
import Document from '../models/Document.js'

const router = express.Router()

// Middleware to handle upload errors
const handleUploadError = (err, req, res, next) => {
  console.error('Multer error:', err);

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File too large' });
  }
  if (err.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({ error: 'Too many files' });
  }
  if (err.message) {
    return res.status(400).json({ error: err.message });
  }

  res.status(500).json({ error: 'Upload error' });
}

// Single file upload
router.post('/single', verifyAuth, upload.single('file'), async (req, res) => {
  try {
    console.log('Upload single file - userId:', req.userId);
    console.log('File received:', req.file ? req.file.originalname : 'NO FILE');
    console.log('Full file object:', req.file);

    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const metadata = createDocumentMetadata(req.file);
    metadata.userId = req.userId;

    console.log('Creating document with metadata:', {
      filename: metadata.filename,
      userId: metadata.userId,
      documentType: metadata.documentType,
      filePath: metadata.filePath,
      mimeType: metadata.mimeType
    });

    const document = new Document(metadata);
    console.log('Document object created, attempting to save...');

    await document.save();

    console.log('Document saved successfully:', document._id);

    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      document: {
        _id: document._id,
        filename: document.filename,
        originalName: document.originalName,
        fileSize: formatFileSize(document.fileSize),
        documentType: document.documentType,
        uploadedAt: document.uploadedAt,
        status: document.status
      }
    });
  } catch (error) {
    console.error('Upload error full:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);

    let errorDetails = error.message;

    // Check if it's a validation error
    if (error.errors) {
      const validationErrors = Object.keys(error.errors).map(key => {
        return `${key}: ${error.errors[key].message}`;
      });
      errorDetails = validationErrors.join(', ');
    }

    res.status(500).json({
      error: 'File upload failed',
      details: errorDetails,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Multiple files upload
router.post('/multiple', verifyAuth, upload.array('files', 10), async (req, res) => {
  try {
    console.log('Upload multiple files - userId:', req.userId);
    console.log('Files received:', req.files ? req.files.length : 'NO FILES');

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }

    const uploadedDocs = [];
    const errors = [];

    for (const file of req.files) {
      try {
        const metadata = createDocumentMetadata(file);
        metadata.userId = req.userId;

        const document = new Document(metadata);
        await document.save();

        uploadedDocs.push({
          _id: document._id,
          filename: document.filename,
          originalName: document.originalName,
          fileSize: formatFileSize(document.fileSize),
          documentType: document.documentType,
          uploadedAt: document.uploadedAt,
          status: document.status
        });
      } catch (docError) {
        console.error('Error saving document:', docError);
        errors.push({
          filename: file.originalname,
          error: docError.message
        });
      }
    }

    res.status(201).json({
      success: uploadedDocs.length > 0,
      message: `${uploadedDocs.length} files uploaded successfully`,
      documents: uploadedDocs,
      errors: errors.length > 0 ? errors : undefined,
      summary: {
        totalFiles: req.files.length,
        successCount: uploadedDocs.length,
        errorCount: errors.length
      }
    });
  } catch (error) {
    console.error('Batch upload error:', error);
    res.status(500).json({
      error: 'Batch upload failed',
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Get upload history for user
router.get('/history', verifyAuth, async (req, res) => {
  try {
    const documents = await Document.find({ userId: req.userId })
      .sort({ uploadedAt: -1 })
      .select('filename originalName fileSize documentType status uploadedAt _id');

    res.json({
      success: true,
      count: documents.length,
      documents: documents.map(doc => ({
        ...doc.toObject(),
        fileSize: formatFileSize(doc.fileSize)
      }))
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch upload history',
      details: error.message 
    });
  }
});

// Delete uploaded file
router.delete('/:documentId', verifyAuth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.documentId);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized: Cannot delete another user\'s document' });
    }

    await Document.findByIdAndDelete(req.params.documentId);

    res.json({
      success: true,
      message: 'Document deleted successfully',
      documentId: req.params.documentId
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to delete document',
      details: error.message 
    });
  }
});

// Error handling middleware for multer
router.use((err, req, res, next) => {
  console.error('Upload route error handler:', err);

  if (err instanceof multer.MulterError) {
    console.error('Multer error:', err.code, err.message);

    if (err.code === 'LIMIT_PART_COUNT') {
      return res.status(400).json({ error: 'Too many parts' });
    }
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Too many files' });
    }
    if (err.code === 'LIMIT_FIELD_KEY') {
      return res.status(400).json({ error: 'Field name too long' });
    }
    if (err.code === 'LIMIT_FIELD_VALUE') {
      return res.status(400).json({ error: 'Field value too long' });
    }
    if (err.code === 'LIMIT_FIELD_COUNT') {
      return res.status(400).json({ error: 'Too many fields' });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ error: 'Unexpected file field' });
    }

    return res.status(400).json({ error: err.message });
  }

  if (err.message) {
    return res.status(400).json({ error: err.message });
  }

  console.error('Unknown error:', err);
  res.status(500).json({ error: 'Upload error' });
});

router.use(errorHandler);

export default router;
