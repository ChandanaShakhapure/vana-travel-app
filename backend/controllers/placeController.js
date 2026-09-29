// This file handles CRUD operations for places (individual stops and memories within a trip).
// Because places belong to trips, ownership is verified through the parent trip:
// a user can only view, create, edit, delete, or mark visited a place if they own its parent trip.
// It also handles marking places as visited with optional photo uploads.

const Place = require('../models/Place');
const Trip = require('../models/Trip');
const { isNetlifyRuntime } = require('../config/runtime');
const getMemoryPhotoStore = require('../config/blobStore');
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
 * Verify that the place exists, its trip exists, and the current user owns the trip.
 */
const getPlaceWithOwnershipCheck = async (placeId, userId) => {
  const place = await Place.findById(placeId);
  if (!place) {
    return { error: { status: 404, message: 'Place not found' } };
  }

  const trip = await Trip.findById(place.trip);
  if (!trip) {
    return { error: { status: 404, message: 'Associated trip not found' } };
  }

  if (trip.user.toString() !== userId.toString()) {
    return {
      error: { status: 403, message: 'Not authorized to access this place' }
    };
  }

  return { place, trip };
};

/**
 * @desc    Get places (optionally filtered by ?tripId=..., owned by user)
 * @route   GET /api/places
 * @access  Private
 */
const getPlaces = async (req, res, next) => {
  try {
    const { tripId } = req.query;

    if (tripId) {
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

      const places = await Place.find({ trip: tripId }).sort({ createdAt: 1 });

      return res.status(200).json({
        success: true,
        count: places.length,
        data: places
      });
    }

    const userTrips = await Trip.find({ user: req.user._id }).select('_id');
    const tripIds = userTrips.map((singleTrip) => singleTrip._id);

    const places = await Place.find({ trip: { $in: tripIds } }).sort({
      createdAt: -1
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
 * @access  Private
 */
const createPlace = async (req, res, next) => {
  try {
    const { trip: tripId, name, description, imageUrl, plannedDate } = req.body;

    if (!tripId || !name) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both trip ID and place name'
      });
    }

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
        return res.status(400).json({
          success: false,
          message: validation.error
        });
      }
      plannedDateValue = validation.date;
    }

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
 * @desc    Update a place
 * @route   PUT /api/places/:id
 * @access  Private
 */
const updatePlace = async (req, res, next) => {
  try {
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

    const {
      name,
      description,
      imageUrl,
      visited,
      visitedAt,
      plannedDate,
      rating
    } = req.body;

    if (plannedDate !== undefined) {
      const parentTrip = await Trip.findById(place.trip);
      if (!parentTrip) {
        return res.status(404).json({
          success: false,
          message: 'Associated trip not found'
        });
      }

      const validation = validatePlannedDate(plannedDate, parentTrip);
      if (validation.error) {
        return res.status(400).json({
          success: false,
          message: validation.error
        });
      }

      place.plannedDate = validation.date;
    }

    if (name !== undefined) place.name = name.trim();
    if (description !== undefined) place.description = description.trim();
    if (imageUrl !== undefined) place.imageUrl = imageUrl;
    if (visited !== undefined) place.visited = visited;
    if (visitedAt !== undefined) place.visitedAt = visitedAt;

    if (rating !== undefined) {
      const numericRating = Number(rating);
      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        return res.status(400).json({
          success: false,
          message: 'Rating must be a whole number from 1 to 5'
        });
      }
      place.rating = numericRating;
    }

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
 * @desc    Delete a place
 * @route   DELETE /api/places/:id
 * @access  Private
 */
const deletePlace = async (req, res, next) => {
  try {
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
 * @desc    Mark a place as visited, with an optional photo and rating
 * @route   PATCH /api/places/:id/visit
 * @access  Private
 */
const markPlaceVisited = async (req, res, next) => {
  try {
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

    place.visited = true;
    place.visitedAt = new Date();

    if (req.body && req.body.rating !== undefined && req.body.rating !== '') {
      const rating = Number(req.body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({
          success: false,
          message: 'Rating must be a whole number from 1 to 5'
        });
      }
      place.rating = rating;
    }

    if (req.file) {
      if (isNetlifyRuntime && req.file.buffer) {
        const { randomUUID } = require('crypto');
        const path = require('path');
        const filename = `${randomUUID()}${path.extname(req.file.originalname).toLowerCase()}`;
        const store = await getMemoryPhotoStore();
        await store.set(filename, req.file.buffer, {

          metadata: { contentType: req.file.mimetype }
        });

        place.imageUrl = `/uploads/${filename}`;
      } else {
        place.imageUrl = `/uploads/${req.file.filename}`;
      }
    } else if (req.body && req.body.imageUrl) {
      place.imageUrl = req.body.imageUrl;
    }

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