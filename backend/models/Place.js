// This file defines the Place blueprint (Schema and Model) for MongoDB.
// In Vana, a Place represents a specific location, stop, or memory within a Trip
// (such as a tea plantation, viewpoint, hiking trail, or cozy cafe).
// It connects directly to its parent Trip and tracks whether it was visited.

const mongoose = require('mongoose');

/**
 * The Place schema outlines what data is stored for each travel stop.
 */
const placeSchema = new mongoose.Schema(
  {
    // Relationship: Link this place to its parent Trip.
    // In database design, this establishes a "One-to-Many" relationship:
    // One Trip can have Many Places.
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: [true, 'Place must belong to a trip']
    },

    // Name of the landmark, viewpoint, or stop (e.g., "Eravikulam National Park")
    name: {
      type: String,
      required: [true, 'Please provide a place name'],
      trim: true
    },

    // Optional traveler notes or memories about this place
    description: {
      type: String,
      trim: true
    },

    // Status flag: Has the user visited this spot yet? Defaults to false.
    visited: {
      type: Boolean,
      default: false
    },

    // The date the traveler plans to visit this place (independent of visitedAt).
    plannedDate: {
      type: Date,
      default: null
    },

    // Optional URL or file path for a photo taken at this place.
    // Can be a path to a file uploaded to /uploads or an external image link.
    imageUrl: {
      type: String,
      default: null
    },

    // The timestamp recording exactly when the user visited this place.
    visitedAt: {
      type: Date,
      default: null
    },

    // Traveler's optional personal rating of the place, from 1 to 5 stars.
    rating: {
      type: Number,
      min: 1,
      max: 5,
      // Unrated places store null; only non-null values need to be whole numbers.
      validate: { validator: value => value == null || Number.isInteger(value), message: 'Rating must be a whole number from 1 to 5' },
      default: null
    }
  },
  {
    // Automatically creates 'createdAt' and 'updatedAt' timestamps
    timestamps: true
  }
);

// Create and export the 'Place' model
const Place = mongoose.model('Place', placeSchema);

module.exports = Place;