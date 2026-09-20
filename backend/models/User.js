// This file defines the User blueprint (Schema and Model) for MongoDB.
// It specifies what user information we store (name, email, password, role),
// validates incoming data, provides a helper method to safely compare passwords,
// and ensures passwords are never accidentally sent back in API responses.

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * A Mongoose Schema is like a blueprint or architectural drawing.
 * It defines what fields a document can have, their data types,
 * and validation rules before anything gets saved into MongoDB.
 */
const userSchema = new mongoose.Schema(
  {
    // The user's display name
    name: {
      type: String,
      required: [true, 'Please provide your name'],
      trim: true // Automatically removes extra spaces from both ends
    },

    // The user's login email address
    email: {
      type: String,
      required: [true, 'Please provide your email'],
      unique: true, // Guarantees in MongoDB that no two users share the same email
      lowercase: true, // Converts "User@Domain.COM" to "user@domain.com"
      trim: true,
      // Regular expression check to ensure the email looks like a standard email
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address'
      ]
    },

    // The user's password (always stored as a secure bcrypt hash, never plain text!)
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters']
    },

    // User permissions role. Can only be 'user' or 'admin'.
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    }
  },
  {
    // timestamps: true automatically adds 'createdAt' and 'updatedAt' Date fields
    timestamps: true
  }
);

/**
 * Helper method to compare a plain-text password typed by a user
 * with the encrypted/hashed password stored in MongoDB.
 *
 * Why we cannot use simple "===" comparison:
 * We store passwords as one-way mathematical hashes (using bcrypt).
 * bcrypt.compare() hashes the candidate password with the original salt
 * and checks if the results match.
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  const isMatch = await bcrypt.compare(candidatePassword, this.password);
  return isMatch;
};

/**
 * Custom JSON serializer.
 * Whenever Express or Mongoose converts a User document into JSON (e.g., res.json(user)),
 * this method is automatically called.
 *
 * Why we delete password here:
 * Even though the password is encrypted, it is a security best practice
 * to NEVER send password data over the network to the frontend.
 */
userSchema.methods.toJSON = function () {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

// Create the 'User' model from our schema.
// A model gives us handy database functions like User.find(), User.create(), etc.
const User = mongoose.model('User', userSchema);

module.exports = User;
