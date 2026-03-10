const Category = require('../models/category');

class CategoryController {
  // Get all categories
  static async getAll(req, res) {
    try {
      const categories = await Category.findAll();
      res.json(categories);
    } catch (err) {
      console.error('Error fetching categories:', err);
      res.status(500).json({ message: 'Error fetching categories' });
    }
  }

  // Get category by ID with children
  static async getById(req, res) {
    try {
      const category = await Category.findById(req.params.id);

      if (!category) {
        return res.status(404).json({ message: 'Category not found' });
      }

      const children = await Category.getChildren(req.params.id);
      res.json({ ...category, children });
    } catch (err) {
      console.error('Error fetching category:', err);
      res.status(500).json({ message: 'Error fetching category' });
    }
  }

  // Create category
  static async create(req, res) {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Category name required' });
    }

    try {
      const slug = req.body.slug || name.toLowerCase().replace(/\s+/g, '-');
      const categoryData = { ...req.body, slug };
      
      const category = await Category.create(categoryData);
      res.status(201).json(category);
    } catch (err) {
      console.error('Error creating category:', err);
      res.status(500).json({ message: 'Error creating category' });
    }
  }
}

module.exports = CategoryController;