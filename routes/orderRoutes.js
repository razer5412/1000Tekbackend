const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/orderController');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Public order creation (from checkout)
router.post('/commandes/create', OrderController.create);

// Protected routes
router.get('/commandes', authenticateToken, OrderController.getAll);
router.get('/commandes/:id', authenticateToken, OrderController.getById);
router.patch('/commandes/:id/status', authenticateToken, OrderController.updateStatus);

// NEW: Validate order route
router.post('/commandes/:id/validate', authenticateToken, OrderController.validateOrder);

router.delete('/commandes/:id', authenticateToken, requireRole('admin'), OrderController.delete);

module.exports = router;