import { useState, useRef } from 'react'

export default function FileUploadArea({ onFilesSelected, disabled = false }) {
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef(null)

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e) => {

    
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      onFilesSelected(files)
    }
  }

  const handleFileInputChange = (e) => {
    const files = e.target.files
    if (files && files.length > 0) {
      onFilesSelected(files)
    }
  }

  const handleClick = () => {
    if (!disabled) {
      fileInputRef.current?.click()
    }
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all ${
        isDragging
          ? 'border-blue-500 bg-blue-50'
          : 'border-gray-300 bg-gray-50 hover:border-gray-400'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple={false}
        onChange={handleFileInputChange}
        accept=".xlsx,.xls,.csv,.pdf"
        className="hidden"
        disabled={disabled}
      />

      <div className="space-y-3">
        <div className="text-4xl">📁</div>
        <div>
          <p className="text-lg font-semibold text-gray-900">
            Drop files here or click to browse
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Supports: Excel, CSV, PDF, Images (Max 50MB per file, 10 files max)
          </p>
        </div>
      </div>
    </div>
  )
}
