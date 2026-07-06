import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import ReportGenerator from '../components/ReportGenerator'
import AnalyticsVisualization from '../components/AnalyticsVisualization'
import SummaryVisualization from '../components/SummaryVisualization'
import ChatbotVisualization from '../components/ChatbotVisualization'
import FinancialAnalysisDashboard from '../components/FinancialAnalysisDashboard'
import api from '../services/api'
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export default function Dashboard({ userId }) {
  const { documentId } = useParams()
  const navigate = useNavigate()
  const [document, setDocument] = useState(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')
  const [showChat, setShowChat] = useState(false)
  const [showReportGen, setShowReportGen] = useState(false)
  const [showDataPreview, setShowDataPreview] = useState(false)
  const [error, setError] = useState(null)
  const [detailedData, setDetailedData] = useState(null)

  // Fetch document on load
  useEffect(() => {
    fetchDocument()
  }, [documentId])

  // Auto-process document if not processed
  useEffect(() => {
    if (document && document.status === 'uploaded' && !processing) {
      processDocument()
    }
  }, [document])

  const fetchDocument = async () => {
    try {
      setLoading(true)
      setError(null)
      if (documentId) {
        const response = await api.get(`/documents/${documentId}`)
        console.log('Document fetched:', response);
        const doc = response?.document || response;
        console.log('Setting document:', doc);
        setDocument(doc)
        // Fetch detailed data
        fetchDetailedData()
      }
    } catch (error) {
      console.error('Error loading document:', error)
      setError('Failed to load document. ' + (error.message || ''))
    } finally {
      setLoading(false)
    }
  }

  const fetchDetailedData = async () => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/processing/financial-analysis/${documentId}`,
        { headers: { 'x-user-id': userId || 'user123' } }
      )
      if (response.data.success) {
        setDetailedData(response.data.analysis)
      }
    } catch (err) {
      console.log('Detailed data not available')
    }
  }

  const processDocument = async () => {
    if (!documentId || processing) return

    try {
      setProcessing(true)
      console.log('Auto-processing document:', documentId)

      // Call processing API
      const response = await api.post(`/processing/process/${documentId}`)
      console.log('Processing response:', response)

      if (response.success || response.data?.success) {
        // Refresh document data
        await fetchDocument()
      } else {
        console.warn('Processing returned unexpected response:', response)
        // Still refresh after a delay
        setTimeout(() => fetchDocument(), 2000)
      }
    } catch (error) {
      console.error('Processing error:', error)
      setError('Processing started but may take a moment. Refreshing...')
      // Still try to refresh after a delay
      setTimeout(() => fetchDocument(), 2000)
    } finally {
      setProcessing(false)
    }
  }

  if (!documentId) {
    return (
      <div className="text-center py-16">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">No Document Selected</h2>
        <p className="text-gray-600 mb-8">Upload a document to view its analytics and insights.</p>
        <a href="/upload" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
          📤 Upload Document
        </a>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="text-center py-16">
        <div className="inline-block animate-spin text-4xl mb-4">⟳</div>
        <p className="text-gray-600 text-lg">Loading your document...</p>
        <p className="text-gray-500 text-sm mt-3">This may take a moment for large files</p>
      </div>
    )
  }

  if (!document) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
        <h2 className="text-2xl font-bold text-red-900 mb-2">Document Not Found</h2>
        <p className="text-red-700 mb-6">Unable to load document {documentId}</p>
        {error && <p className="text-red-600 mb-4">{error}</p>}
        <button 
          onClick={() => navigate('/documents')}
          className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
        >
          ← Back to Documents
        </button>
      </div>
    )
  }

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const rowCount = document.metadata?.rowCount || 0
  const columnCount = document.metadata?.columns?.length || 0
  const isProcessed = document.status === 'completed'

  return (
    <div className="space-y-8 pb-8">
      {/* Error Alert */}
      {error && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center justify-between">
          <p className="text-yellow-800">{error}</p>
          <button
            onClick={() => fetchDocument()}
            className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition font-semibold text-sm"
          >
            🔄 Retry
          </button>
        </div>
      )}

      {/* Processing State */}
      {processing && (
        <div className="bg-blue-50 border border-blue-300 rounded-lg p-4 text-center">
          <div className="inline-block animate-spin text-2xl mr-3">⟳</div>
          <p className="text-blue-900 font-semibold inline-block">Processing your data...</p>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex gap-2 border-b border-gray-200 overflow-x-auto flex-wrap">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-3 font-semibold border-b-2 transition whitespace-nowrap text-sm ${
            activeTab === 'overview'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          📊 Overview
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          disabled={!isProcessed}
          className={`px-4 py-3 font-semibold border-b-2 transition whitespace-nowrap text-sm ${
            activeTab === 'analytics'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900 disabled:opacity-50'
          }`}
        >
          📉 Analytics
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          disabled={!isProcessed}
          className={`px-4 py-3 font-semibold border-b-2 transition whitespace-nowrap text-sm ${
            activeTab === 'chat'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900 disabled:opacity-50'
          }`}
        >
          💬 AI Chat
        </button>
        <button
          onClick={() => setActiveTab('summary')}
          disabled={!isProcessed}
          className={`px-4 py-3 font-semibold border-b-2 transition whitespace-nowrap text-sm ${
            activeTab === 'summary'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900 disabled:opacity-50'
          }`}
        >
          📋 Summary
        </button>
        <button
          onClick={() => setActiveTab('financial')}
          disabled={!isProcessed}
          className={`px-4 py-3 font-semibold border-b-2 transition whitespace-nowrap text-sm ${
            activeTab === 'financial'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900 disabled:opacity-50'
          }`}
        >
          💰 Financial Analysis
        </button>
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* File Header */}
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-4">{document.originalName}</h1>
              <p className="text-gray-600">📅 {new Date(document.uploadedAt).toLocaleDateString()}</p>
            </div>

            {/* File Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border-2 border-blue-300 shadow-lg">
                <p className="text-sm text-blue-700 font-bold">FILE TYPE</p>
                <p className="text-3xl font-bold text-blue-900 mt-2">{document.documentType?.toUpperCase() || 'FILE'}</p>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border-2 border-green-300 shadow-lg">
                <p className="text-sm text-green-700 font-bold">FILE SIZE</p>
                <p className="text-3xl font-bold text-green-900 mt-2">{formatFileSize(document.fileSize)}</p>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border-2 border-purple-300 shadow-lg">
                <p className="text-sm text-purple-700 font-bold">TOTAL ROWS</p>
                <p className="text-3xl font-bold text-purple-900 mt-2">{rowCount.toLocaleString()}</p>
              </div>
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6 border-2 border-orange-300 shadow-lg">
                <p className="text-sm text-orange-700 font-bold">COLUMNS</p>
                <p className="text-3xl font-bold text-orange-900 mt-2">{columnCount}</p>
              </div>
            </div>

            {/* Features Section */}
            {isProcessed && (
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl shadow-lg p-12 border-2 border-blue-300">
                <h3 className="text-4xl font-bold text-gray-900 mb-10">⚡ What You Can Do</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  <button
                    onClick={() => setActiveTab('financial')}
                    className="p-10 bg-white rounded-xl shadow-lg border-2 border-green-300 hover:shadow-2xl transition text-center hover:scale-105"
                  >
                    <p className="text-7xl mb-4">💰</p>
                    <p className="text-3xl font-bold text-gray-900">View Dashboard</p>
                    <p className="text-lg text-gray-600 mt-3">Financial Analysis</p>
                  </button>
                  <button
                    onClick={() => setActiveTab('analytics')}
                    className="p-10 bg-white rounded-xl shadow-lg border-2 border-blue-300 hover:shadow-2xl transition text-center hover:scale-105"
                  >
                    <p className="text-7xl mb-4">📈</p>
                    <p className="text-3xl font-bold text-gray-900">Analytics</p>
                    <p className="text-lg text-gray-600 mt-3">Statistical breakdown & trends</p>
                  </button>
                  <button
                    onClick={() => setActiveTab('chat')}
                    className="p-10 bg-white rounded-xl shadow-lg border-2 border-green-300 hover:shadow-2xl transition text-center hover:scale-105"
                  >
                    <p className="text-7xl mb-4">💬</p>
                    <p className="text-3xl font-bold text-gray-900">AI Chat</p>
                    <p className="text-lg text-gray-600 mt-3">Ask about your data</p>
                  </button>
                  <button
                    onClick={() => setShowReportGen(true)}
                    className="p-10 bg-white rounded-xl shadow-lg border-2 border-orange-300 hover:shadow-2xl transition text-center hover:scale-105"
                  >
                    <p className="text-7xl mb-4">📄</p>
                    <p className="text-3xl font-bold text-gray-900">Reports</p>
                    <p className="text-lg text-gray-600 mt-3">Download PDF/PowerPoint</p>
                  </button>
                  <button
                    onClick={() => setActiveTab('preview')}
                    className="p-10 bg-white rounded-xl shadow-lg border-2 border-indigo-300 hover:shadow-2xl transition text-center hover:scale-105"
                  >
                    <p className="text-7xl mb-4">👁️</p>
                    <p className="text-3xl font-bold text-gray-900">Data Preview</p>
                    <p className="text-lg text-gray-600 mt-3">View raw data & columns</p>
                  </button>
                </div>
              </div>
            )}

            {/* AI Summary */}
            {document.aiSummary && (
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl shadow-lg p-10 border-2 border-blue-300">
                <h3 className="text-3xl font-bold text-gray-900 mb-4">🤖 AI Summary</h3>
                <p className="text-gray-700 leading-relaxed text-xl">{document.aiSummary}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'preview' && detailedData && detailedData.aggregatedData && detailedData.aggregatedData.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
              <h3 className="text-lg font-semibold text-gray-900">Detailed Data</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-700">{detailedData.selectedCategory?.name}</th>
                    {detailedData.financialColumns.revenue && <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">Revenue</th>}
                    {detailedData.financialColumns.expense && <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">Expenses</th>}
                    {detailedData.financialColumns.profit && <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">Profit</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {detailedData.aggregatedData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-900 font-medium">{row[detailedData.selectedCategory?.name]}</td>
                      {detailedData.financialColumns.revenue && (
                        <td className="px-6 py-4 text-right text-sm text-gray-900">
                          ${row.revenue?.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                        </td>
                      )}
                      {detailedData.financialColumns.expense && (
                        <td className="px-6 py-4 text-right text-sm text-gray-900">
                          ${row.expense?.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                        </td>
                      )}
                      {detailedData.financialColumns.profit && (
                        <td className="px-6 py-4 text-right text-sm font-medium">
                          <span className={row.profit >= 0 ? 'text-green-600' : 'text-red-600'}>
                            ${row.profit?.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </span>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}



        {activeTab === 'analytics' && isProcessed && (
          <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
            <AnalyticsVisualization document={document} documentId={documentId} />
          </div>
        )}

        {activeTab === 'chat' && isProcessed && (
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden" style={{ height: '700px' }}>
            <ChatbotVisualization
              documentId={documentId}
              document={document}
            />
          </div>
        )}

        {activeTab === 'summary' && isProcessed && (
          <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
            <SummaryVisualization
              document={document}
              forecast={document.forecastData}
            />
          </div>
        )}

        {activeTab === 'financial' && isProcessed && (
          <FinancialAnalysisDashboard documentId={documentId} />
        )}

        {!isProcessed && (activeTab === 'forecast' || activeTab === 'chat' || activeTab === 'financial') && (
          <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-8 text-center">
            <div className="text-4xl mb-3">⏳</div>
            <p className="text-lg font-bold text-yellow-900">Your file is being processed...</p>
            <p className="text-yellow-800 mt-2">This feature will be available once processing is complete</p>
          </div>
        )}
      </div>

      {/* Modals */}
      {showDataPreview && (
        <DataPreview
          file={{ name: document.originalName }}
          document={document}
          onClose={() => setShowDataPreview(false)}
        />
      )}

      {showReportGen && (
        <ReportGenerator
          documentId={documentId}
          documentName={document.originalName}
          onClose={() => setShowReportGen(false)}
        />
      )}
    </div>
  )
}
