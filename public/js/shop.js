// Shop page specific JavaScript

let allProducts = [];
let filteredProducts = [];
let currentFilters = {
    category: '',
    search: '',
    sort: 'newest'
};

// Load all products
function loadAllProducts() {
    showLoading(true);
    
    fetch('/api/products')
        .then(response => response.json())
        .then(data => {
            allProducts = data.products || [];
            applyFilters();
            updateFilterOptions();
            showLoading(false);
        })
        .catch(error => {
            console.error('Error loading products:', error);
            showLoading(false);
            showError('Failed to load products');
        });
}

// Apply filters and sorting
function applyFilters() {
    filteredProducts = [...allProducts];

    // Apply category filter
    if (currentFilters.category) {
        filteredProducts = filteredProducts.filter(product => 
            product.category === currentFilters.category
        );
    }

    // Apply search filter
    if (currentFilters.search) {
        const searchTerm = currentFilters.search.toLowerCase();
        filteredProducts = filteredProducts.filter(product => 
            product.name.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm)
        );
    }

    // Apply sorting
    sortProducts();

    renderProducts();
}

// Sort products
function sortProducts() {
    const sortBy = document.getElementById('sortBy').value || 'newest';
    currentFilters.sort = sortBy;

    switch (sortBy) {
        case 'price-low':
            filteredProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            filteredProducts.sort((a, b) => b.price - a.price);
            break;
        case 'trending':
            filteredProducts.sort((a, b) => (b.trending ? 1 : 0) - (a.trending ? 1 : 0));
            break;
        case 'newest':
        default:
            filteredProducts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
    }
}

// Filter products by category
function filterProducts() {
    const category = document.getElementById('categoryFilter').value;
    currentFilters.category = category;
    applyFilters();
}

// Search products
function searchProducts() {
    const searchTerm = document.getElementById('searchInput').value;
    currentFilters.search = searchTerm;
    
    // Debounce search
    clearTimeout(window.searchTimeout);
    window.searchTimeout = setTimeout(() => {
        applyFilters();
    }, 300);
}

// Render products
function renderProducts() {
    const container = document.getElementById('productsContainer');
    const noProducts = document.getElementById('noProducts');

    if (!container) return;

    if (filteredProducts.length === 0) {
        container.innerHTML = '';
        if (noProducts) noProducts.style.display = 'block';
        return;
    }

    if (noProducts) noProducts.style.display = 'none';
    
    container.innerHTML = filteredProducts.map(product => createProductCard(product)).join('');
    
    // Load favourite status for each product
    if (currentUser) {
        filteredProducts.forEach(product => {
            checkFavouriteStatus(product._id);
        });
    }
}

// Create product card
function createProductCard(product) {
    const imageUrl = product.images && product.images.length > 0 ? 
        product.images[0] : '/images/placeholder-product.jpg';
    
    return `
        <div class="product-card">
            <img src="${imageUrl}" alt="${product.name}" class="product-image">
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-price">${formatPrice(product.price)}</p>
                <div class="product-actions">
                    <button class="btn btn-primary btn-small" onclick="addToCart('${product._id}')">🛒 Cart</button>
                    <button class="btn btn-secondary btn-small" onclick="buyNow('${product._id}')">⚡ Buy</button>
                    <button class="btn btn-secondary btn-small" id="fav-${product._id}" onclick="toggleFavourite('${product._id}', this)">🤍</button>
                </div>
            </div>
        </div>
    `;
}

// Check favourite status for a product
function checkFavouriteStatus(productId) {
    isProductFavourited(productId).then(isFavourited => {
        const button = document.getElementById(`fav-${productId}`);
        if (button) {
            button.textContent = isFavourited ? '❤️' : '🤍';
        }
    });
}

// Update filter options
function updateFilterOptions() {
    // Update category counts
    const categories = [...new Set(allProducts.map(p => p.category))];
    const categoryFilter = document.getElementById('categoryFilter');
    
    if (categoryFilter) {
        const currentValue = categoryFilter.value;
        categoryFilter.innerHTML = '<option value="">All Categories</option>';
        
        categories.forEach(category => {
            const count = allProducts.filter(p => p.category === category).length;
            const option = document.createElement('option');
            option.value = category;
            option.textContent = `${category.charAt(0).toUpperCase() + category.slice(1)} (${count})`;
            categoryFilter.appendChild(option);
        });
        
        categoryFilter.value = currentValue;
    }
}

// Show/hide loading indicator
function showLoading(show) {
    const loading = document.getElementById('loadingIndicator');
    if (loading) {
        loading.style.display = show ? 'block' : 'none';
    }
}

// Show error message
function showError(message) {
    const container = document.getElementById('productsContainer');
    if (container) {
        container.innerHTML = `<div style="text-align: center; padding: 2rem; color: #dc3545;">${message}</div>`;
    }
}

// Handle URL parameters
function handleURLParams() {
    const params = new URLSearchParams(window.location.search);
    
    if (params.has('category')) {
        currentFilters.category = params.get('category');
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.value = currentFilters.category;
        }
    }
    
    if (params.has('search')) {
        currentFilters.search = params.get('search');
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.value = currentFilters.search;
        }
    }
    
    if (params.has('sort')) {
        currentFilters.sort = params.get('sort');
        const sortBy = document.getElementById('sortBy');
        if (sortBy) {
            sortBy.value = currentFilters.sort;
        }
    }
}

// Update URL with current filters
function updateURL() {
    const params = new URLSearchParams();
    
    if (currentFilters.category) params.set('category', currentFilters.category);
    if (currentFilters.search) params.set('search', currentFilters.search);
    if (currentFilters.sort && currentFilters.sort !== 'newest') params.set('sort', currentFilters.sort);
    
    const newURL = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
    window.history.replaceState({}, '', newURL);
}

// Initialize shop page
document.addEventListener('DOMContentLoaded', function() {
    handleURLParams();
    loadAllProducts();
});

// Update URL when filters change
document.getElementById('categoryFilter')?.addEventListener('change', updateURL);
document.getElementById('sortBy')?.addEventListener('change', updateURL);

// Add keyboard shortcut for search
document.addEventListener('keydown', function(e) {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
        e.preventDefault();
        document.getElementById('searchInput')?.focus();
    }
});