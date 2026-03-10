// Shared Admin Functions
const Admin = {
    token: localStorage.getItem('token'),
    currentUser: null,
    
    init: function() {
        this.checkAuth();
        this.loadUserInfo();
    },
    
    checkAuth: function() {
        if (!this.token) {
            window.location.href = '/admin';
            return false;
        }
        return true;
    },
    
    loadUserInfo: function() {
        if (!this.token) return;
        
        fetch('/api/verify', {
            headers: { 'Authorization': 'Bearer ' + this.token }
        })
        .then(res => {
            if (!res.ok) throw new Error('Auth failed');
            return res.json();
        })
        .then(data => {
            if (data.user) {
                this.currentUser = data.user;
                const emailElement = document.getElementById('adminEmail');
                if (emailElement) {
                    emailElement.textContent = data.user.email;
                }
                
                // Update UI based on role
                this.updateUIForRole(data.user.role);
            }
        })
        .catch(err => {
            console.error('Auth error:', err);
            this.logout();
        });
    },
    
    updateUIForRole: function(role) {
        // Hide/show elements based on role
        if (role !== 'admin') {
            const adminButtons = document.querySelectorAll('.admin-only');
            adminButtons.forEach(btn => btn.style.display = 'none');
        }
    },
    
    logout: function() {
        localStorage.removeItem('token');
        window.location.href = '/admin';
    },
    
    formatDate: function(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },
    
    formatDateShort: function(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    },
    
    formatPrice: function(price) {
        return parseFloat(price).toFixed(3) + ' DT';
    },
    
    showLoading: function(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.innerHTML = '<tr><td colspan="8" class="text-center py-8"><i class="fas fa-spinner fa-spin"></i> Chargement...</td></tr>';
        }
    },
    
    showError: function(message) {
        alert('❌ Erreur: ' + message);
    },
    
    showSuccess: function(message) {
        alert('✅ ' + message);
    },
    
    confirmAction: function(message, callback) {
        if (confirm(message)) {
            callback();
        }
    },
    
    hasPermission: function(requiredRole) {
        if (!this.currentUser) return false;
        
        const roleHierarchy = {
            'admin': 4,
            'manager': 3,
            'editor': 2,
            'user': 1,
            'customer': 1
        };
        
        const userLevel = roleHierarchy[this.currentUser.role] || 0;
        const requiredLevel = roleHierarchy[requiredRole] || 0;
        
        return userLevel >= requiredLevel;
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    Admin.init();
});