const db = require('../config/database');

class User {
  static async findAll() {
    return new Promise((resolve, reject) => {
      db.query('SELECT * FROM users ORDER BY id DESC', (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });
  }

  static async findById(id) {
    return new Promise((resolve, reject) => {
      db.query('SELECT * FROM users WHERE id = ?', [id], (err, results) => {
        if (err) reject(err);
        else resolve(results[0]);
      });
    });
  }

  static async findByEmail(email) {
    return new Promise((resolve, reject) => {
      db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
        if (err) reject(err);
        else resolve(results[0]);
      });
    });
  }

  static async create(userData) {
    const { name, email, password, role = 'user' } = userData;
    return new Promise((resolve, reject) => {
      db.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name, email, password, role],
        (err, result) => {
          if (err) reject(err);
          else resolve({ id: result.insertId, name, email, role });
        }
      );
    });
  }

  static async update(id, userData) {
    const fields = [];
    const values = [];

    Object.keys(userData).forEach(key => {
      if (userData[key] !== undefined && key !== 'id') {
        fields.push(`${key} = ?`);
        values.push(userData[key]);
      }
    });

    values.push(id);

    return new Promise((resolve, reject) => {
      db.query(
        `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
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
      db.query('DELETE FROM users WHERE id = ?', [id], (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
  }

  static async count() {
    return new Promise((resolve, reject) => {
      db.query('SELECT COUNT(*) as count FROM users', (err, results) => {
        if (err) reject(err);
        else resolve(results[0].count);
      });
    });
  }
}

module.exports = User;