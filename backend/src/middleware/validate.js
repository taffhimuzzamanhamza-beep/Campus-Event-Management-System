import { ApiError } from '../utils/errors.js';
import { isValidObjectId } from '../utils/eventHelpers.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new ApiError(400, details[0]?.message || 'Validation failed', details, 'VALIDATION_ERROR'));
    }
    req.body = result.data;
    next();
  };
}

export function validateObjectId(paramName = 'id', label = 'resource') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!isValidObjectId(value)) {
      return next(new ApiError(400, `Invalid ${label} ID format: "${value}".`, null, 'INVALID_ID'));
    }
    next();
  };
}
