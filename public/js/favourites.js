// Favourites page specific JavaScript

let favouriteProducts = [];
let allFavourites = [];

// Load user favourites
function loadFavourites() {
    const token = localStorage.getItem('token');
    if (!token) {
        showLoginPrompt();
        return;
    }

    showLoading(true);
    
    fetch('/api/favourites', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.favourite) {
            allFavourites = data.favourite.products || [];
            loadFavouriteProducts();
        } else {
            showEmptyFavourites();
            showLoading(false);
        }
    })
    .catch(error => {
        console.error('Error loading favourites:', error);
        showLoading(false);
        showError('Failed to load favourites');
    });
}

// Load favourite products details
function loadFavouriteProducts() {
    if (allFavourites.length === 0) {
        showEmptyFavourites();
        showLoading(false);
        return;
    }

    // Load each product details
    const productPromises = allFavourites.map(productId => 
        fetch(`/api/products/${productId}`)
            .then(response => response.json())
            .then(data => data.product)
            .catch(error => {
                console.error('Error loading product:', productId, error);
                return null;
            })
    );

    Promise.all(productPromises)
        .then(products => {
            favouriteProducts = products.filter(product => product !== null);
            renderFavourites();
            updateFavouritesCount();
            updateCategoryFilter();
            showLoading(false);
        })
        .catch(error => {
            console.error('Error loading favourite products:', error);
            showLoading(false);
            showError('Failed to load favourite products');
        });
}

// Render favourite products
function renderFavourites() {
    const container = document.getElementById('favouritesGrid');
    const emptyFavourites = document.getElementById('emptyFavourites');
    
    if (!container) return;

    let productsToRender = [...favouriteProducts];

    // Apply filters
    const categoryFilter = document.getElementById('categoryFilter')?.value;
    if (categoryFilter) {
        productsToRender = productsToRender.filter(product => 
            product.category === categoryFilter
        );
    }

    // Apply sorting
    const sortBy = document.getElementById('sortBy')?.value || 'newest';
    productsToRender = sortProductsArray(productsToRender, sortBy);

    if (productsToRender.length === 0) {
        container.innerHTML = '';
        if (emptyFavourites) emptyFavourites.style.display = 'block';
        return;
    }

    if (emptyFavourites) emptyFavourites.style.display = 'none';
    
    container.innerHTML = productsToRender.map(product => createFavouriteCard(product)).join('');
}

// Create favourite product card
function createFavouriteCard(product) {
    const imageUrl = product.images && product.images.length > 0 ? 
        product.images[0] : '/images/placeholder-product.jpg';
    
    return `
        <div class="favourite-item">
            <div class="favourite-badge">❤️</div>
            <img src="${imageUrl}" alt="${product.name}" class="favourite-image">
            <div class="favourite-info">
                <h3 class="favourite-name">${product.name}</h3>
                <p class="favourite-price">${formatPrice(product.price)}</p>
                <div class="product-actions">
                    <button class="btn btn-primary btn-small" onclick="addToCart('${product._id}')">🛒 Cart</button>
                    <button class="btn btn-secondary btn-small" onclick="buyNow('${product._id}')">⚡ Buy</button>
                    <button class="btn-remove" onclick="removeFromFavourites('${product._id}')">Remove</button>
                </div>
            </div>
        </div>
    `;
}

// Sort products array
function sortProductsArray(products, sortBy) {
    const sorted = [...products];
    
    switch (sortBy) {
        case 'oldest':
            sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            break;
        case 'price-low':
            sorted.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            sorted.sort((a, b) => b.price - a.price);
            break;
        case 'name':
            sorted.sort((a, b) => a.name.localeCompare(b.name));
            break;
        case 'newest':
        default:
            sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
    }
    
    return sorted;
}

// Sort favourites
function sortFavourites() {
    renderFavourites();
}

// Filter by category
function filterByCategory() {
    renderFavourites();
}

// Update category filter
function updateCategoryFilter() {
    const categoryFilter = document.getElementById('categoryFilter');
    if (!categoryFilter) return;

    const categories = [...new Set(favouriteProducts.map(p => p.category))];
    
    // Save current selection
    const currentValue = categoryFilter.value;
    
    // Clear and repopulate
    categoryFilter.innerHTML = '<option value="">All Categories</option>';
    
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = `${category.charAt(0).toUpperCase() + category.slice(1)} (${favouriteProducts.filter(p => p.category === category).length})`;
        categoryFilter.appendChild(option);
    });
    
    // Restore selection
    categoryFilter.value = currentValue;
}

