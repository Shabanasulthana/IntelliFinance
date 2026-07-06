import { Link, useLocation, useParams } from 'react-router-dom'
import { useState } from 'react'

export default function Sidebar({ isOpen }) {
  const location = useLocation()
  const { documentId } = useParams()
  const [showUploadInfo, setShowUploadInfo] = useState(false)

  const navItems = [
    { path: '/upload', label: 'Analyze', icon: '📊' },
    { path: '/documents', label: 'Uploads', icon: '📁' },
  ]

  const isActive = (path) => {
    if (path === '/upload') {
      return location.pathname === '/upload' || location.pathname.startsWith('/dashboard')
    }
    return location.pathname === path
  }

  return (
    <aside className={`${isOpen ? 'w-72' : 'w-20'} bg-gradient-to-b from-gray-900 to-gray-800 text-white transition-all duration-300 flex flex-col shadow-2xl`}>
      {/* Logo/Header */}
      <div className="h-20 flex items-center justify-between px-4 border-b border-gray-700 bg-gray-950">
        {isOpen && (
          <div className="flex items-center gap-2">
            <span className="text-2xl">💰</span>
            <span className="text-lg font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              IntelliFinance
            </span>
          </div>
        )}
        {!isOpen && <span className="text-2xl">💰</span>}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-6 space-y-2 overflow-y-auto">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 group ${
              isActive(item.path)
                ? 'bg-blue-600 text-white shadow-lg'
                : 'text-gray-300 hover:bg-gray-700 hover:text-white'
            }`}
            title={item.label}
          >
            <span className={`text-xl transition-transform group-hover:scale-110 ${isOpen ? '' : 'text-center w-full'}`}>
              {item.icon}
            </span>
            {isOpen && <span className="font-semibold">{item.label}</span>}
          </Link>
        ))}
      </nav>

      {/* Current Document Info (if on dashboard) */}
      {isOpen && location.pathname.startsWith('/dashboard') && documentId && (
        <div className="px-3 py-4 border-t border-gray-700 bg-gray-800">
          <p className="text-xs text-gray-400 font-bold mb-3">CURRENT FILE</p>
          <div className="bg-gray-700 rounded-lg p-3 space-y-2 text-sm">
            <div>
              <p className="text-gray-400 text-xs">Document ID</p>
              <p className="text-gray-200 font-mono text-xs truncate">{documentId.slice(0, 8)}...</p>
            </div>
            <Link
              to="/upload"
              className="block w-full px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-center font-bold text-sm"
            >
              📊 New Analysis
            </Link>
            <Link
              to="/documents"
              className="block w-full px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-500 transition text-center font-bold text-sm"
            >
              📁 All Uploads
            </Link>
          </div>
        </div>
      )}

      {/* Quick Analyze (if not on dashboard) */}
      {isOpen && !location.pathname.startsWith('/dashboard') && (
        <div className="px-3 py-4 border-t border-gray-700 bg-gray-800">
          <Link
            to="/upload"
            className="block w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:shadow-lg transition font-bold text-center"
          >
            📊 Analyze File
          </Link>
        </div>
      )}

      {/* Footer - Version */}
      {isOpen && (
        <div className="p-4 border-t border-gray-700 text-center text-xs text-gray-500 bg-gray-950">
          <p>v1.0.0</p>
          <p>AI Financial Intelligence</p>
        </div>
      )}

      {/* Collapsed Footer */}
      {!isOpen && (
        <div className="p-4 border-t border-gray-700 text-center">
          <span className="text-2xl">🚀</span>
        </div>
      )}
    </aside>
  )
}
