// Admin Dashboard JavaScript

let adminData = {
    stats: null,
    recentOrders: [],
    products: [],
    orders: [],
    users: [],
    reviews: [],
    coupons: [],
    contactMessages: []
};

let currentPage = {
    products: 1,
    orders: 1,
    users: 1,
    reviews: 1,
    coupons: 1
};

// Initialize admin dashboard
function initAdminDashboard() {
    checkAdminAuth();
    loadDashboardData();
    updateDateTime();
    setInterval(updateDateTime, 1000);
}

// Check admin authentication
function checkAdminAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/';
        return;
    }

    fetch('/api/auth/profile', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (!data.user || data.user.role !== 'admin') {
            window.location.href = '/';
            return;
        }
        currentUser = data.user;
    })
    .catch(error => {
        console.error('Admin auth check failed:', error);
        window.location.href = '/';
    });
}

// Load dashboard data
function loadDashboardData() {
    loadDashboardStats();
    loadRecentOrders();
}

// Load dashboard statistics
function loadDashboardStats() {
    const token = localStorage.getItem('token');
    
    fetch('/api/admin/stats', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.stats) {
            adminData.stats = data.stats;
            updateStatsDisplay();
        }
        if (data.recentOrders) {
            adminData.recentOrders = data.recentOrders;
            renderRecentOrders();
        }
    })
    .catch(error => {
        console.error('Error loading dashboard stats:', error);
    });
}

// Update statistics display
function updateStatsDisplay() {
    if (!adminData.stats) return;

    document.getElementById('totalUsers').textContent = adminData.stats.totalUsers || 0;
    document.getElementById('totalProducts').textContent = adminData.stats.totalProducts || 0;
    document.getElementById('totalOrders').textContent = adminData.stats.totalOrders || 0;
    document.getElementById('totalRevenue').textContent = formatPrice(adminData.stats.totalRevenue || 0);
    document.getElementById('pendingOrders').textContent = adminData.stats.pendingOrders || 0;
    document.getElementById('totalReviews').textContent = adminData.stats.totalReviews || 0;
}

// Render recent orders
function renderRecentOrders() {
    const container = document.getElementById('recentOrders');
    if (!container || !adminData.recentOrders.length) {
        container.innerHTML = '<p>No recent orders</p>';
        return;
    }

    const ordersHtml = adminData.recentOrders.map(order => `
        <div style="border: 1px solid #eee; padding: 1rem; margin-bottom: 1rem; border-radius: 5px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <strong>${order.user.name}</strong> - ${formatPrice(order.finalAmount)}
                </div>
                <span class="status-badge status-${order.status}">${order.status}</span>
            </div>
            <div style="color: #666; font-size: 0.9rem; margin-top: 0.5rem;">
                ${order.items.length} items • ${formatDate(order.createdAt)}
            </div>
        </div>
    `).join('');

    container.innerHTML = ordersHtml;
}

// Switch between tabs
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.sidebar-menu a').forEach(link => {
        link.classList.remove('active');
    });
    event.target.classList.add('active');

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById(tabName + 'Tab').classList.add('active');

    // Load tab-specific data
    switch (tabName) {
        case 'products':
            loadProducts();
            break;
        case 'orders':
            loadOrders();
            break;
        case 'users':
            loadUsers();
            break;
        case 'reviews':
            loadReviews();
            break;
        case 'coupons':
            loadCoupons();
            break;
        case 'contact':
            loadContactMessages();
            break;
    }
}

// Toggle add product form
function toggleAddProductForm() {
    const form = document.getElementById('addProductForm');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

// Add new product
function addProduct(event) {
    event.preventDefault();
    
    const token = localStorage.getItem('token');
    const productData = {
        name: document.getElementById('productName').value,
        price: parseFloat(document.getElementById('productPrice').value),
        category: document.getElementById('productCategory').value,
        subCategory: document.getElementById('productSubCategory').value,
        stock: parseInt(document.getElementById('productStock').value),
        description: document.getElementById('productDescription').value,
        trending: document.getElementById('productTrending').checked,
        newLaunch: document.getElementById('productNewLaunch').checked,
        mostSelling: document.getElementById('productMostSelling').checked
    };

    // Handle images
    const imagesInput = document.getElementById('productImages').value.trim();
    if (imagesInput) {
        productData.images = imagesInput.split(',').map(url => url.trim()).filter(url => url);
    } else {
        productData.images = ['/images/placeholder-product.jpg'];
    }

    // Handle colors
    const colorsInput = document.getElementById('productColors').value.trim();
    if (colorsInput) {
        productData.colors = colorsInput.split(',').map(color => color.trim()).filter(color => color);
    } else {
        productData.colors = [];
    }

    fetch('/api/products', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(productData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.product) {
            showNotification('Product added successfully!', 'success');
            document.getElementById('newProductForm').reset();
            toggleAddProductForm();
            loadProducts();
        } else {
            showNotification(data.message || 'Failed to add product', 'error');
        }
    })
    .catch(error => {
        console.error('Add product error:', error);
        showNotification('Failed to add product', 'error');
    });
}

