import { useState, useEffect } from 'react'
import axios from 'axios'

export default function AnalyticsVisualization({ document, documentId }) {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchAnalytics()
  }, [documentId])

  const fetchAnalytics = async () => {
    try {
      setLoading(true)
      setError(null)
      const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'
      const response = await axios.get(
        `${API_BASE_URL}/processing/analytics/${documentId}`,
        { headers: { 'x-user-id': localStorage.getItem('userId') || 'user123' } }
      )
      if (response.data.success) {
        setAnalytics(response.data.data)
      } else {
        setAnalytics(generateDefaultAnalytics(document))
      }
    } catch (err) {
      console.error('Error fetching analytics:', err)
      setAnalytics(generateDefaultAnalytics(document))
    } finally {
      setLoading(false)
    }
  }

  const generateDefaultAnalytics = (doc) => {
    if (!doc) return null
    return {
      totalRows: doc.metadata?.rowCount || 0,
      totalColumns: doc.metadata?.columns?.length || 0,
      fileSize: doc.fileSize || 0,
      uploadDate: new Date(doc.uploadedAt).toLocaleDateString(),
      dataCompleteness: calculateCompleteness(doc)
    }
  }

  const calculateCompleteness = (doc) => {
    // Simple calculation based on available metadata
    const hasBasicInfo = doc.filename && doc.uploadedAt ? 50 : 0
    const hasMetadata = doc.metadata && doc.metadata.columns ? 30 : 0
    const hasSummary = doc.aiSummary ? 20 : 0
    return Math.min(100, hasBasicInfo + hasMetadata + hasSummary)
  }

  if (loading) {
    return <div className="text-center py-8">Loading analytics...</div>
  }

  if (!analytics) {
    return <div className="text-center py-8 text-gray-500">No analytics data available</div>
  }

  return (
    <div className="space-y-8">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 border border-blue-200">
          <p className="text-sm font-semibold text-blue-700 uppercase">Total Rows</p>
          <p className="text-4xl font-bold text-blue-900 mt-3">
            {analytics.totalRows?.toLocaleString() || 0}
          </p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6 border border-green-200">
          <p className="text-sm font-semibold text-green-700 uppercase">Total Columns</p>
          <p className="text-4xl font-bold text-green-900 mt-3">
            {analytics.totalColumns || 0}
          </p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6 border border-purple-200">
          <p className="text-sm font-semibold text-purple-700 uppercase">Completeness</p>
          <p className="text-4xl font-bold text-purple-900 mt-3">
            {Math.round(analytics.dataCompleteness || 0)}%
          </p>
        </div>
      </div>

      {/* Data Quality Overview */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Data Quality Overview</h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">Data Completeness</span>
              <span className="text-sm font-semibold text-gray-900">
                {Math.round(analytics.dataCompleteness || 0)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-gradient-to-r from-green-400 to-green-600 h-3 rounded-full"
                style={{ width: `${analytics.dataCompleteness || 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* File Information */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">File Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Upload Date</p>
            <p className="text-lg font-semibold text-gray-900 mt-1">
              {analytics.uploadDate || 'N/A'}
            </p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">File Size</p>
            <p className="text-lg font-semibold text-gray-900 mt-1">
              {formatFileSize(analytics.fileSize || 0)}
            </p>
          </div>
        </div>
      </div>

      {/* Column Statistics */}
      {document.metadata?.columns && document.metadata.columns.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Columns ({document.metadata.columns.length})</h3>
          <div className="space-y-2">
            {document.metadata.columns.slice(0, 10).map((col, idx) => (
              <div key={idx} className="p-3 bg-gray-50 rounded-lg flex justify-between items-center">
                <span className="text-sm font-medium text-gray-900">{col}</span>
                <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded">Column {idx + 1}</span>
              </div>
            ))}
            {document.metadata.columns.length > 10 && (
              <p className="text-sm text-gray-500 mt-2">
                +{document.metadata.columns.length - 10} more columns
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function formatFileSize(bytes) {
  if (!bytes) return 'N/A'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}
