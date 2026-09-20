// This file defines the Trip blueprint (Schema and Model) for MongoDB.
// It specifies all details of a travel trip (title, destination, dates, mood, status),
// links each trip to the user who created it, and validates that the end date
// is never earlier than the start date.

const mongoose = require('mongoose');

/**
 * The Trip schema defines what information is required to record a journey in Vana.
 */
const tripSchema = new mongoose.Schema(
  {
    // Relationship: Link this trip to the user who created it.
    // In database terms, this is a "foreign key" or reference.
    // ObjectId is MongoDB's special 24-character identifier format.
    // ref: 'User' tells Mongoose which collection this ID refers to.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Trip must belong to a user']
    },

    // A friendly title chosen by the traveler (e.g., "Monsoon in Munnar")
    title: {
      type: String,
      required: [true, 'Please provide a trip title'],
      trim: true
    },

    // The destination location (e.g., "Kerala, India" or "Kyoto, Japan")
    destination: {
      type: String,
      required: [true, 'Please provide a destination'],
      trim: true
    },

    // When the trip begins
    startDate: {
      type: Date,
      required: [true, 'Please provide a start date']
    },

    // When the trip concludes
    endDate: {
      type: Date,
      required: [true, 'Please provide an end date'],
      // Custom validation: A trip cannot end before it has started!
      validate: {
        validator: function (endDateValue) {
          // If either date is missing, let required validators handle it
          if (!this.startDate || !endDateValue) {
            return true;
          }

          const startDateTime = new Date(this.startDate).getTime();
          const endDateTime = new Date(endDateValue).getTime();

          // End date must be greater than or equal to start date
          return endDateTime >= startDateTime;
        },
        message: 'End date cannot be earlier than start date'
      }
    },

    // An optional tag describing the feeling or vibe of the trip (e.g. "Peaceful", "Mountain Retreat")
    moodTag: {
      type: String,
      trim: true
    },

    // Current progress of the trip. Must be one of the three listed values.
    status: {
      type: String,
      enum: ['planned', 'ongoing', 'completed'],
      default: 'planned'
    }
  },
  {
    // Automatically creates 'createdAt' and 'updatedAt' timestamps
    timestamps: true
  }
);

// Create and export the 'Trip' model
const Trip = mongoose.model('Trip', tripSchema);

module.exports = Trip;