// Load products
function loadProducts() {
    const token = localStorage.getItem('token');
    
    fetch('/api/products', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.products) {
            adminData.products = data.products;
            renderProducts();
        }
    })
    .catch(error => {
        console.error('Error loading products:', error);
    });
}

// Render products table
function renderProducts() {
    const tbody = document.getElementById('productsTable');
    if (!tbody) return;

    if (adminData.products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">No products found</td></tr>';
        return;
    }

    const productsHtml = adminData.products.map(product => `
        <tr>
            <td>${product.name}</td>
            <td>${product.category}</td>
            <td>${formatPrice(product.price)}</td>
            <td>${product.stock}</td>
            <td>
                ${product.trending ? '🔥' : ''}
                ${product.newLaunch ? '✨' : ''}
                ${product.mostSelling ? '⭐' : ''}
            </td>
            <td>
                <button class="btn-action btn-edit" onclick="editProduct('${product._id}')">Edit</button>
                <button class="btn-action btn-delete" onclick="deleteProduct('${product._id}')">Delete</button>
            </td>
        </tr>
    `).join('');

    tbody.innerHTML = productsHtml;
}

// Delete product
function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) {
        return;
    }

    const token = localStorage.getItem('token');
    
    fetch(`/api/products/${productId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            showNotification('Product deleted successfully', 'success');
            loadProducts();
        } else {
            showNotification(data.message || 'Failed to delete product', 'error');
        }
    })
    .catch(error => {
        console.error('Delete product error:', error);
        showNotification('Failed to delete product', 'error');
    });
}

// Load orders
function loadOrders(page = 1) {
    const token = localStorage.getItem('token');
    const statusFilter = document.getElementById('orderStatusFilter')?.value;
    
    let url = `/api/admin/orders?page=${page}&limit=10`;
    if (statusFilter) url += `&status=${statusFilter}`;
    
    fetch(url, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.orders) {
            adminData.orders = data.orders;
            renderOrders();
            renderPagination('orders', data.page, data.pages);
        }
    })
    .catch(error => {
        console.error('Error loading orders:', error);
    });
}

// Render orders table
function renderOrders() {
    const tbody = document.getElementById('ordersTable');
    if (!tbody) return;

    if (adminData.orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">No orders found</td></tr>';
        return;
    }

    const ordersHtml = adminData.orders.map(order => `
        <tr>
            <td>#${order._id.substring(0, 8)}</td>
            <td>${order.user.name}</td>
            <td>${formatPrice(order.finalAmount)}</td>
            <td>
                <select class="status-badge status-${order.status}" onchange="updateOrderStatus('${order._id}', this.value)">
                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>Processing</option>
                    <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                    <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                    <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                </select>
            </td>
            <td>${formatDate(order.createdAt)}</td>
            <td>
                <button class="btn-action btn-view" onclick="viewOrder('${order._id}')">View</button>
            </td>
        </tr>
    `).join('');

    tbody.innerHTML = ordersHtml;
}

// Update order status
function updateOrderStatus(orderId, newStatus) {
    const token = localStorage.getItem('token');
    
    fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
    })
    .then(response => response.json())
    .then(data => {
        if (data.order) {
            showNotification('Order status updated successfully', 'success');
        } else {
            showNotification(data.message || 'Failed to update order status', 'error');
        }
    })
    .catch(error => {
        console.error('Update order status error:', error);
        showNotification('Failed to update order status', 'error');
    });
}

// Load users
function loadUsers(page = 1) {
    const token = localStorage.getItem('token');
    const searchQuery = document.getElementById('userSearch')?.value;
    
    let url = `/api/admin/users?page=${page}&limit=10`;
    if (searchQuery) url += `&search=${searchQuery}`;
    
    fetch(url, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.users) {
            adminData.users = data.users;
            renderUsers();
            renderPagination('users', data.page, data.pages);
        }
    })
    .catch(error => {
        console.error('Error loading users:', error);
    });
}

// Render users table
function renderUsers() {
    const tbody = document.getElementById('usersTable');
    if (!tbody) return;

    if (adminData.users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">No users found</td></tr>';
        return;
    }

    const usersHtml = adminData.users.map(user => `
        <tr>
            <td>${user.name}</td>
            <td>${user.username}</td>
            <td>${user.email}</td>
            <td>🪙 ${user.coins || 0}</td>
            <td>${formatDate(user.createdAt)}</td>
            <td>
                <button class="btn-action btn-delete" onclick="deleteUser('${user._id}')">Delete</button>
            </td>
        </tr>
    `).join('');

    tbody.innerHTML = usersHtml;
}

// Delete user
function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        return;
    }

    const token = localStorage.getItem('token');
    
    fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            showNotification('User deleted successfully', 'success');
            loadUsers();
        } else {
            showNotification(data.message || 'Failed to delete user', 'error');
        }
    })
    .catch(error => {
        console.error('Delete user error:', error);
        showNotification('Failed to delete user', 'error');
    });
}

// Load reviews
function loadReviews(page = 1) {
    const token = localStorage.getItem('token');
    
    fetch(`/api/admin/reviews?page=${page}&limit=10`, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.reviews) {
            adminData.reviews = data.reviews;
            renderReviews();
            renderPagination('reviews', data.page, data.pages);
        }
    })
    .catch(error => {
        console.error('Error loading reviews:', error);
    });
}

// Render reviews table
function renderReviews() {
    const tbody = document.getElementById('reviewsTable');
    if (!tbody) return;

    if (adminData.reviews.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">No reviews found</td></tr>';
        return;
    }

    const reviewsHtml = adminData.reviews.map(review => `
        <tr>
            <td>${review.user.name}</td>
            <td>${review.product.name}</td>
            <td>${generateStarRating(review.rating)}</td>
            <td>${review.comment.substring(0, 100)}${review.comment.length > 100 ? '...' : ''}</td>
            <td>${formatDate(review.createdAt)}</td>
            <td>
                <button class="btn-action btn-delete" onclick="deleteReview('${review._id}')">Delete</button>
            </td>
        </tr>
    `).join('');

    tbody.innerHTML = reviewsHtml;
}

// Delete review
function deleteReview(reviewId) {
    if (!confirm('Are you sure you want to delete this review?')) {
        return;
    }

    const token = localStorage.getItem('token');
    
    fetch(`/api/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            showNotification('Review deleted successfully', 'success');
            loadReviews();
        } else {
            showNotification(data.message || 'Failed to delete review', 'error');
        }
    })
    .catch(error => {
        console.error('Delete review error:', error);
        showNotification('Failed to delete review', 'error');
    });
}

