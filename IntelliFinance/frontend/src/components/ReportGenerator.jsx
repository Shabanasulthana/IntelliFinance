import { useState } from 'react'
import api from '../services/api'

export default function ReportGenerator({ documentId, documentName, onClose }) {
  const [format, setFormat] = useState('pdf')
  const [options, setOptions] = useState({
    includeForecasts: true,
    includeCharts: true,
    includeRawData: false
  })
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const handleGenerateReport = async () => {
    setGenerating(true)
    setError(null)
    setSuccess(false)

    try {
      const response = await api.post(`/reports/generate/${documentId}`, {
        format,
        ...options
      })

      if (response.success) {
        setSuccess(true)
        downloadReport(response.downloadName || response.filename, format)

        setTimeout(() => {
          onClose()
        }, 2000)
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate report')
    } finally {
      setGenerating(false)
    }
  }

  const downloadReport = (filename, fileFormat) => {
    const link = document.createElement('a')
    link.href = `/api/reports/${filename}`
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="border-b border-gray-200 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Generate Report</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {success && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 font-medium">✓ Report generated successfully!</p>
              <p className="text-sm text-green-700 mt-1">Your report is downloading...</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800 font-medium">✗ Error</p>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          )}

          {!success && !error && (
            <>
              {/* Document Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-gray-600">Document</p>
                <p className="font-semibold text-gray-900 mt-1">{documentName}</p>
              </div>

              {/* Format Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Report Format
                </label>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition">
                    <input
                      type="radio"
                      name="format"
                      value="pdf"
                      checked={format === 'pdf'}
                      onChange={(e) => setFormat(e.target.value)}
                      className="w-4 h-4"
                    />
                    <div>
                      <p className="font-medium text-gray-900">📄 PDF Report</p>
                      <p className="text-sm text-gray-600">Professional, printable format</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition">
                    <input
                      type="radio"
                      name="format"
                      value="ppt"
                      checked={format === 'ppt'}
                      onChange={(e) => setFormat(e.target.value)}
                      className="w-4 h-4"
                    />
                    <div>
                      <p className="font-medium text-gray-900">📊 PowerPoint</p>
                      <p className="text-sm text-gray-600">Presentation format with slides</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Options */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Include in Report
                </label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options.includeForecasts}
                      onChange={(e) =>
                        setOptions({ ...options, includeForecasts: e.target.checked })
                      }
                      className="w-4 h-4"
                    />
                    <span className="text-sm text-gray-700">Forecast predictions</span>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options.includeCharts}
                      onChange={(e) =>
                        setOptions({ ...options, includeCharts: e.target.checked })
                      }
                      className="w-4 h-4"
                    />
                    <span className="text-sm text-gray-700">Charts and visualizations</span>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options.includeRawData}
                      onChange={(e) =>
                        setOptions({ ...options, includeRawData: e.target.checked })
                      }
                      className="w-4 h-4"
                    />
                    <span className="text-sm text-gray-700">Raw data summary</span>
                  </label>
                </div>
              </div>

              {/* Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <span className="font-semibold">💡 Tip:</span> Reports include executive summaries, data analysis, and AI-generated insights.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 p-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={generating}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition font-medium disabled:opacity-50"
          >
            Cancel
          </button>
          {!success && (
            <button
              onClick={handleGenerateReport}
              disabled={generating}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50"
            >
              {generating ? '⏳ Generating...' : '📥 Generate Report'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
