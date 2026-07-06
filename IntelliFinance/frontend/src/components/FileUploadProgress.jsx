export default function FileUploadProgress({ file, progress, status = 'uploading' }) {
  const getStatusColor = () => {
    switch (status) {
      case 'completed':
        return 'text-green-600'
      case 'failed':
        return 'text-red-600'
      case 'uploading':
        return 'text-blue-600'
      default:
        return 'text-gray-600'
    }
  }

  const getStatusIcon = () => {
    switch (status) {
      case 'completed':
        return '✓'
      case 'failed':
        return '✕'
      case 'uploading':
        return '⟳'
      default:
        return '⋯'
    }
  }

  const getProgressBarColor = () => {
    switch (status) {
      case 'completed':
        return 'bg-green-500'
      case 'failed':
        return 'bg-red-500'
      default:
        return 'bg-blue-500'
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 font-bold">
            📄
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
            <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
        </div>
        <span className={`text-xl font-bold flex-shrink-0 ${getStatusColor()}`}>
          {getStatusIcon()}
        </span>
      </div>

      <div className="space-y-2">
        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full ${getProgressBarColor()} transition-all duration-300`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          ></div>
        </div>

        {/* Progress Text */}
        <div className="flex justify-between items-center">
          <p className="text-xs text-gray-600">{Math.round(progress)}%</p>
          {status === 'uploading' && (
            <span className="text-xs text-blue-600 animate-pulse">Uploading...</span>
          )}
          {status === 'completed' && (
            <span className="text-xs text-green-600 font-medium">Completed</span>
          )}
          {status === 'failed' && (
            <span className="text-xs text-red-600 font-medium">Failed</span>
          )}
        </div>
      </div>
    </div>
  )
}
