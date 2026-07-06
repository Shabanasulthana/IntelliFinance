import { useState, useCallback } from 'react'

const ALLOWED_TYPES = {
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'text/csv': 'csv',
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp'
}

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB

export const useFileUpload = () => {
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({})
  const [errors, setErrors] = useState([])

  const validateFile = useCallback((file) => {
    const errors = []

    if (!ALLOWED_TYPES[file.type]) {
      errors.push(`${file.name}: Invalid file type. Allowed: Excel, CSV, PDF, Images`)
    }

    if (file.size > MAX_FILE_SIZE) {
      errors.push(`${file.name}: File too large. Maximum 50MB`)
    }

    return errors
  }, [])

  const validateFiles = useCallback((files) => {
    const newErrors = []
    const validFiles = []

    Array.from(files).forEach(file => {
      const fileErrors = validateFile(file)
      if (fileErrors.length > 0) {
        newErrors.push(...fileErrors)
      } else {
        validFiles.push(file)
      }
    })

    if (newErrors.length > 0) {
      setErrors(newErrors)
      return null
    }

    return validFiles
  }, [validateFile])

  const addUploadedFile = useCallback((file, metadata) => {
    setUploadedFiles(prev => [...prev, {
      id: Date.now() + Math.random(),
      ...metadata,
      localFile: file
    }])
  }, [])

  const updateUploadProgress = useCallback((fileId, progress) => {
    setUploadProgress(prev => ({
      ...prev,
      [fileId]: progress
    }))
  }, [])

  const clearErrors = useCallback(() => {
    setErrors([])
  }, [])

  const clearUploadedFiles = useCallback(() => {
    setUploadedFiles([])
    setUploadProgress({})
  }, [])

  return {
    uploadedFiles,
    uploading,
    setUploading,
    uploadProgress,
    errors,
    validateFiles,
    addUploadedFile,
    updateUploadProgress,
    clearErrors,
    clearUploadedFiles
  }
}
