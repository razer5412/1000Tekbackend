const express = require('express');
const router = express.Router();
const UserController = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');

// All user routes require authentication
router.get('/clients', authenticateToken, UserController.getAll);
router.get('/clients/:id', authenticateToken, UserController.getById);
router.put('/clients/:id', authenticateToken, UserController.update);
router.delete('/clients/:id', authenticateToken, UserController.delete);

module.exports = router;