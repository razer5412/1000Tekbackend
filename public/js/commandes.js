const CommandesManager = {
  orders: [],
  currentFilter: '',

  init() {
    this.loadOrders();
    this.setupEventListeners();
  },

  setupEventListeners() {
    // Filter by status
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
      statusFilter.addEventListener('change', (e) => {
        this.currentFilter = e.target.value;
        this.loadOrders(this.currentFilter);
      });
    }

    // Search
    const searchBtn = document.getElementById('searchBtn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => this.searchOrders());
    }

    // Export
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.exportOrders());
    }
  },

  async loadOrders(status = '') {
    try {
      Admin.showLoading('Chargement des commandes...');

      const url = status ? `http://localhost:3000/api/commandes?status=${status}` : 'http://localhost:3000/api/commandes';

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${Admin.token}`
        }
      });

      if (!response.ok) throw new Error('Erreur lors du chargement');

      this.orders = await response.json();
      this.renderOrders();

    } catch (error) {
      console.error('Error loading orders:', error);
      Admin.showError('Erreur lors du chargement des commandes');
    }
  },

  renderOrders() {
    const tbody = document.getElementById('ordersTableBody');
    if (!tbody) return;

    if (this.orders.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 40px;">
            <p style="color: #718096; font-size: 16px;">📦 Aucune commande trouvée</p>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = this.orders.map(order => `
      <tr>
        <td>#${order.id}</td>
        <td>
          ${order.order_number || 'N/A'}<br>
          <small style="color: #718096;">${Admin.formatDate(order.created_at)}</small>
        </td>
        <td>
          ${order.customer_name || order.user_name || 'N/A'}<br>
          <small style="color: #718096;">${order.customer_email || order.user_email || 'N/A'}</small>
        </td>
        <td>${order.total.toFixed(3)} TND</td>
        <td>
          <select 
            class="status-select status-${order.status}" 
            onchange="CommandesManager.updateStatus(${order.id}, this.value)"
            ${order.status === 'cancelled' || order.status === 'delivered' ? 'disabled' : ''}>
            <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>⏳ En attente</option>
            <option value="confirmed" ${order.status === 'confirmed' ? 'selected' : ''}>✅ Confirmée</option>
            <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>🔄 En traitement</option>
            <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>🚚 Expédiée</option>
            <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>📦 Livrée</option>
            <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>❌ Annulée</option>
          </select>
        </td>
        <td class="actions">
          ${order.status === 'pending' ? `
            <button class="btn-validate" onclick="CommandesManager.validateOrder(${order.id})" title="Valider la commande">
              <i class="fas fa-check-circle"></i> Valider
            </button>
          ` : ''}
          <button class="btn-view" onclick="CommandesManager.viewOrder(${order.id})" title="Voir détails">
            <i class="fas fa-eye"></i>
          </button>
          <button class="btn-delete" onclick="CommandesManager.deleteOrder(${order.id})" title="Supprimer">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>
    `).join('');
  },

  async validateOrder(orderId) {
    if (!confirm('Voulez-vous valider cette commande? Le client recevra un email de confirmation.')) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:3000/api/commandes/${orderId}/validate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${Admin.token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) throw new Error('Erreur lors de la validation');

      Admin.showSuccess('✅ Commande validée! Email envoyé au client.');
      this.loadOrders(this.currentFilter);

    } catch (error) {
      console.error('Error validating order:', error);
      Admin.showError('Erreur lors de la validation de la commande');
    }
  },

  async updateStatus(orderId, newStatus) {
    try {
      const response = await fetch(`http://localhost:3000/api/commandes/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${Admin.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) throw new Error('Erreur lors de la mise à jour');

      const message = newStatus === 'confirmed'
        ? '✅ Commande confirmée! Email envoyé au client.'
        : newStatus === 'cancelled'
          ? '❌ Commande annulée. Email envoyé au client.'
          : '✅ Statut mis à jour avec succès!';

      Admin.showSuccess(message);
      this.loadOrders(this.currentFilter);

    } catch (error) {
      console.error('Error updating status:', error);
      Admin.showError('Erreur lors de la mise à jour du statut');
      this.loadOrders(this.currentFilter);
    }
  },

  async viewOrder(orderId) {
    try {
      const response = await fetch(`http://localhost:3000/api/commandes/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${Admin.token}`
        }
      });

      if (!response.ok) throw new Error('Erreur lors du chargement');

      const order = await response.json();
      this.showOrderModal(order);

    } catch (error) {
      console.error('Error loading order:', error);
      Admin.showError('Erreur lors du chargement de la commande');
    }
  },

  showOrderModal(order) {
    const modal = document.getElementById('orderModal');
    const modalContent = document.getElementById('orderModalContent');

    const deliveryInfo = order.delivery_method === 'pickup'
      ? `<strong>🏪 Retrait en magasin</strong>`
      : `<strong>🚚 Livraison à:</strong><br>
         ${order.customer_address || 'N/A'}<br>
         ${order.customer_city || ''} ${order.customer_postal_code || ''}`;

    modalContent.innerHTML = `
      <h2>🛒 Commande #${order.order_number || order.id}</h2>
      
      <div class="order-details-grid">
        <div class="detail-section">
          <h3>👤 Client</h3>
          <p><strong>Nom:</strong> ${order.customer_name || order.user_name || 'N/A'}</p>
          <p><strong>Email:</strong> ${order.customer_email || order.user_email || 'N/A'}</p>
          <p><strong>Téléphone:</strong> ${order.customer_phone || 'N/A'}</p>
        </div>

        <div class="detail-section">
          <h3>📦 Livraison</h3>
          <p>${deliveryInfo}</p>
          ${order.notes ? `<p><strong>Notes:</strong> ${order.notes}</p>` : ''}
        </div>

        <div class="detail-section">
          <h3>💳 Paiement</h3>
          <p><strong>Méthode:</strong> ${order.payment_method || 'N/A'}</p>
          <p><strong>Statut paiement:</strong> ${order.payment_status || 'unpaid'}</p>
        </div>

        <div class="detail-section">
          <h3>📅 Dates</h3>
          <p><strong>Créée:</strong> ${Admin.formatDate(order.created_at)}</p>
          <p><strong>Statut:</strong> <span class="status-badge-${order.status}">${this.getStatusText(order.status)}</span></p>
        </div>
      </div>

      <h3>📦 Articles</h3>
      <table class="items-table">
        <thead>
          <tr>
            <th>Produit</th>
            <th>Quantité</th>
            <th>Prix unitaire</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${order.items.map(item => `
            <tr>
              <td>${item.product_name || 'N/A'}</td>
              <td>${item.quantity}</td>
              <td>${(item.unit_price || 0).toFixed(3)} TND</td>
              <td>${((item.quantity || 0) * (item.unit_price || 0)).toFixed(3)} TND</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="3"><strong>Sous-total</strong></td>
            <td><strong>${(order.subtotal || 0).toFixed(3)} TND</strong></td>
          </tr>
          <tr>
            <td colspan="3"><strong>TVA (19%)</strong></td>
            <td><strong>${(order.tax || 0).toFixed(3)} TND</strong></td>
          </tr>
          <tr>
            <td colspan="3"><strong>${order.delivery_method === 'pickup' ? 'Retrait' : 'Livraison'}</strong></td>
            <td><strong>${order.delivery_method === 'pickup' || order.shipping === 0 ? 'GRATUIT' : (order.shipping || 0).toFixed(3) + ' TND'}</strong></td>
          </tr>
          <tr class="total-row">
            <td colspan="3"><strong>TOTAL</strong></td>
            <td><strong>${(order.total || 0).toFixed(3)} TND</strong></td>
          </tr>
        </tfoot>
      </table>
    `;

    modal.style.display = 'block';
  },

  getStatusText(status) {
    const statusTexts = {
      'pending': ' En attente',
      'confirmed': 'Confirmée',
      'processing': ' En traitement',
      'shipped': ' Expédiée',
      'delivered': ' Livrée',
      'cancelled': ' Annulée'
    };
    return statusTexts[status] || status;
  },

  async deleteOrder(orderId) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette commande?')) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:3000/api/commandes/${orderId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${Admin.token}`
        }
      });

      if (!response.ok) throw new Error('Erreur lors de la suppression');

      Admin.showSuccess('Commande supprimée avec succès');
      this.loadOrders(this.currentFilter);

    } catch (error) {
      console.error('Error deleting order:', error);
      Admin.showError('Erreur lors de la suppression');
    }
  },

  searchOrders() {
    const searchInput = document.getElementById('searchInput');
    const searchTerm = searchInput.value.toLowerCase();

    if (!searchTerm) {
      this.renderOrders();
      return;
    }

    const filteredOrders = this.orders.filter(order =>
      order.id.toString().includes(searchTerm) ||
      (order.order_number && order.order_number.toLowerCase().includes(searchTerm)) ||
      (order.customer_name && order.customer_name.toLowerCase().includes(searchTerm)) ||
      (order.customer_email && order.customer_email.toLowerCase().includes(searchTerm)) ||
      (order.user_name && order.user_name.toLowerCase().includes(searchTerm))
    );

    const tbody = document.getElementById('ordersTableBody');
    if (filteredOrders.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 40px;">
            <p style="color: #718096;">Aucune commande trouvée pour "${searchTerm}"</p>
          </td>
        </tr>
      `;
    } else {
      this.orders = filteredOrders;
      this.renderOrders();
    }
  },

  exportOrders() {
    if (this.orders.length === 0) {
      Admin.showError('Aucune commande à exporter');
      return;
    }

    const csvContent = [
      ['ID', 'Numéro', 'Client', 'Email', 'Total', 'Livraison', 'Statut', 'Date'].join(','),
      ...this.orders.map(order => [
        order.id,
        order.order_number || 'N/A',
        order.customer_name || order.user_name || 'N/A',
        order.customer_email || order.user_email || 'N/A',
        order.total,
        order.delivery_method === 'pickup' ? 'Retrait' : 'Livraison',
        order.status,
        new Date(order.created_at).toLocaleDateString('fr-FR')
      ].join(','))
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `commandes_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();

    Admin.showSuccess('Export réussi!');
  }
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  CommandesManager.init();
});

// Close modal
const closeModalButton = document.getElementById('closeModal');
const orderModal = document.getElementById('orderModal');

if (closeModalButton && orderModal) {
  closeModalButton.addEventListener('click', () => {
    orderModal.style.display = 'none';
  });

  orderModal.addEventListener('click', (event) => {
    if (event.target === orderModal) {
      orderModal.style.display = 'none';
    }
  });
}

window.onclick = (event) => {
  const modal = document.getElementById('orderModal');
  if (event.target === modal) {
    modal.style.display = 'none';
  }
};