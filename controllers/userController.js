const User = require('../models/user');

class UserController {
  // Get all users (clients)
  static async getAll(req, res) {
    try {
      const users = await User.findAll();
      res.json(users);
    } catch (err) {
      console.error('Error fetching users:', err);
      res.status(500).json({ message: 'Error fetching users' });
    }
  }

  // Get single user
  static async getById(req, res) {
    try {
      const user = await User.findById(req.params.id);

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Don't send password
      delete user.password;
      res.json(user);
    } catch (err) {
      console.error('Error fetching user:', err);
      res.status(500).json({ message: 'Error fetching user' });
    }
  }

  // Update user
  static async update(req, res) {
    try {
      const user = await User.findById(req.params.id);

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      await User.update(req.params.id, req.body);
      const updated = await User.findById(req.params.id);
      
      delete updated.password;
      res.json(updated);
    } catch (err) {
      console.error('Error updating user:', err);
      res.status(500).json({ message: 'Error updating user' });
    }
  }

  // Delete user
  static async delete(req, res) {
    try {
      const user = await User.findById(req.params.id);

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      await User.delete(req.params.id);
      res.json({ message: 'User deleted successfully' });
    } catch (err) {
      console.error('Error deleting user:', err);
      res.status(500).json({ message: 'Error deleting user' });
    }
  }
  // Add to userController.js

// Get user by ID (extended version)
static async getById(req, res) {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Don't send password
    delete user.password;
    res.json(user);
  } catch (err) {
    console.error('Error fetching user:', err);
    res.status(500).json({ message: 'Error fetching user' });
  }
}

// Get user orders
static async getUserOrders(req, res) {
  try {
    const userId = req.params.id;
    
    // Make sure user can only access their own orders
    if (req.user.id !== parseInt(userId) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const orders = await new Promise((resolve, reject) => {
      db.query(
        'SELECT * FROM commandes WHERE user_id = ? ORDER BY created_at DESC',
        [userId],
        (err, results) => {
          if (err) reject(err);
          else resolve(results);
        }
      );
    });

    res.json(orders);
  } catch (err) {
    console.error('Error fetching user orders:', err);
    res.status(500).json({ message: 'Error fetching orders' });
  }
}

// Change password
static async changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const userId = req.params.id;

  // Make sure user can only change their own password
  if (req.user.id !== parseInt(userId)) {
    return res.status(403).json({ message: 'Access denied' });
  }

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current and new password required' });
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const validPassword = await bcrypt.compare(currentPassword, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.update(userId, { password: hashedPassword });

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error('Error changing password:', err);
    res.status(500).json({ message: 'Error changing password' });
  }
}
}

module.exports = UserController;