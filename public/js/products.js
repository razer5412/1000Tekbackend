document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
        window.location.href = '/admin';
        return;
    }
    
    // Display user info in sidebar
    try {
        const userData = JSON.parse(user);
        const userInfoElement = document.getElementById('userInfo');
        if (userInfoElement) {
            userInfoElement.innerHTML = `
                <span class="user-avatar">👤</span>
                <div class="user-details">
                    <p class="user-name">${userData.email}</p>
                    <p class="user-role">${userData.role}</p>
                </div>
            `;
        }
    } catch (e) {
        console.error('Error displaying user info:', e);
    }
    
    // Load categories and products
    loadCategories();
    loadProducts();
    
    // Setup event listeners
    document.getElementById('addProductBtn').addEventListener('click', showAddProductModal);
    document.getElementById('closeModal').addEventListener('click', hideModal);
    document.getElementById('cancelBtn').addEventListener('click', hideModal);
    document.getElementById('productForm').addEventListener('submit', saveProduct);
    
    // Close modal when clicking outside
    document.getElementById('productModal').addEventListener('click', function(e) {
        if (e.target === this) hideModal();
    });
    
    // Setup logout
    document.getElementById('logoutBtn').addEventListener('click', function() {
        localStorage.clear();
        window.location.href = '/admin';
    });
});

// Load categories from database
async function loadCategories() {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch('/api/categories', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load categories');
        }
        
        const categories = await response.json();
        console.log('Categories loaded:', categories.length, 'categories');
        
        // Store categories globally for later use
        window.categoriesData = categories;
        
        // Populate category dropdown
        populateCategoryDropdown(categories);
        
        return categories; // Return for promise chaining
        
    } catch (error) {
        console.error('Error loading categories:', error);
        return [];
    }
}

// Populate category select dropdown
function populateCategoryDropdown(categories) {
    const categorySelect = document.getElementById('productCategory');
    
    if (!categorySelect) {
        console.error('Category select element not found');
        return;
    }
    
    // Clear existing options
    categorySelect.innerHTML = '<option value="">Sélectionnez une catégorie</option>';
    
    // Get only subcategories (those with parent_id)
    const subcategories = categories.filter(cat => cat.parent_id !== null);
    
    // Get parent categories
    const parentCategories = categories.filter(cat => cat.parent_id === null);
    
    parentCategories.forEach(parent => {
        // Create optgroup for each parent category
        const optgroup = document.createElement('optgroup');
        optgroup.label = parent.name;
        
        // Get children of this parent
        const children = subcategories.filter(cat => cat.parent_id === parent.id);
        
        children.forEach(child => {
            const option = document.createElement('option');
            option.value = child.id;
            option.textContent = child.name;
            optgroup.appendChild(option);
        });
        
        if (children.length > 0) {
            categorySelect.appendChild(optgroup);
        }
    });
    
    console.log('Category dropdown populated with', subcategories.length, 'subcategories');
}

async function loadProducts() {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch('/api/products', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.status === 401) {
            localStorage.clear();
            window.location.href = '/admin';
            return;
        }
        
        const products = await response.json();
        console.log('Products loaded:', products.length);
        displayProducts(products);
    } catch (error) {
        console.error('Error loading products:', error);
        document.getElementById('loading').innerHTML = `
            <p style="color: #c53030;">Erreur de chargement: ${error.message}</p>
            <button onclick="loadProducts()">Réessayer</button>
        `;
    }
}

