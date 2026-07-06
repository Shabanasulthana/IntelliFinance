import { useState } from 'react'
import FileUploadArea from './FileUploadArea'
import FileUploadProgress from './FileUploadProgress'
import { useFileUpload } from '../hooks/useFileUpload'
import { uploadService } from '../services/uploadService'

export default function FileUpload({ userId, onUploadComplete }) {
  const {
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
  } = useFileUpload()

  const [fileStatuses, setFileStatuses] = useState({})
  const [uploadApiErrors, setUploadApiErrors] = useState({})

  const handleFilesSelected = async (files) => {
    clearErrors()
    setUploadApiErrors({})

    const validFiles = validateFiles(files)
    if (!validFiles) {
      return
    }

    if (validFiles.length === 0) {
      return
    }

    setUploading(true)

    // Create file entries with IDs
    const fileMap = new Map()
    validFiles.forEach(file => {
      const fileId = Date.now() + Math.random()
      fileMap.set(fileId, file)
      addUploadedFile(file, {
        id: fileId,
        name: file.name,
        size: file.size,
        type: file.type
      })
      setFileStatuses(prev => ({
        ...prev,
        [fileId]: 'uploading'
      }))
    })

    // Upload files to backend
    if (validFiles.length === 1) {
      await uploadSingleFile(validFiles[0], fileMap)
    } else {
      await uploadMultipleFiles(validFiles, fileMap)
    }

    setUploading(false)
  }

  const uploadSingleFile = async (file, fileMap) => {
    const fileId = Array.from(fileMap.keys())[0]

    try {
      console.log('Starting upload for:', file.name);
      const response = await uploadService.uploadSingle(file, (progress) => {
        updateUploadProgress(fileId, progress)
      })

      console.log('Upload response:', response);
      updateUploadProgress(fileId, 100)
      setFileStatuses(prev => ({
        ...prev,
        [fileId]: 'completed'
      }))

      // Call onUploadComplete with the document ID
      if (onUploadComplete && response?.document?._id) {
        console.log('Upload complete, document ID:', response.document._id);
        onUploadComplete(response.document._id)
      } else {
        console.warn('No document ID in response:', response);
      }
    } catch (error) {
      console.error(`Upload failed for ${file.name}:`, error);
      setFileStatuses(prev => ({
        ...prev,
        [fileId]: 'failed'
      }))
      setUploadApiErrors(prev => ({
        ...prev,
        [fileId]: error.message || 'Upload failed'
      }))
    }
  }

  const uploadMultipleFiles = async (files, fileMap) => {
    try {
      await uploadService.uploadMultiple(files, (progress) => {
        // Update progress for all files
        const progressPerFile = progress
        fileMap.forEach((file, fileId) => {
          updateUploadProgress(fileId, progressPerFile)
        })
      })

      // Mark all as completed
      fileMap.forEach((file, fileId) => {
        updateUploadProgress(fileId, 100)
        setFileStatuses(prev => ({
          ...prev,
          [fileId]: 'completed'
        }))
      })
    } catch (error) {
      // Mark all as failed
      fileMap.forEach((file, fileId) => {
        setFileStatuses(prev => ({
          ...prev,
          [fileId]: 'failed'
        }))
        setUploadApiErrors(prev => ({
          ...prev,
          [fileId]: error.message || 'Upload failed'
        }))
      })
      console.error('Batch upload failed:', error)
    }
  }

  const handleClearCompleted = () => {
    clearUploadedFiles()
    setFileStatuses({})
    setUploadApiErrors({})
  }

  const hasCompletedFiles = Object.values(fileStatuses).includes('completed')

  return (
    <div className="space-y-6">
      {/* Error Messages */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-medium text-red-800">Upload Error</h3>
              <ul className="mt-2 space-y-1">
                {errors.map((error, idx) => (
                  <li key={idx} className="text-sm text-red-700">• {error}</li>
                ))}
              </ul>
            </div>
            <button
              onClick={clearErrors}
              className="text-red-600 hover:text-red-800"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Upload Area */}
      {uploadedFiles.length === 0 && (
        <div className="bg-white rounded-lg shadow-lg p-8">
          <FileUploadArea
            onFilesSelected={handleFilesSelected}
            disabled={uploading}
          />
        </div>
      )}

      {/* Upload Progress */}
      {uploadedFiles.length > 0 && (
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900">
              Uploading ({uploadedFiles.length})
            </h2>
            {hasCompletedFiles && !uploading && (
              <button
                onClick={handleClearCompleted}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                Clear Completed
              </button>
            )}
          </div>

          <div className="space-y-3">
            {uploadedFiles.map(file => (
              <FileUploadProgress
                key={file.id}
                file={file}
                progress={uploadProgress[file.id] || 0}
                status={fileStatuses[file.id] || 'uploading'}
              />
            ))}
          </div>

          {/* Action Buttons */}
          {!uploading && (
            <div className="mt-6 flex items-center justify-between">
              <button
                onClick={clearUploadedFiles}
                className="btn-secondary"
              >
                Clear All
              </button>
              <div className="flex items-center space-x-3">
                <p className="text-sm text-gray-600">
                  {Object.values(fileStatuses).filter(s => s === 'completed').length} of {uploadedFiles.length} completed
                </p>
                {hasCompletedFiles && (
                  <button
                    onClick={() => onUploadComplete && onUploadComplete()}
                    className="btn-primary"
                  >
                    Done
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Upload Summary */}
      {uploadedFiles.length > 0 && !uploading && Object.values(fileStatuses).every(s => s === 'completed') && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <div className="flex items-start space-x-3">
            <span className="text-3xl">✓</span>
            <div>
              <h3 className="font-bold text-green-900 text-lg">Upload Complete!</h3>
              <p className="text-sm text-green-800 mt-1">
                {uploadedFiles.length} file(s) uploaded successfully. Redirecting to documents...
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
