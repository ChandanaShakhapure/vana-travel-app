// This file contains the admin authorization middleware.
// It checks whether the currently logged-in user has the "admin" role.
// If the user has a standard "user" role, it blocks them from accessing
// administrative dashboards and endpoints with an HTTP 403 Forbidden status.

/**
 * What is Authorization vs. Authentication?
 * - Authentication ("protect"): Answers "Who are you?" (Verifies your JWT token).
 * - Authorization ("adminOnly"): Answers "What are you allowed to do?" (Checks your role).
 *
 * This middleware must ALWAYS be placed after the 'protect' middleware,
 * because it relies on req.user having already been decoded and loaded from MongoDB.
 */
const adminOnly = (req, res, next) => {
  // Step 1: Check if a user is attached to the request.
  // If req.user is undefined, it means the user was not authenticated first.
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no user found'
    });
  }

  // Step 2: Check if the user's role is 'admin'.
  // In our User model, role can be either 'user' or 'admin'.
  if (req.user.role !== 'admin') {
    // 403 Forbidden means: "We know who you are, but you do not have permission to view this resource."
    return res.status(403).json({
      success: false,
      message: 'Admin access required'
    });
  }

  // Step 3: All checks passed! The user is a verified administrator.
  // Call next() to hand control over to the admin controller.
  next();
};

module.exports = { adminOnly };
