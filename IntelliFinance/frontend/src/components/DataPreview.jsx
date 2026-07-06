import { useState } from 'react'

export default function DataPreview({ file, data, onClose, document }) {
  const [currentSheet, setCurrentSheet] = useState(0)
  const [columnFilter, setColumnFilter] = useState('')

  if (!data && !document) return null

  // Use document metadata if available
  const columns = document?.metadata?.columns || data?.columns || []
  const rowCount = document?.metadata?.rowCount || data?.rowCount || 0
  const columnCount = columns.length

  const filteredColumns = columns.filter(col =>
    col.toLowerCase().includes(columnFilter.toLowerCase())
  )

  const dataQuality = document?.metadata?.dataQuality || data?.metadata?.dataQuality || 'Good'
  const fileName = file?.name || document?.originalName || 'Document'

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl max-h-[90vh] overflow-auto w-full">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">📊 Data Preview</h2>
            <p className="text-gray-600 mt-1">{fileName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <div className="text-2xl font-bold text-blue-600">{rowCount}</div>
              <div className="text-sm text-gray-600 mt-1">Total Rows</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
              <div className="text-2xl font-bold text-green-600">{columnCount}</div>
              <div className="text-sm text-gray-600 mt-1">Columns</div>
            </div>
            <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
              <div className="text-2xl font-bold text-purple-600">1</div>
              <div className="text-sm text-gray-600 mt-1">Sheets</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
              <div className="text-2xl font-bold text-orange-600">{dataQuality}</div>
              <div className="text-sm text-gray-600 mt-1">Data Quality</div>
            </div>
          </div>

          {/* Sheet Selector */}
          {sheetNames.length > 1 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Select Sheet</h3>
              <div className="flex gap-2 flex-wrap">
                {sheetNames.map((sheet, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSheet(idx)}
                    className={`px-4 py-2 rounded-lg transition-colors font-medium ${
                      currentSheet === idx
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {sheet}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Column Filter */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Columns ({filteredColumns.length})</h3>
            <input
              type="text"
              placeholder="Filter columns by name..."
              value={columnFilter}
              onChange={(e) => setColumnFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Column Details */}
          <div className="space-y-2">
            {filteredColumns.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No columns match your filter
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto">
                {filteredColumns.map((col) => {
                  const columnType = columnTypes[col] || 'unknown'
                  const colorMap = {
                    numeric: 'bg-blue-100 text-blue-800 border-blue-300',
                    date: 'bg-green-100 text-green-800 border-green-300',
                    text: 'bg-purple-100 text-purple-800 border-purple-300',
                    unknown: 'bg-gray-100 text-gray-800 border-gray-300'
                  }

                  return (
                    <div
                      key={col}
                      className={`p-3 rounded-lg border ${colorMap[columnType]}`}
                    >
                      <div className="font-medium text-sm">{col}</div>
                      <div className="text-xs opacity-75 mt-1 capitalize">{columnType}</div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Data Table Preview */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Sample Data (First 10 rows)</h3>
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {filteredColumns.slice(0, 10).map((col) => (
                      <th key={col} className="px-4 py-2 text-left font-semibold text-gray-700">
                        {col}
                      </th>
                    ))}
                    {columns.length > 10 && (
                      <th className="px-4 py-2 text-center font-semibold text-gray-700">
                        +{columns.length - 10} more
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 10).map((row, rowIdx) => (
                    <tr
                      key={rowIdx}
                      className={rowIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                    >
                      {filteredColumns.slice(0, 10).map((col) => (
                        <td key={`${rowIdx}-${col}`} className="px-4 py-2 text-gray-600">
                          {String(row[col] || '-').substring(0, 50)}
                        </td>
                      ))}
                      {columns.length > 10 && (
                        <td className="px-4 py-2 text-center text-gray-400 text-sm">
                          ⋯
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > 10 && (
              <p className="text-sm text-gray-600 mt-2">
                Showing 10 of {rows.length} rows
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 p-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
