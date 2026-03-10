const token = localStorage.getItem('token');

if (!token) {
  window.location.href = '/admin';
}

fetch('/api/verify', {
  headers: {
    Authorization: `Bearer ${token}`
  }
})
.then(res => {
  if (!res.ok) {
    localStorage.clear();
    window.location.href = '/admin';
  }
});

document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
        window.location.href = '/admin';
        return;
    }
    
    // Display user info
    try {
        const userData = JSON.parse(user);
        const userNameElement = document.getElementById('userName');
        const userRoleElement = document.getElementById('userRole');
        
        if (userNameElement) {
            userNameElement.textContent = userData.email || 'Admin';
        }
        if (userRoleElement) {
            userRoleElement.textContent = userData.role || 'admin';
        }
    } catch (e) {
        console.error('Error parsing user data:', e);
    }
    
    // Load dashboard data
    loadDashboardStats();
    
    // Setup logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            localStorage.clear();
            window.location.href = '/admin';
        });
    }
});

async function loadDashboardStats() {
    const token = localStorage.getItem('token');
    
    try {
        // Call the correct endpoint
        const response = await fetch('/api/admin/stats', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.status === 401) {
            localStorage.clear();
            window.location.href = '/admin';
            return;
        }
        
        if (!response.ok) {
            throw new Error('Failed to load dashboard stats');
        }
        
        const stats = await response.json();
        console.log('Dashboard stats loaded:', stats);
        displayStats(stats);
        
    } catch (error) {
        console.error('Error loading stats:', error);
        const loadingElement = document.getElementById('loading');
        if (loadingElement) {
            loadingElement.innerHTML = `
                <p style="color: #c53030;">Erreur de chargement: ${error.message}</p>
                <button onclick="loadDashboardStats()" class="btn-primary">Réessayer</button>
            `;
        }
    }
}

function displayStats(stats) {
    // Hide loading
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
        loadingElement.style.display = 'none';
    }
    
    // Create stats cards
    const statsGrid = document.getElementById('statsGrid');
    if (!statsGrid) {
        console.error('Stats grid element not found');
        return;
    }
    
    statsGrid.innerHTML = `
        <div class="stat-card">
            <div class="stat-icon">📦</div>
            <h3>Total Produits</h3>
            <div class="stat-value">${stats.totalProducts || 0}</div>
        </div>
        <div class="stat-card success">
            <div class="stat-icon">✅</div>
            <h3>En Stock</h3>
            <div class="stat-value">${stats.inStockProducts || 0}</div>
        </div>
        <div class="stat-card danger">
            <div class="stat-icon">⚠️</div>
            <h3>Hors Stock</h3>
            <div class="stat-value">${stats.outOfStockProducts || 0}</div>
        </div>
        <div class="stat-card primary">
            <div class="stat-icon">💰</div>
            <h3>Valeur Totale</h3>
            <div class="stat-value">${(stats.totalValue || 0).toFixed(3)} TND</div>
        </div>
        <div class="stat-card info">
            <div class="stat-icon">🏷️</div>
            <h3>Catégories</h3>
            <div class="stat-value">${stats.totalCategories || 0}</div>
        </div>
        <div class="stat-card warning">
            <div class="stat-icon">👥</div>
            <h3>Utilisateurs</h3>
            <div class="stat-value">${stats.totalUsers || 0}</div>
        </div>
    `;
    
    statsGrid.style.display = 'grid';
    
    // Display recent products
    const recentProductsContainer = document.getElementById('recentProducts');
    if (recentProductsContainer) {
        if (stats.recentProducts && stats.recentProducts.length > 0) {
            recentProductsContainer.innerHTML = `
                <h2 style="margin-bottom: 20px;">Produits Récents</h2>
                <div class="recent-products-grid">
                    ${stats.recentProducts.map(product => `
                        <div class="recent-product-card">
                            <div class="product-image-container">
                                ${product.image ? 
                                    `<img src="${product.image}" alt="${product.name}" class="product-image">` : 
                                    `<div class="no-image">📷</div>`
                                }
                            </div>
                            <div class="product-details">
                                <h4>${product.name}</h4>
                                <p class="product-category">${product.category_name || product.category || 'Non catégorisé'}</p>
                                <p class="product-brand">${product.brand || ''}</p>
                                <div class="product-footer">
                                    <span class="product-price">${product.price ? product.price.toFixed(3) : '0.000'} TND</span>
                                    <span class="stock-badge ${product.inStock ? 'in-stock' : 'out-of-stock'}">
                                        ${product.inStock ? '✓ En stock' : '✗ Hors stock'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            recentProductsContainer.innerHTML = `
                <h2>Produits Récents</h2>
                <div class="empty-state">
                    <p>Aucun produit récent</p>
                    <a href="/admin/products" class="btn-primary">Ajouter des produits</a>
                </div>
            `;
        }
    }
    
    // Optional: Display charts or graphs
    displayCharts(stats);
}

function displayCharts(stats) {
    // You can add chart.js or other charting library here
    const chartsContainer = document.getElementById('charts');
    if (!chartsContainer) return;
    
    // Simple stock status visualization
    const totalProducts = stats.totalProducts || 0;
    const inStock = stats.inStockProducts || 0;
    const outOfStock = stats.outOfStockProducts || 0;
    
    if (totalProducts > 0) {
        const inStockPercent = ((inStock / totalProducts) * 100).toFixed(1);
        const outOfStockPercent = ((outOfStock / totalProducts) * 100).toFixed(1);
        
        chartsContainer.innerHTML = `
            <div class="chart-card">
                <h3>État du Stock</h3>
                <div class="stock-chart">
                    <div class="stock-bar">
                        <div class="stock-in" style="width: ${inStockPercent}%"></div>
                        <div class="stock-out" style="width: ${outOfStockPercent}%"></div>
                    </div>
                    <div class="stock-legend">
                        <div class="legend-item">
                            <span class="legend-color" style="background: #48bb78"></span>
                            <span>En stock: ${inStockPercent}%</span>
                        </div>
                        <div class="legend-item">
                            <span class="legend-color" style="background: #f56565"></span>
                            <span>Hors stock: ${outOfStockPercent}%</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

// Refresh stats every 30 seconds
setInterval(loadDashboardStats, 30000);