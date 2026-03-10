const db = require('../config/database');

class Category {
  static async findAll() {
    return new Promise((resolve, reject) => {
      db.query('SELECT * FROM categories ORDER BY parent_id, position', (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  static async findById(id) {
    return new Promise((resolve, reject) => {
      db.query('SELECT * FROM categories WHERE id = ?', [id], (err, results) => {
        if (err) reject(err);
        else resolve(results[0]);
      });
    });
  }

  static async findBySlug(slug) {
    return new Promise((resolve, reject) => {
      db.query('SELECT * FROM categories WHERE slug = ?', [slug], (err, results) => {
        if (err) reject(err);
        else resolve(results[0]);
      });
    });
  }

  static async getChildren(parentId) {
    return new Promise((resolve, reject) => {
      db.query(
        'SELECT * FROM categories WHERE parent_id = ? ORDER BY position',
        [parentId],
        (err, results) => {
          if (err) reject(err);
          else resolve(results);
        }
      );
    });
  }

  static async create(categoryData) {
    const { name, slug, parent_id, icon, position } = categoryData;

    return new Promise((resolve, reject) => {
      db.query(
        'INSERT INTO categories (name, slug, parent_id, icon, position) VALUES (?, ?, ?, ?, ?)',
        [name, slug, parent_id || null, icon || null, position || 0],
        (err, result) => {
          if (err) reject(err);
          else resolve({ id: result.insertId, ...categoryData });
        }
      );
    });
  }

  static async count() {
    return new Promise((resolve, reject) => {
      db.query('SELECT COUNT(*) as count FROM categories', (err, results) => {
        if (err) reject(err);
        else resolve(results[0].count);
      });
    });
  }
}

module.exports = Category;