function displayProducts(products) {
    const loadingElement = document.getElementById('loading');
    const tableElement = document.getElementById('productsTable');
    const tableBody = document.getElementById('productsTableBody');
    
    if (loadingElement) loadingElement.style.display = 'none';
    if (tableElement) tableElement.style.display = 'table';
    
    if (!tableBody) {
        console.error('Table body element not found');
        return;
    }
    
    if (!products || products.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 40px;">
                    <p>Aucun produit trouvé</p>
                    <button class="btn-primary" onclick="showAddProductModal()">
                        <span>➕</span> Ajouter votre premier produit
                    </button>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = products.map(product => `
        <tr>
            <td>${product.id}</td>
            <td>
                ${product.image ? 
                    `<img src="${product.image}" alt="${product.name}" class="product-image" style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px;">` : 
                    '<span style="font-size: 32px;">📷</span>'}
            </td>
            <td><strong>${product.name}</strong><br><small>${product.brand || ''}</small></td>
            <td>${product.category_name || product.category || 'Non catégorisé'}</td>
            <td>${product.price ? product.price.toFixed(3) + ' TND' : '0.000 TND'}</td>
            <td>
                <span class="stock-badge ${product.inStock ? 'in-stock' : 'out-of-stock'}">
                    ${product.inStock ? 'En stock' : 'Hors stock'}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-edit" onclick="editProduct(${product.id})"> Modifier</button>
                    <button class="btn-delete" onclick="deleteProduct(${product.id})"> Supprimer</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function showAddProductModal() {
    document.getElementById('modalTitle').textContent = 'Ajouter un produit';
    document.getElementById('productForm').reset();
    document.getElementById('productId').value = '';
    document.getElementById('productRating').value = '4.0';
    document.getElementById('productInStock').checked = true;
    document.getElementById('productModal').classList.add('show');
}

async function editProduct(productId) {
    const token = localStorage.getItem('token');
    
    try {
        // First, make sure categories are loaded
        if (!window.categoriesData || window.categoriesData.length === 0) {
            console.log('Categories not loaded, loading now...');
            await loadCategories();
        }
        
        // Then fetch the product
        const response = await fetch(`/api/products/${productId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load product');
        }
        
        const product = await response.json();
        console.log('Editing product:', product);
        
        // Update modal title
        document.getElementById('modalTitle').textContent = 'Modifier le produit';
        
        // Fill in the form fields
        document.getElementById('productId').value = product.id;
        document.getElementById('productName').value = product.name || '';
        document.getElementById('productBrand').value = product.brand || '';
        document.getElementById('productPrice').value = product.price || 0;
        document.getElementById('productRating').value = product.rating || 4.0;
        document.getElementById('productImage').value = product.image || '';
        document.getElementById('productDescription').value = product.description || '';
        document.getElementById('productInStock').checked = product.inStock !== false;
        
        // Set category - IMPORTANT: Use category_id
        const categorySelect = document.getElementById('productCategory');
        if (product.category_id) {
            categorySelect.value = product.category_id;
            console.log('Set category to:', product.category_id, '(', product.category_name, ')');
        } else {
            console.warn('Product has no category_id');
        }
        
        // Show the modal
        document.getElementById('productModal').classList.add('show');
        
    } catch (error) {
        console.error('Error loading product:', error);
        alert('Erreur de chargement du produit: ' + error.message);
    }
}

async function saveProduct(e) {
    e.preventDefault();
    
    const token = localStorage.getItem('token');
    const productId = document.getElementById('productId').value;
    const isEdit = !!productId;
    
    // Get category_id from select
    const categoryId = document.getElementById('productCategory').value;
    
    if (!categoryId) {
        alert('Veuillez sélectionner une catégorie');
        return;
    }
    
    const productData = {
        name: document.getElementById('productName').value,
        category_id: parseInt(categoryId), // Send category_id as integer
        brand: document.getElementById('productBrand').value,
        price: parseFloat(document.getElementById('productPrice').value),
        rating: parseFloat(document.getElementById('productRating').value),
        image: document.getElementById('productImage').value,
        description: document.getElementById('productDescription').value,
        inStock: document.getElementById('productInStock').checked
    };
    
    console.log('Saving product:', productData);
    
    const url = isEdit ? `/api/products/${productId}` : '/api/products';
    const method = isEdit ? 'PUT' : 'POST';
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(productData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Erreur lors de la sauvegarde');
        }
        
        const result = await response.json();
        console.log('Product saved:', result);
        
        hideModal();
        loadProducts(); // Refresh the list
        
        alert(isEdit ? 'Produit modifié avec succès!' : 'Produit ajouté avec succès!');
        
    } catch (error) {
        console.error('Save error:', error);
        alert('Erreur: ' + error.message);
    }
}

async function deleteProduct(productId) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) return;
    
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/products/${productId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Erreur de suppression');
        }
        
        alert('Produit supprimé avec succès!');
        loadProducts(); // Refresh the list
        
    } catch (error) {
        console.error('Delete error:', error);
        alert('Erreur de suppression: ' + error.message);
    }
}

function hideModal() {
    document.getElementById('productModal').classList.remove('show');
}