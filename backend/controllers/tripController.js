// This file handles CRUD operations (Create, Read, Update, Delete) for trips.
// It receives trip requests from the frontend,
// verifies that the authenticated user owns the trip being accessed or modified,
// communicates with MongoDB via the Trip and Place models,
// and returns appropriate JSON data and HTTP status codes.

const Trip = require('../models/Trip');
const Place = require('../models/Place');

/**
 * @desc    Get all trips belonging to the authenticated user
 * @route   GET /api/trips
 * @access  Private (requires valid JWT token)
 */
const getTrips = async (req, res, next) => {
  try {
    // Why we filter by { user: req.user._id }:
    // Security! Each user should only ever see their own personal journeys,
    // never the trips of other users on the platform.
    const trips = await Trip.find({ user: req.user._id }).sort({
      startDate: 1 // Sort trips in chronological order (earliest first)
    });

    return res.status(200).json({
      success: true,
      count: trips.length,
      data: trips
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single trip by its ID (with ownership verification)
 * @route   GET /api/trips/:id
 * @access  Private (requires valid JWT token)
 */
const getTripById = async (req, res, next) => {
  try {
    // Step 1: Search MongoDB for the trip matching the ID in the URL parameter
    const trip = await Trip.findById(req.params.id);

    // Step 2: If no trip was found with that ID, return 404 (Not Found)
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    // Step 3: Check ownership.
    // Why .toString() is required here:
    // In MongoDB, trip.user and req.user._id are ObjectIds (objects, not strings).
    // In JavaScript, comparing two objects with "!=" compares memory references, not values.
    // Converting both to strings lets us compare the actual ID characters.
    const tripOwnerId = trip.user.toString();
    const currentUserId = req.user._id.toString();

    if (tripOwnerId !== currentUserId) {
      // 403 Forbidden means: "We know who you are, but you do not have permission to view this."
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this trip'
      });
    }

    // Step 4: Return the trip data
    return res.status(200).json({
      success: true,
      data: trip
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new travel trip
 * @route   POST /api/trips
 * @access  Private (requires valid JWT token)
 */
const createTrip = async (req, res, next) => {
  try {
    const { title, destination, startDate, endDate, moodTag, status } = req.body;

    // Step 1: Ensure all required fields are provided
    if (!title || !destination || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, destination, start date, and end date'
      });
    }

    // Step 2: Convert date strings into JavaScript Date objects
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Step 3: Validate that the date strings were valid calendar dates
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid start and end dates'
      });
    }

    // Step 4: Ensure the trip doesn't end before it begins
    if (end < start) {
      return res.status(400).json({
        success: false,
        message: 'End date cannot be earlier than start date'
      });
    }

    // Step 5: Save the new trip into MongoDB.
    // We explicitly attach 'req.user._id' so this trip is permanently linked to the creator.
    const trip = await Trip.create({
      user: req.user._id,
      title: title.trim(),
      destination: destination.trim(),
      startDate: start,
      endDate: end,
      moodTag: moodTag ? moodTag.trim() : undefined,
      status: status || 'planned'
    });

    // Step 6: Return 201 (Created) with the newly created trip object
    return res.status(201).json({
      success: true,
      message: 'Trip created successfully',
      data: trip
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing trip (with ownership check)
 * @route   PUT /api/trips/:id
 * @access  Private (requires valid JWT token)
 */
const updateTrip = async (req, res, next) => {
  try {
    // Step 1: Find the trip by ID
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    // Step 2: Ownership verification - only the creator may modify their trip
    const tripOwnerId = trip.user.toString();
    const currentUserId = req.user._id.toString();

    if (tripOwnerId !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this trip'
      });
    }

    const { title, destination, startDate, endDate, moodTag, status } = req.body;

    // Step 3: Determine the dates to check (either newly provided dates or existing ones)
    const start = startDate ? new Date(startDate) : trip.startDate;
    const end = endDate ? new Date(endDate) : trip.endDate;

    // Validate new start date format if provided
    if (startDate && isNaN(new Date(startDate).getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid start date'
      });
    }

    // Validate new end date format if provided
    if (endDate && isNaN(new Date(endDate).getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid end date'
      });
    }

    // Validate chronology
    if (end < start) {
      return res.status(400).json({
        success: false,
        message: 'End date cannot be earlier than start date'
      });
    }

    // Step 4: Apply updates only for fields provided in the request body
    if (title !== undefined) {
      trip.title = title.trim();
    }
    if (destination !== undefined) {
      trip.destination = destination.trim();
    }
    if (startDate !== undefined) {
      trip.startDate = start;
    }
    if (endDate !== undefined) {
      trip.endDate = end;
    }
    if (moodTag !== undefined) {
      trip.moodTag = moodTag.trim();
    }
    if (status !== undefined) {
      trip.status = status;
    }

    // Step 5: Save changes to MongoDB
    const updatedTrip = await trip.save();

    return res.status(200).json({
      success: true,
      message: 'Trip updated successfully',
      data: updatedTrip
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a trip and its associated places (with ownership check)
 * @route   DELETE /api/trips/:id
 * @access  Private (requires valid JWT token)
 */
const deleteTrip = async (req, res, next) => {
  try {
    // Step 1: Find the trip by ID
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    // Step 2: Ownership verification
    const tripOwnerId = trip.user.toString();
    const currentUserId = req.user._id.toString();

    if (tripOwnerId !== currentUserId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this trip'
      });
    }

    // Step 3: Cascading Deletion.
    // Why this is important:
    // A Trip contains many Places. If we delete the trip but leave its places behind,
    // those places become "orphans" cluttering the database with broken references.
    // So we clean up all associated places first!
    await Place.deleteMany({ trip: trip._id });

    // Step 4: Delete the trip document itself
    await trip.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Trip and associated places deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTrips,
  getTripById,
  createTrip,
  updateTrip,
  deleteTrip
};
