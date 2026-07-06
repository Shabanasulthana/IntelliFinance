import apiClient from './api'

export const documentService = {
  // Get all documents with pagination
  getDocuments: (skip = 0, limit = 20, type = null, status = null) => {
    const params = new URLSearchParams()
    params.append('skip', skip)
    params.append('limit', limit)
    if (type) params.append('type', type)
    if (status) params.append('status', status)

    return apiClient.get(`/documents?${params.toString()}`)
  },

  // Get single document
  getDocument: (documentId) => {
    return apiClient.get(`/documents/${documentId}`)
  },

  // Get documents by type
  getDocumentsByType: (documentType, skip = 0, limit = 20) => {
    return apiClient.get(`/documents/type/${documentType}?skip=${skip}&limit=${limit}`)
  },

  // Search documents
  searchDocuments: (query, skip = 0, limit = 20) => {
    return apiClient.get(`/documents/search/${query}?skip=${skip}&limit=${limit}`)
  },

  // Get upload statistics
  getStats: () => {
    return apiClient.get('/documents/stats/overview')
  },

  // Update document status
  updateStatus: (documentId, status, metadata = {}) => {
    return apiClient.patch(`/documents/${documentId}/status`, {
      status,
      metadata
    })
  },

  // Delete document
  deleteDocument: (documentId) => {
    return apiClient.delete(`/documents/${documentId}`)
  },

  // Delete multiple documents
  deleteDocuments: (documentIds) => {
    return apiClient.post('/documents/delete-batch', {
      documentIds
    })
  }
}

export default documentService
