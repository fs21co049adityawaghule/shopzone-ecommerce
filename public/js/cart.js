// Cart page specific JavaScript

let cartData = null;
let appliedCoupon = null;
let coinsUsed = 0;

// Load cart data
function loadCart() {
    const token = localStorage.getItem('token');
    if (!token) {
        showLoginPrompt();
        return;
    }

    showLoading(true);
    
    fetch('/api/cart', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.cart) {
            cartData = data.cart;
            renderCart();
            loadUserCoins();
            showLoading(false);
        } else {
            showEmptyCart();
            showLoading(false);
        }
    })
    .catch(error => {
        console.error('Error loading cart:', error);
        showLoading(false);
        showError('Failed to load cart');
    });
}

// Load user coins
function loadUserCoins() {
    const token = localStorage.getItem('token');
    
    fetch('/api/coupons/coins', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.coins !== undefined) {
            document.getElementById('availableCoins').textContent = data.coins;
            document.getElementById('coinsSection').style.display = 'block';
            
            // Update global coins display
            const userCoins = document.getElementById('userCoins');
            if (userCoins) {
                userCoins.textContent = data.coins;
            }
        }
    })
    .catch(error => {
        console.error('Error loading coins:', error);
    });
}

// Render cart
function renderCart() {
    const container = document.getElementById('cartItemsContainer');
    const emptyCart = document.getElementById('emptyCart');
    
    if (!container) return;

    if (!cartData.items || cartData.items.length === 0) {
        showEmptyCart();
        return;
    }

    if (emptyCart) emptyCart.style.display = 'none';
    
    container.innerHTML = cartData.items.map(item => createCartItem(item)).join('');
    
    calculateTotals();
    updateGlobalCart();
}

// Create cart item HTML
function createCartItem(item) {
    const imageUrl = item.product.images && item.product.images.length > 0 ? 
        item.product.images[0] : '/images/placeholder-product.jpg';
    const itemTotal = item.product.price * item.quantity;
    
    return `
        <div class="cart-item" data-product-id="${item.product._id}">
            <img src="${imageUrl}" alt="${item.product.name}" class="cart-item-image">
            <div class="cart-item-details">
                <h3 class="cart-item-name">${item.product.name}</h3>
                <p class="cart-item-price">${formatPrice(item.product.price)}</p>
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="updateQuantity('${item.product._id}', ${item.quantity - 1})">-</button>
                    <input type="text" class="quantity-input" value="${item.quantity}" readonly>
                    <button class="quantity-btn" onclick="updateQuantity('${item.product._id}', ${item.quantity + 1})">+</button>
                </div>
            </div>
            <div class="cart-item-total">
                <div class="item-total-price">${formatPrice(itemTotal)}</div>
                <div class="remove-item" onclick="removeFromCart('${item.product._id}')">Remove</div>
            </div>
        </div>
    `;
}

// Update item quantity
function updateQuantity(productId, newQuantity) {
    if (newQuantity < 1) {
        removeFromCart(productId);
        return;
    }

    const token = localStorage.getItem('token');
    
    fetch('/api/cart/update', {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            productId,
            quantity: newQuantity
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.cart) {
            cartData = data.cart;
            renderCart();
        } else {
            showNotification(data.message || 'Failed to update quantity', 'error');
        }
    })
    .catch(error => {
        console.error('Update quantity error:', error);
        showNotification('Failed to update quantity', 'error');
    });
}

