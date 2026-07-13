class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res, next) => {
  let { statusCode = 500, message } = err;
  if (err.message && err.message.includes('UNIQUE constraint failed')) {
    statusCode = 409;
    message = 'Record already exists';
  }
  if (!err.isOperational) {
    console.error('UNHANDLED ERROR:', err);
    if (err.stack) console.error(err.stack);
    message = 'Something went wrong';
    statusCode = 500;
  }
  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

const notFound = (req, res) => {
  res.status(404).json({ error: `Route ${req.originalUrl} not found` });
};

module.exports = { AppError, errorHandler, notFound };
