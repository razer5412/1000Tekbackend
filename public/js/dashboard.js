const token = localStorage.getItem('token');

// Verify authentication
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
})
.catch(err => {
    console.error('Verification error:', err);
});

// ===============================
// PAGE LOAD
// ===============================
document.addEventListener('DOMContentLoaded', function () {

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

    // Load dashboard
    loadDashboardStats();

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
            localStorage.clear();
            window.location.href = '/admin';
        });
    }
});

// ===============================
// LOAD DASHBOARD STATS
// ===============================
async function loadDashboardStats() {

    const token = localStorage.getItem('token');

    try {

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

        console.log('Dashboard stats:', stats);

        displayStats(stats);

    } catch (error) {

        console.error('Error loading stats:', error);

        const loadingElement = document.getElementById('loading');

        if (loadingElement) {
            loadingElement.innerHTML = `
                <p style="color:red;">
                    Erreur de chargement : ${error.message}
                </p>

                <button onclick="loadDashboardStats()">
                    Réessayer
                </button>
            `;
        }
    }
}

// ===============================
// DISPLAY STATS
// ===============================
function displayStats(stats) {

    // Hide loading
    const loadingElement = document.getElementById('loading');

    if (loadingElement) {
        loadingElement.style.display = 'none';
    }

    // Stats grid
    const statsGrid = document.getElementById('statsGrid');

    if (!statsGrid) {
        console.error('statsGrid not found');
        return;
    }

    statsGrid.innerHTML = `
        <div class="stat-card">
            <h3>Total Produits</h3>
            <div class="stat-value">${stats.totalProducts || 0}</div>
        </div>

        <div class="stat-card success">
            <h3>En Stock</h3>
            <div class="stat-value">${stats.inStockProducts || 0}</div>
        </div>

        <div class="stat-card danger">
            <h3>Hors Stock</h3>
            <div class="stat-value">${stats.outOfStockProducts || 0}</div>
        </div>

        <div class="stat-card primary">
            <h3>Valeur Totale</h3>
            <div class="stat-value">
                ${(stats.totalValue || 0).toFixed(3)} TND
            </div>
        </div>

        <div class="stat-card info">
            <h3>Catégories</h3>
            <div class="stat-value">${stats.totalCategories || 0}</div>
        </div>

        <div class="stat-card warning">
            <h3>Utilisateurs</h3>
            <div class="stat-value">${stats.totalUsers || 0}</div>
        </div>
    `;

    statsGrid.style.display = 'grid';

    // Recent products
    displayRecentProducts(stats);

    // Chart
    displayCharts(stats);
}

// ===============================
// RECENT PRODUCTS
// ===============================
function displayRecentProducts(stats) {

    const recentProductsContainer =
        document.getElementById('recentProducts');

    if (!recentProductsContainer) return;

    if (
        stats.recentProducts &&
        stats.recentProducts.length > 0
    ) {

        recentProductsContainer.innerHTML = `
            <h2 style="margin-bottom:20px;">
                Produits Récents
            </h2>

            <div class="recent-products-grid">

                ${stats.recentProducts.map(product => `

                    <div class="recent-product-card">

                        <div class="product-image-container">

                            ${product.image
                                ? `<img src="${product.image}" 
                                        alt="${product.name}" 
                                        class="product-image">`
                                : `<div class="no-image">📷</div>`
                            }

                        </div>

                        <div class="product-details">

                            <h4>${product.name}</h4>

                            <p class="product-category">
                                ${product.category_name ||
                                    product.category ||
                                    'Non catégorisé'}
                            </p>

                            <p class="product-brand">
                                ${product.brand || ''}
                            </p>

                            <div class="product-footer">

                                <span class="product-price">
                                    ${product.price
                                        ? product.price.toFixed(3)
                                        : '0.000'} TND
                                </span>

                                <span class="stock-badge 
                                    ${product.inStock
                                        ? 'in-stock'
                                        : 'out-of-stock'}">

                                    ${product.inStock
                                        ? '✓ En stock'
                                        : '✗ Hors stock'}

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

                <a href="/admin/products" class="btn-primary">
                    Ajouter des produits
                </a>
            </div>
        `;
    }
}

// ===============================
// CHART.JS
// ===============================
function displayCharts(stats) {

    const canvas = document.getElementById('pieChart');

    if (!canvas) {
        console.error('pieChart canvas not found');
        return;
    }

    const inStock = stats.inStockProducts || 0;
    const outOfStock = stats.outOfStockProducts || 0;
    const totalProducts = stats.totalProducts || 0;

    // Destroy old chart
    if (window.myChart) {
        window.myChart.destroy();
    }

    // Create chart
    window.myChart = new Chart(canvas, {

        type: 'doughnut',

        data: {
            labels: [
                'En Stock',
                'Hors Stock'
            ],

            datasets: [{
                data: [
                    inStock,
                    outOfStock
                ],

                backgroundColor: [
                    '#10b981',
                    '#ef4444'
                ],

                borderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            cutout: '70%',

            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });

    // Center text
    const centerNum = document.getElementById('centerNum');
    const centerSub = document.getElementById('centerSub');

    if (centerNum) {
        centerNum.textContent = totalProducts;
    }

    if (centerSub) {
        centerSub.textContent = 'produits';
    }

    // Legend
    const legend = document.getElementById('chartLegend');

    if (legend) {

        legend.innerHTML = `
            <div class="legend-item">
                <div class="legend-dot"
                    style="background:#10b981">
                </div>

                <span>
                    En Stock (${inStock})
                </span>
            </div>

            <div class="legend-item">
                <div class="legend-dot"
                    style="background:#ef4444">
                </div>

                <span>
                    Hors Stock (${outOfStock})
                </span>
            </div>
        `;
    }
}

// ===============================
// AUTO REFRESH
// ===============================
setInterval(loadDashboardStats, 30000);