const db = require('../config/database');

class Order {
  static async findAll(filters = {}) {
    let sql = `
      SELECT 
        c.id,
        c.order_number,
        c.user_id,
        c.total,
        c.subtotal,
        c.tax,
        c.shipping,
        c.delivery_method,
        c.status,
        c.payment_method,
        c.payment_status,
        c.customer_name,
        c.customer_email,
        c.customer_phone,
        c.customer_address,
        c.customer_city,
        c.customer_postal_code,
        c.notes,
        c.created_at,
        c.updated_at,
        COALESCE(c.customer_name, u.name, 'N/A') as display_name,
        COALESCE(c.customer_email, u.email, 'N/A') as display_email,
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
          // Format results for frontend compatibility
          const formattedResults = results.map(row => ({
            ...row,
            total: parseFloat(row.total) || 0,
            subtotal: parseFloat(row.subtotal) || 0,
            tax: parseFloat(row.tax) || 0,
            shipping: parseFloat(row.shipping) || 0,
            customer_name: row.customer_name || row.display_name || 'Client',
            customer_email: row.customer_email || row.display_email || 'N/A'
          }));
          resolve(formattedResults);
        }
      });
    });
  }

  static async findById(id) {
    const orderSql = `
      SELECT 
        c.id,
        c.order_number,
        c.user_id,
        c.total,
        c.subtotal,
        c.tax,
        c.shipping,
        c.delivery_method,
        c.status,
        c.payment_method,
        c.payment_status,
        c.customer_name,
        c.customer_email,
        c.customer_phone,
        c.customer_address,
        c.customer_city,
        c.customer_postal_code,
        c.notes,
        c.created_at,
        c.updated_at,
        COALESCE(c.customer_name, u.name, 'N/A') as display_name,
        COALESCE(c.customer_email, u.email, 'N/A') as display_email,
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

          // Format order data
          order.total = parseFloat(order.total) || 0;
          order.subtotal = parseFloat(order.subtotal) || 0;
          order.tax = parseFloat(order.tax) || 0;
          order.shipping = parseFloat(order.shipping) || 0;
          order.customer_name = order.customer_name || order.display_name;
          order.customer_email = order.customer_email || order.display_email;

          try {
            // Get order items with product details
            const items = await this.getOrderItems(id);
            order.items = items;

            // Calculate totals if not present
            if (order.subtotal === 0 && items.length > 0) {
              order.subtotal = items.reduce((sum, item) =>
                sum + (parseFloat(item.quantity) * parseFloat(item.unit_price)), 0
              );
              order.total = order.subtotal + (order.tax || 0) + (order.shipping || 0);
            }

            resolve(order);
          } catch (error) {
            reject(error);
          }
        }
      });
    });
  }

  static async findByUserId(userId) {
    const sql = `
      SELECT 
        c.id,
        c.order_number,
        c.user_id,
        c.total,
        c.subtotal,
        c.tax,
        c.shipping,
        c.delivery_method,
        c.status,
        c.payment_method,
        c.payment_status,
        c.customer_name,
        c.customer_email,
        c.customer_phone,
        c.customer_address,
        c.customer_city,
        c.customer_postal_code,
        c.notes,
        c.created_at,
        c.updated_at,
        COALESCE(c.customer_name, u.name, 'N/A') as display_name,
        COALESCE(c.customer_email, u.email, 'N/A') as display_email,
        u.name as user_name,
        u.email as user_email
      FROM commandes c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.user_id = ?
      ORDER BY c.created_at DESC
    `;

    return new Promise((resolve, reject) => {
      db.query(sql, [userId], (err, results) => {
        if (err) {
          console.error('Error in findByUserId:', err);
          reject(err);
        } else {
          const formattedOrders = results.map(row => ({
            ...row,
            total: parseFloat(row.total) || 0,
            subtotal: parseFloat(row.subtotal) || 0,
            tax: parseFloat(row.tax) || 0,
            shipping: parseFloat(row.shipping) || 0,
            customer_name: row.customer_name || row.display_name,
            customer_email: row.customer_email || row.display_email
          }));
          resolve(formattedOrders);
        }
      });
    });
  }

  static async getOrderItems(orderId) {
    const sql = `
      SELECT 
        ci.id,
        ci.commande_id as order_id,
        ci.product_id,
        ci.quantity,
        COALESCE(p.name, 'Produit') as product_name,
        COALESCE(p.price, 0) as unit_price,
        p.image as product_image,
        (ci.quantity * COALESCE(p.price, 0)) as total_price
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
          // Format items for frontend compatibility
          const items = results.map(item => ({
            id: item.id,
            product_id: item.product_id,
            product_name: item.product_name || 'Produit',
            quantity: parseInt(item.quantity) || 1,
            unit_price: parseFloat(item.unit_price) || 0,
            total_price: parseFloat(item.total_price) || 0,
            image: item.product_image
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
      // Generate unique order number
      const date = new Date();
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      const orderNumber = `CMD-${year}${month}${day}-${random}`;

      const sql = `
        INSERT INTO commandes (
          order_number, 
          user_id, 
          total, 
          subtotal, 
          tax, 
          shipping, 
          delivery_method, 
          status, 
          payment_method, 
          payment_status, 
          customer_name, 
          customer_email, 
          customer_phone, 
          customer_address, 
          customer_city, 
          customer_postal_code, 
          notes, 
          created_at, 
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;

      const values = [
        orderNumber,
        user_id || null,
        parseFloat(total) || 0,
        parseFloat(subtotal) || 0,
        parseFloat(tax) || 0,
        parseFloat(shipping) || 0,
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
      const quantity = product.quantity || product.qty || 1;

      const sql = `
        INSERT INTO commande_items (commande_id, product_id, quantity) 
        VALUES (?, ?, ?)
      `;

      db.query(sql, [commandeId, product.id, quantity], (err, result) => {
        if (err) {
          console.error('Error adding order item:', err);
          reject(err);
        } else {
          console.log('✅ Order item added:', { product_id: product.id, quantity });
          resolve(result);
        }
      });
    });
  }

  static async updateStatus(id, status, paymentStatus = null) {
    return new Promise((resolve, reject) => {
      let sql = 'UPDATE commandes SET status = ?, updated_at = NOW()';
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
          console.log('✅ Order status updated:', { id, status });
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
          COALESCE(SUM(total), 0) as total_revenue,
          COALESCE(AVG(total), 0) as avg_order_value,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
          SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing,
          SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) as shipped,
          SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered,
          SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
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
  static async getTotalOrders() {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT COUNT(*) as total FROM commandes';

      db.query(sql, (err, results) => {
        if (err) {
          console.error('Error:', err);
          reject(err);
        } else {
          resolve(results[0].total);
        }
      });
    });
  }
}

module.exports = Order;