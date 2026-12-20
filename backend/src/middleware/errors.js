export function notFound(req, res) {
  res.status(404).json({ message: `No route found for ${req.method} ${req.originalUrl}` })
}

export function errorHandler(error, _req, res, _next) {
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(error.errors).map((item) => item.message).join(' ') })
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: 'That value is already in use.' })
  }
  if (error.name === 'CastError') return res.status(400).json({ message: 'The requested record is invalid.' })
  console.error(error)
  res.status(error.status || 500).json({ message: error.status ? error.message : 'An unexpected server error occurred.' })
}
