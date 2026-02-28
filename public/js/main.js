// Home page specific JavaScript

let homePageProducts = {
    newLaunches: [],
    trending: [],
    mostSelling: []
};

// Load products for home page
function loadHomePageProducts() {
    // Load new launches
    fetch('/api/products?newLaunch=true&limit=6')
        .then(response => response.json())
        .then(data => {
            homePageProducts.newLaunches = data.products || [];
            renderNewLaunches();
        })
        .catch(error => console.error('Error loading new launches:', error));

    // Load trending products
    fetch('/api/products?trending=true&limit=6')
        .then(response => response.json())
        .then(data => {
            homePageProducts.trending = data.products || [];
            renderTrendingProducts();
        })
        .catch(error => console.error('Error loading trending products:', error));

    // Load most selling products
    fetch('/api/products?mostSelling=true&limit=6')
        .then(response => response.json())
        .then(data => {
            homePageProducts.mostSelling = data.products || [];
            renderMostSellingProducts();
        })
        .catch(error => console.error('Error loading most selling products:', error));

    // Load reviews
    loadReviewsPreview();
    
    // Load user coupons
    loadUserCoupons();
}

// Render new launches
function renderNewLaunches() {
    const container = document.getElementById('newLaunches');
    if (!container) return;

    if (homePageProducts.newLaunches.length === 0) {
        container.innerHTML = '<p>No new launches available</p>';
        return;
    }

    container.innerHTML = homePageProducts.newLaunches.map(product => createProductCard(product)).join('');
}

// Render trending products
function renderTrendingProducts() {
    const container = document.getElementById('trendingProducts');
    if (!container) return;

    if (homePageProducts.trending.length === 0) {
        container.innerHTML = '<p>No trending products available</p>';
        return;
    }

    container.innerHTML = homePageProducts.trending.map(product => createProductCard(product)).join('');
}

// Render most selling products
function renderMostSellingProducts() {
    const container = document.getElementById('mostSellingProducts');
    if (!container) return;

    if (homePageProducts.mostSelling.length === 0) {
        container.innerHTML = '<p>No most selling products available</p>';
        return;
    }

    container.innerHTML = homePageProducts.mostSelling.map(product => createProductCard(product)).join('');
}

// Create product card HTML
function createProductCard(product) {
    return `
        <div class="product-card">
            <img src="${product.images[0] || '/images/placeholder-product.jpg'}" alt="${product.name}" class="product-image">
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-price">${formatPrice(product.price)}</p>
                <div class="product-actions">
                    <button class="btn btn-primary btn-small" onclick="addToCart('${product._id}')">🛒 Cart</button>
                    <button class="btn btn-secondary btn-small" onclick="buyNow('${product._id}')">⚡ Buy</button>
                    <button class="btn btn-secondary btn-small" onclick="toggleFavourite('${product._id}', this)">🤍</button>
                </div>
            </div>
        </div>
    `;
}

// Load reviews preview
function loadReviewsPreview() {
    fetch('/api/reviews?limit=5')
        .then(response => response.json())
        .then(data => {
            const container = document.getElementById('reviewsPreview');
            if (!container) return;

            if (data.reviews && data.reviews.length > 0) {
                container.innerHTML = data.reviews.map(review => createReviewCard(review)).join('');
            } else {
                container.innerHTML = '<p>No reviews yet. Be the first to share your experience!</p>';
            }
        })
        .catch(error => console.error('Error loading reviews:', error));
}

// Create review card HTML
function createReviewCard(review) {
    return `
        <div class="review-card">
            <div class="review-header">
                <span class="review-name">${review.user.name}</span>
                <span class="stars">${generateStarRating(review.rating)}</span>
            </div>
            <p class="review-content">${review.comment}</p>
            <small style="color: #666;">${formatDate(review.createdAt)}</small>
        </div>
    `;
}

// Load user coupons
function loadUserCoupons() {
    const token = localStorage.getItem('token');
    if (!token) return;

    fetch('/api/coupons/my-coupons', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        const container = document.getElementById('couponDisplay');
        if (!container) return;

        if (data.coupons && data.coupons.length > 0) {
            container.innerHTML = `
                <p>Your available coupons:</p>
                <div style="display: flex; justify-content: center; gap: 1rem; flex-wrap: wrap; margin-top: 1rem;">
                    ${data.coupons.map(coupon => `
                        <div class="coupon-code">
                            ${coupon.code} - ${coupon.discount}${coupon.discountType === 'percentage' ? '%' : '₹'} OFF
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            container.innerHTML = '<p>Sign up to get your first coupon code!</p>';
        }
    })
    .catch(error => console.error('Error loading coupons:', error));
}

// Initialize home page
document.addEventListener('DOMContentLoaded', function() {
    loadHomePageProducts();
});

// Refresh products periodically
setInterval(loadHomePageProducts, 30000); // Refresh every 30 seconds