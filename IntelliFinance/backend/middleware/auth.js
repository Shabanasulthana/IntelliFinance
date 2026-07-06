import multer from 'multer'

// Mock auth middleware (JWT implementation in Phase 2)
// For now, we'll use a simple userId in headers

export const verifyAuth = (req, res, next) => {
  try {
    const userId = req.headers['x-user-id']

    console.log('Auth check - userId from headers:', userId);
    console.log('All headers:', req.headers);

    if (!userId) {
      console.log('Authorization failed: Missing user ID');
      return res.status(401).json({
        error: 'Unauthorized: Missing user ID',
        code: 'NO_USER_ID'
      })
    }

    req.userId = userId
    console.log('Authorization successful for user:', userId);
    next()
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({
      error: 'Authentication failed',
      details: error.message
    })
  }
}

export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err)

  if (err instanceof multer.MulterError) {
    if (err.code === 'FILE_TOO_LARGE') {
      return res.status(400).json({
        error: 'File too large',
        maxSize: `${process.env.MAX_FILE_SIZE / 1000000}MB`
      })
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        error: 'Too many files. Maximum 10 files per upload.'
      })
    }
  }

  res.status(400).json({
    error: err.message || 'File upload failed'
  })
}
