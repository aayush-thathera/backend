const { error } = require('../utils/response');

class AppError extends Error {
  constructor(message, statusCode, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

function notFoundHandler(req, res) {
  return error(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
}

function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return error(res, 400, 'Invalid JSON body');
  }

  if (err instanceof AppError) {
    return error(res, err.statusCode, err.message, err.details);
  }

  console.error('[error]', err);
  return error(res, 500, 'Internal server error');
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
