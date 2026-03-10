const express = require('express');
const router = express.Router();
const StatsController = require('../controllers/statsController');
const { authenticateToken } = require('../middleware/auth');

router.get('/admin/stats', authenticateToken, StatsController.getDashboardStats);

module.exports = router;