import { ApiError } from '../utils/errors.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;
  let code = err.code || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 400;
    message = `Invalid ID format for field "${err.path}".`;
    code = 'INVALID_ID';
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = details[0]?.message || 'Validation failed';
    code = 'VALIDATION_ERROR';
  }

  // MongoDB duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    const keys = Object.keys(err.keyPattern || {});
    if (keys.includes('email')) {
      message = 'An account with this email already exists.';
      code = 'DUPLICATE_EMAIL';
    } else if (keys.includes('event') && keys.includes('student')) {
      message = 'You are already registered for this event.';
      code = 'DUPLICATE_REGISTRATION';
    } else {
      message = `Duplicate value for: ${keys.join(', ')}`;
      code = 'DUPLICATE_KEY';
    }
  }

  // Invalid JSON body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload in request body.';
    code = 'INVALID_JSON';
  }

  if (statusCode >= 500 && env.isProduction) {
    console.error('Unhandled server error:', err);
    message = 'An unexpected server error occurred.';
  } else if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(code ? { code } : {}),
    ...(details ? { details } : {}),
    ...(!env.isProduction && statusCode >= 500 ? { stack: err.stack } : {}),
  });
}
