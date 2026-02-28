// Reviews page specific JavaScript

let allReviews = [];
let allProducts = [];
let currentFilters = {
    product: '',
    sort: 'newest'
};
let userReviewData = null;

// Load reviews and products
function loadReviewsData() {
    showLoading(true);
    
    Promise.all([
        loadAllReviews(),
        loadAllProducts()
    ])
    .then(() => {
        renderReviews();
        updateProductFilters();
        showLoading(false);
    })
    .catch(error => {
        console.error('Error loading reviews data:', error);
        showLoading(false);
        showError('Failed to load reviews');
    });
}

// Load all reviews
function loadAllReviews() {
    return fetch('/api/reviews')
        .then(response => response.json())
        .then(data => {
            allReviews = data.reviews || [];
        });
}

// Load all products for dropdown
function loadAllProducts() {
    return fetch('/api/products')
        .then(response => response.json())
        .then(data => {
            allProducts = data.products || [];
        });
}

// Render reviews
function renderReviews() {
    const container = document.getElementById('reviewsList');
    const noReviews = document.getElementById('noReviews');
    
    if (!container) return;

    let filteredReviews = [...allReviews];

    // Apply product filter
    if (currentFilters.product) {
        filteredReviews = filteredReviews.filter(review => 
            review.product._id === currentFilters.product
        );
    }

    // Apply sorting
    switch (currentFilters.sort) {
        case 'oldest':
            filteredReviews.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            break;
        case 'rating-high':
            filteredReviews.sort((a, b) => b.rating - a.rating);
            break;
        case 'rating-low':
            filteredReviews.sort((a, b) => a.rating - b.rating);
            break;
        case 'newest':
        default:
            filteredReviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
    }

    if (filteredReviews.length === 0) {
        container.innerHTML = '';
        if (noReviews) noReviews.style.display = 'block';
        return;
    }

    if (noReviews) noReviews.style.display = 'none';
    
    container.innerHTML = filteredReviews.map(review => createReviewCard(review)).join('');
}

// Create review card HTML
function createReviewCard(review) {
    return `
        <div class="review-item">
            <div class="review-header">
                <div>
                    <div class="review-author">${review.user.name}</div>
                    <div class="review-product">Product: ${review.product.name}</div>
                </div>
                <div class="review-rating">${generateStarRating(review.rating)}</div>
            </div>
            <div class="review-date">${formatDate(review.createdAt)}</div>
            <div class="review-content">${review.comment}</div>
        </div>
    `;
}

// Update product filters
function updateProductFilters() {
    const filterSelect = document.getElementById('filterProduct');
    const productSelect = document.getElementById('productSelect');
    
    // Update filter dropdown
    if (filterSelect) {
        const currentValue = filterSelect.value;
        filterSelect.innerHTML = '<option value="">All Products</option>';
        
        // Get products that have reviews
        const productsWithReviews = [...new Set(allReviews.map(r => r.product._id))];
        const products = allProducts.filter(p => productsWithReviews.includes(p._id));
        
        products.forEach(product => {
            const option = document.createElement('option');
            option.value = product._id;
            option.textContent = product.name;
            filterSelect.appendChild(option);
        });
        
        filterSelect.value = currentValue;
    }

    // Update add review product dropdown
    if (productSelect && currentUser) {
        productSelect.innerHTML = '<option value="">Choose a product...</option>';
        
        // Show products that user hasn't reviewed yet
        const reviewedProductIds = allReviews
            .filter(r => r.user._id === currentUser.id)
            .map(r => r.product._id);
        
        const productsToReview = allProducts.filter(p => 
            !reviewedProductIds.includes(p._id)
        );
        
        productsToReview.forEach(product => {
            const option = document.createElement('option');
            option.value = product._id;
            option.textContent = product.name;
            productSelect.appendChild(option);
        });
    }
}

// Filter reviews by product
function filterReviews() {
    const product = document.getElementById('filterProduct').value;
    currentFilters.product = product;
    renderReviews();
}

