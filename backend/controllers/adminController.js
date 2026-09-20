// This file handles administrative operations for the Vana app.
// It allows verified administrators to view all registered users and all trips,
// and provides a protected initialization endpoint to safely create the first admin account.

const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Trip = require('../models/Trip');
const { generateToken } = require('./authController');

/**
 * @desc    Get all registered users (Admin only)
 * @route   GET /api/admin/users
 * @access  Private (Requires valid JWT + admin role)
 *
 * Why this is restricted to admins:
 * Regular travelers should never be able to see the email addresses or identities
 * of other travelers on the platform.
 */
const getAllUsers = async (req, res, next) => {
  try {
    // Step 1: Query all users from MongoDB.
    // Security Best Practice:
    // .select('-password') explicitly prevents passwords or password hashes
    // from ever leaving the database and being sent in the response!
    const users = await User.find({})
      .select('-password')
      .sort({ createdAt: -1 }); // Newest users first

    // Step 2: Return standard JSON response with count and user list
    return res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all trips across the entire platform (Admin only)
 * @route   GET /api/admin/trips
 * @access  Private (Requires valid JWT + admin role)
 *
 * Why this is restricted to admins:
 * Regular users can only see their own trips (filtered by req.user._id).
 * Admins need platform-wide visibility to monitor activity and provide support.
 */
const getAllTrips = async (req, res, next) => {
  try {
    // Step 1: Query all trips and populate the owner's basic information.
    // What .populate() does:
    // Instead of just showing the user's raw ObjectId (e.g. "65f1a9..."),
    // Mongoose looks up the User collection and attaches their name, email, and role.
    // Notice we do NOT include the password in the populated fields!
    const trips = await Trip.find({})
      .populate('user', 'name email role')
      .sort({ createdAt: -1 });

    // Step 2: Return standard JSON response with count and trip list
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
 * @desc    Create or promote the first administrator account
 * @route   POST /api/admin/setup
 * @access  Protected by environment variable ADMIN_SETUP_SECRET
 *
 * How Admin Creation Works Safely:
 * 1. Public registration (/api/auth/register) always forces role: 'user'.
 * 2. To create the first administrator, you must supply a secret setup key (adminSecret)
 *    in the request body that matches ADMIN_SETUP_SECRET in your server's .env file.
 * 3. This ensures only someone with direct access to server configuration can create an admin!
 */
const setupFirstAdmin = async (req, res, next) => {
  try {
    const { adminSecret, name, email, password } = req.body;

    // Step 1: Check if the server administrator configured ADMIN_SETUP_SECRET in .env
    const serverSetupSecret = process.env.ADMIN_SETUP_SECRET;

    if (
      !serverSetupSecret ||
      serverSetupSecret.trim() === '' ||
      serverSetupSecret.includes('your_secure_admin_setup_secret')
    ) {
      return res.status(403).json({
        success: false,
        message:
          'Admin setup is disabled or ADMIN_SETUP_SECRET is not configured. Set ADMIN_SETUP_SECRET in .env to enable admin creation.'
      });
    }

    // Step 2: Verify that the provided adminSecret matches the secret in .env
    if (!adminSecret || adminSecret !== serverSetupSecret) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin setup secret'
      });
    }

    // Step 3: Validate the required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, password, and adminSecret'
      });
    }

    // Step 4: Validate email format
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // Step 5: Validate password length
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Step 6: Check if a user with this email already exists
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      // If the account is already an admin, notify the caller
      if (existingUser.role === 'admin') {
        return res.status(400).json({
          success: false,
          message: 'An admin account with this email already exists'
        });
      }

      // If the account exists as a normal 'user', upgrade them to 'admin'
      existingUser.role = 'admin';
      await existingUser.save();

      const token = generateToken(existingUser._id);

      return res.status(200).json({
        success: true,
        message: 'Existing user upgraded to admin successfully',
        user: {
          id: existingUser._id,
          name: existingUser.name,
          email: existingUser.email,
          role: existingUser.role,
          createdAt: existingUser.createdAt
        },
        token
      });
    }

    // Step 7: Hash the password using bcrypt for a new admin user
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Step 8: Create the new admin user record in MongoDB
    const adminUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'admin' // Explicitly assign the 'admin' role!
    });

    // Step 9: Generate a JWT token for immediate login
    const token = generateToken(adminUser._id);

    return res.status(201).json({
      success: true,
      message: 'Admin account created successfully',
      user: {
        id: adminUser._id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
        createdAt: adminUser.createdAt
      },
      token
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  getAllTrips,
  setupFirstAdmin
};
