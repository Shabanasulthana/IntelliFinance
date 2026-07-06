import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import api from '../services/api'

export default function DebugDashboard() {
  const { documentId } = useParams()
  const [responses, setResponses] = useState({})
  const [loading, setLoading] = useState(false)

  const fetchAllData = async () => {
    setLoading(true)
    setResponses({})

    try {
      console.log('Fetching data for document:', documentId)

      // Fetch document
      const docRes = await api.get(`/documents/${documentId}`)
      setResponses(prev => ({ ...prev, document: docRes }))
      console.log('Document:', docRes)

      // Fetch KPIs
      try {
        const kpiRes = await api.get(`/processing/dashboard-kpis/${documentId}`)
        setResponses(prev => ({ ...prev, kpis: kpiRes }))
        console.log('KPIs:', kpiRes)
      } catch (err) {
        setResponses(prev => ({ ...prev, kpisError: err.message }))
        console.error('KPI Error:', err)
      }

      // Fetch Time Series
      try {
        const tsRes = await api.get(`/processing/time-series/${documentId}`)
        setResponses(prev => ({ ...prev, timeSeries: tsRes }))
        console.log('Time Series:', tsRes)
      } catch (err) {
        setResponses(prev => ({ ...prev, tsError: err.message }))
        console.error('TS Error:', err)
      }

      // Fetch Location
      try {
        const locRes = await api.get(`/processing/location-analysis/${documentId}`)
        setResponses(prev => ({ ...prev, location: locRes }))
        console.log('Location:', locRes)
      } catch (err) {
        setResponses(prev => ({ ...prev, locError: err.message }))
        console.error('Location Error:', err)
      }
    } catch (err) {
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (documentId) {
      fetchAllData()
    }
  }, [documentId])

  return (
    <div className="space-y-6 pb-8">
      <h1 className="text-4xl font-bold text-gray-900">🐛 Debug Dashboard</h1>

      <button
        onClick={fetchAllData}
        disabled={loading}
        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? 'Loading...' : '🔄 Refresh All'}
      </button>

      {/* Document Info */}
      {responses.document && (
        <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">📄 Document</h2>
          <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96 text-sm">
            {JSON.stringify(responses.document, null, 2)}
          </pre>
        </div>
      )}

      {/* KPIs */}
      <div className="bg-white rounded-lg shadow p-6 border border-green-200">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">📊 KPIs</h2>
        {responses.kpis ? (
          <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96 text-sm">
            {JSON.stringify(responses.kpis, null, 2)}
          </pre>
        ) : responses.kpisError ? (
          <p className="text-red-600 font-bold">{responses.kpisError}</p>
        ) : (
          <p className="text-gray-600">Loading...</p>
        )}
      </div>

      {/* Time Series */}
      <div className="bg-white rounded-lg shadow p-6 border border-blue-200">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">📈 Time Series</h2>
        {responses.timeSeries ? (
          <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96 text-sm">
            {JSON.stringify(responses.timeSeries, null, 2)}
          </pre>
        ) : responses.tsError ? (
          <p className="text-red-600 font-bold">{responses.tsError}</p>
        ) : (
          <p className="text-gray-600">Loading...</p>
        )}
      </div>

      {/* Location */}
      <div className="bg-white rounded-lg shadow p-6 border border-purple-200">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">📍 Location</h2>
        {responses.location ? (
          <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96 text-sm">
            {JSON.stringify(responses.location, null, 2)}
          </pre>
        ) : responses.locError ? (
          <p className="text-red-600 font-bold">{responses.locError}</p>
        ) : (
          <p className="text-gray-600">Loading...</p>
        )}
      </div>

      {/* Summary */}
      <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">📋 Summary</h2>
        <ul className="space-y-2 text-lg">
          <li>
            <span className="font-bold">Document ID:</span> {documentId}
          </li>
          <li>
            <span className="font-bold">KPIs Available:</span>{' '}
            {responses.kpis ? '✅' : responses.kpisError ? '❌' : '⏳'}
          </li>
          <li>
            <span className="font-bold">Time Series Available:</span>{' '}
            {responses.timeSeries?.timeSeries ? '✅' : responses.tsError ? '❌' : '⏳'}
          </li>
          <li>
            <span className="font-bold">Location Available:</span>{' '}
            {responses.location?.locationAnalysis ? '✅' : responses.locError ? '❌' : '⏳'}
          </li>
        </ul>
      </div>
    </div>
  )
}