// Toggle add coupon form
function toggleAddCouponForm() {
    const form = document.getElementById('addCouponForm');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

// Create coupon
function createCoupon(event) {
    event.preventDefault();
    
    const token = localStorage.getItem('token');
    const couponData = {
        code: document.getElementById('couponCode').value.toUpperCase(),
        owner: document.getElementById('couponOwner').value,
        discount: parseFloat(document.getElementById('couponDiscount').value),
        discountType: document.getElementById('couponDiscountType').value,
        maxUses: parseInt(document.getElementById('couponMaxUses').value)
    };

    fetch('/api/coupons', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(couponData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.coupon) {
            showNotification('Coupon created successfully!', 'success');
            document.getElementById('newCouponForm').reset();
            toggleAddCouponForm();
            loadCoupons();
        } else {
            showNotification(data.message || 'Failed to create coupon', 'error');
        }
    })
    .catch(error => {
        console.error('Create coupon error:', error);
        showNotification('Failed to create coupon', 'error');
    });
}

// Load coupons
function loadCoupons(page = 1) {
    const token = localStorage.getItem('token');
    const statusFilter = document.getElementById('couponStatusFilter')?.value;
    
    let url = `/api/coupons?page=${page}&limit=10`;
    if (statusFilter) url += `&status=${statusFilter}`;
    
    fetch(url, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.coupons) {
            adminData.coupons = data.coupons;
            renderCoupons();
            renderPagination('coupons', data.page, data.pages);
        }
    })
    .catch(error => {
        console.error('Error loading coupons:', error);
    });
}

// Render coupons table
function renderCoupons() {
    const tbody = document.getElementById('couponsTable');
    if (!tbody) return;

    if (adminData.coupons.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">No coupons found</td></tr>';
        return;
    }

    const couponsHtml = adminData.coupons.map(coupon => `
        <tr>
            <td><strong>${coupon.code}</strong></td>
            <td>${coupon.owner.name}</td>
            <td>${coupon.discount}${coupon.discountType === 'percentage' ? '%' : '₹'}</td>
            <td>${coupon.currentUses}/${coupon.maxUses}</td>
            <td>
                <span class="status-badge ${coupon.isActive ? 'status-delivered' : 'status-cancelled'}">
                    ${coupon.isActive ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td>${formatDate(coupon.createdAt)}</td>
            <td>
                <button class="btn-action btn-edit" onclick="toggleCouponStatus('${coupon._id}')">
                    ${coupon.isActive ? 'Deactivate' : 'Activate'}
                </button>
            </td>
        </tr>
    `).join('');

    tbody.innerHTML = couponsHtml;
}

