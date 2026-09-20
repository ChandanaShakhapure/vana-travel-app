// This file connects our Express backend to the MongoDB database.
// It reads the database connection string from environment variables,
// establishes a secure connection using the Mongoose library,
// and informs us in the terminal whether the connection succeeded.

const mongoose = require('mongoose');

/**
 * Connect to MongoDB Atlas database.
 * 
 * Why this is an async function:
 * Connecting over the internet to a cloud database takes time.
 * Using async/await lets Node.js wait for the connection to complete
 * without freezing the entire application.
 */
const connectDB = async () => {
  // Step 1: Read the MongoDB connection string from our .env file.
  // process.env is where Node.js stores all environment variables.
  const uri = process.env.MONGODB_URI;

  // Step 2: Check if the user has provided a real connection string.
  // If the variable is missing or still has the placeholder text from .env.example,
  // we display a helpful warning instead of crashing immediately.
  if (!uri || uri.includes('your_mongodb_atlas_connection_string')) {
    console.warn(
      '⚠️  MONGODB_URI is not configured in .env. MongoDB connection was skipped. Set MONGODB_URI to connect to MongoDB Atlas.'
    );
    return false;
  }

  // Step 3: Attempt to connect to the database.
  // We wrap database connections in a try/catch block so that network drops
  // or invalid passwords can be caught gracefully.
  try {
    const conn = await mongoose.connect(uri);
    
    // conn.connection.host tells us which cluster or server we reached.
    console.log(`🌿 MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    // If the connection fails (e.g. wrong password or no internet), log the error.
    console.error(`❌ MongoDB connection error: ${error.message}`);
    return false;
  }
};

module.exports = connectDB;
