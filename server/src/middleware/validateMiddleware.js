import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

export function validateRequest(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new ApiError(400, formatted[0]?.message || 'Validation failed', formatted));
  }
  return next();
}
