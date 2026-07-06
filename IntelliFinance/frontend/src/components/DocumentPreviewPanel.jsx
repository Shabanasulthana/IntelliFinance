import { useState } from 'react'

export default function DocumentPreviewPanel({ document, onClose, onDelete }) {
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return
    }
    setDeleting(true)
    try {
      await onDelete(document._id)
      onClose()
    } catch (error) {
      console.error('Delete failed:', error)
      setDeleting(false)
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'processing':
        return 'bg-yellow-100 text-yellow-800'
      case 'failed':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-blue-100 text-blue-800'
    }
  }

  const getTypeIcon = (type) => {
    const icons = {
      pdf: '📄',
      excel: '📊',
      csv: '📈',
      image: '🖼️'
    }
    return icons[type] || '📁'
  }

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-96 bg-white shadow-lg overflow-y-auto z-40">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Document Details</h2>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        {/* File Preview */}
        <div className="bg-gray-100 rounded-lg p-8 flex flex-col items-center justify-center min-h-40">
          <div className="text-5xl mb-3">{getTypeIcon(document.documentType)}</div>
          <p className="text-sm text-gray-600 text-center">Preview not available for this file type</p>
        </div>

        {/* File Information */}
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase">Filename</label>
            <p className="text-sm text-gray-900 mt-1 break-words">{document.originalName}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">File Type</label>
              <p className="text-sm text-gray-900 mt-1 capitalize">{document.documentType}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">File Size</label>
              <p className="text-sm text-gray-900 mt-1">{document.fileSize}</p>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase">Status</label>
            <div className="mt-1">
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(document.status)}`}>
                {document.status.charAt(0).toUpperCase() + document.status.slice(1)}
              </span>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase">Uploaded</label>
            <p className="text-sm text-gray-900 mt-1">{formatDate(document.uploadedAt)}</p>
          </div>

          {document.errorMessage && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <label className="text-xs font-semibold text-red-800 uppercase">Error</label>
              <p className="text-sm text-red-700 mt-1">{document.errorMessage}</p>
            </div>
          )}
        </div>

        {/* Metadata */}
        {document.metadata && Object.keys(document.metadata).length > 0 && (
          <div className="border-t border-gray-200 pt-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Processing Info</h3>
            <div className="space-y-2">
              {Object.entries(document.metadata).map(([key, value]) => {
                if (value === null || value === undefined) return null
                return (
                  <div key={key} className="text-sm">
                    <span className="text-gray-600">{key}:</span>
                    <span className="text-gray-900 font-medium ml-2">
                      {Array.isArray(value) ? value.join(', ') : String(value)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* MIME Type Info */}
        <div className="bg-gray-50 rounded-lg p-3">
          <p className="text-xs text-gray-600">
            <span className="font-medium">MIME Type:</span> {document.mimeType}
          </p>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="sticky bottom-0 bg-white border-t border-gray-200 p-6 space-y-3">
        <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
          Download
        </button>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="w-full px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors font-medium disabled:opacity-50"
        >
          {deleting ? 'Deleting...' : 'Delete Document'}
        </button>
      </div>
    </div>
  )
}
