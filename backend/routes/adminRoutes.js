// This file defines the URL routes for administrator functionality.
// It exposes endpoints to view all users, view all trips, and safely
// configure the initial admin account using an environment variable secret.

const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getAllTrips,
  setupFirstAdmin
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

/**
 * Route: Create or promote the initial administrator account
 * URL: POST /api/admin/setup
 *
 * Access: Publicly reachable, but strictly guarded by ADMIN_SETUP_SECRET in .env.
 * Why this is placed BEFORE router.use(protect):
 * When first setting up a brand-new Vana backend, there are no admin users yet,
 * so no admin JWT token exists. The setup route allows creating the first admin
 * by proving knowledge of the server's private ADMIN_SETUP_SECRET.
 */
router.post('/setup', setupFirstAdmin);

/**
 * Apply Authentication & Authorization to ALL routes below this line!
 *
 * 1. 'protect' ensures the request has a valid, unexpired JWT token.
 * 2. 'adminOnly' ensures the user decoded from that token has role: 'admin'.
 *
 * If a regular traveler (role: 'user') tries to access these routes,
 * 'adminOnly' immediately blocks them with an HTTP 403 Forbidden response.
 */
router.use(protect);
router.use(adminOnly);

/**
 * Route: List all registered users
 * URL: GET /api/admin/users
 */
router.get('/users', getAllUsers);

/**
 * Route: List all planned and completed trips across all users
 * URL: GET /api/admin/trips
 */
router.get('/trips', getAllTrips);

module.exports = router;
