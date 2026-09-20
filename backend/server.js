// This file is the main entrypoint and "reception desk" of the Vana backend.
// It initializes Express, loads environment variables from .env,
// configures essential middleware (like CORS and JSON parsers),
// connects our route modules, establishes connection to MongoDB,
// and starts the HTTP server listening on the network port.

const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

// Step 1: Load environment variables.
// dotenv reads the hidden .env file and loads its values into process.env.
// This allows us to access secrets and configurations (like PORT and MONGODB_URI)
// without hardcoding sensitive strings directly into the code.
dotenv.config();

// Import database connection function and centralized error handler
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Import route modules (traffic signposts for different sections of the API)
const authRoutes = require('./routes/authRoutes');
const tripRoutes = require('./routes/tripRoutes');
const placeRoutes = require('./routes/placeRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Step 2: Initialize the Express application
const app = express();

// Step 3: Enable CORS (Cross-Origin Resource Sharing).
// Why CORS is needed:
// By default, web browsers block frontend apps (e.g. running on localhost:3000)
// from fetching data from a backend server on a different port (e.g. localhost:5000).
// Calling cors() tells the browser: "It is safe to allow requests from the frontend."
app.use(cors());

// Step 4: Enable body parsers.
// express.json() converts incoming JSON request bodies into JavaScript objects on req.body.
// express.urlencoded() handles form data encoded in the URL.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Step 5: Serve uploaded photos as static public files.
// When a photo is uploaded, it is saved in the 'uploads/' directory.
// express.static makes them accessible directly via browser URLs like:
// http://localhost:5000/uploads/my_photo.jpg
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Step 6: Health check endpoint.
// A simple public route to verify that the server is alive and responding.
// Useful for quick browser checks or server uptime monitoring.
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Vana backend is running'
  });
});

// Step 7: Mount API route groups.
// Any request starting with /api/auth goes to authRoutes
// Any request starting with /api/trips goes to tripRoutes
// Any request starting with /api/places goes to placeRoutes
// Any request starting with /api/admin goes to adminRoutes
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/places', placeRoutes);
app.use('/api/admin', adminRoutes);

// Step 8: Fallback 404 handler for unknown routes.
// If an incoming request did not match any of the routes above,
// this middleware catches it and returns a friendly 404 Not Found JSON response.
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`
  });
});

// Step 9: Centralized error handling middleware.
// CRITICAL: This MUST be placed after all other routes and middlewares.
// When any route handler encounters an error and calls next(error),
// Express automatically skips ahead and runs this error handler.
app.use(errorHandler);

// Determine which port to listen on.
// Uses the PORT environment variable if set, otherwise defaults to port 5000.
const PORT = process.env.PORT || 5000;

// Step 10: Connect to MongoDB Atlas, then start listening for HTTP requests.
// Why "require.main === module":
// This check ensures the server only starts listening if server.js is run directly
// (e.g., node server.js or npm run dev). If this file is imported by automated tests,
// it exports the Express app without trying to start a duplicate server on the same port!
if (require.main === module) {
  connectDB().finally(() => {
    app.listen(PORT, () => {
      console.log(`🌿 Vana backend server running on port ${PORT}`);
      console.log(`📡 Health endpoint: http://localhost:${PORT}/api/health`);
    });
  });
}

// Export app for automated testing or modular usage
module.exports = app;
