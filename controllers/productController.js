const Product = require('../models/product');
const Category = require('../models/category');

class ProductController {
  // Get all products
  static async getAll(req, res) {
    try {
      const filters = {
        category_id: req.query.category_id,
        search: req.query.search,
        inStock: req.query.inStock,
        limit: req.query.limit
      };

      const products = await Product.findAll(filters);
      res.json(products);
    } catch (err) {
      console.error('Error fetching products:', err);
      res.status(500).json({ message: 'Error fetching products' });
    }
  }

  // Get single product
  static async getById(req, res) {
    try {
      const product = await Product.findById(req.params.id);

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      res.json(product);
    } catch (err) {
      console.error('Error fetching product:', err);
      res.status(500).json({ message: 'Error fetching product' });
    }
  }

  // Get products by parent category
  static async getByParentCategory(req, res) {
    try {
      const parentSlug = req.params.slug;
      const parentCategory = await Category.findBySlug(parentSlug);

      if (!parentCategory) {
        return res.json([]);
      }

      const subcategories = await Category.getChildren(parentCategory.id);
      const categoryIds = [parentCategory.id, ...subcategories.map(cat => cat.id)];

      const products = await Product.findAll({ category_id: categoryIds[0] }); // Simplified
      res.json(products);
    } catch (err) {
      console.error('Error fetching products by parent category:', err);
      res.status(500).json({ message: 'Error fetching products' });
    }
  }

  // Create product
  static async create(req, res) {
    const { name, category_id, price } = req.body;

    if (!name || !price || !category_id) {
      return res.status(400).json({ message: 'Name, price, and category are required' });
    }

    try {
      const product = await Product.create(req.body);
      res.status(201).json(product);
    } catch (err) {
      console.error('Error creating product:', err);
      res.status(500).json({ message: 'Error creating product' });
    }
  }

  // Update product
  static async update(req, res) {
    try {
      const product = await Product.findById(req.params.id);

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      await Product.update(req.params.id, req.body);
      const updated = await Product.findById(req.params.id);

      res.json(updated);
    } catch (err) {
      console.error('Error updating product:', err);
      res.status(500).json({ message: 'Error updating product' });
    }
  }

  // Delete product
  static async delete(req, res) {
    try {
      const product = await Product.findById(req.params.id);

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      await Product.delete(req.params.id);
      res.json({ message: 'Product deleted successfully', product });
    } catch (err) {
      console.error('Error deleting product:', err);
      res.status(500).json({ message: 'Error deleting product' });
    }
  }
}

module.exports = ProductController;