// Common JavaScript functionality for all pages

let currentUser = null;
let cartItems = [];

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    loadCartItems();
    updateCartBadge();
});

// Check authentication status
function checkAuthStatus() {
    const token = localStorage.getItem('token');
    if (token) {
        fetch('/api/auth/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.user) {
                currentUser = data.user;
                updateUserUI();
            } else {
                localStorage.removeItem('token');
            }
        })
        .catch(error => {
            console.error('Auth check failed:', error);
            localStorage.removeItem('token');
        });
    }
}

// Update UI based on authentication status
function updateUserUI() {
    const authButtons = document.getElementById('authButtons');
    const userInfo = document.getElementById('userInfo');
    const userCoins = document.getElementById('userCoins');
    
    if (currentUser) {
        authButtons.style.display = 'none';
        userInfo.style.display = 'flex';
        if (userCoins) {
            userCoins.textContent = currentUser.coins || 0;
        }
    } else {
        authButtons.style.display = 'flex';
        userInfo.style.display = 'none';
    }
}

// Load cart items
function loadCartItems() {
    const token = localStorage.getItem('token');
    if (!token) {
        cartItems = [];
        return;
    }

    fetch('/api/cart', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.cart && data.cart.items) {
            cartItems = data.cart.items;
            updateCartBadge();
        }
    })
    .catch(error => {
        console.error('Failed to load cart:', error);
    });
}

// Update cart badge
function updateCartBadge() {
    const cartBadge = document.getElementById('cartBadge');
    if (cartBadge && cartItems.length > 0) {
        cartBadge.textContent = cartItems.reduce((sum, item) => sum + item.quantity, 0);
        cartBadge.style.display = 'block';
    } else if (cartBadge) {
        cartBadge.style.display = 'none';
    }
}

// Authentication modal functions
function openAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) {
        modal.style.display = 'block';
    }
}

function closeAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function switchAuthTab(tab) {
    const loginTab = document.querySelector('.auth-tab:first-child');
    const signupTab = document.querySelector('.auth-tab:last-child');
    const loginPanel = document.getElementById('loginPanel');
    const signupPanel = document.getElementById('signupPanel');
    
    if (tab === 'login') {
        loginTab.classList.add('active');
        signupTab.classList.remove('active');
        loginPanel.classList.add('active');
        signupPanel.classList.remove('active');
    } else {
        loginTab.classList.remove('active');
        signupTab.classList.add('active');
        loginPanel.classList.remove('active');
        signupPanel.classList.add('active');
    }
}

// Handle login
function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    fetch('/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
    })
    .then(response => response.json())
    .then(data => {
        if (data.token) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            updateUserUI();
            closeAuthModal();
            loadCartItems();
            showNotification('Login successful!', 'success');
        } else {
            showNotification(data.message || 'Login failed', 'error');
        }
    })
    .catch(error => {
        console.error('Login error:', error);
        showNotification('Login failed. Please try again.', 'error');
    });
}

// Handle signup
function handleSignup(event) {
    event.preventDefault();
    
    const userData = {
        name: document.getElementById('signupName').value,
        contactNumber: document.getElementById('signupContact').value,
        username: document.getElementById('signupUsername').value,
        email: document.getElementById('signupEmail').value,
        password: document.getElementById('signupPassword').value,
        referredBy: document.getElementById('referralCode').value
    };
    
    fetch('/api/auth/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.token) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            updateUserUI();
            closeAuthModal();
            showNotification('Registration successful! Welcome to ShopZone!', 'success');
        } else {
            showNotification(data.message || 'Registration failed', 'error');
        }
    })
    .catch(error => {
        console.error('Signup error:', error);
        showNotification('Registration failed. Please try again.', 'error');
    });
}

// Logout function
function logout() {
    localStorage.removeItem('token');
    currentUser = null;
    cartItems = [];
    updateUserUI();
    updateCartBadge();
    showNotification('Logged out successfully', 'info');
    
    // Redirect to home if not already there
    if (!window.location.pathname.endsWith('/')) {
        window.location.href = '/';
    }
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        border-radius: 5px;
        color: white;
        font-weight: bold;
        z-index: 3000;
        max-width: 300px;
        animation: slideIn 0.3s ease;
    `;
    
    // Set background color based on type
    switch (type) {
        case 'success':
            notification.style.backgroundColor = '#28a745';
            break;
        case 'error':
            notification.style.backgroundColor = '#dc3545';
            break;
        case 'warning':
            notification.style.backgroundColor = '#ffc107';
            notification.style.color = '#000';
            break;
        default:
            notification.style.backgroundColor = '#17a2b8';
    }
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Add to cart function
function addToCart(productId, quantity = 1) {
    const token = localStorage.getItem('token');
    if (!token) {
        openAuthModal();
        return;
    }

    fetch('/api/cart/add', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ productId, quantity })
    })
    .then(response => response.json())
    .then(data => {
        if (data.cart) {
            cartItems = data.cart.items;
            updateCartBadge();
            showNotification('Product added to cart!', 'success');
        } else {
            showNotification(data.message || 'Failed to add to cart', 'error');
        }
    })
    .catch(error => {
        console.error('Add to cart error:', error);
        showNotification('Failed to add to cart', 'error');
    });
}

// Buy now function
function buyNow(productId, quantity = 1) {
    addToCart(productId, quantity);
    setTimeout(() => {
        window.location.href = '/cart';
    }, 1000);
}

// Check if product is in favourites
function isProductFavourited(productId) {
    const token = localStorage.getItem('token');
    if (!token) return Promise.resolve(false);

    return fetch(`/api/favourites/check/${productId}`, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => data.isFavourited || false)
    .catch(error => {
        console.error('Check favourite error:', error);
        return false;
    });
}

// Toggle favourite
function toggleFavourite(productId, button) {
    const token = localStorage.getItem('token');
    if (!token) {
        openAuthModal();
        return;
    }

    const isAdding = !button.textContent.includes('❤️');
    
    const endpoint = isAdding ? 
        `/api/favourites/add/${productId}` : 
        `/api/favourites/remove/${productId}`;

    fetch(endpoint, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            if (isAdding) {
                button.textContent = '❤️';
                showNotification('Added to favourites!', 'success');
            } else {
                button.textContent = '🤍';
                showNotification('Removed from favourites', 'info');
            }
        } else {
            showNotification(data.message || 'Operation failed', 'error');
        }
    })
    .catch(error => {
        console.error('Toggle favourite error:', error);
        showNotification('Operation failed', 'error');
    });
}

// Format price
function formatPrice(price) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(price);
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Generate star rating HTML
function generateStarRating(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += i <= rating ? '⭐' : '☆';
    }
    return stars;
}

// Close modals when clicking outside
window.onclick = function(event) {
    const authModal = document.getElementById('authModal');
    if (authModal && event.target === authModal) {
        closeAuthModal();
    }
}