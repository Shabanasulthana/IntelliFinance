import express from 'express';
import { verifyAuth } from '../middleware/auth.js';

import DocumentService from '../services/documentService.js'
import { formatFileSize } from '../utils/fileProcessor.js'
import Document from '../models/Document.js'

const router = express.Router()

// Get all user documents with pagination
router.get('/', verifyAuth, async (req, res) => {
  try {
    const { skip = 0, limit = 20, type, status } = req.query;
    const options = {
      skip: parseInt(skip),
      limit: parseInt(limit),
      documentType: type || null,
      status: status || null
    };

    const result = await DocumentService.getUserDocuments(req.userId, options);

    res.json({
      success: true,
      documents: result.documents.map(doc => ({
        _id: doc._id,
        filename: doc.filename,
        originalName: doc.originalName,
        fileSize: formatFileSize(doc.fileSize),
        documentType: doc.documentType,
        status: doc.status,
        uploadedAt: doc.uploadedAt
      })),
      pagination: result.pagination
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get document by ID
router.get('/:documentId', verifyAuth, async (req, res) => {
  try {
    const document = await DocumentService.getDocumentById(req.params.documentId);

    // Check authorization
    if (document.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized access' });
    }

    res.json({
      success: true,
      document: {
        _id: document._id,
        filename: document.filename,
        originalName: document.originalName,
        fileSize: formatFileSize(document.fileSize),
        mimeType: document.mimeType,
        documentType: document.documentType,
        status: document.status,
        uploadedAt: document.uploadedAt,
        metadata: document.metadata,
        errorMessage: document.errorMessage,
        aiSummary: document.aiSummary,
        forecastData: document.forecastData
      }
    });
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

// Get documents by type
router.get('/type/:documentType', verifyAuth, async (req, res) => {
  try {
    const { skip = 0, limit = 20 } = req.query;
    const result = await DocumentService.getDocumentsByType(
      req.userId,
      req.params.documentType,
      { skip: parseInt(skip), limit: parseInt(limit) }
    );

    res.json({
      success: true,
      documentType: req.params.documentType,
      documents: result.documents.map(doc => ({
        _id: doc._id,
        filename: doc.filename,
        originalName: doc.originalName,
        fileSize: formatFileSize(doc.fileSize),
        documentType: doc.documentType,
        status: doc.status,
        uploadedAt: doc.uploadedAt
      })),
      total: result.total,
      pages: result.pages
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Search documents
router.get('/search/:query', verifyAuth, async (req, res) => {
  try {
    const { skip = 0, limit = 20 } = req.query;
    const result = await DocumentService.searchDocuments(
      req.userId,
      req.params.query,
      { skip: parseInt(skip), limit: parseInt(limit) }
    );

    res.json({
      success: true,
      query: req.params.query,
      documents: result.documents.map(doc => ({
        _id: doc._id,
        filename: doc.filename,
        originalName: doc.originalName,
        fileSize: formatFileSize(doc.fileSize),
        documentType: doc.documentType,
        status: doc.status,
        uploadedAt: doc.uploadedAt
      })),
      total: result.total,
      pages: result.pages
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get upload statistics
router.get('/stats/overview', verifyAuth, async (req, res) => {
  try {
    const allDocs = await Document.find({ userId: req.userId });
    const totalSize = allDocs.reduce((sum, doc) => sum + (doc.fileSize || 0), 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const uploadsToday = allDocs.filter(doc => new Date(doc.uploadedAt) >= today).length;
    const processing = allDocs.filter(doc => doc.status === 'processing').length;

    res.json({
      success: true,
      stats: {
        totalDocuments: allDocs.length,
        totalSize: formatFileSize(totalSize),
        uploadsToday,
        processingItems: processing
      },
      analytics: {
        avgDocumentSize: allDocs.length > 0 ? formatFileSize(totalSize / allDocs.length) : '0 KB',
        totalProcessed: allDocs.filter(doc => doc.status === 'completed').length,
        dataQuality: 'Good',
        predictionsActive: allDocs.filter(doc => doc.forecastData).length
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/stats', verifyAuth, async (req, res) => {
  try {
    const allDocs = await Document.find({ userId: req.userId });
    const totalSize = allDocs.reduce((sum, doc) => sum + (doc.fileSize || 0), 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const uploadsToday = allDocs.filter(doc => new Date(doc.uploadedAt) >= today).length;
    const processing = allDocs.filter(doc => doc.status === 'processing').length;

    res.json({
      success: true,
      stats: {
        totalDocuments: allDocs.length,
        totalSize: formatFileSize(totalSize),
        uploadsToday,
        processingItems: processing
      },
      analytics: {
        avgDocumentSize: allDocs.length > 0 ? formatFileSize(totalSize / allDocs.length) : '0 KB',
        totalProcessed: allDocs.filter(doc => doc.status === 'completed').length,
        dataQuality: 'Good',
        predictionsActive: allDocs.filter(doc => doc.forecastData).length
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update document status
router.patch('/:documentId/status', verifyAuth, async (req, res) => {
  try {
    const { status, metadata } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const document = await DocumentService.getDocumentById(req.params.documentId);

    if (document.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const updated = await DocumentService.updateDocumentStatus(
      req.params.documentId,
      status,
      metadata
    );

    res.json({
      success: true,
      message: 'Document status updated',
      document: {
        _id: updated._id,
        status: updated.status,
        updatedAt: updated.updatedAt
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete document
router.delete('/:documentId', verifyAuth, async (req, res) => {
  try {
    const document = await DocumentService.getDocumentById(req.params.documentId);

    if (document.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await DocumentService.deleteDocument(req.params.documentId);

    res.json({
      success: true,
      message: 'Document deleted successfully',
      documentId: req.params.documentId
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete multiple documents
router.post('/delete-batch', verifyAuth, async (req, res) => {
  try {
    const { documentIds } = req.body;

    if (!Array.isArray(documentIds) || documentIds.length === 0) {
      return res.status(400).json({ error: 'documentIds array is required' });
    }

    // Verify ownership
    const documents = await Document.find({ _id: { $in: documentIds } });
    const unauthorized = documents.filter(doc => doc.userId.toString() !== req.userId);

    if (unauthorized.length > 0) {
      return res.status(403).json({ error: 'Unauthorized to delete some documents' });
    }

    const result = await DocumentService.deleteDocuments(documentIds);

    res.json({
      success: result.success,
      deletedCount: result.deletedCount,
      message: `${result.deletedCount} documents deleted`,
      errors: result.errors
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
