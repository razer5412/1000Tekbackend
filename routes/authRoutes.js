const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

// User routes
router.post('/register', AuthController.register);
router.post('/login', AuthController.login);

// Admin routes
router.post('/admin/login', AuthController.adminLogin);

// Verify token
router.get('/verify', authenticateToken, AuthController.verifyToken);

module.exports = router;