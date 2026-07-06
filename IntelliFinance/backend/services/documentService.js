import Document from '../models/Document.js';
import fs from 'fs';
import mongoose from 'mongoose';

export class DocumentService {
  // Create new document record
  static async createDocument(documentData) {
    try {
      const document = new Document(documentData);
      await document.save();
      return document;
    } catch (error) {
      throw new Error(`Failed to create document: ${error.message}`);
    }
  }

  // Get document by ID
  static async getDocumentById(documentId) {
    try {
      const document = await Document.findById(documentId);
      if (!document) {
        throw new Error('Document not found');
      }
      return document;
    } catch (error) {
      throw new Error(`Failed to retrieve document: ${error.message}`);
    }
  }

  // Get all documents for a user
  static async getUserDocuments(userId, options = {}) {
    try {
      const {
        skip = 0,
        limit = 20,
        sort = { uploadedAt: -1 },
        documentType = null,
        status = null
      } = options;

      let query = { userId };

      if (documentType) {
        query.documentType = documentType;
      }

      if (status) {
        query.status = status;
      }

      const documents = await Document.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit);

      const total = await Document.countDocuments(query);

      return {
        documents,
        pagination: {
          total,
          skip,
          limit,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new Error(`Failed to fetch user documents: ${error.message}`);
    }
  }

  // Update document status
  static async updateDocumentStatus(documentId, status, metadata = {}) {
    try {
      const document = await Document.findByIdAndUpdate(
        documentId,
        {
          status,
          metadata: {
            ...metadata
          },
          updatedAt: new Date()
        },
        { new: true, runValidators: true }
      );

      if (!document) {
        throw new Error('Document not found');
      }

      return document;
    } catch (error) {
      throw new Error(`Failed to update document status: ${error.message}`);
    }
  }

  // Update document with processing results
  static async updateDocumentWithResults(documentId, results) {
    try {
      const document = await Document.findByIdAndUpdate(
        documentId,
        {
          status: 'completed',
          metadata: {
            ...results
          },
          updatedAt: new Date()
        },
        { new: true }
      );

      if (!document) {
        throw new Error('Document not found');
      }

      return document;
    } catch (error) {
      throw new Error(`Failed to update document results: ${error.message}`);
    }
  }

  // Mark document as failed
  static async markDocumentFailed(documentId, errorMessage) {
    try {
      const document = await Document.findByIdAndUpdate(
        documentId,
        {
          status: 'failed',
          errorMessage,
          updatedAt: new Date()
        },
        { new: true }
      );

      return document;
    } catch (error) {
      throw new Error(`Failed to mark document as failed: ${error.message}`);
    }
  }

  // Search documents
  static async searchDocuments(userId, searchQuery, options = {}) {
    try {
      const { skip = 0, limit = 20 } = options;

      const documents = await Document.find({
        userId,
        $or: [
          { originalName: { $regex: searchQuery, $options: 'i' } },
          { filename: { $regex: searchQuery, $options: 'i' } },
          { documentType: { $regex: searchQuery, $options: 'i' } }
        ]
      })
        .sort({ uploadedAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await Document.countDocuments({
        userId,
        $or: [
          { originalName: { $regex: searchQuery, $options: 'i' } },
          { filename: { $regex: searchQuery, $options: 'i' } },
          { documentType: { $regex: searchQuery, $options: 'i' } }
        ]
      });

      return {
        documents,
        total,
        pages: Math.ceil(total / limit)
      };
    } catch (error) {
      throw new Error(`Search failed: ${error.message}`);
    }
  }

  // Get documents by type
  static async getDocumentsByType(userId, documentType, options = {}) {
    try {
      const { skip = 0, limit = 20 } = options;

      const documents = await Document.find({
        userId,
        documentType
      })
        .sort({ uploadedAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await Document.countDocuments({
        userId,
        documentType
      });

      return {
        documents,
        total,
        pages: Math.ceil(total / limit)
      };
    } catch (error) {
      throw new Error(`Failed to fetch documents by type: ${error.message}`);
    }
  }

  // Get upload statistics for user
  static async getUploadStats(userId) {
    try {
      const objectId = mongoose.Types.ObjectId(userId);

      const stats = await Document.aggregate([
        { $match: { userId: objectId } },
        {
          $group: {
            _id: '$documentType',
            count: { $sum: 1 },
            totalSize: { $sum: '$fileSize' }
          }
        }
      ]);

      const statusStats = await Document.aggregate([
        { $match: { userId: objectId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]);

      const totalDocuments = await Document.countDocuments({ userId: objectId });

      const totalSize = await Document.aggregate([
        { $match: { userId: objectId } },
        { $group: { _id: null, total: { $sum: '$fileSize' } } }
      ]);

      return {
        totalDocuments,
        totalSize: totalSize[0]?.total || 0,
        byType: stats,
        byStatus: statusStats
      };
    } catch (error) {
      throw new Error(`Failed to fetch statistics: ${error.message}`);
    }
  }

  // Delete document and file
  static async deleteDocument(documentId) {
    try {
      const document = await Document.findById(documentId);

      if (!document) {
        throw new Error('Document not found');
      }

      // Delete physical file if it exists
      if (document.filePath && fs.existsSync(document.filePath)) {
        fs.unlinkSync(document.filePath);
      }

      // Delete from database
      await Document.findByIdAndDelete(documentId);

      return { success: true, documentId };
    } catch (error) {
      throw new Error(`Failed to delete document: ${error.message}`);
    }
  }

  // Delete multiple documents
  static async deleteDocuments(documentIds) {
    try {
      const documents = await Document.find({ _id: { $in: documentIds } });
      const errors = [];

      for (const doc of documents) {
        try {
          if (doc.filePath && fs.existsSync(doc.filePath)) {
            fs.unlinkSync(doc.filePath);
          }
        } catch (fileError) {
          errors.push({
            documentId: doc._id,
            error: `File deletion failed: ${fileError.message}`
          });
        }
      }

      const result = await Document.deleteMany({ _id: { $in: documentIds } });

      return {
        success: result.deletedCount > 0,
        deletedCount: result.deletedCount,
        errors: errors.length > 0 ? errors : undefined
      };
    } catch (error) {
      throw new Error(`Failed to delete documents: ${error.message}`);
    }
  }
}

export default DocumentService;

