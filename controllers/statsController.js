const Product = require('../models/product');
const Category = require('../models/category');
const User = require('../models/user');

class StatsController {
  // Get dashboard statistics
  static async getDashboardStats(req, res) {
    try {
      const totalProducts = await Product.count();
      const inStockProducts = await Product.count({ inStock: true });
      const outOfStockProducts = await Product.count({ inStock: false });
      const totalValue = await Product.getTotalValue();
      const totalCategories = await Category.count();
      const totalUsers = await User.count();
      const recentProducts = await Product.findAll({ limit: 5 });

      const stats = {
        totalProducts,
        inStockProducts,
        outOfStockProducts,
        totalValue,
        totalCategories,
        totalUsers,
        recentProducts
      };

      res.json(stats);
    } catch (err) {
      console.error('Error fetching stats:', err);
      res.status(500).json({ message: 'Error fetching statistics' });
    }
  }
}

module.exports = StatsController;