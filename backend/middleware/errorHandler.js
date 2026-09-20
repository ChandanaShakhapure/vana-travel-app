// This file is the centralized error handler for our entire backend.
// Whenever any controller or route encounters an error and calls `next(error)`,
// Express routes it here, translates cryptic database or upload errors
// into clear, human-friendly messages, and returns a consistent JSON response.

/**
 * How Express identifies Error-Handling Middleware:
 * Notice the function signature has 4 arguments: (err, req, res, next).
 * Express specifically looks for 4 arguments to recognize an error-handling middleware.
 */
const errorHandler = (err, req, res, next) => {
  // If no specific HTTP status was set prior to the error, default to 500 (Server Error)
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || 'Internal Server Error';

  // Case 1: Mongoose CastError
  // This happens when an invalid MongoDB ObjectId string is provided in the URL
  // (e.g., visiting "/api/trips/not-a-valid-id" instead of a 24-character hexadecimal ID).
  if (err.name === 'CastError') {
    statusCode = 404;
    message = `Resource not found with id: ${err.value}`;
  }

  // Case 2: Mongoose Duplicate Key Error (code 11000)
  // This happens when attempting to save a document with a field that has 'unique: true'
  // and that value already exists in the database (e.g., registering with an email already taken).
  if (err.code === 11000) {
    statusCode = 400;
    const duplicatedField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value entered for ${duplicatedField}. Please use another value.`;
  }

  // Case 3: Mongoose ValidationError
  // This happens when data fails Schema validation rules
  // (e.g., leaving out a required field or providing a password shorter than 6 characters).
  if (err.name === 'ValidationError') {
    statusCode = 400;
    // Collect all the validation error messages into a single readable string
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(', ');
  }

  // Case 4: Multer File Upload Errors
  // This happens when a file uploaded by the user violates upload rules.
  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'File size is too large. Maximum allowed size is 5MB.';
    }
  }

  // Build the standardized JSON response object
  const response = {
    success: false,
    message: message
  };

  // Stack traces show the exact line of code where the error happened.
  // In development, stack traces help developers debug problems.
  // In production, we hide them to keep our internal server structure private and secure.
  if (process.env.NODE_ENV !== 'production' && err.stack) {
    response.stack = err.stack;
  }

  // Send the error response back to the client
  res.status(statusCode).json(response);
};

module.exports = errorHandler;
