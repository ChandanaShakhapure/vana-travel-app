// This file handles user registration and login for the Vana app.
// It receives user credentials from the frontend,
// validates the inputs, talks to MongoDB via the User model,
// hashes passwords securely, and issues a JSON Web Token (JWT) on success.

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Helper function to create a signed JSON Web Token (JWT).
 *
 * Why we create a JWT:
 * The token acts like a digital concert wristband.
 * Once logged in, the frontend stores this token and includes it in the header
 * of future requests. This allows the server to verify who the user is
 * without asking for their password on every single request.
 *
 * @param {string} id - The MongoDB user _id to encode into the token payload
 * @returns {string} - The signed JWT string
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '7d' // Token expires after 7 days
  });
};

/**
 * @desc    Register a new user account
 * @route   POST /api/auth/register
 * @access  Public (anyone can access without being logged in)
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Step 1: Validate that all required fields are provided
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password'
      });
    }

    // Step 2: Validate email format using standard regular expression
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // Step 3: Validate password minimum length
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    // Step 4: Check if an account already exists with this email
    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists'
      });
    }

    // Step 5: Hash the password using bcryptjs.
    // Why password hashing is critical:
    // We NEVER store plain-text passwords in a database! If a database is ever compromised,
    // a one-way mathematical hash ensures nobody can read user passwords.
    // The "salt" adds random entropy so identical passwords create completely different hashes.
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Step 6: Create and save the new user record in MongoDB.
    // Security Note: We explicitly force role: 'user' here.
    // Even if a malicious user includes {"role": "admin"} in their registration payload,
    // public registration will NEVER assign administrator privileges!
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'user'
    });

    // Step 7: Generate a JWT token for the newly created user
    const token = generateToken(user._id);

    // Step 8: Send back a 201 (Created) response with safe user info and token
    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      },
      token
    });
  } catch (error) {
    // Pass any unexpected errors to the centralized error handler
    next(error);
  }
};

/**
 * @desc    Authenticate user and get token (Login)
 * @route   POST /api/auth/login
 * @access  Public (anyone can access without being logged in)
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Step 1: Ensure email and password were sent in the request body
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    // Step 2: Find the user in MongoDB by their email address
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    // Step 3: Check if the user exists
    // Why we use a generic message like 'Invalid email or password':
    // Revealing whether an email exists or not helps attackers discover registered accounts.
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Step 4: Compare the submitted password with the hashed password in the database
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Step 5: Issue a fresh JWT token for the authenticated user
    const token = generateToken(user._id);

    // Step 6: Send back a 200 (OK) response with user profile and token
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      },
      token
    });
  } catch (error) {
    // Pass any unexpected errors to the centralized error handler
    next(error);
  }
};

module.exports = {
  register,
  login,
  generateToken
};
