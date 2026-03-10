const express = require('express');
const router = express.Router();
const ProductController = require('../controllers/productController');
const { authenticateToken } = require('../middleware/auth');

// Public routes
router.get('/products/by-parent-category/:slug', ProductController.getByParentCategory);
router.get('/products/:id', ProductController.getById);
router.get('/products', ProductController.getAll);

// Protected routes (require authentication)
router.post('/products', authenticateToken, ProductController.create);
router.put('/products/:id', authenticateToken, ProductController.update);
router.delete('/products/:id', authenticateToken, ProductController.delete);

module.exports = router;