// Load contact messages
function loadContactMessages() {
    const token = localStorage.getItem('token');
    const statusFilter = document.getElementById('contactStatusFilter')?.value;
    
    let url = '/api/contact';
    if (statusFilter) url += `?status=${statusFilter}`;
    
    fetch(url, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.contacts) {
            adminData.contactMessages = data.contacts;
            renderContactMessages();
        }
    })
    .catch(error => {
        console.error('Error loading contact messages:', error);
    });
}

// Render contact messages table
function renderContactMessages() {
    const tbody = document.getElementById('contactTable');
    if (!tbody) return;

    if (adminData.contactMessages.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8">No contact messages found</td></tr>';
        return;
    }

    const messagesHtml = adminData.contactMessages.map(message => `
        <tr>
            <td>${message.name}</td>
            <td>${message.email}</td>
            <td>${message.phone}</td>
            <td>Contact Inquiry</td>
            <td>${message.message.substring(0, 100)}${message.message.length > 100 ? '...' : ''}</td>
            <td>
                <select class="status-badge status-${message.status}" onchange="updateContactStatus('${message._id}', this.value)">
                    <option value="unread" ${message.status === 'unread' ? 'selected' : ''}>Unread</option>
                    <option value="read" ${message.status === 'read' ? 'selected' : ''}>Read</option>
                    <option value="responded" ${message.status === 'responded' ? 'selected' : ''}>Responded</option>
                </select>
            </td>
            <td>${formatDate(message.createdAt)}</td>
            <td>
                <button class="btn-action btn-delete" onclick="deleteContactMessage('${message._id}')">Delete</button>
            </td>
        </tr>
    `).join('');

    tbody.innerHTML = messagesHtml;
}

// Update contact message status
function updateContactStatus(messageId, newStatus) {
    const token = localStorage.getItem('token');
    
    fetch(`/api/contact/${messageId}/status`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
    })
    .then(response => response.json())
    .then(data => {
        if (data.contact) {
            showNotification('Contact status updated successfully', 'success');
        } else {
            showNotification(data.message || 'Failed to update contact status', 'error');
        }
    })
    .catch(error => {
        console.error('Update contact status error:', error);
        showNotification('Failed to update contact status', 'error');
    });
}

// Delete contact message
function deleteContactMessage(messageId) {
    if (!confirm('Are you sure you want to delete this message?')) {
        return;
    }

    const token = localStorage.getItem('token');
    
    fetch(`/api/contact/${messageId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            showNotification('Contact message deleted successfully', 'success');
            loadContactMessages();
        } else {
            showNotification(data.message || 'Failed to delete contact message', 'error');
        }
    })
    .catch(error => {
        console.error('Delete contact message error:', error);
        showNotification('Failed to delete contact message', 'error');
    });
}

// Render pagination
function renderPagination(type, currentPage, totalPages) {
    const container = document.getElementById(`${type}Pagination`);
    if (!container || totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let paginationHtml = `
        <button onclick="changePage('${type}', ${currentPage - 1})" ${currentPage <= 1 ? 'disabled' : ''}>Previous</button>
        <span>Page ${currentPage} of ${totalPages}</span>
        <button onclick="changePage('${type}', ${currentPage + 1})" ${currentPage >= totalPages ? 'disabled' : ''}>Next</button>
    `;

    container.innerHTML = paginationHtml;
}

// Change page
function changePage(type, page) {
    currentPage[type] = page;
    
    switch (type) {
        case 'orders':
            loadOrders(page);
            break;
        case 'users':
            loadUsers(page);
            break;
        case 'reviews':
            loadReviews(page);
            break;
        case 'coupons':
            loadCoupons(page);
            break;
    }
}

// Filter functions
function filterOrders() {
    loadOrders(1);
}

function filterCoupons() {
    loadCoupons(1);
}

function filterContactMessages() {
    loadContactMessages();
}

function searchUsers() {
    clearTimeout(window.userSearchTimeout);
    window.userSearchTimeout = setTimeout(() => {
        loadUsers(1);
    }, 500);
}

// Update date and time
function updateDateTime() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    document.getElementById('adminDateTime').textContent = now.toLocaleDateString('en-US', options);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initAdminDashboard();
});

// Auto-refresh dashboard data
setInterval(() => {
    if (document.getElementById('dashboardTab').classList.contains('active')) {
        loadDashboardData();
    }
}, 30000); // Refresh every 30 seconds