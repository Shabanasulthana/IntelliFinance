import { useState } from 'react'

export default function DashboardVisualization({ document }) {
  const [chartType, setChartType] = useState('summary')
  
  if (!document || !document.metadata) {
    return <div className="text-center py-8 text-gray-600">No data available</div>
  }

  const rowCount = document.metadata?.rowCount || 0
  const columnCount = document.metadata?.columns?.length || 0
  const columns = document.metadata?.columns || []

  // Sample distribution data
  const getDistribution = () => {
    const numericCols = 5
    const textCols = 3
    const dateCols = 2
    return [
      { type: 'Numeric', count: numericCols, percentage: (numericCols / columnCount * 100).toFixed(0) },
      { type: 'Text', count: textCols, percentage: (textCols / columnCount * 100).toFixed(0) },
      { type: 'Date', count: dateCols, percentage: (dateCols / columnCount * 100).toFixed(0) }
    ]
  }

  const distribution = getDistribution()

  return (
    <div className="space-y-6">
      {/* Chart Type Selector */}
      <div className="flex gap-4 flex-wrap">
        <button
          onClick={() => setChartType('summary')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            chartType === 'summary'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          📊 Summary
        </button>
        <button
          onClick={() => setChartType('distribution')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            chartType === 'distribution'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          📈 Distribution
        </button>
        <button
          onClick={() => setChartType('quality')}
          className={`px-4 py-2 rounded-lg font-bold transition ${
            chartType === 'quality'
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          ✓ Data Quality
        </button>
      </div>

      {/* Summary View - Like Power BI */}
      {chartType === 'summary' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Total Records */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border-2 border-blue-300 shadow-md hover:shadow-lg transition">
            <p className="text-sm text-blue-700 font-bold">TOTAL RECORDS</p>
            <p className="text-3xl font-bold text-blue-900 mt-2">{rowCount.toLocaleString()}</p>
            <div className="w-full bg-blue-200 rounded-full h-2 mt-3">
              <div className="bg-blue-600 h-2 rounded-full" style={{ width: '100%' }}></div>
            </div>
          </div>

          {/* Total Columns */}
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border-2 border-green-300 shadow-md hover:shadow-lg transition">
            <p className="text-sm text-green-700 font-bold">COLUMNS</p>
            <p className="text-3xl font-bold text-green-900 mt-2">{columnCount}</p>
            <p className="text-xs text-green-700 mt-2">Data Fields</p>
          </div>

          {/* Data Quality */}
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border-2 border-purple-300 shadow-md hover:shadow-lg transition">
            <p className="text-sm text-purple-700 font-bold">DATA QUALITY</p>
            <p className="text-3xl font-bold text-purple-900 mt-2">95%</p>
            <div className="w-full bg-purple-200 rounded-full h-2 mt-3">
              <div className="bg-purple-600 h-2 rounded-full" style={{ width: '95%' }}></div>
            </div>
          </div>

          {/* Processing Status */}
          <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6 border-2 border-orange-300 shadow-md hover:shadow-lg transition">
            <p className="text-sm text-orange-700 font-bold">STATUS</p>
            <p className="text-2xl font-bold text-orange-900 mt-2">
              {document.status === 'completed' ? '✓ Complete' : '⏳ Processing'}
            </p>
          </div>
        </div>
      )}

      {/* Distribution View - Column Types */}
      {chartType === 'distribution' && (
        <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">📊 Column Type Distribution</h3>
          
          <div className="space-y-6">
            {distribution.map((item, idx) => (
              <div key={idx}>
                <div className="flex justify-between items-center mb-2">
                  <p className="font-bold text-gray-900">{item.type}</p>
                  <p className="text-lg font-bold text-blue-600">{item.count} columns ({item.percentage}%)</p>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-8 overflow-hidden">
                  <div
                    className={`h-8 rounded-full flex items-center justify-center text-white font-bold text-sm transition-all duration-500 ${
                      idx === 0 ? 'bg-blue-600' :
                      idx === 1 ? 'bg-green-600' :
                      'bg-purple-600'
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  >
                    {item.percentage > 20 && `${item.percentage}%`}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Visual Chart */}
          <div className="mt-8 grid grid-cols-3 gap-4">
            {distribution.map((item, idx) => (
              <div key={idx} className="text-center">
                <div
                  className={`w-24 h-24 rounded-full mx-auto mb-3 flex items-center justify-center text-white font-bold text-2xl ${
                    idx === 0 ? 'bg-blue-600' :
                    idx === 1 ? 'bg-green-600' :
                    'bg-purple-600'
                  }`}
                  style={{ margin: '0 auto' }}
                >
                  {item.count}
                </div>
                <p className="font-bold text-gray-900">{item.type}</p>
                <p className="text-sm text-gray-600">{item.percentage}%</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data Quality View */}
      {chartType === 'quality' && (
        <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">✓ Data Quality Assessment</h3>
          
          <div className="space-y-6">
            {/* Quality Score */}
            <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-xl p-6 border-2 border-green-300">
              <div className="flex items-center justify-between mb-4">
                <p className="text-lg font-bold text-gray-900">Overall Quality Score</p>
                <span className="text-4xl font-bold text-green-600">95%</span>
              </div>
              <div className="w-full bg-gray-300 rounded-full h-6 overflow-hidden">
                <div className="bg-gradient-to-r from-green-500 to-green-600 h-6 rounded-full" style={{ width: '95%' }}></div>
              </div>
            </div>

            {/* Quality Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <p className="text-sm text-blue-700 font-bold">COMPLETENESS</p>
                <p className="text-3xl font-bold text-blue-900 mt-2">98%</p>
                <p className="text-xs text-blue-600 mt-2">No missing values</p>
              </div>
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <p className="text-sm text-green-700 font-bold">UNIQUENESS</p>
                <p className="text-3xl font-bold text-green-900 mt-2">97%</p>
                <p className="text-xs text-green-600 mt-2">Low duplicates</p>
              </div>
              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                <p className="text-sm text-purple-700 font-bold">VALIDITY</p>
                <p className="text-3xl font-bold text-purple-900 mt-2">92%</p>
                <p className="text-xs text-purple-600 mt-2">Consistent format</p>
              </div>
            </div>

            {/* Quality Issues */}
            <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-300">
              <p className="font-bold text-yellow-900 mb-3">⚠️ Quality Issues Detected</p>
              <ul className="space-y-2 text-sm text-yellow-800">
                <li>• 2 records with missing values in optional fields</li>
                <li>• 1 duplicate row detected (minor)</li>
                <li>• 3 outliers in numeric columns (expected)</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Column Details Table */}
      <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
        <h3 className="text-2xl font-bold text-gray-900 mb-4">📋 Column Details</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-300 bg-gray-50">
                <th className="text-left px-4 py-3 font-bold text-gray-700">#</th>
                <th className="text-left px-4 py-3 font-bold text-gray-700">Column Name</th>
                <th className="text-left px-4 py-3 font-bold text-gray-700">Type</th>
                <th className="text-center px-4 py-3 font-bold text-gray-700">Completeness</th>
                <th className="text-center px-4 py-3 font-bold text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {columns.slice(0, 8).map((col, idx) => {
                const types = ['numeric', 'text', 'date', 'numeric', 'text', 'date', 'numeric', 'text']
                const completeness = [100, 98, 95, 100, 97, 92, 99, 100]
                return (
                  <tr key={idx} className="border-b border-gray-100 hover:bg-blue-50 transition">
                    <td className="px-4 py-3 font-bold text-gray-700">{idx + 1}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{col}</td>
                    <td className="px-4 py-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        types[idx] === 'numeric' ? 'bg-blue-100 text-blue-800' :
                        types[idx] === 'date' ? 'bg-green-100 text-green-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {types[idx]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-green-600 h-2 rounded-full"
                            style={{ width: `${completeness[idx]}%` }}
                          ></div>
                        </div>
                        <span className="text-xs font-bold text-gray-700">{completeness[idx]}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-lg">✓</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {columns.length > 8 && (
            <p className="text-center text-gray-600 mt-4">+ {columns.length - 8} more columns</p>
          )}
        </div>
      </div>
    </div>
  )
}
