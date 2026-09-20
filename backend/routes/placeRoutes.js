// This file defines the URL routes for managing places (stops and memories within a trip).
// All place routes require JWT authentication.
// It maps endpoints for listing, creating, modifying, and deleting places,
// as well as marking places as visited with an optional photo upload.

const express = require('express');
const router = express.Router();
const {
  getPlaces,
  createPlace,
  updatePlace,
  deletePlace,
  markPlaceVisited
} = require('../controllers/placeController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

/**
 * Apply the 'protect' authentication middleware to ALL routes in this file.
 * The user must provide a valid JWT token to interact with places.
 */
router.use(protect);

/**
 * Routes for the root endpoint: /api/places
 *
 * GET  /api/places           -> Get all user places (or filter by ?tripId=<id>)
 * POST /api/places           -> Add a new place stop to a trip
 */
router.route('/')
  .get(getPlaces)
  .post(createPlace);

/**
 * Routes for a specific place: /api/places/:id
 *
 * PUT    /api/places/:id     -> Update details of a place (name, description, etc.)
 * DELETE /api/places/:id     -> Delete a place from its trip
 */
router.route('/:id')
  .put(updatePlace)
  .delete(deletePlace);

/**
 * Route: Mark a place as visited
 * URL: PATCH /api/places/:id/visit
 *
 * Why PATCH:
 * In RESTful design, PATCH is used when updating a subset of fields
 * (here: visited=true, visitedAt, and optional imageUrl).
 *
 * Why upload.single('image'):
 * This is Multer middleware. It checks if the request sent a file in a form field
 * named 'image'. If so, it saves the file to disk and attaches it to req.file
 * before markPlaceVisited runs. If no image was sent, it continues smoothly.
 */
router.patch('/:id/visit', upload.single('image'), markPlaceVisited);

module.exports = router;
