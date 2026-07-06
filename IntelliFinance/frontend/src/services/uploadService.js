import axios from 'axios'

// Use environment variable or default to /api
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

console.log('Upload service API URL:', API_BASE_URL);

// Create axios instance for uploads (FormData)
const uploadClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000
})

// Request interceptor - Add user ID
uploadClient.interceptors.request.use(
  (config) => {
    const userId = localStorage.getItem('userId') || 'user123'
    config.headers['x-user-id'] = userId
    console.log('Upload request with userId:', userId)
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor
uploadClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      return Promise.reject({
        status: error.response.status,
        message: error.response.data?.error || error.response.statusText,
        data: error.response.data
      })
    } else if (error.request) {
      return Promise.reject({
        status: 0,
        message: 'Upload failed. No response from server.',
        data: null
      })
    } else {
      return Promise.reject({
        status: 0,
        message: error.message,
        data: null
      })
    }
  }
)

export const uploadService = {
  // Upload single file
  uploadSingle: (file, onProgress) => {
    const formData = new FormData()
    formData.append('file', file)

    return uploadClient.post('/upload/single', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        )
        if (onProgress) {
          onProgress(percentCompleted)
        }
      }
    })
  },

  // Upload multiple files
  uploadMultiple: (files, onProgress) => {
    const formData = new FormData()
    files.forEach((file, index) => {
      formData.append('files', file)
    })

    return uploadClient.post('/upload/multiple', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        )
        if (onProgress) {
          onProgress(percentCompleted)
        }
      }
    })
  },

  // Get upload history
  getHistory: () => {
    return uploadClient.get('/upload/history')
  },

  // Delete document
  deleteDocument: (documentId) => {
    return uploadClient.delete(`/upload/${documentId}`)
  }
}

export default uploadService
