// This file defines the URL routes for user authentication.
// It acts like a traffic signpost, directing registration requests
// to the register controller and login requests to the login controller.

const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');

/**
 * What is an Express Router?
 * An Express Router is a mini-app that groups related URL endpoints together.
 * In server.js, this router is mounted at: '/api/auth'
 *
 * Route 1: Register a new user
 * Full URL: POST /api/auth/register
 */
router.post('/register', register);

/**
 * Route 2: Login an existing user and obtain a JWT
 * Full URL: POST /api/auth/login
 */
router.post('/login', login);

module.exports = router;
