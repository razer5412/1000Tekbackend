// Clients page with role management
const ClientsManager = {
    allClients: [],
    currentEditId: null,
    
    init: function() {
        if (!Admin.checkAuth()) return;
        this.loadClients();
        this.setupEventListeners();
    },
    
    setupEventListeners: function() {
        document.getElementById('searchInput')?.addEventListener('input', (e) => {
            this.searchClients(e.target.value);
        });
        
        document.getElementById('roleFilter')?.addEventListener('change', (e) => {
            this.filterByRole(e.target.value);
        });
        
        // Quick filter buttons
        document.querySelectorAll('[data-filter-role]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const role = btn.dataset.filterRole;
                document.getElementById('roleFilter').value = role;
                this.filterByRole(role);
            });
        });
    },
    
    loadClients: function() {
        Admin.showLoading('clientsTableBody');
        
        fetch('/api/users', {
            headers: { 'Authorization': 'Bearer ' + Admin.token }
        })
        .then(res => {
            if (!res.ok) throw new Error('Erreur de chargement');
            return res.json();
        })
        .then(data => {
            this.allClients = data;
            this.renderClients(data);
            this.updateStats(data);
            this.updateRoleStats(data);
        })
        .catch(err => {
            console.error('Error:', err);
            // Fallback to old endpoint if new one doesn't exist
            this.loadClientsFromOldEndpoint();
        });
    },
    
    loadClientsFromOldEndpoint: function() {
        fetch('/api/clients', {
            headers: { 'Authorization': 'Bearer ' + Admin.token }
        })
        .then(res => {
            if (!res.ok) throw new Error('Erreur de chargement');
            return res.json();
        })
        .then(data => {
            this.allClients = data.map(client => ({ ...client, role: client.role || 'user' }));
            this.renderClients(this.allClients);
            this.updateStats(this.allClients);
            this.updateRoleStats(this.allClients);
        })
        .catch(err => {
            console.error('Error:', err);
            document.getElementById('clientsTableBody').innerHTML = `
                <tr>
                    <td colspan="8" class="text-center text-red-500 py-8">
                        <i class="fas fa-exclamation-triangle"></i> Erreur de chargement des clients
                    </td>
                </tr>
            `;
        });
    },
    
    renderClients: function(clients) {
        const tbody = document.getElementById('clientsTableBody');
        const emptyState = document.getElementById('emptyState');
        
        if (!clients || clients.length === 0) {
            tbody.innerHTML = '';
            if (emptyState) emptyState.style.display = 'block';
            return;
        }
        
        if (emptyState) emptyState.style.display = 'none';
        
        tbody.innerHTML = clients.map(client => {
            const roleBadge = this.getRoleBadge(client.role || 'user');
            const initials = this.getInitials(client.name);
            const isCurrentUser = Admin.currentUser && Admin.currentUser.id === client.id;
            
            return `
                <tr class="hover:bg-gray-50 ${isCurrentUser ? 'bg-blue-50' : ''}">
                    <td class="px-4 py-3">
                        <div class="client-avatar" style="background: ${this.getAvatarColor(client.id)}">
                            ${initials}
                        </div>
                    </td>
                    <td class="px-4 py-3">
                        <div class="font-medium">${client.name}</div>
                        <div class="text-sm text-gray-500">ID: ${client.id}</div>
                    </td>
                    <td class="px-4 py-3">
                        ${client.email}
                    </td>
                    <td class="px-4 py-3">
                        ${client.phone || '-'}
                    </td>
                    <td class="px-4 py-3">
                        ${roleBadge}
                        ${isCurrentUser ? '<span class="ml-2 text-xs text-blue-600">(Vous)</span>' : ''}
                    </td>
                    <td class="px-4 py-3">
                        ${client.city || '-'}
                    </td>
                    <td class="px-4 py-3">
                        ${Admin.formatDateShort(client.created_at)}
                    </td>
                    <td class="px-4 py-3">
                        <div class="flex gap-2">
                            <button onclick="ClientsManager.editClient(${client.id})" 
                                    class="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                                    title="Modifier">
                                <i class="fas fa-edit"></i>
                            </button>
                            ${Admin.hasPermission('admin') ? `
                            <div class="relative dropdown-container">
                                <button onclick="ClientsManager.toggleRoleMenu(${client.id})" 
                                        class="px-3 py-1 bg-purple-500 text-white rounded hover:bg-purple-600"
                                        title="Changer le rôle">
                                    <i class="fas fa-user-tag"></i>
                                </button>
                                <div id="role-menu-${client.id}" class="dropdown-menu hidden">
                                    <div class="dropdown-item" onclick="ClientsManager.changeUserRole(${client.id}, 'admin')">
                                        <i class="fas fa-crown text-purple-600"></i> Administrateur
                                    </div>
                                    <div class="dropdown-item" onclick="ClientsManager.changeUserRole(${client.id}, 'manager')">
                                        <i class="fas fa-chart-line text-blue-600"></i> Manager
                                    </div>
                                    <div class="dropdown-item" onclick="ClientsManager.changeUserRole(${client.id}, 'editor')">
                                        <i class="fas fa-edit text-green-600"></i> Éditeur
                                    </div>
                                    <div class="dropdown-item" onclick="ClientsManager.changeUserRole(${client.id}, 'user')">
                                        <i class="fas fa-user text-gray-600"></i> Utilisateur
                                    </div>
                                </div>
                            </div>
                            ` : `
                            <button onclick="ClientsManager.promoteToAdmin(${client.id}, '${client.name}')" 
                                    class="px-3 py-1 ${client.role === 'admin' ? 'bg-gray-500' : 'bg-green-500'} text-white rounded hover:${client.role === 'admin' ? 'bg-gray-600' : 'bg-green-600'}"
                                    title="${client.role === 'admin' ? 'Rétrograder' : 'Promouvoir admin'}">
                                <i class="fas ${client.role === 'admin' ? 'fa-star' : 'fa-crown'}"></i>
                            </button>
                            `}
                            ${!isCurrentUser && Admin.hasPermission('admin') ? `
                            <button onclick="ClientsManager.deleteClient(${client.id})" 
                                    class="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                                    title="Supprimer">
                                <i class="fas fa-trash"></i>
                            </button>
                            ` : ''}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    },
    
    toggleRoleMenu: function(clientId) {
        // Hide all other menus
        document.querySelectorAll('[id^="role-menu-"]').forEach(menu => {
            if (menu.id !== `role-menu-${clientId}`) {
                menu.classList.add('hidden');
            }
        });
        
        // Toggle current menu
        const menu = document.getElementById(`role-menu-${clientId}`);
        menu.classList.toggle('hidden');
        
        // Close when clicking outside
        const closeMenu = (e) => {
            if (!e.target.closest('.dropdown-container')) {
                menu.classList.add('hidden');
                document.removeEventListener('click', closeMenu);
            }
        };
        
        if (!menu.classList.contains('hidden')) {
            setTimeout(() => document.addEventListener('click', closeMenu), 10);
        }
    },
    
    getRoleBadge: function(role) {
        const roles = {
            'admin': { text: 'Administrateur', color: 'bg-purple-100 text-purple-800', icon: 'fa-crown' },
            'manager': { text: 'Manager', color: 'bg-blue-100 text-blue-800', icon: 'fa-chart-line' },
            'editor': { text: 'Éditeur', color: 'bg-green-100 text-green-800', icon: 'fa-edit' },
            'user': { text: 'Utilisateur', color: 'bg-gray-100 text-gray-800', icon: 'fa-user' },
            'customer': { text: 'Client', color: 'bg-yellow-100 text-yellow-800', icon: 'fa-user' }
        };
        
        const roleInfo = roles[role] || roles['user'];
        return `<span class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${roleInfo.color}">
                    <i class="fas ${roleInfo.icon}"></i> ${roleInfo.text}
                </span>`;
    },
    
    getAvatarColor: function(id) {
        const colors = [
            '#3b82f6', '#10b981', '#f59e0b', '#ef4444', 
            '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'
        ];
        return colors[(id || 0) % colors.length];
    },
    
    getInitials: function(name) {
        if (!name) return '??';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    },
    
    updateStats: function(clients) {
        if (!clients) return;
        
        const totalClients = clients.length;
        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        
        const newClients = clients.filter(client => 
            client.created_at && new Date(client.created_at) > monthAgo
        ).length;
        
        const updateElement = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        };
        
        updateElement('totalClients', totalClients);
        updateElement('newClients', newClients);
    },
    
    updateRoleStats: function(clients) {
        if (!clients) return;
        
        const roleCounts = {
            admin: 0,
            manager: 0,
            editor: 0,
            user: 0,
            customer: 0
        };
        
        clients.forEach(client => {
            const role = client.role || 'user';
            roleCounts[role] = (roleCounts[role] || 0) + 1;
        });
        
        // Update role stats if elements exist
        ['adminCount', 'managerCount', 'editorCount', 'userCount', 'customerCount'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                const role = id.replace('Count', '');
                el.textContent = roleCounts[role] || 0;
            }
        });
    },
    
    searchClients: function(searchTerm) {
        if (!searchTerm) {
            this.renderClients(this.allClients);
            return;
        }
        
        const term = searchTerm.toLowerCase();
        const filtered = this.allClients.filter(client => 
            (client.name && client.name.toLowerCase().includes(term)) ||
            (client.email && client.email.toLowerCase().includes(term)) ||
            (client.phone && client.phone.includes(term)) ||
            client.id.toString().includes(term) ||
            (client.role && client.role.toLowerCase().includes(term))
        );
        
        this.renderClients(filtered);
    },
    
    filterByRole: function(role) {
        if (!role || role === '') {
            this.renderClients(this.allClients);
            return;
        }
        
        const filtered = this.allClients.filter(client => 
            (client.role || 'user') === role
        );
        
        this.renderClients(filtered);
    },
    
    addClient: function() {
        this.showClientModal();
    },
    
    editClient: function(clientId) {
        const client = this.allClients.find(c => c.id === clientId);
        if (client) {
            this.showClientModal(client);
        }
    },
    
    promoteToAdmin: function(clientId, clientName) {
        const client = this.allClients.find(c => c.id === clientId);
        if (!client) return;
        
        const currentRole = client.role || 'user';
        const isAlreadyAdmin = currentRole === 'admin';
        
        const message = isAlreadyAdmin 
            ? `Rétrograder ${clientName} du rôle administrateur ?`
            : `Promouvoir ${clientName} au rôle administrateur ?\n\nIl pourra :\n• Modifier les produits\n• Ajouter/supprimer des produits\n• Gérer les commandes\n• Gérer les autres utilisateurs`;
        
        if (confirm(message)) {
            const newRole = isAlreadyAdmin ? 'user' : 'admin';
            
            fetch(`/api/users/${clientId}/role`, {
                method: 'PUT',
                headers: {
                    'Authorization': 'Bearer ' + Admin.token,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ role: newRole })
            })
            .then(res => {
                if (!res.ok) throw new Error('Erreur de mise à jour');
                return res.json();
            })
            .then(() => {
                Admin.showSuccess(`${clientName} est maintenant ${newRole === 'admin' ? 'administrateur' : 'utilisateur'}`);
                this.loadClients();
            })
            .catch(err => {
                Admin.showError(err.message);
            });
        }
    },
    
    changeUserRole: function(clientId, newRole) {
        const client = this.allClients.find(c => c.id === clientId);
        if (!client) return;
        
        // Close the dropdown
        document.getElementById(`role-menu-${clientId}`)?.classList.add('hidden');
        
        const roleNames = {
            'admin': 'Administrateur',
            'manager': 'Manager',
            'editor': 'Éditeur',
            'user': 'Utilisateur',
            'customer': 'Client'
        };
        
        // Don't change if same role
        if ((client.role || 'user') === newRole) {
            Admin.showError(`L'utilisateur est déjà ${roleNames[newRole]}`);
            return;
        }
        
        if (confirm(`Changer le rôle de ${client.name} en "${roleNames[newRole]}" ?`)) {
            fetch(`/api/users/${clientId}/role`, {
                method: 'PUT',
                headers: {
                    'Authorization': 'Bearer ' + Admin.token,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ role: newRole })
            })
            .then(res => {
                if (!res.ok) throw new Error('Erreur de mise à jour');
                return res.json();
            })
            .then(() => {
                Admin.showSuccess(`Rôle mis à jour pour ${client.name}`);
                this.loadClients();
            })
            .catch(err => {
                Admin.showError(err.message);
            });
        }
    },
    
    showClientModal: function(client = null) {
        const isEdit = !!client;
        const title = isEdit ? 'Modifier Utilisateur' : 'Ajouter Utilisateur';
        
        const modalHTML = `
            <div class="modal" id="clientModal">
                <div class="modal-content" style="max-width: 500px;">
                    <div class="modal-header">
                        <h3><i class="fas ${isEdit ? 'fa-edit' : 'fa-user-plus'}"></i> ${title}</h3>
                        <button onclick="this.closest('.modal').remove()">×</button>
                    </div>
                    <form id="clientForm">
                        <input type="hidden" id="clientId" value="${client?.id || ''}">
                        
                        <div class="form-group">
                            <label class="form-label" for="clientName">Nom complet *</label>
                            <input type="text" id="clientName" class="form-input" 
                                   value="${client?.name || ''}" required>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label" for="clientEmail">Email *</label>
                            <input type="email" id="clientEmail" class="form-input" 
                                   value="${client?.email || ''}" required>
                        </div>
                        
                        ${!isEdit ? `
                        <div class="form-group">
                            <label class="form-label" for="clientPassword">Mot de passe *</label>
                            <input type="password" id="clientPassword" class="form-input" required>
                        </div>
                        ` : ''}
                        
                        <div class="form-group">
                            <label class="form-label" for="clientRole">Rôle</label>
                            <select id="clientRole" class="form-input">
                                <option value="user" ${(client?.role || 'user') === 'user' ? 'selected' : ''}>Utilisateur</option>
                                <option value="admin" ${client?.role === 'admin' ? 'selected' : ''}>Administrateur</option>
                                <option value="manager" ${client?.role === 'manager' ? 'selected' : ''}>Manager</option>
                                <option value="editor" ${client?.role === 'editor' ? 'selected' : ''}>Éditeur</option>
                                <option value="customer" ${client?.role === 'customer' ? 'selected' : ''}>Client</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label" for="clientPhone">Téléphone</label>
                            <input type="tel" id="clientPhone" class="form-input" 
                                   value="${client?.phone || ''}">
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label" for="clientAddress">Adresse</label>
                            <input type="text" id="clientAddress" class="form-input" 
                                   value="${client?.address || ''}">
                        </div>
                        
                        <div class="grid grid-cols-2 gap-4">
                            <div class="form-group">
                                <label class="form-label" for="clientCity">Ville</label>
                                <input type="text" id="clientCity" class="form-input" 
                                       value="${client?.city || ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="clientPostalCode">Code Postal</label>
                                <input type="text" id="clientPostalCode" class="form-input" 
                                       value="${client?.postal_code || ''}">
                            </div>
                        </div>
                        
                        <div style="display: flex; gap: 10px; margin-top: 30px;">
                            <button type="button" onclick="this.closest('.modal').remove()" 
                                    class="btn" style="background: #6b7280;">
                                Annuler
                            </button>
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-save"></i> Enregistrer
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        
        // Remove existing modal if any
        const existingModal = document.getElementById('clientModal');
        if (existingModal) existingModal.remove();
        
        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Add form submit handler
        document.getElementById('clientForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveClient(isEdit);
        });
    },
    
    saveClient: function(isEdit) {
        const clientData = {
            name: document.getElementById('clientName').value,
            email: document.getElementById('clientEmail').value,
            role: document.getElementById('clientRole').value,
            phone: document.getElementById('clientPhone').value,
            address: document.getElementById('clientAddress').value,
            city: document.getElementById('clientCity').value,
            postal_code: document.getElementById('clientPostalCode').value
        };
        
        // Add password for new users
        if (!isEdit) {
            const password = document.getElementById('clientPassword').value;
            if (!password) {
                Admin.showError('Le mot de passe est requis');
                return;
            }
            clientData.password = password;
        }
        
        const clientId = document.getElementById('clientId')?.value;
        const url = isEdit ? `/api/users/${clientId}` : '/api/users';
        const method = isEdit ? 'PUT' : 'POST';
        
        fetch(url, {
            method: method,
            headers: {
                'Authorization': 'Bearer ' + Admin.token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(clientData)
        })
        .then(res => {
            if (!res.ok) {
                return res.json().then(err => { throw new Error(err.message); });
            }
            return res.json();
        })
        .then(() => {
            Admin.showSuccess(`Utilisateur ${isEdit ? 'modifié' : 'ajouté'} avec succès`);
            document.getElementById('clientModal')?.remove();
            this.loadClients();
        })
        .catch(err => {
            Admin.showError(err.message);
        });
    },
    
    deleteClient: function(clientId) {
        const client = this.allClients.find(c => c.id === clientId);
        if (!client) return;
        
        // Prevent deleting yourself
        if (Admin.currentUser && Admin.currentUser.id === clientId) {
            Admin.showError('Vous ne pouvez pas supprimer votre propre compte');
            return;
        }
        
        Admin.confirmAction(`Supprimer l'utilisateur "${client.name}" ?`, () => {
            fetch(`/api/users/${clientId}`, {
                method: 'DELETE',
                headers: { 'Authorization': 'Bearer ' + Admin.token }
            })
            .then(res => {
                if (!res.ok) {
                    return res.json().then(err => { throw new Error(err.message); });
                }
                return res.json();
            })
            .then(() => {
                Admin.showSuccess('Utilisateur supprimé');
                this.loadClients();
            })
            .catch(err => {
                Admin.showError(err.message);
            });
        });
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    ClientsManager.init();
});