const db = require('../config/database');

class Order {
  static async findAll(filters = {}) {
    let sql = `
      SELECT 
        c.*,
        u.name as user_name,
        u.email as user_email
      FROM commandes c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE 1=1
    `;

    const params = [];

    if (filters.status) {
      sql += ' AND c.status = ?';
      params.push(filters.status);
    }

    sql += ' ORDER BY c.created_at DESC';

    return new Promise((resolve, reject) => {
      db.query(sql, params, (err, results) => {
        if (err) {
          console.error('Error in findAll:', err);
          reject(err);
        } else {
          console.log(`✅ Found ${results.length} orders`);
          resolve(results);
        }
      });
    });
  }

  static async findById(id) {
    const orderSql = `
      SELECT 
        c.*,
        u.name as user_name,
        u.email as user_email
      FROM commandes c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `;

    return new Promise((resolve, reject) => {
      db.query(orderSql, [id], async (err, results) => {
        if (err) {
          console.error('Error in findById:', err);
          reject(err);
        } else if (results.length === 0) {
          resolve(null);
        } else {
          const order = results[0];
          
          try {
            order.items = await this.getOrderItems(id);
            resolve(order);
          } catch (error) {
            reject(error);
          }
        }
      });
    });
  }

  static async getOrderItems(orderId) {
    const sql = `
      SELECT 
        ci.*,
        p.name as product_name,
        p.price as unit_price,
        p.image as product_image
      FROM commande_items ci
      LEFT JOIN products p ON ci.product_id = p.id
      WHERE ci.commande_id = ?
    `;

    return new Promise((resolve, reject) => {
      db.query(sql, [orderId], (err, results) => {
        if (err) {
          console.error('Error in getOrderItems:', err);
          reject(err);
        } else {
          const items = results.map(item => ({
            ...item,
            total_price: parseFloat(item.quantity || 0) * parseFloat(item.unit_price || 0)
          }));
          resolve(items);
        }
      });
    });
  }

  static async create(orderData) {
    const { 
      user_id, 
      total, 
      subtotal, 
      tax, 
      shipping, 
      delivery_method, 
      payment_method,
      customer_info,
      notes,
      products 
    } = orderData;

    return new Promise((resolve, reject) => {
      // Generate order number
      const year = new Date().getFullYear();
      const timestamp = Date.now().toString().slice(-6);
      const orderNumber = `CMD-${year}-${timestamp}`;

      const sql = `
        INSERT INTO commandes 
        (order_number, user_id, total, subtotal, tax, shipping, delivery_method, 
         status, payment_method, payment_status, 
         customer_name, customer_email, customer_phone, 
         customer_address, customer_city, customer_postal_code, 
         notes, created_at) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `;

      const values = [
        orderNumber,
        user_id || null,
        total || 0,
        subtotal || 0,
        tax || 0,
        shipping || 0,
        delivery_method || 'delivery',
        'pending',
        payment_method || 'cash',
        'unpaid',
        customer_info?.name || null,
        customer_info?.email || null,
        customer_info?.phone || null,
        customer_info?.address || null,
        customer_info?.city || null,
        customer_info?.postal_code || null,
        notes || null
      ];

      console.log('Creating order with values:', values);

      db.query(sql, values, async (err, result) => {
        if (err) {
          console.error('❌ Error creating order:', err);
          reject(err);
        } else {
          const commandeId = result.insertId;
          console.log('✅ Order created with ID:', commandeId);

          try {
            // Insert order items
            for (const product of products) {
              await this.addOrderItem(commandeId, product);
            }

            resolve({
              id: commandeId,
              order_number: orderNumber
            });
          } catch (error) {
            console.error('❌ Error adding order items:', error);
            reject(error);
          }
        }
      });
    });
  }

  static async addOrderItem(commandeId, product) {
    return new Promise((resolve, reject) => {
      db.query(
        'INSERT INTO commande_items (commande_id, product_id, quantity) VALUES (?, ?, ?)',
        [commandeId, product.id, product.qty || 1],
        (err, result) => {
          if (err) {
            console.error('Error adding order item:', err);
            reject(err);
          } else {
            console.log('✅ Order item added:', product.id);
            resolve(result);
          }
        }
      );
    });
  }

  static async updateStatus(id, status, paymentStatus = null) {
    return new Promise((resolve, reject) => {
      let sql = 'UPDATE commandes SET status = ?';
      const params = [status];

      if (paymentStatus) {
        sql += ', payment_status = ?';
        params.push(paymentStatus);
      }

      sql += ' WHERE id = ?';
      params.push(id);

      db.query(sql, params, (err, result) => {
        if (err) {
          console.error('Error updating status:', err);
          reject(err);
        } else {
          console.log('✅ Order status updated:', id, status);
          resolve(result);
        }
      });
    });
  }

  static async delete(id) {
    return new Promise((resolve, reject) => {
      // Delete items first (foreign key constraint)
      db.query('DELETE FROM commande_items WHERE commande_id = ?', [id], (err) => {
        if (err) {
          console.error('Error deleting order items:', err);
          reject(err);
        } else {
          // Then delete order
          db.query('DELETE FROM commandes WHERE id = ?', [id], (err, result) => {
            if (err) {
              console.error('Error deleting order:', err);
              reject(err);
            } else {
              console.log('✅ Order deleted:', id);
              resolve(result);
            }
          });
        }
      });
    });
  }

  static async getStats() {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          COUNT(*) as total_orders,
          SUM(total) as total_revenue,
          AVG(total) as avg_order,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_orders,
          SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_orders,
          SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered_orders
        FROM commandes
      `;

      db.query(sql, (err, results) => {
        if (err) {
          console.error('Error getting stats:', err);
          reject(err);
        } else {
          resolve(results[0]);
        }
      });
    });
  }
}

module.exports = Order;