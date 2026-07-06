import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Upload from './pages/Upload'
import Documents from './pages/Documents'
import FeatureTest from './pages/FeatureTest'
import DebugDashboard from './pages/DebugDashboard'
import FinancialAnalysis from './pages/FinancialAnalysis'

function AppContent({ isSidebarOpen, setIsSidebarOpen, userId }) {
  const location = useLocation()
  const isLandingPage = location.pathname === '/'

  if (isLandingPage) {
    return <Landing />
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <Sidebar isOpen={isSidebarOpen} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          userId={userId}
        />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Routes>
              <Route path="/dashboard" element={<Dashboard userId={userId} />} />
              <Route path="/dashboard/:documentId" element={<Dashboard userId={userId} />} />
              <Route path="/debug/:documentId" element={<DebugDashboard />} />
              <Route path="/documents" element={<Documents userId={userId} />} />
              <Route path="/upload" element={<Upload userId={userId} />} />
              <Route path="/test" element={<FeatureTest />} />
              <Route path="/financial/:documentId" element={<FinancialAnalysis />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [userId, setUserId] = useState(localStorage.getItem('userId') || 'user123')

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/*"
          element={
            <AppContent
              isSidebarOpen={isSidebarOpen}
              setIsSidebarOpen={setIsSidebarOpen}
              userId={userId}
            />
          }
        />
      </Routes>
    </Router>
  )
}