// Sort reviews
function sortReviewsList() {
    const sort = document.getElementById('sortReviews').value;
    currentFilters.sort = sort;
    renderReviews();
}

// Star rating functionality
function initializeStarRating() {
    const stars = document.querySelectorAll('.star');
    let selectedRating = 0;

    stars.forEach((star, index) => {
        star.addEventListener('click', function() {
            selectedRating = parseInt(this.dataset.rating);
            updateStarDisplay(selectedRating);
            userReviewData.rating = selectedRating;
        });

        star.addEventListener('mouseenter', function() {
            updateStarDisplay(parseInt(this.dataset.rating));
        });
    });

    document.querySelector('.star-rating').addEventListener('mouseleave', function() {
        updateStarDisplay(selectedRating);
    });

    userReviewData = { rating: selectedRating };
}

// Update star display
function updateStarDisplay(rating) {
    const stars = document.querySelectorAll('.star');
    stars.forEach((star, index) => {
        star.classList.toggle('selected', index < rating);
    });
}

// Submit review
function submitReview(event) {
    event.preventDefault();
    
    if (!currentUser) {
        openAuthModal();
        return;
    }

    const productId = document.getElementById('productSelect').value;
    const comment = document.getElementById('reviewComment').trim();
    const rating = userReviewData.rating || 0;

    if (!productId) {
        showNotification('Please select a product', 'error');
        return;
    }

    if (rating === 0) {
        showNotification('Please select a rating', 'error');
        return;
    }

    if (!comment) {
        showNotification('Please write a review', 'error');
        return;
    }

    const token = localStorage.getItem('token');
    
    fetch('/api/reviews', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            productId,
            rating,
            comment
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.review) {
            allReviews.unshift(data.review);
            renderReviews();
            updateProductFilters();
            
            // Reset form
            document.getElementById('reviewForm').reset();
            updateStarDisplay(0);
            userReviewData = { rating: 0 };
            
            showNotification('Review submitted successfully!', 'success');
        } else {
            showNotification(data.message || 'Failed to submit review', 'error');
        }
    })
    .catch(error => {
        console.error('Submit review error:', error);
        showNotification('Failed to submit review', 'error');
    });
}

// Show loading state
function showLoading(show) {
    const loading = document.getElementById('loadingIndicator');
    const reviewsList = document.getElementById('reviewsList');
    const noReviews = document.getElementById('noReviews');
    
    if (show) {
        if (loading) loading.style.display = 'block';
        if (reviewsList) reviewsList.style.display = 'none';
        if (noReviews) noReviews.style.display = 'none';
    } else {
        if (loading) loading.style.display = 'none';
    }
}

// Show error message
function showError(message) {
    const reviewsList = document.getElementById('reviewsList');
    if (reviewsList) {
        reviewsList.innerHTML = `<div style="text-align: center; padding: 2rem; color: #dc3545;">${message}</div>`;
    }
}

// Update UI based on authentication status
function updateReviewsUI() {
    const loginPrompt = document.getElementById('loginPrompt');
    const addReviewSection = document.getElementById('addReviewSection');
    
    if (currentUser) {
        if (loginPrompt) loginPrompt.style.display = 'none';
        if (addReviewSection) {
            addReviewSection.style.display = 'block';
            updateProductFilters();
        }
        initializeStarRating();
    } else {
        if (loginPrompt) loginPrompt.style.display = 'block';
        if (addReviewSection) addReviewSection.style.display = 'none';
    }
}

// Override the common checkAuthStatus to update reviews UI
const originalCheckAuthStatus = checkAuthStatus;
checkAuthStatus = function() {
    originalCheckAuthStatus();
    updateReviewsUI();
};

// Initialize reviews page
document.addEventListener('DOMContentLoaded', function() {
    loadReviewsData();
});

// Auto-refresh reviews periodically
setInterval(() => {
    loadAllReviews().then(() => {
        renderReviews();
    });
}, 60000); // Refresh every minute