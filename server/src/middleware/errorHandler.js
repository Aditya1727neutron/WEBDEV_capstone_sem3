import multer from 'multer';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'}: ${err.value}`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors[0]?.message || 'Database validation failed';
  }

  // MongoDB duplicate key (e.g. unique email or appointment double-booking partial unique index)
  if (err.code === 11000) {
    statusCode = 409;
    const keyPattern = err.keyPattern || {};
    if (keyPattern.doctor && keyPattern.date && keyPattern.slotStart) {
      message = 'This time slot is already booked. Please select another available slot.';
    } else if (keyPattern.email) {
      message = 'An account with this email already exists.';
    } else if (keyPattern.name) {
      message = 'A record with this name already exists.';
    } else if (keyPattern.appointment) {
      message = 'A record for this appointment already exists.';
    } else {
      message = 'Duplicate record conflict.';
    }
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired. Please log in again.';
  }

  // Multer upload errors
  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds the 5MB size limit.';
    } else {
      message = err.message;
    }
  }

  const payload = {
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(env.nodeEnv === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
  };

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[ErrorHandler]', err);
  }

  res.status(statusCode).json(payload);
}
