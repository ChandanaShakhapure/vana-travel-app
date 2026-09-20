// This file contains authentication middleware (the "security guard").
// It intercepts incoming requests to private routes,
// verifies that the user provided a valid JSON Web Token (JWT),
// looks up the user in MongoDB, and attaches their details to req.user.
// If the token is missing, expired, or invalid, it rejects the request with a 401 status.

const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * What is Express Middleware?
 * In Express, middleware functions sit between the incoming HTTP request
 * and your final controller function. Like a security guard at a building door,
 * middleware can inspect the request, allow it through (next()), or reject it.
 *
 * The 'protect' middleware ensures only logged-in users can access private routes.
 */
const protect = async (req, res, next) => {
  let token;

  // Step 1: Check if the request contains an "Authorization" header.
  // Standard format for JWT headers is: "Bearer <token_string>"
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    // Split the string by space and take the second part (the actual token)
    // Example: "Bearer eyJhbGciOi..." -> ["Bearer", "eyJhbGciOi..."][1]
    token = authHeader.split(' ')[1];
  }

  // Step 2: If no token was found, reject the request immediately.
  // 401 Unauthorized means: "You must be logged in to do this."
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided'
    });
  }

  // Step 3: Verify the token and find the corresponding user.
  try {
    const jwtSecret = process.env.JWT_SECRET;

    // Safety check: Make sure the server administrator configured JWT_SECRET
    if (!jwtSecret) {
      console.error('JWT_SECRET is not defined in environment variables');
      return res.status(500).json({
        success: false,
        message: 'Server authentication configuration error'
      });
    }

    // jwt.verify() checks if the token was signed with our secret and is not expired.
    // If invalid, jwt.verify throws an error and jumps to the catch block.
    const decoded = jwt.verify(token, jwtSecret);

    // Look up the user in MongoDB using the id embedded inside the token.
    // .select('-password') ensures we do not load the password into memory.
    const user = await User.findById(decoded.id).select('-password');

    // If the token was valid but the user was deleted from the database:
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, user no longer exists'
      });
    }

    // Attach the user object to the request object (req.user).
    // Now any controller that runs next knows exactly who is logged in!
    // Example: req.user._id, req.user.name, req.user.email
    req.user = user;

    // Call next() to allow the request to proceed to the next middleware or controller
    next();
  } catch (error) {
    // This runs if the token was tampered with, fake, or past its expiration date
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token failed or expired'
    });
  }
};

const { adminOnly } = require('./adminMiddleware');

module.exports = {
  protect,
  adminOnly
};
