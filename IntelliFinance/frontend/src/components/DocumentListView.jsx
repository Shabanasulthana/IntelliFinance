import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export default function DocumentListView({ filters, userId }) {
  const navigate = useNavigate()
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        setLoading(true)
        const userIdForApi = userId || localStorage.getItem('userId') || 'user123'

        // Save userId to localStorage for future API calls
        if (userId) {
          localStorage.setItem('userId', userId)
        }

        const response = await fetch(`/api/documents?userId=${userIdForApi}`, {
          headers: {
            'x-user-id': userIdForApi,
            'Content-Type': 'application/json'
          }
        })

        if (response.ok) {
          const data = await response.json()
          setDocuments(Array.isArray(data) ? data : data.documents || [])
        } else {
          console.error('Failed to fetch documents:', response.status)
        }
      } catch (error) {
        console.error('Error fetching documents:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchDocuments()
  }, [userId])

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.filename?.toLowerCase().includes(filters.search.toLowerCase()) || false
    const matchesType = filters.type === 'all' || doc.type === filters.type
    const matchesStatus = filters.status === 'all' || doc.status === filters.status
    return matchesSearch && matchesType && matchesStatus
  })

  if (loading) {
    return <div className="text-center py-12">Loading documents...</div>
  }

  if (filteredDocuments.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No documents found</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {filteredDocuments.map(doc => (
        <div
          key={doc._id}
          onClick={() => navigate(`/dashboard/${doc._id}`)}
          className="card cursor-pointer hover:shadow-lg transition-shadow"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900">{doc.filename}</h3>
              <p className="text-sm text-gray-500 mt-1">
                Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}
              </p>
              {doc.summary && (
                <p className="text-sm text-gray-600 mt-2">{doc.summary}</p>
              )}
            </div>
            <div className="ml-4 text-right">
              <span className={`inline-block px-3 py-1 text-sm font-medium rounded-full ${
                doc.status === 'completed' ? 'bg-green-100 text-green-800' :
                doc.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                doc.status === 'failed' ? 'bg-red-100 text-red-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {doc.status || 'Unknown'}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
