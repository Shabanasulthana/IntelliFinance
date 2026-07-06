import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import FileUpload from '../components/FileUpload'
import documentService from '../services/documentService'

export default function Upload({ userId }) {
  const [uploadComplete, setUploadComplete] = useState(false)
  const [lastDocumentId, setLastDocumentId] = useState(null)
  const [previousUploads, setPreviousUploads] = useState([])
  const [loadingUploads, setLoadingUploads] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    // Ensure userId is in localStorage for API calls
    if (userId) {
      localStorage.setItem('userId', userId)
    }
    fetchPreviousUploads()
  }, [userId])

  const fetchPreviousUploads = async () => {
    try {
      setLoadingUploads(true)
      const userIdForApi = userId || localStorage.getItem('userId') || 'user123'
      const response = await fetch(`/api/documents?userId=${userIdForApi}`, {
        headers: {
          'x-user-id': userIdForApi
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      setPreviousUploads(Array.isArray(data) ? data : data.documents || [])
    } catch (error) {
      console.error('Error fetching uploads:', error)
      setPreviousUploads([])
    } finally {
      setLoadingUploads(false)
    }
  }

  const handleUploadComplete = (documentId) => {
    setLastDocumentId(documentId)
    setUploadComplete(true)
    fetchPreviousUploads()
    setTimeout(() => {
      navigate(`/dashboard/${documentId}`)
    }, 2000)
  }

  const handleDeleteUpload = async (e, documentId) => {
    e.stopPropagation()
    if (!window.confirm('Are you sure you want to delete this upload?')) {
      return
    }

    try {
      const userIdForApi = userId || localStorage.getItem('userId') || 'user123'
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'DELETE',
        headers: {
          'x-user-id': userIdForApi,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        fetchPreviousUploads()
      } else {
        alert('Failed to delete upload')
      }
    } catch (error) {
      console.error('Error deleting upload:', error)
      alert('Error deleting upload')
    }
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900">Upload Your Financial Data</h1>
        <p className="text-xl text-gray-600 mt-4">
          Upload Excel, CSV, or PDF files to instantly access analytics, forecasts, and AI insights
        </p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
          <div className="text-3xl mb-2">📄</div>
          <h3 className="font-bold text-gray-900">Multi-Format</h3>
          <p className="text-sm text-gray-600 mt-1">Excel, CSV, PDF</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
          <div className="text-3xl mb-2">📊</div>
          <h3 className="font-bold text-gray-900">Large Datasets</h3>
          <p className="text-sm text-gray-600 mt-1">1000+ columns supported</p>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-center">
          <div className="text-3xl mb-2">⚡</div>
          <h3 className="font-bold text-gray-900">Instant Analysis</h3>
          <p className="text-sm text-gray-600 mt-1">Automatic processing</p>
        </div>
      </div>

      {/* File Upload Component */}
      <FileUpload
        userId={userId}
        onUploadComplete={handleUploadComplete}
      />

      {/* What Happens Next */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-gray-200 rounded-lg p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">After Upload, You'll Get:</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex gap-3">
            <div className="text-2xl flex-shrink-0">📈</div>
            <div>
              <h3 className="font-bold text-gray-900">Data Analytics</h3>
              <p className="text-sm text-gray-600 mt-1">Column types, data quality, anomaly detection</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="text-2xl flex-shrink-0">🔮</div>
            <div>
              <h3 className="font-bold text-gray-900">Forecasting</h3>
              <p className="text-sm text-gray-600 mt-1">Time-series predictions with confidence levels</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="text-2xl flex-shrink-0">💬</div>
            <div>
              <h3 className="font-bold text-gray-900">AI Chat</h3>
              <p className="text-sm text-gray-600 mt-1">Ask questions about your data in natural language</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="text-2xl flex-shrink-0">📑</div>
            <div>
              <h3 className="font-bold text-gray-900">Reports</h3>
              <p className="text-sm text-gray-600 mt-1">Professional PDF and PowerPoint reports</p>
            </div>
          </div>
        </div>
      </div>

      {/* Previous Uploads */}
      {previousUploads.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Your Previous Uploads</h2>
          {loadingUploads ? (
            <div className="text-center py-8 text-gray-500">Loading uploads...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">File Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Uploaded</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-gray-900">Status</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {previousUploads.map(doc => (
                    <tr key={doc._id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">📄</span>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {doc.originalName || doc.filename?.split('-').slice(0, -2).join('-') || doc.filename}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(doc.uploadedAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full ${
                          doc.status === 'completed' ? 'bg-green-100 text-green-800' :
                          doc.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                          doc.status === 'failed' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {doc.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => navigate(`/dashboard/${doc._id}`)}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition"
                          >
                            View
                          </button>
                          <button
                            onClick={(e) => handleDeleteUpload(e, doc._id)}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
