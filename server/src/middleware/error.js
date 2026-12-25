const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(ApiError.notFound(`No route matches ${req.method} ${req.originalUrl}`));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = error.status || 500;
  let message = error.message || 'Something went wrong';
  let details = error.details;

  if (error.name === 'ValidationError' && error.errors) {
    status = 400;
    message = 'Validation failed';
    details = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
  } else if (error.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${error.path}`;
  } else if (error.code === 11000) {
    status = 409;
    const field = Object.keys(error.keyValue || {})[0] || 'field';
    message = `${field} is already in use`;
    details = error.keyValue;
  } else if (error instanceof multer.MulterError) {
    status = 400;
    message = error.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5MB or smaller' : error.message;
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    status = 401;
    message = 'Your session expired, please log in again';
  }

  if (status >= 500) console.error(error);

  res.status(status).json({
    message: status >= 500 && env.isProduction ? 'Something went wrong' : message,
    ...(details ? { details } : {}),
    ...(status >= 500 && !env.isProduction ? { stack: error.stack } : {}),
  });
}

module.exports = { notFound, errorHandler };
