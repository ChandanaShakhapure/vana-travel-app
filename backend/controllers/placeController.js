// This file handles CRUD operations for places (individual stops and memories within a trip).
// Because places belong to trips, ownership is verified through the parent trip:
// a user can only view, create, edit, delete, or mark visited a place if they own its parent trip.
// It also handles marking places as visited with optional travel photo uploads.

const Place = require('../models/Place');
const Trip = require('../models/Trip');

const validatePlannedDate = (value, trip) => {
  if (value === null || value === '') return { date: null };
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { error: 'Please provide the planned date as YYYY-MM-DD' };
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return { error: 'Please provide a valid planned date' };
  }

  const start = new Date(trip.startDate).toISOString().slice(0, 10);
  const end = new Date(trip.endDate).toISOString().slice(0, 10);
  if (value < start || value > end) {
    return { error: 'Planned date must fall within the trip dates' };
  }

  return { date };
};

/**
 * Reusable helper function to verify that:
 * 1. The requested place exists in MongoDB.
 * 2. Its parent trip exists in MongoDB.
 * 3. The authenticated user owns that parent trip.
 *
 * Why this helper is valuable:
 * Instead of repeating the same 20 lines of ownership verification across
 * updatePlace, deletePlace, and markPlaceVisited, we write it once here.
 *
 * @param {string} placeId - ID of the place to check
 * @param {string} userId - ID of the logged-in user
 * @returns {Promise<{ place?: Object, trip?: Object, error?: { status: number, message: string } }>}
 */
const getPlaceWithOwnershipCheck = async (placeId, userId) => {
  // Step 1: Search for the place
  const place = await Place.findById(placeId);
  if (!place) {
    return { error: { status: 404, message: 'Place not found' } };
  }

  // Step 2: Search for the parent trip that this place belongs to
  const trip = await Trip.findById(place.trip);
  if (!trip) {
    return { error: { status: 404, message: 'Associated trip not found' } };
  }

  // Step 3: Check if the logged-in user owns the parent trip
  const tripOwnerId = trip.user.toString();
  const currentUserId = userId.toString();

  if (tripOwnerId !== currentUserId) {
    return {
      error: { status: 403, message: 'Not authorized to access this place' }
    };
  }

  // All checks passed! Return both documents
  return { place, trip };
};

/**
 * @desc    Get places (optionally filtered by ?tripId=..., owned by user)
 * @route   GET /api/places
 * @access  Private (requires valid JWT token)
 */
