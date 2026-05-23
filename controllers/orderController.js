const Order = require('../models/Order');
const EmailService = require('../services/emailService');

class OrderController {
  // Get all orders
  static async getAll(req, res) {
    try {
      const filters = {
        status: req.query.status
      };

      const orders = await Order.findAll(filters);
      console.log(`✅ ${orders.length} commandes chargées`);

      res.json(orders);
    } catch (err) {
      console.error('❌ Error fetching orders:', err);
      res.status(500).json({
        message: 'Error fetching orders',
        error: err.message
      });
    }
  }
  static async getByUser(req, res) {
    try {
      const userId = parseInt(req.params.id, 10);

      if (isNaN(userId)) {
        return res.status(400).json({ message: 'Invalid user ID' });
      }

      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden: cannot access orders for another user' });
      }

      const orders = await Order.findByUserId(userId);
      res.status(200).json(orders);
    } catch (error) {
      console.error('Error fetching user orders:', error);
      res.status(500).json({
        message: 'Error fetching user orders',
        error: error.message
      });
    }
  }
  // Get single order with items
  static async getById(req, res) {
    try {
      const order = await Order.findById(req.params.id);

      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      console.log('✅ Order loaded:', order.id);
      res.json(order);
    } catch (err) {
      console.error('❌ Error fetching order:', err);
      res.status(500).json({
        message: 'Error fetching order',
        error: err.message
      });
    }
  }

  // Create order from checkout
  static async create(req, res) {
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
    } = req.body;

    console.log('📦 Creating order with data:', {
      user_id,
      total,
      customer_info,
      products_count: products?.length
    });

    if (!products || products.length === 0) {
      return res.status(400).json({ message: 'Products are required' });
    }

    if (!customer_info || !customer_info.name || !customer_info.email || !customer_info.phone) {
      return res.status(400).json({ message: 'Customer information (name, email, phone) is required' });
    }

    try {
      const result = await Order.create({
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
      });

      console.log('✅ Order created:', result.order_number);

      // Get complete order with items for email
      const completeOrder = await Order.findById(result.id);

      // Send confirmation email to customer (optional - comment out if email not configured)
      try {
        await EmailService.sendOrderConfirmation({
          order_number: result.order_number,
          customer_email: customer_info.email,
          customer_name: customer_info.name,
          total: total,
          delivery_method: delivery_method,
          items: completeOrder.items
        });
        console.log('✅ Confirmation email sent');
      } catch (emailErr) {
        console.log('⚠️ Email not sent (not configured):', emailErr.message);
      }

      res.status(201).json({
        id: result.id,
        order_number: result.order_number,
        message: 'Order created successfully'
      });
    } catch (err) {
      console.error('❌ Error creating order:', err);
      res.status(500).json({
        message: 'Error creating order',
        error: err.message
      });
    }
  }

  // Update order status
  static async updateStatus(req, res) {
    const { status, payment_status } = req.body;
    const orderId = req.params.id;

    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    const validPaymentStatuses = ['unpaid', 'paid', 'refunded'];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid status. Valid statuses: ' + validStatuses.join(', ')
      });
    }

    if (payment_status && !validPaymentStatuses.includes(payment_status)) {
      return res.status(400).json({
        message: 'Invalid payment status. Valid: ' + validPaymentStatuses.join(', ')
      });
    }

    try {
      const order = await Order.findById(orderId);

      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      await Order.updateStatus(orderId, status || order.status, payment_status);

      // Send email when order is confirmed (optional)
      if (status === 'confirmed' && order.customer_email) {
        try {
          await EmailService.sendOrderValidation({
            order_number: order.order_number,
            customer_email: order.customer_email,
            customer_name: order.customer_name,
            delivery_method: order.delivery_method
          });
          console.log('✅ Validation email sent');
        } catch (emailErr) {
          console.log('⚠️ Email not sent:', emailErr.message);
        }
      }

      // Send email when order is cancelled (optional)
      if (status === 'cancelled' && order.customer_email) {
        try {
          await EmailService.sendOrderCancellation({
            order_number: order.order_number,
            customer_email: order.customer_email,
            customer_name: order.customer_name
          });
          console.log('✅ Cancellation email sent');
        } catch (emailErr) {
          console.log('⚠️ Email not sent:', emailErr.message);
        }
      }

      res.json({
        message: 'Order updated successfully',
        status: status || order.status,
        payment_status: payment_status || order.payment_status
      });
    } catch (err) {
      console.error('❌ Error updating order:', err);
      res.status(500).json({
        message: 'Error updating order',
        error: err.message
      });
    }
  }

  // Validate order (confirm pending order)
  static async validateOrder(req, res) {
    const orderId = req.params.id;

    try {
      const order = await Order.findById(orderId);

      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      if (order.status !== 'pending') {
        return res.status(400).json({ message: 'Only pending orders can be validated' });
      }

      await Order.updateStatus(orderId, 'confirmed', 'unpaid');

      // Send validation email (optional)
      if (order.customer_email) {
        try {
          await EmailService.sendOrderValidation({
            order_number: order.order_number,
            customer_email: order.customer_email,
            customer_name: order.customer_name,
            delivery_method: order.delivery_method
          });
          console.log('✅ Validation email sent');
        } catch (emailErr) {
          console.log('⚠️ Email not sent:', emailErr.message);
        }
      }

      res.json({
        message: 'Order validated successfully',
        status: 'confirmed'
      });
    } catch (err) {
      console.error('❌ Error validating order:', err);
      res.status(500).json({
        message: 'Error validating order',
        error: err.message
      });
    }
  }

  // Delete order
  static async delete(req, res) {
    try {
      const order = await Order.findById(req.params.id);

      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      await Order.delete(req.params.id);

      res.json({ message: 'Order deleted successfully' });
    } catch (err) {
      console.error('❌ Error deleting order:', err);
      res.status(500).json({
        message: 'Error deleting order',
        error: err.message
      });
    }
  }

  // Get order statistics
  static async getStats(req, res) {
    try {
      const stats = await Order.getStats();
      res.json(stats);
    } catch (err) {
      console.error('❌ Error getting stats:', err);
      res.status(500).json({
        message: 'Error getting statistics',
        error: err.message
      });
    }
  }
}

module.exports = OrderController;