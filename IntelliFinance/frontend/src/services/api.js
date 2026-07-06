import axios from 'axios'

const API_BASE_URL = '/api'

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor - Add user ID to headers
apiClient.interceptors.request.use(
  (config) => {
    const userId = localStorage.getItem('userId') || 'user123'
    config.headers['x-user-id'] = userId
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor - Handle errors
apiClient.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    if (error.response) {
      // Server responded with error status
      const errorMessage = error.response.data?.error || error.response.statusText
      return Promise.reject({
        status: error.response.status,
        message: errorMessage,
        data: error.response.data
      })
    } else if (error.request) {
      // Request made but no response
      return Promise.reject({
        status: 0,
        message: 'No response from server. Please check your connection.',
        data: null
      })
    } else {
      // Error in request setup
      return Promise.reject({
        status: 0,
        message: error.message,
        data: null
      })
    }
  }
)

export default apiClient
