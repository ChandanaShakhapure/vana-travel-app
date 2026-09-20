// This file defines the URL routes for managing travel trips.
// It applies the authentication protection middleware to every route here,
// and directs requests for viewing, creating, updating, and deleting trips
// to their corresponding handler functions in tripController.

const express = require('express');
const router = express.Router();
const {
  getTrips,
  getTripById,
  createTrip,
  updateTrip,
  deleteTrip
} = require('../controllers/tripController');
const { protect } = require('../middleware/authMiddleware');

/**
 * Apply the 'protect' middleware to ALL routes in this file.
 * Any request to /api/trips/* must have a valid JWT token in its Authorization header.
 * If not authenticated, the request is stopped here before reaching any controller!
 */
router.use(protect);

/**
 * Routes for the root endpoint: /api/trips
 *
 * GET  /api/trips -> Retrieve all trips belonging to the logged-in user
 * POST /api/trips -> Create a new trip for the logged-in user
 */
router.route('/')
  .get(getTrips)
  .post(createTrip);

/**
 * Routes for a specific trip by its MongoDB ID: /api/trips/:id
 *
 * Note: ':id' is a URL parameter.
 * Whatever value is in that spot in the URL is accessible in the controller via req.params.id.
 *
 * GET    /api/trips/:id -> Retrieve details for one trip (with ownership check)
 * PUT    /api/trips/:id -> Update an existing trip (with ownership check)
 * DELETE /api/trips/:id -> Delete a trip and its places (with ownership check)
 */
router.route('/:id')
  .get(getTripById)
  .put(updateTrip)
  .delete(deleteTrip);

module.exports = router;
