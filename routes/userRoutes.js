const express = require('express');
const router = express.Router();
const UserController = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');
// authRoutes.js, userRoutes.js, middleware/auth.js — ALL of them
const { SECRET_KEY } = require('../config/constants');

// All user routes require authentication
router.get('/clients', authenticateToken, UserController.getAll);
router.get('/clients/:id', authenticateToken, UserController.getById);
router.put('/clients/:id', authenticateToken, UserController.update);
router.delete('/clients/:id', authenticateToken, UserController.delete);
router.get('/:id', authenticateToken, UserController.getById);
router.put('/:id', authenticateToken, UserController.update);

module.exports = router;