// Remove from cart
function removeFromCart(productId) {
    if (!confirm('Are you sure you want to remove this item from cart?')) {
        return;
    }

    const token = localStorage.getItem('token');
    
    fetch(`/api/cart/remove/${productId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.cart) {
            cartData = data.cart;
            renderCart();
            showNotification('Item removed from cart', 'info');
        } else {
            showNotification(data.message || 'Failed to remove item', 'error');
        }
    })
    .catch(error => {
        console.error('Remove from cart error:', error);
        showNotification('Failed to remove item', 'error');
    });
}

// Calculate totals
function calculateTotals() {
    if (!cartData || !cartData.items) return;

    let subtotal = 0;
    cartData.items.forEach(item => {
        subtotal += item.product.price * item.quantity;
    });

    let discount = 0;
    
    // Apply coupon discount
    if (appliedCoupon) {
        if (appliedCoupon.discountType === 'percentage') {
            discount = (subtotal * appliedCoupon.discount) / 100;
        } else {
            discount = Math.min(appliedCoupon.discount, subtotal);
        }
    }
    
    // Apply coins discount
    discount += coinsUsed;

    const total = Math.max(0, subtotal - discount);

    // Update UI
    document.getElementById('subtotal').textContent = formatPrice(subtotal);
    document.getElementById('discount').textContent = `- ${formatPrice(discount)}`;
    document.getElementById('total').textContent = formatPrice(total);
    
    // Update checkout modal total
    const checkoutTotal = document.getElementById('checkoutTotal');
    if (checkoutTotal) {
        checkoutTotal.textContent = formatPrice(total);
    }
}

// Apply coupon
function applyCoupon() {
    const couponCode = document.getElementById('couponInput').value.trim();
    if (!couponCode) {
        showCouponMessage('Please enter a coupon code', 'error');
        return;
    }

    const token = localStorage.getItem('token');
    const subtotal = calculateSubtotal();
    
    fetch('/api/coupons/validate', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            code: couponCode,
            totalAmount: subtotal
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.valid) {
            appliedCoupon = data.coupon;
            showCouponMessage(`Coupon applied! ${data.discountAmount} discount`, 'success');
            document.getElementById('couponInput').value = '';
            calculateTotals();
        } else {
            showCouponMessage(data.message || 'Invalid coupon code', 'error');
        }
    })
    .catch(error => {
        console.error('Apply coupon error:', error);
        showCouponMessage('Failed to apply coupon', 'error');
    });
}

// Apply coins
function applyCoins() {
    const coinsInput = document.getElementById('coinsInput');
    const availableCoins = parseInt(document.getElementById('availableCoins').textContent);
    const requestedCoins = parseInt(coinsInput.value) || 0;
    const subtotal = calculateSubtotal();
    
    if (requestedCoins <= 0) {
        coinsUsed = 0;
        calculateTotals();
        return;
    }
    
    if (requestedCoins > availableCoins) {
        showNotification('Insufficient coins available', 'error');
        return;
    }
    
    if (requestedCoins > subtotal) {
        showNotification('Cannot use more coins than the subtotal', 'error');
        return;
    }
    
    coinsUsed = requestedCoins;
    calculateTotals();
    showNotification(`${requestedCoins} coins applied`, 'success');
}

// Calculate subtotal
function calculateSubtotal() {
    if (!cartData || !cartData.items) return 0;
    
    let subtotal = 0;
    cartData.items.forEach(item => {
        subtotal += item.product.price * item.quantity;
    });
    return subtotal;
}

// Show coupon message
function showCouponMessage(message, type) {
    const messageDiv = document.getElementById('couponMessage');
    if (!messageDiv) return;
    
    messageDiv.textContent = message;
    messageDiv.className = `coupon-message coupon-${type}`;
    messageDiv.style.display = 'block';
    
    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
}

// Open checkout modal
function openCheckoutModal() {
    if (!cartData || !cartData.items || cartData.items.length === 0) {
        showNotification('Your cart is empty', 'error');
        return;
    }

    const modal = document.getElementById('checkoutModal');
    if (modal) {
        modal.style.display = 'block';
        
        // Pre-fill user info if available
        if (currentUser) {
            document.getElementById('fullName').value = currentUser.name || '';
            document.getElementById('phoneNumber').value = currentUser.contactNumber || '';
        }
    }
}

// Close checkout modal
function closeCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Place order
function placeOrder(event) {
    event.preventDefault();
    
    const token = localStorage.getItem('token');
    
    const orderData = {
        deliveryAddress: {
            street: document.getElementById('streetAddress').value,
            city: document.getElementById('city').value,
            state: document.getElementById('state').value,
            pincode: document.getElementById('pincode').value,
            phone: document.getElementById('phoneNumber').value
        },
        couponCode: appliedCoupon ? appliedCoupon.code : null,
        coinsUsed: coinsUsed
    };

    // Validate address
    if (!orderData.deliveryAddress.street || !orderData.deliveryAddress.city || 
        !orderData.deliveryAddress.state || !orderData.deliveryAddress.pincode || 
        !orderData.deliveryAddress.phone) {
        showNotification('Please fill in all delivery address fields', 'error');
        return;
    }

    showLoading(true);
    
    fetch('/api/orders', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(orderData)
    })
    .then(response => response.json())
    .then(data => {
        showLoading(false);
        if (data.order) {
            showNotification('Order placed successfully! 🎉', 'success');
            closeCheckoutModal();
            
            // Clear cart and reset
            cartData = { items: [] };
            appliedCoupon = null;
            coinsUsed = 0;
            
            // Redirect to order confirmation or orders page
            setTimeout(() => {
                window.location.href = '/orders.html';
            }, 2000);
        } else {
            showNotification(data.message || 'Failed to place order', 'error');
        }
    })
    .catch(error => {
        showLoading(false);
        console.error('Place order error:', error);
        showNotification('Failed to place order. Please try again.', 'error');
    });
}

// Show login prompt
function showLoginPrompt() {
    const loginPrompt = document.getElementById('loginPrompt');
    const cartContent = document.getElementById('cartContent');
    
    if (loginPrompt) loginPrompt.style.display = 'block';
    if (cartContent) cartContent.style.display = 'none';
}

// Show empty cart
function showEmptyCart() {
    const emptyCart = document.getElementById('emptyCart');
    const cartItems = document.getElementById('cartItemsContainer');
    
    if (emptyCart) emptyCart.style.display = 'block';
    if (cartItems) cartItems.innerHTML = '';
    
    // Reset totals
    document.getElementById('subtotal').textContent = '₹0';
    document.getElementById('discount').textContent = '-₹0';
    document.getElementById('total').textContent = '₹0';
}

// Show loading state
function showLoading(show) {
    // Create or update loading overlay for checkout
    let loadingOverlay = document.getElementById('checkoutLoading');
    if (!loadingOverlay) {
        loadingOverlay = document.createElement('div');
        loadingOverlay.id = 'checkoutLoading';
        loadingOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 3000;
            color: white;
            font-size: 1.2rem;
        `;
        loadingOverlay.innerHTML = 'Processing your order...';
        document.body.appendChild(loadingOverlay);
    }
    
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

// Show error message
function showError(message) {
    const cartItems = document.getElementById('cartItemsContainer');
    if (cartItems) {
        cartItems.innerHTML = `<div style="text-align: center; padding: 2rem; color: #dc3545;">${message}</div>`;
    }
}

// Update global cart items
function updateGlobalCart() {
    if (cartData && cartData.items) {
        cartItems = cartData.items;
        updateCartBadge();
    }
}

// Update UI based on authentication status
function updateCartUI() {
    if (currentUser) {
        loadCart();
    } else {
        showLoginPrompt();
    }
}

// Override the common checkAuthStatus to update cart UI
const originalCheckAuthStatus = checkAuthStatus;
checkAuthStatus = function() {
    originalCheckAuthStatus();
    updateCartUI();
};

// Initialize cart page
document.addEventListener('DOMContentLoaded', function() {
    updateCartUI();
});

// Close modals when clicking outside
window.onclick = function(event) {
    const checkoutModal = document.getElementById('checkoutModal');
    if (checkoutModal && event.target === checkoutModal) {
        closeCheckoutModal();
    }
}

// Auto-save checkout form data
document.addEventListener('DOMContentLoaded', function() {
    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
        const inputs = checkoutForm.querySelectorAll('input');
        inputs.forEach(input => {
            // Load saved data
            const savedValue = localStorage.getItem(`checkout_${input.id}`);
            if (savedValue) {
                input.value = savedValue;
            }
            
            // Save on input
            input.addEventListener('input', function() {
                localStorage.setItem(`checkout_${input.id}`, this.value);
            });
        });
    }
});

// Clear checkout form data after successful order
function clearCheckoutFormData() {
    const inputs = document.querySelectorAll('#checkoutForm input');
    inputs.forEach(input => {
        localStorage.removeItem(`checkout_${input.id}`);
    });
}