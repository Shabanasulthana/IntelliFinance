import { useState } from 'react'
import api from '../services/api'

export default function FeatureTest() {
  const [step, setStep] = useState(0)
  const [documentId, setDocumentId] = useState('')
  const [status, setStatus] = useState('')
  const [results, setResults] = useState({})
  const [loading, setLoading] = useState(false)
  const [dataType, setDataType] = useState('full')

  const steps = [
    { name: 'Generate Sample Data', action: 'generateSample' },
    { name: 'Fetch Document', action: 'fetchDocument' },
    { name: 'Process Document', action: 'processDocument' },
    { name: 'Get KPIs', action: 'getKPIs' },
    { name: 'Get Time Series', action: 'getTimeSeries' },
    { name: 'Get Location Analysis', action: 'getLocation' },
    { name: 'Get Analytics', action: 'getAnalytics' },
    { name: 'Generate Forecast', action: 'getForecast' }
  ]

  const generateSample = async () => {
    setStatus('Generating sample data...')
    try {
      const response = await api.post('/generate-sample-data', { rowCount: 50, type: dataType })
      console.log('Sample generated:', response)
      setDocumentId(response.documentId)
      setResults(prev => ({ ...prev, sample: response }))
      setStatus(`✓ Sample data generated: ${response.filename} (${response.columns.join(', ')})`)
      setTimeout(() => setStep(1), 1000)
    } catch (err) {
      setStatus(`✗ Failed to generate sample: ${err.message}`)
    }
  }

  const fetchDocument = async () => {
    if (!documentId) {
      setStatus('No document ID')
      return
    }
    setStatus('Fetching document...')
    try {
      const response = await api.get(`/documents/${documentId}`)
      console.log('Document fetched:', response)
      setResults(prev => ({ ...prev, document: response }))
      setStatus(`✓ Document loaded: ${response.originalName}, Status: ${response.status}`)
      setTimeout(() => setStep(2), 1000)
    } catch (err) {
      setStatus(`✗ Failed to fetch document: ${err.message}`)
    }
  }

  const processDocument = async () => {
    if (!documentId) {
      setStatus('No document ID')
      return
    }
    setStatus('Processing document...')
    try {
      const response = await api.post(`/processing/process/${documentId}`)
      console.log('Document processed:', response)
      setResults(prev => ({ ...prev, process: response }))
      setStatus(`✓ Document processed: ${response.rowsProcessed} rows`)
      // Refresh document to get updated status
      setTimeout(async () => {
        const doc = await api.get(`/documents/${documentId}`)
        setResults(prev => ({ ...prev, document: doc }))
        setStep(3)
      }, 500)
    } catch (err) {
      setStatus(`✗ Failed to process: ${err.message}`)
    }
  }

  const getKPIs = async () => {
    if (!documentId) {
      setStatus('No document ID')
      return
    }
    setStatus('Fetching KPIs...')
    try {
      const response = await api.get(`/processing/dashboard-kpis/${documentId}`)
      console.log('KPIs:', response)
      setResults(prev => ({ ...prev, kpis: response }))
      if (response.kpis && response.kpis.metrics) {
        const m = response.kpis.metrics;
        setStatus(`✓ KPIs loaded: Revenue: $${m.totalRevenue?.toFixed(2)}, Profit: $${m.totalProfit?.toFixed(2)}`);
      } else {
        setStatus('✓ KPIs loaded (but empty)');
      }
      setTimeout(() => setStep(4), 1000)
    } catch (err) {
      setStatus(`✗ Failed to get KPIs: ${err.message}`)
    }
  }

  const getTimeSeries = async () => {
    if (!documentId) {
      setStatus('No document ID')
      return
    }
    setStatus('Fetching time series...')
    try {
      const response = await api.get(`/processing/time-series/${documentId}?period=month`)
      console.log('Time series:', response)
      setResults(prev => ({ ...prev, timeSeries: response }))
      if (response.timeSeries) {
        const periods = Object.keys(response.timeSeries || {}).length;
        setStatus(`✓ Time series loaded: ${periods} periods`);
      } else {
        setStatus('✓ Time series loaded (but empty)');
      }
      setTimeout(() => setStep(5), 1000)
    } catch (err) {
      setStatus(`✗ Failed to get time series: ${err.message}`)
    }
  }

  const getLocation = async () => {
    if (!documentId) {
      setStatus('No document ID')
      return
    }
    setStatus('Fetching location analysis...')
    try {
      const response = await api.get(`/processing/location-analysis/${documentId}`)
      console.log('Location analysis:', response)
      setResults(prev => ({ ...prev, location: response }))
      if (response.locationAnalysis) {
        const locations = Object.keys(response.locationAnalysis || {}).length;
        setStatus(`✓ Location analysis loaded: ${locations} locations`);
      } else {
        setStatus('✓ Location analysis loaded (but empty)');
      }
      setTimeout(() => setStep(6), 1000)
    } catch (err) {
      setStatus(`✗ Failed to get location analysis: ${err.message}`)
    }
  }

  const getAnalytics = async () => {
    if (!documentId) {
      setStatus('No document ID')
      return
    }
    setStatus('Fetching analytics...')
    try {
      const response = await api.get(`/processing/analytics/${documentId}`)
      console.log('Analytics:', response)
      setResults(prev => ({ ...prev, analytics: response }))
      if (response.analytics) {
        const cols = Object.keys(response.analytics || {}).length;
        setStatus(`✓ Analytics loaded: ${cols} columns analyzed`);
      } else {
        setStatus('✓ Analytics loaded (but empty)');
      }
      setTimeout(() => setStep(7), 1000)
    } catch (err) {
      setStatus(`✗ Failed to get analytics: ${err.message}`)
    }
  }

  const getForecast = async () => {
    if (!documentId) {
      setStatus('No document ID')
      return
    }
    setStatus('Generating forecast...')
    try {
      const response = await api.post(`/processing/forecast/${documentId}`, {
        valueKey: 'Revenue',
        periods: 12
      })
      console.log('Forecast:', response)
      setResults(prev => ({ ...prev, forecast: response }))
      if (response.forecast) {
        const r2 = response.forecast.forecast?.r2Score || 0;
        setStatus(`✓ Forecast generated: R² Score: ${r2}`);
      } else {
        setStatus('✓ Forecast loaded (but empty)');
      }
      setStep(8)
    } catch (err) {
      setStatus(`✗ Failed to generate forecast: ${err.message}`)
    }
  }

  const executeStep = async () => {
    const action = steps[step]?.action;
    if (!action) return;

    setLoading(true);
    try {
      if (action === 'generateSample') await generateSample();
      else if (action === 'fetchDocument') await fetchDocument();
      else if (action === 'processDocument') await processDocument();
      else if (action === 'getKPIs') await getKPIs();
      else if (action === 'getTimeSeries') await getTimeSeries();
      else if (action === 'getLocation') await getLocation();
      else if (action === 'getAnalytics') await getAnalytics();
      else if (action === 'getForecast') await getForecast();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">🧪 IntelliFinance Feature Test</h1>
        <p className="text-gray-600 mb-8">Step through each feature to verify end-to-end functionality</p>

        {/* Progress Bar */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <p className="font-bold text-gray-900">Progress: {step} / {steps.length}</p>
            <p className="text-sm text-gray-600">{steps[step]?.name || 'Complete'}</p>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-gradient-to-r from-blue-500 to-indigo-600 h-3 rounded-full transition-all duration-500"
              style={{ width: `${(step / steps.length) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Status */}
        <div className={`rounded-xl shadow-lg p-6 mb-8 border-l-4 ${
          status.startsWith('✗') ? 'bg-red-50 border-red-500' :
          status.startsWith('✓') ? 'bg-green-50 border-green-500' :
          'bg-blue-50 border-blue-500'
        }`}>
          <p className={`font-semibold text-lg ${
            status.startsWith('✗') ? 'text-red-900' :
            status.startsWith('✓') ? 'text-green-900' :
            'text-blue-900'
          }`}>{status || 'Ready to start'}</p>
        </div>

        {/* Document ID Display */}
        {documentId && (
          <div className="bg-white rounded-xl shadow-lg p-4 mb-8 border border-gray-200">
            <p className="text-sm text-gray-600">Current Document ID:</p>
            <p className="font-mono text-sm text-gray-900 break-all">{documentId}</p>
          </div>
        )}

        {/* Data Type Selector (before starting) */}
        {step === 0 && (
          <div className="bg-white rounded-xl shadow-lg p-8 mb-8 border-2 border-blue-300">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">📋 Choose Sample Data Type</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <button
                onClick={() => setDataType('date-revenue')}
                className={`p-4 rounded-lg border-2 text-left transition ${
                  dataType === 'date-revenue'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-300 bg-white hover:border-blue-400'
                }`}
              >
                <p className="font-bold text-gray-900">📅 Daily Revenue</p>
                <p className="text-sm text-gray-600">Columns: Date, Revenue</p>
                <p className="text-xs text-gray-500 mt-2">✓ Time-series analysis</p>
              </button>

              <button
                onClick={() => setDataType('location-revenue')}
                className={`p-4 rounded-lg border-2 text-left transition ${
                  dataType === 'location-revenue'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-300 bg-white hover:border-blue-400'
                }`}
              >
                <p className="font-bold text-gray-900">📍 Location Revenue</p>
                <p className="text-sm text-gray-600">Columns: Location, Revenue, Expenses</p>
                <p className="text-xs text-gray-500 mt-2">✓ Location analysis, Profit calculation</p>
              </button>

              <button
                onClick={() => setDataType('product-revenue')}
                className={`p-4 rounded-lg border-2 text-left transition ${
                  dataType === 'product-revenue'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-300 bg-white hover:border-blue-400'
                }`}
              >
                <p className="font-bold text-gray-900">📦 Product Revenue</p>
                <p className="text-sm text-gray-600">Columns: Product, Revenue, Profit</p>
                <p className="text-xs text-gray-500 mt-2">✓ Product analytics</p>
              </button>

              <button
                onClick={() => setDataType('full')}
                className={`p-4 rounded-lg border-2 text-left transition ${
                  dataType === 'full'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-300 bg-white hover:border-blue-400'
                }`}
              >
                <p className="font-bold text-gray-900">🏆 Complete Dataset</p>
                <p className="text-sm text-gray-600">All columns included</p>
                <p className="text-xs text-gray-500 mt-2">✓ All features enabled</p>
              </button>
            </div>
          </div>
        )}

        {/* Steps */}
        <div className="space-y-3 mb-8">
          {steps.map((s, idx) => (
            <button
              key={idx}
              onClick={() => {
                setStep(idx);
                setStatus('');
              }}
              disabled={idx > step || loading}
              className={`w-full p-4 rounded-lg font-semibold text-left transition flex items-center gap-3 ${
                idx < step ? 'bg-green-100 text-green-900 border-2 border-green-300' :
                idx === step ? 'bg-blue-100 text-blue-900 border-2 border-blue-500' :
                'bg-gray-100 text-gray-500 border-2 border-gray-300 opacity-50 cursor-not-allowed'
              }`}
            >
              {idx < step && <span className="text-xl">✓</span>}
              {idx === step && <span className="text-xl">→</span>}
              {idx > step && <span className="text-xl">○</span>}
              {s.name}
            </button>
          ))}
        </div>

        {/* Execute Button */}
        {step < steps.length && (
          <button
            onClick={executeStep}
            disabled={loading}
            className="w-full px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition font-bold text-lg disabled:opacity-50"
          >
            {loading ? '⏳ Processing...' : `▶ ${steps[step]?.name}`}
          </button>
        )}

        {/* Results */}
        {Object.keys(results).length > 0 && (
          <div className="mt-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">📊 Results</h2>
            <div className="space-y-4">
              {Object.entries(results).map(([key, value]) => (
                <details key={key} className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                  <summary className="cursor-pointer font-bold text-gray-900 hover:text-blue-600">
                    {key.toUpperCase()}
                  </summary>
                  <pre className="mt-4 overflow-x-auto bg-gray-50 p-4 rounded text-xs text-gray-700">
                    {JSON.stringify(value, null, 2)}
                  </pre>
                </details>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
