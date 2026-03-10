const express = require('express');
const router = express.Router();
const CategoryController = require('../controllers/categoryController');
const { authenticateToken } = require('../middleware/auth');

// Public routes
router.get('/categories', CategoryController.getAll);
router.get('/categories/:id', CategoryController.getById);

// Protected routes
router.post('/categories', authenticateToken, CategoryController.create);

module.exports = router;