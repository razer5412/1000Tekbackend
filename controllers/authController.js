const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const db = require('../config/database');

const SECRET_KEY = process.env.JWT_SECRET || 'change-this-secret-key-in-production';

class AuthController {
  // User Registration
  static async register(req, res) {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    try {
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: 'Email already registered' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await User.create({ name, email, password: hashedPassword, role: 'user' });

      const token = jwt.sign(
        { id: user.id, email, name, role: 'user' },
        SECRET_KEY,
        { expiresIn: '7d' }
      );

      res.status(201).json({
        success: true,
        token,
        user: { id: user.id, name, email, role: 'user' }
      });
    } catch (err) {
      console.error('Registration error:', err);
      res.status(500).json({ message: 'Server error during registration' });
    }
  }

  // User Login
  static async login(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }

    try {
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, name: user.name, role: user.role },
        SECRET_KEY,
        { expiresIn: '7d' }
      );

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ message: 'Server error during login' });
    }
  }

  // Admin Login
  static async adminLogin(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }

    try {
      return new Promise((resolve, reject) => {
        db.query('SELECT * FROM admins WHERE email = ?', [email], async (err, results) => {
          if (err) {
            console.error('Admin login error:', err);
            return res.status(500).json({ message: 'Server error' });
          }

          if (results.length === 0) {
            return res.status(401).json({ message: 'Invalid credentials' });
          }

          const admin = results[0];
          const validPassword = await bcrypt.compare(password, admin.password);

          if (!validPassword) {
            return res.status(401).json({ message: 'Invalid credentials' });
          }

          const token = jwt.sign(
            { id: admin.id, email: admin.email, role: admin.role },
            SECRET_KEY,
            { expiresIn: '24h' }
          );

          res.json({
            token,
            admin: {
              id: admin.id,
              email: admin.email,
              role: admin.role
            }
          });
        });
      });
    } catch (err) {
      console.error('Admin login error:', err);
      res.status(500).json({ message: 'Server error' });
    }
  }

  // Verify Token
  static verifyToken(req, res) {
    res.json({ valid: true, user: req.user });
  }
}

module.exports = AuthController;