import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function Landing() {
  const [email, setEmail] = useState('')

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white shadow-sm z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                IntelliFinance AI
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <a href="#features" className="text-gray-600 hover:text-gray-900 font-medium">Features</a>
              <a href="#workflow" className="text-gray-600 hover:text-gray-900 font-medium">Workflow</a>
              <Link to="/dashboard" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
                Dashboard
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center space-y-6">
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 leading-tight">
              AI-Powered <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Financial Intelligence</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Transform your financial data into actionable insights. Upload, analyze, and predict with advanced AI and machine learning.
            </p>
            <div className="flex gap-4 justify-center pt-6">
              <Link to="/upload" className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold text-lg">
                📤 Upload Your Data
              </Link>
              <a href="#features" className="px-8 py-3 border-2 border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors font-semibold text-lg">
                Learn More
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-center text-gray-900 mb-16">Complete Data Processing Flow</h2>
          
          <div className="space-y-8">
            {/* Flow Diagram */}
            <div className="bg-white rounded-xl shadow-lg p-8 overflow-x-auto">
              <div className="min-w-max space-y-6">
                {/* Step 1 */}
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-32 h-24 bg-gradient-to-br from-blue-100 to-blue-50 rounded-lg flex flex-col items-center justify-center border-2 border-blue-200">
                    <span className="text-3xl font-bold text-blue-600">1</span>
                    <span className="text-sm font-medium text-gray-700 text-center mt-1">Multi-source Data</span>
                  </div>
                  <div className="hidden md:flex items-center gap-2 text-blue-600 font-bold">
                    <span className="text-2xl">↓</span>
                  </div>
                  <div className="flex-grow">
                    <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded">
                      <p className="font-semibold text-gray-900">Data Ingestion</p>
                      <p className="text-sm text-gray-600 mt-1">Excel • CSV • PDF</p>
                    </div>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-32 h-24 bg-gradient-to-br from-green-100 to-green-50 rounded-lg flex flex-col items-center justify-center border-2 border-green-200">
                    <span className="text-3xl font-bold text-green-600">2</span>
                    <span className="text-sm font-medium text-gray-700 text-center mt-1">Data Validation</span>
                  </div>
                  <div className="hidden md:flex items-center gap-2 text-green-600 font-bold">
                    <span className="text-2xl">↓</span>
                  </div>
                  <div className="flex-grow">
                    <div className="bg-green-50 border-l-4 border-green-600 p-4 rounded">
                      <p className="font-semibold text-gray-900">Cleaning & Validation</p>
                      <p className="text-sm text-gray-600 mt-1">Detect anomalies, handle missing values, standardize formats</p>
                    </div>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-32 h-24 bg-gradient-to-br from-purple-100 to-purple-50 rounded-lg flex flex-col items-center justify-center border-2 border-purple-200">
                    <span className="text-3xl font-bold text-purple-600">3</span>
                    <span className="text-sm font-medium text-gray-700 text-center mt-1">Storage & Index</span>
                  </div>
                  <div className="hidden md:flex items-center gap-2 text-purple-600 font-bold">
                    <span className="text-2xl">↓</span>
                  </div>
                  <div className="flex-grow">
                    <div className="bg-purple-50 border-l-4 border-purple-600 p-4 rounded">
                      <p className="font-semibold text-gray-900">Database + Vector DB</p>
                      <p className="text-sm text-gray-600 mt-1">MongoDB for metadata, Vector embeddings for semantic search</p>
                    </div>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-32 h-24 bg-gradient-to-br from-orange-100 to-orange-50 rounded-lg flex flex-col items-center justify-center border-2 border-orange-200">
                    <span className="text-3xl font-bold text-orange-600">4</span>
                    <span className="text-sm font-medium text-gray-700 text-center mt-1">AI Processing</span>
                  </div>
                  <div className="hidden md:flex items-center gap-2 text-orange-600 font-bold">
                    <span className="text-2xl">↓</span>
                  </div>
                  <div className="flex-grow">
                    <div className="bg-orange-50 border-l-4 border-orange-600 p-4 rounded">
                      <p className="font-semibold text-gray-900">RAG + LLM + AI Agents</p>
                      <p className="text-sm text-gray-600 mt-1">Retrieve relevant data, generate insights, autonomous analysis</p>
                    </div>
                  </div>
                </div>

                {/* Step 5 */}
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-32 h-24 bg-gradient-to-br from-red-100 to-red-50 rounded-lg flex flex-col items-center justify-center border-2 border-red-200">
                    <span className="text-3xl font-bold text-red-600">5</span>
                    <span className="text-sm font-medium text-gray-700 text-center mt-1">Forecasting</span>
                  </div>
                  <div className="hidden md:flex items-center gap-2 text-red-600 font-bold">
                    <span className="text-2xl">↓</span>
                  </div>
                  <div className="flex-grow">
                    <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded">
                      <p className="font-semibold text-gray-900">ML Forecasting</p>
                      <p className="text-sm text-gray-600 mt-1">Time-series predictions, trend analysis, confidence intervals</p>
                    </div>
                  </div>
                </div>

                {/* Step 6 */}
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-32 h-24 bg-gradient-to-br from-indigo-100 to-indigo-50 rounded-lg flex flex-col items-center justify-center border-2 border-indigo-200">
                    <span className="text-3xl font-bold text-indigo-600">6</span>
                    <span className="text-sm font-medium text-gray-700 text-center mt-1">Output</span>
                  </div>
                  <div className="flex-grow">
                    <div className="bg-indigo-50 border-l-4 border-indigo-600 p-4 rounded">
                      <p className="font-semibold text-gray-900">Dashboard • Reports • Chat</p>
                      <p className="text-sm text-gray-600 mt-1">Interactive visualization, automated PDF/PPT reports, AI chat</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-center text-gray-900 mb-16">Powerful Features</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="text-4xl mb-4">📄</div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Multi-source Document Ingestion</h3>
              <p className="text-gray-600">Upload Excel sheets, CSV files, and PDF documents. Supports batch processing and large datasets with thousands of rows and columns.</p>
            </div>

            {/* Feature 2 */}
            <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="text-4xl mb-4">🧹</div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Data Cleaning & Validation</h3>
              <p className="text-gray-600">Automatic detection of missing values, outliers, and inconsistencies. Standardize formats across different data sources.</p>
            </div>

            {/* Feature 3 */}
            <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="text-4xl mb-4">🤖</div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">RAG-Powered Assistant</h3>
              <p className="text-gray-600">Ask natural language questions about your data. Retrieval-Augmented Generation ensures accurate, contextual answers.</p>
            </div>

            {/* Feature 4 */}
            <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="text-4xl mb-4">📊</div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Interactive BI Dashboard</h3>
              <p className="text-gray-600">Real-time visualizations with customizable charts, tables, and analytics. Drill-down into specific data segments.</p>
            </div>

            {/* Feature 5 */}
            <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="text-4xl mb-4">📑</div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Auto PDF/PPT Reports</h3>
              <p className="text-gray-600">Generate professional reports automatically with charts, insights, and findings. Export to PDF or PowerPoint.</p>
            </div>

            {/* Feature 6 */}
            <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow">
              <div className="text-4xl mb-4">📈</div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">ML Forecasting & Predictions</h3>
              <p className="text-gray-600">Time-series forecasting with confidence intervals. Predict trends and anomalies with machine learning models.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Key Capabilities */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-blue-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-center text-gray-900 mb-16">Key Capabilities</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">✓</div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900">Large Dataset Support</h4>
                  <p className="text-gray-600 mt-1">Process files with thousands of columns and millions of rows without performance degradation</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">✓</div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900">Advanced Data Validation</h4>
                  <p className="text-gray-600 mt-1">Detect missing values, duplicates, and data quality issues automatically</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">✓</div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900">Natural Language Queries</h4>
                  <p className="text-gray-600 mt-1">Ask questions in plain English and get precise answers from your financial data</p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold">✓</div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900">Intelligent Forecasting</h4>
                  <p className="text-gray-600 mt-1">Predict future trends with high-accuracy ML models trained on your historical data</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold">✓</div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900">Professional Reports</h4>
                  <p className="text-gray-600 mt-1">Auto-generate comprehensive reports with findings, charts, and actionable insights</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold">✓</div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900">Secure & Scalable</h4>
                  <p className="text-gray-600 mt-1">Enterprise-grade security with encrypted data storage and secure API endpoints</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* Quick Upload Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-50 via-purple-50 to-blue-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl font-bold text-center text-gray-900 mb-4">🚀 Start Analyzing Now</h2>
          <p className="text-center text-gray-600 mb-12 text-lg">Upload your financial data and instantly access analytics, forecasts, AI chat, and professional reports</p>

          <Link to="/upload" className="block mb-12">
            <div className="bg-white rounded-2xl shadow-2xl p-12 text-center cursor-pointer hover:shadow-3xl hover:-translate-y-1 transition-all border-4 border-blue-300 bg-gradient-to-br from-white to-blue-50">
              <div className="text-8xl mb-6 animate-bounce">📤</div>
              <h3 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-3">
                Upload Your Financial Data
              </h3>
              <p className="text-gray-600 mb-4 text-lg">Excel • CSV • PDF - Get instant insights in seconds</p>
              <div className="flex flex-wrap gap-4 justify-center mb-6">
                <span className="inline-block px-4 py-2 bg-blue-100 text-blue-800 rounded-full text-sm font-bold">📊 Auto Analysis</span>
                <span className="inline-block px-4 py-2 bg-green-100 text-green-800 rounded-full text-sm font-bold">⚡ Instant Results</span>
                <span className="inline-block px-4 py-2 bg-purple-100 text-purple-800 rounded-full text-sm font-bold">🤖 AI Powered</span>
              </div>
              <p className="text-sm text-gray-500">Supports files up to 50MB with 1000+ columns</p>
            </div>
          </Link>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-600 hover:shadow-xl transition">
              <div className="text-4xl mb-3">⚡</div>
              <h4 className="font-bold text-gray-900 text-lg">Instant Processing</h4>
              <p className="text-sm text-gray-600 mt-2">Automatic validation, cleaning & quality scoring</p>
            </div>
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-600 hover:shadow-xl transition">
              <div className="text-4xl mb-3">📊</div>
              <h4 className="font-bold text-gray-900 text-lg">Complete Analytics</h4>
              <p className="text-sm text-gray-600 mt-2">Forecasts, trends, volatility & anomalies</p>
            </div>
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-600 hover:shadow-xl transition">
              <div className="text-4xl mb-3">🤖</div>
              <h4 className="font-bold text-gray-900 text-lg">AI Chat & Reports</h4>
              <p className="text-sm text-gray-600 mt-2">Ask questions & download PDF/PPT reports</p>
            </div>
          </div>

          <div className="mt-12 bg-blue-100 border-2 border-blue-400 rounded-xl p-6 text-center">
            <h4 className="font-bold text-gray-900 mb-2">What You Get After Upload:</h4>
            <p className="text-gray-700">
              📈 Data Preview • 🔮 Forecasting • 💬 AI Chat • 📄 Reports • 📊 Dashboard • 📉 Analytics
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h3 className="text-white font-bold mb-4">IntelliFinance AI</h3>
              <p className="text-sm">AI-Powered Financial Intelligence Platform</p>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-white transition">Features</a></li>
                <li><a href="#pricing" className="hover:text-white transition">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition">Docs</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition">About</a></li>
                <li><a href="#" className="hover:text-white transition">Blog</a></li>
                <li><a href="#" className="hover:text-white transition">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition">Privacy</a></li>
                <li><a href="#" className="hover:text-white transition">Terms</a></li>
                <li><a href="#" className="hover:text-white transition">Security</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8">
            <p className="text-center text-sm">&copy; 2024 IntelliFinance AI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