const getPlaces = async (req, res, next) => {
  try {
    const { tripId } = req.query;

    // Mode A: User requested places for a specific trip (e.g. /api/places?tripId=123)
    if (tripId) {
      // Verify that the requested trip exists and belongs to the authenticated user
      const trip = await Trip.findById(tripId);
      if (!trip) {
        return res.status(404).json({
          success: false,
          message: 'Trip not found'
        });
      }

      if (trip.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to view places for this trip'
        });
      }

      // Fetch places for this specific trip in chronological order of creation
      const places = await Place.find({ trip: tripId }).sort({ createdAt: 1 });

      return res.status(200).json({
        success: true,
        count: places.length,
        data: places
      });
    }

    // Mode B: No tripId was specified in query, so return all places across all user's trips
    // Step 1: Find all trips that belong to this user and select only their IDs
    const userTrips = await Trip.find({ user: req.user._id }).select('_id');
    const tripIds = userTrips.map((singleTrip) => singleTrip._id);

    // Step 2: Find all places whose 'trip' field is in the user's tripIds list ($in operator)
    const places = await Place.find({ trip: { $in: tripIds } }).sort({
      createdAt: -1 // Newest first
    });

    return res.status(200).json({
      success: true,
      count: places.length,
      data: places
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new place stop inside a trip
 * @route   POST /api/places
 * @access  Private (requires valid JWT token)
 */
const createPlace = async (req, res, next) => {
  try {
    const { trip: tripId, name, description, imageUrl, plannedDate } = req.body;

    // Step 1: Validate required fields
    if (!tripId || !name) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both trip ID and place name'
      });
    }

    // Step 2: Verify that the parent trip exists and belongs to the logged-in user
    const trip = await Trip.findById(tripId);
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    if (trip.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add places to this trip'
      });
    }

    let plannedDateValue;
    if (plannedDate !== undefined) {
      const validation = validatePlannedDate(plannedDate, trip);
      if (validation.error) {
        return res.status(400).json({ success: false, message: validation.error });
      }
      plannedDateValue = validation.date;
    }

    // Step 3: Create the place document in MongoDB
    const place = await Place.create({
      trip: tripId,
      name: name.trim(),
      description: description ? description.trim() : undefined,
      ...(plannedDate !== undefined ? { plannedDate: plannedDateValue } : {}),
      imageUrl: imageUrl || null
    });

    return res.status(201).json({
      success: true,
      message: 'Place created successfully',
      data: place
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a place (with ownership check)
 * @route   PUT /api/places/:id
 * @access  Private (requires valid JWT token)
 */
const updatePlace = async (req, res, next) => {
  try {
    // Step 1: Run ownership and existence checks
    const { place, error } = await getPlaceWithOwnershipCheck(
      req.params.id,
      req.user._id
    );

    if (error) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }

    // Step 2: Extract allowed update fields from the request body
    const { name, description, imageUrl, visited, visitedAt, plannedDate, rating } = req.body;

    if (plannedDate !== undefined) {
      const parentTrip = await Trip.findById(place.trip);
      if (!parentTrip) {
        return res.status(404).json({ success: false, message: 'Associated trip not found' });
      }
      const validation = validatePlannedDate(plannedDate, parentTrip);
      if (validation.error) {
        return res.status(400).json({ success: false, message: validation.error });
      }
      place.plannedDate = validation.date;
    }

    if (name !== undefined) {
      place.name = name.trim();
    }
    if (description !== undefined) {
      place.description = description.trim();
    }
    if (imageUrl !== undefined) {
      place.imageUrl = imageUrl;
    }
    if (visited !== undefined) {
      place.visited = visited;
    }
    if (visitedAt !== undefined) {
      place.visitedAt = visitedAt;
    }
    if (rating !== undefined) {
      const numericRating = Number(rating);
      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        return res.status(400).json({ success: false, message: 'Rating must be a whole number from 1 to 5' });
      }
      place.rating = numericRating;
    }

    // Step 3: Save updated place in MongoDB
    const updatedPlace = await place.save();

    return res.status(200).json({
      success: true,
      message: 'Place updated successfully',
      data: updatedPlace
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a place (with ownership check)
 * @route   DELETE /api/places/:id
 * @access  Private (requires valid JWT token)
 */
const deletePlace = async (req, res, next) => {
  try {
    // Step 1: Run ownership and existence checks
    const { place, error } = await getPlaceWithOwnershipCheck(
      req.params.id,
      req.user._id
    );

    if (error) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }

    // Step 2: Remove the place from MongoDB
    await place.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Place deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark a place as visited (with optional photo upload)
 * @route   PATCH /api/places/:id/visit
 * @access  Private (requires valid JWT token)
 */
const markPlaceVisited = async (req, res, next) => {
  try {
    // Step 1: Run ownership and existence checks
    const { place, error } = await getPlaceWithOwnershipCheck(
      req.params.id,
      req.user._id
    );

    if (error) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }

    // Step 2: Mark visited status and record current timestamp
    place.visited = true;
    place.visitedAt = new Date();
    if (req.body && req.body.rating !== undefined && req.body.rating !== '') {
      const rating = Number(req.body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({ success: false, message: 'Rating must be a whole number from 1 to 5' });
      }
      place.rating = rating;
    }

    // Step 3: Handle optional image
    // Option A: An actual image file was uploaded via Multer (stored in req.file)
    if (req.file) {
      // Store the public URL path so frontend can display: http://localhost:5000/uploads/...
      place.imageUrl = `/uploads/${req.file.filename}`;
    } else if (req.body && req.body.imageUrl) {
      // Option B: An image URL string was sent in the JSON or form body
      place.imageUrl = req.body.imageUrl;
    }
    // Option C: No image provided - this is 100% fine, photos are optional in Vana!

    // Step 4: Save the updated place record
    const updatedPlace = await place.save();

    return res.status(200).json({
      success: true,
      message: 'Place marked as visited successfully',
      data: updatedPlace
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPlaces,
  createPlace,
  updatePlace,
  deletePlace,
  markPlaceVisited
};