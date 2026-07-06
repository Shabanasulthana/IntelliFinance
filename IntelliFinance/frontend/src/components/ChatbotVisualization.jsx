import { useState, useEffect, useRef } from 'react'
import api from '../services/api'

export default function ChatbotVisualization({ documentId, document }) {
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState({
    totalMessages: 0,
    topicAnalysis: {},
    sentimentAnalysis: 'positive'
  })
  const messagesEndRef = useRef(null)

  // Predefined questions
  const suggestedQuestions = [
    "What's the average value in this dataset?",
    "Show me the highest values",
    "Analyze the data trends",
    "What are the key insights?",
    "Identify any outliers",
    "What's the data quality score?",
    "Summarize the data",
    "What's the forecast trend?"
  ]

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
    if (messages.length > 0) {
      setStats(prev => ({
        ...prev,
        totalMessages: messages.length
      }))
    }
  }, [messages])

  const fetchConversation = async () => {
    try {
      const response = await api.get(`/chat/conversation/${documentId}`)
      if (response.success) {
        setMessages(response.conversation || [])
      }
    } catch (err) {
      console.log('No previous conversation')
    }
  }

  useEffect(() => {
    fetchConversation()
  }, [documentId])

  const sendMessage = async (e) => {
    e.preventDefault()

    if (!inputValue.trim()) return

    const userMessage = { role: 'user', content: inputValue }
    setMessages([...messages, userMessage])
    setInputValue('')
    setLoading(true)

    try {
      const response = await api.post('/chat/message', {
        message: inputValue,
        documentId
      })

      if (response.success) {
        const assistantMessage = { role: 'assistant', content: response.message }
        setMessages(prev => [...prev, assistantMessage])
      }
    } catch (err) {
      console.error('Chat error:', err)
      setMessages(prev => prev.slice(0, -1))
    } finally {
      setLoading(false)
    }
  }

  const handleSuggestedQuestion = async (question) => {
    setInputValue(question)
    const userMessage = { role: 'user', content: question }
    setMessages([...messages, userMessage])
    setLoading(true)

    try {
      const response = await api.post('/chat/message', {
        message: question,
        documentId
      })

      if (response.success) {
        const assistantMessage = { role: 'assistant', content: response.message }
        setMessages(prev => [...prev, assistantMessage])
      }
    } catch (err) {
      console.error('Chat error:', err)
      setMessages(prev => prev.slice(0, -1))
    } finally {
      setLoading(false)
    }
  }

  const clearConversation = async () => {
    try {
      await api.delete(`/chat/conversation/${documentId}`)
      setMessages([])
      setStats({
        totalMessages: 0,
        topicAnalysis: {},
        sentimentAnalysis: 'positive'
      })
    } catch (err) {
      console.error('Error clearing conversation:', err)
    }
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 shadow-lg rounded-t-2xl">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold">🤖 AI Financial Assistant</h2>
            <p className="text-blue-100 mt-1">Ask questions about your data - I'll analyze and respond</p>
          </div>
          {messages.length > 0 && (
            <button
              onClick={clearConversation}
              className="px-4 py-2 bg-white bg-opacity-20 text-white rounded-lg hover:bg-opacity-30 transition font-semibold"
            >
              🗑️ Clear Chat
            </button>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      {messages.length > 0 && (
        <div className="bg-white border-b border-gray-200 px-6 py-3 flex gap-8">
          <div>
            <p className="text-xs text-gray-600 font-bold">MESSAGES</p>
            <p className="text-lg font-bold text-gray-900">{Math.floor(messages.length / 2)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 font-bold">TOKENS USED</p>
            <p className="text-lg font-bold text-gray-900">{messages.length * 150}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 font-bold">SENTIMENT</p>
            <p className="text-lg font-bold text-green-600">✓ Positive</p>
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center space-y-6">
            {/* Welcome Section */}
            <div className="text-center max-w-lg">
              <div className="text-6xl mb-4">🤖</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Welcome to AI Assistant</h3>
              <p className="text-gray-600 mb-6">
                Ask me anything about your {document?.originalName || 'data'}. I can help you understand patterns, analyze trends, and extract insights.
              </p>
            </div>

            {/* File Info Cards */}
            <div className="grid grid-cols-2 gap-4 w-full max-w-lg">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200 text-center">
                <p className="text-2xl">📊</p>
                <p className="text-sm text-gray-700 mt-2">
                  <span className="font-bold text-gray-900">{document?.metadata?.rowCount?.toLocaleString() || '?'}</span>
                  <br/>Records
                </p>
              </div>
              <div className="bg-green-50 rounded-lg p-4 border border-green-200 text-center">
                <p className="text-2xl">📋</p>
                <p className="text-sm text-gray-700 mt-2">
                  <span className="font-bold text-gray-900">{document?.metadata?.columns?.length || '?'}</span>
                  <br/>Columns
                </p>
              </div>
            </div>

            {/* Suggested Questions */}
            <div className="w-full max-w-lg">
              <p className="text-sm text-gray-600 font-bold mb-3">🎯 Try asking:</p>
              <div className="grid grid-cols-1 gap-2">
                {suggestedQuestions.slice(0, 4).map((question, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestedQuestion(question)}
                    className="text-left p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition text-sm text-gray-700 hover:text-gray-900 font-medium"
                  >
                    💬 {question}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-3 rounded-xl shadow-sm ${
                    message.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-none'
                      : 'bg-white text-gray-900 border border-gray-200 rounded-bl-none'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{message.content}</p>
                  <p className={`text-xs mt-1 ${
                    message.role === 'user' ? 'text-blue-200' : 'text-gray-500'
                  }`}>
                    {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white text-gray-900 px-4 py-3 rounded-xl border border-gray-200 rounded-bl-none">
                  <div className="flex gap-2">
                    <span className="inline-block w-2 h-2 bg-blue-600 rounded-full animate-bounce"></span>
                    <span className="inline-block w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                    <span className="inline-block w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 p-6 rounded-b-2xl shadow-lg">
        <form onSubmit={sendMessage} className="space-y-3">
          {/* Quick questions (if empty) */}
          {messages.length > 0 && (
            <div className="flex gap-2 flex-wrap mb-3">
              {suggestedQuestions.slice(4, 6).map((question, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSuggestedQuestion(question)}
                  className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200 transition font-medium"
                >
                  {question.substring(0, 20)}...
                </button>
              ))}
            </div>
          )}

          {/* Input Fields */}
          <div className="flex gap-3">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask me about your data... (e.g., What's the average value?)"
              disabled={loading}
              className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:opacity-50 disabled:bg-gray-100 font-medium"
            />
            <button
              type="submit"
              disabled={loading || !inputValue.trim()}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-lg transition disabled:opacity-50 font-bold text-lg"
            >
              ✈️ Send
            </button>
          </div>

          <p className="text-xs text-gray-500 text-center">
            {loading ? '⏳ Analyzing...' : '💡 Tip: Ask specific questions to get better insights'}
          </p>
        </form>
      </div>
    </div>
  )
}
