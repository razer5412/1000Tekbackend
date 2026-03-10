const nodemailer = require('nodemailer');

// Configure email transporter
// For Gmail, you need to enable "Less secure app access" or use App Password
const transporter = nodemailer.createTransport({
  service: 'gmail', // or 'outlook', 'yahoo', etc.
  auth: {
    user: 'your-email@gmail.com', // Replace with your email
    pass: 'your-app-password'      // Replace with your app password
  }
});

class EmailService {
  // Send order confirmation to customer
  static async sendOrderConfirmation(orderData) {
    const { 
      order_number, 
      customer_email, 
      customer_name, 
      total, 
      delivery_method,
      items 
    } = orderData;

    const deliveryInfo = delivery_method === 'pickup' 
      ? `<p><strong>🏪 Retrait en magasin:</strong><br>
         1000 TEK<br>
         Avenue Habib Bourguiba, Tunis<br>
         Horaires: Lun-Sam 9h-18h</p>`
      : `<p><strong>🚚 Livraison à domicile</strong><br>
         Vous serez contacté pour confirmer la date de livraison.</p>`;

    const itemsHtml = items.map(item => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.product_name}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${item.unit_price.toFixed(3)} TND</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${(item.quantity * item.unit_price).toFixed(3)} TND</td>
      </tr>
    `).join('');

    const mailOptions = {
      from: '"1000 TEK" <your-email@gmail.com>',
      to: customer_email,
      subject: `Confirmation de commande #${order_number}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .status-pending { background: #fef3c7; color: #92400e; padding: 10px 20px; border-radius: 5px; display: inline-block; font-weight: bold; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; background: white; }
            th { background: #667eea; color: white; padding: 12px; text-align: left; }
            .total-row { background: #f0f0f0; font-weight: bold; font-size: 18px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
            .info-box { background: #e3f2fd; border-left: 4px solid #2196f3; padding: 15px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🛒 Commande reçue !</h1>
              <p>Merci pour votre commande</p>
            </div>
            
            <div class="content">
              <p>Bonjour <strong>${customer_name}</strong>,</p>
              
              <p>Nous avons bien reçu votre commande <strong>#${order_number}</strong>.</p>
              
              <div class="info-box">
                <h3>⏳ Statut: <span class="status-pending">En attente de validation</span></h3>
                <p>Votre commande sera vérifiée et validée par notre équipe dans les plus brefs délais. Vous recevrez une confirmation par email dès validation.</p>
              </div>

              <h3>📦 Détails de la commande</h3>
              <table>
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th style="text-align: center;">Quantité</th>
                    <th style="text-align: right;">Prix unitaire</th>
                    <th style="text-align: right;">Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsHtml}
                  <tr class="total-row">
                    <td colspan="3" style="padding: 15px; text-align: right;">TOTAL:</td>
                    <td style="padding: 15px; text-align: right;">${total.toFixed(3)} TND</td>
                  </tr>
                </tbody>
              </table>

              ${deliveryInfo}

              <div class="footer">
                <p>Pour toute question, contactez-nous :</p>
                <p>📞 +216 71 XXX XXX | 📧 contact@1000tek.tn</p>
                <p style="margin-top: 20px;">Merci de votre confiance !</p>
                <p><strong>1000 TEK</strong></p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `
    };

    try {
      await transporter.sendMail(mailOptions);
      console.log('✅ Email de confirmation envoyé à:', customer_email);
      return true;
    } catch (error) {
      console.error('❌ Erreur envoi email:', error);
      return false;
    }
  }

  // Send validation notification to customer
  static async sendOrderValidation(orderData) {
    const { order_number, customer_email, customer_name, delivery_method } = orderData;

    const deliveryInfo = delivery_method === 'pickup' 
      ? `<p><strong>🏪 Votre commande est prête pour le retrait !</strong><br>
         Adresse: 1000 TEK, Avenue Habib Bourguiba, Tunis<br>
         Horaires: Lun-Sam 9h-18h<br>
         N'oubliez pas votre numéro de commande: <strong>${order_number}</strong></p>`
      : `<p><strong>🚚 Votre commande sera livrée sous 2-5 jours ouvrables.</strong><br>
         Notre équipe vous contactera pour confirmer la date et l'heure de livraison.</p>`;

    const mailOptions = {
      from: '"1000 TEK" <your-email@gmail.com>',
      to: customer_email,
      subject: `✅ Commande #${order_number} validée !`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #48bb78 0%, #38a169 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .success-box { background: #d1fae5; border-left: 4px solid #48bb78; padding: 20px; margin: 20px 0; border-radius: 5px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✅ Commande validée !</h1>
            </div>
            
            <div class="content">
              <p>Bonjour <strong>${customer_name}</strong>,</p>
              
              <div class="success-box">
                <h2 style="margin-top: 0;">🎉 Bonne nouvelle !</h2>
                <p style="font-size: 16px;">Votre commande <strong>#${order_number}</strong> a été validée et est maintenant en cours de traitement.</p>
              </div>

              ${deliveryInfo}

              <div class="footer">
                <p>Pour toute question, contactez-nous :</p>
                <p>📞 +216 71 XXX XXX | 📧 contact@1000tek.tn</p>
                <p style="margin-top: 20px;">Merci de votre confiance !</p>
                <p><strong>1000 TEK</strong></p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `
    };

    try {
      await transporter.sendMail(mailOptions);
      console.log('✅ Email de validation envoyé à:', customer_email);
      return true;
    } catch (error) {
      console.error('❌ Erreur envoi email:', error);
      return false;
    }
  }

  // Send cancellation notification
  static async sendOrderCancellation(orderData) {
    const { order_number, customer_email, customer_name, cancellation_reason } = orderData;

    const mailOptions = {
      from: '"1000 TEK" <your-email@gmail.com>',
      to: customer_email,
      subject: `Commande #${order_number} annulée`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #e53e3e; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>❌ Commande annulée</h1>
            </div>
            
            <div class="content">
              <p>Bonjour <strong>${customer_name}</strong>,</p>
              <p>Votre commande <strong>#${order_number}</strong> a été annulée.</p>
              ${cancellation_reason ? `<p><strong>Raison:</strong> ${cancellation_reason}</p>` : ''}
              <p>Pour toute question, contactez-nous : 📞 +216 71 XXX XXX</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    try {
      await transporter.sendMail(mailOptions);
      console.log('✅ Email d\'annulation envoyé à:', customer_email);
      return true;
    } catch (error) {
      console.error('❌ Erreur envoi email:', error);
      return false;
    }
  }
}

module.exports = EmailService;