// Remove from favourites
function removeFromFavourites(productId) {
    const token = localStorage.getItem('token');
    
    fetch(`/api/favourites/remove/${productId}`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            // Remove from local arrays
            allFavourites = allFavourites.filter(id => id !== productId);
            favouriteProducts = favouriteProducts.filter(p => p._id !== productId);
            
            // Re-render
            renderFavourites();
            updateFavouritesCount();
            updateCategoryFilter();
            
            showNotification('Removed from favourites', 'info');
        } else {
            showNotification(data.message || 'Failed to remove from favourites', 'error');
        }
    })
    .catch(error => {
        console.error('Remove from favourites error:', error);
        showNotification('Failed to remove from favourites', 'error');
    });
}

// Update favourites count
function updateFavouritesCount() {
    const countElement = document.getElementById('favouritesCount');
    if (countElement) {
        countElement.textContent = favouriteProducts.length;
    }
}

// Show login prompt
function showLoginPrompt() {
    const loginPrompt = document.getElementById('loginPrompt');
    const favouritesContent = document.getElementById('favouritesContent');
    
    if (loginPrompt) loginPrompt.style.display = 'block';
    if (favouritesContent) favouritesContent.style.display = 'none';
}

// Show empty favourites
function showEmptyFavourites() {
    const emptyFavourites = document.getElementById('emptyFavourites');
    const favouritesGrid = document.getElementById('favouritesGrid');
    const favouritesCount = document.getElementById('favouritesCount');
    
    if (emptyFavourites) emptyFavourites.style.display = 'block';
    if (favouritesGrid) favouritesGrid.innerHTML = '';
    if (favouritesCount) favouritesCount.textContent = '0';
}

// Show loading state
function showLoading(show) {
    const loading = document.getElementById('loadingIndicator');
    const favouritesGrid = document.getElementById('favouritesGrid');
    const emptyFavourites = document.getElementById('emptyFavourites');
    
    if (show) {
        if (loading) loading.style.display = 'block';
        if (favouritesGrid) favouritesGrid.style.display = 'none';
        if (emptyFavourites) emptyFavourites.style.display = 'none';
    } else {
        if (loading) loading.style.display = 'none';
        if (favouritesGrid) favouritesGrid.style.display = 'grid';
    }
}

// Show error message
function showError(message) {
    const favouritesGrid = document.getElementById('favouritesGrid');
    if (favouritesGrid) {
        favouritesGrid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #dc3545;">${message}</div>`;
    }
}

// Update UI based on authentication status
function updateFavouritesUI() {
    if (currentUser) {
        loadFavourites();
    } else {
        showLoginPrompt();
    }
}

// Override the common checkAuthStatus to update favourites UI
const originalCheckAuthStatus = checkAuthStatus;
checkAuthStatus = function() {
    originalCheckAuthStatus();
    updateFavouritesUI();
};

// Initialize favourites page
document.addEventListener('DOMContentLoaded', function() {
    updateFavouritesUI();
});

// Auto-refresh favourites periodically (in case of changes from other devices)
setInterval(() => {
    if (currentUser) {
        loadFavourites();
    }
}, 120000); // Refresh every 2 minutes

// Add keyboard shortcuts
document.addEventListener('keydown', function(e) {
    if (e.key === 'r' && e.ctrlKey) {
        e.preventDefault();
        loadFavourites();
    }
});

// Handle URL parameters for filtering
function handleURLParams() {
    const params = new URLSearchParams(window.location.search);
    
    if (params.has('category')) {
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.value = params.get('category');
            filterByCategory();
        }
    }
}

// Update URL when filters change
function updateURL() {
    const categoryFilter = document.getElementById('categoryFilter');
    if (!categoryFilter) return;
    
    const params = new URLSearchParams();
    const category = categoryFilter.value;
    
    if (category) {
        params.set('category', category);
    }
    
    const newURL = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
    window.history.replaceState({}, '', newURL);
}

// Add event listeners for URL updates
document.addEventListener('DOMContentLoaded', function() {
    handleURLParams();
    
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', updateURL);
    }
});