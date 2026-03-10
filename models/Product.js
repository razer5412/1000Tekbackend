const db = require('../config/database');

class Product {
  static async findAll(filters = {}) {
    let sql = `
      SELECT 
        p.*,
        c.name AS category_name,
        c.slug AS category_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.category_id) {
      sql += ' AND p.category_id = ?';
      params.push(filters.category_id);
    }

    if (filters.search) {
      sql += ' AND (p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ?)';
      const searchPattern = `%${filters.search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    if (filters.inStock !== undefined) {
      sql += ' AND p.inStock = ?';
      params.push(filters.inStock ? 1 : 0);
    }

    sql += ' ORDER BY p.createdAt DESC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(parseInt(filters.limit));
    }

    return new Promise((resolve, reject) => {
      db.query(sql, params, (err, results) => {
        if (err) reject(err);
        else resolve(results.map(this.format));
      });
    });
  }

  static async findById(id) {
    const sql = `
      SELECT 
        p.*,
        c.name AS category_name,
        c.slug AS category_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `;

    return new Promise((resolve, reject) => {
      db.query(sql, [id], (err, results) => {
        if (err) reject(err);
        else resolve(results[0] ? this.format(results[0]) : null);
      });
    });
  }

  static async create(productData) {
    const { name, category_id, price, image, description, brand, inStock, rating } = productData;

    return new Promise((resolve, reject) => {
      db.query(
        `INSERT INTO products (name, category_id, price, image, description, brand, inStock, rating)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, category_id, price, image || '', description || '', brand || '', inStock !== false, rating || 4.0],
        (err, result) => {
          if (err) reject(err);
          else resolve({ id: result.insertId, ...productData });
        }
      );
    });
  }

  static async update(id, productData) {
    const fields = [];
    const values = [];

    Object.keys(productData).forEach(key => {
      if (productData[key] !== undefined && key !== 'id') {
        fields.push(`${key} = ?`);
        values.push(productData[key]);
      }
    });

    values.push(id);

    return new Promise((resolve, reject) => {
      db.query(
        `UPDATE products SET ${fields.join(', ')} WHERE id = ?`,
        values,
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        }
      );
    });
  }

  static async delete(id) {
    return new Promise((resolve, reject) => {
      db.query('DELETE FROM products WHERE id = ?', [id], (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
  }

  static async count(filters = {}) {
    let sql = 'SELECT COUNT(*) as count FROM products WHERE 1=1';
    const params = [];

    if (filters.inStock !== undefined) {
      sql += ' AND inStock = ?';
      params.push(filters.inStock ? 1 : 0);
    }

    return new Promise((resolve, reject) => {
      db.query(sql, params, (err, results) => {
        if (err) reject(err);
        else resolve(results[0].count);
      });
    });
  }

  static async getTotalValue() {
    return new Promise((resolve, reject) => {
      db.query('SELECT SUM(price) as total FROM products', (err, results) => {
        if (err) reject(err);
        else resolve(parseFloat(results[0].total) || 0);
      });
    });
  }

  static format(product) {
    return {
      id: product.id,
      name: product.name,
      category: product.category_name || 'Uncategorized',
      category_id: product.category_id,
      category_name: product.category_name,
      category_slug: product.category_slug,
      price: parseFloat(product.price),
      image: product.image,
      description: product.description,
      brand: product.brand,
      inStock: Boolean(product.inStock),
      rating: parseFloat(product.rating),
      createdAt: product.createdAt,
      updatedAt: product.updatedAt
    };
  }
}

module.exports = Product;