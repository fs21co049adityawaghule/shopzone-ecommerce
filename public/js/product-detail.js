// Product detail page specific JavaScript

let currentProduct = null;
let currentImageIndex = 0;
let selectedColor = '';
let selectedQuantity = 1;

// Load product details
function loadProductDetails() {
    const productId = getProductIdFromURL();
    if (!productId) {
        showProductNotFound();
        return;
    }

    showLoading(true);
    
    fetch(`/api/products/${productId}`)
        .then(response => response.json())
        .then(data => {
            if (data.product) {
                currentProduct = data.product;
                renderProductDetails();
                checkFavouriteStatus(productId);
                showLoading(false);
            } else {
                showProductNotFound();
                showLoading(false);
            }
        })
        .catch(error => {
            console.error('Error loading product:', error);
            showProductNotFound();
            showLoading(false);
        });
}

// Get product ID from URL
function getProductIdFromURL() {
    const pathParts = window.location.pathname.split('/');
    return pathParts[pathParts.length - 1];
}

// Show loading state
function showLoading(show) {
    const loading = document.getElementById('loadingIndicator');
    const productDetail = document.getElementById('productDetailContainer');
    const notFound = document.getElementById('productNotFound');
    
    if (show) {
        loading.style.display = 'block';
        productDetail.style.display = 'none';
        notFound.style.display = 'none';
    } else {
        loading.style.display = 'none';
    }
}

// Show product not found
function showProductNotFound() {
    const loading = document.getElementById('loadingIndicator');
    const productDetail = document.getElementById('productDetailContainer');
    const notFound = document.getElementById('productNotFound');
    
    loading.style.display = 'none';
    productDetail.style.display = 'none';
    notFound.style.display = 'block';
}

// Render product details
function renderProductDetails() {
    if (!currentProduct) return;

    const productDetail = document.getElementById('productDetailContainer');
    if (!productDetail) return;

    // Set basic product info
    document.getElementById('productTitle').textContent = currentProduct.name;
    document.getElementById('productPrice').textContent = formatPrice(currentProduct.price);
    document.getElementById('productDescription').textContent = currentProduct.description;

    // Render images
    renderProductImages();
    
    // Render color options
    renderColorOptions();
    
    // Set initial quantity
    selectedQuantity = Math.min(1, currentProduct.stock);
    document.getElementById('quantityInput').value = selectedQuantity;

    // Show product detail
    document.getElementById('loadingIndicator').style.display = 'none';
    productDetail.style.display = 'grid';
    
    // Update page title
    document.title = `${currentProduct.name} - ShopZone`;
}

// Render product images
function renderProductImages() {
    const thumbnailList = document.getElementById('thumbnailList');
    const mainImage = document.getElementById('mainImage');
    
    if (!currentProduct.images || currentProduct.images.length === 0) {
        // Use placeholder image
        const placeholderUrl = '/images/placeholder-product.jpg';
        mainImage.src = placeholderUrl;
        thumbnailList.innerHTML = '';
        return;
    }

    // Render thumbnails
    thumbnailList.innerHTML = currentProduct.images.map((image, index) => `
        <img src="${image}" alt="Product image ${index + 1}" 
             class="thumbnail ${index === 0 ? 'active' : ''}" 
             onclick="selectImage(${index})">
    `).join('');

    // Set main image
    mainImage.src = currentProduct.images[0];
    currentImageIndex = 0;
}

// Select image
function selectImage(index) {
    currentImageIndex = index;
    
    // Update main image
    document.getElementById('mainImage').src = currentProduct.images[index];
    
    // Update thumbnail selection
    const thumbnails = document.querySelectorAll('.thumbnail');
    thumbnails.forEach((thumb, i) => {
        thumb.classList.toggle('active', i === index);
    });
}

// Render color options
function renderColorOptions() {
    const container = document.getElementById('colorOptionsContainer');
    
    if (!currentProduct.colors || currentProduct.colors.length === 0) {
        container.style.display = 'none';
        return;
    }

    container.style.display = 'flex';
    container.innerHTML = currentProduct.colors.map(color => `
        <div class="color-option ${selectedColor === color ? 'selected' : ''}" 
             style="background-color: ${color};" 
             onclick="selectColor('${color}')"
             title="${color}">
        </div>
    `).join('');
    
    // Select first color by default
    if (currentProduct.colors.length > 0 && !selectedColor) {
        selectColor(currentProduct.colors[0]);
    }
}

// Select color
function selectColor(color) {
    selectedColor = color;
    
    // Update UI
    const colorOptions = document.querySelectorAll('.color-option');
    colorOptions.forEach(option => {
        option.classList.toggle('selected', 
            option.style.backgroundColor === color || 
            option.title === color
        );
    });
}

// Increase quantity
function increaseQuantity() {
    if (selectedQuantity < currentProduct.stock) {
        selectedQuantity++;
        document.getElementById('quantityInput').value = selectedQuantity;
    }
}

// Decrease quantity
function decreaseQuantity() {
    if (selectedQuantity > 1) {
        selectedQuantity--;
        document.getElementById('quantityInput').value = selectedQuantity;
    }
}

// Add to cart
function addToCart() {
    if (!currentUser) {
        openAuthModal();
        return;
    }

    if (currentProduct.stock < selectedQuantity) {
        showNotification('Insufficient stock available', 'error');
        return;
    }

    const token = localStorage.getItem('token');
    
    fetch('/api/cart/add', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            productId: currentProduct._id,
            quantity: selectedQuantity
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.cart) {
            cartItems = data.cart.items;
            updateCartBadge();
            showNotification(`${currentProduct.name} added to cart!`, 'success');
        } else {
            showNotification(data.message || 'Failed to add to cart', 'error');
        }
    })
    .catch(error => {
        console.error('Add to cart error:', error);
        showNotification('Failed to add to cart', 'error');
    });
}

// Buy now
function buyNow() {
    if (!currentUser) {
        openAuthModal();
        return;
    }

    if (currentProduct.stock < selectedQuantity) {
        showNotification('Insufficient stock available', 'error');
        return;
    }

    // Add to cart first, then redirect to cart page
    addToCart();
    setTimeout(() => {
        window.location.href = '/cart';
    }, 1000);
}

// Toggle favourite
function toggleFavourite() {
    if (!currentUser) {
        openAuthModal();
        return;
    }

    const isAdding = !document.querySelector('.product-actions-detail button:nth-child(3)').textContent.includes('❤️');
    
    const endpoint = isAdding ? 
        `/api/favourites/add/${currentProduct._id}` : 
        `/api/favourites/remove/${currentProduct._id}`;

    const token = localStorage.getItem('token');
    
    fetch(endpoint, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            const button = document.querySelector('.product-actions-detail button:nth-child(3)');
            if (isAdding) {
                button.textContent = '❤️ Remove';
                showNotification('Added to favourites!', 'success');
            } else {
                button.textContent = '🤍 Add to Favourites';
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

// Initialize product detail page
document.addEventListener('DOMContentLoaded', function() {
    loadProductDetails();
});

// Add keyboard navigation
document.addEventListener('keydown', function(e) {
    if (!currentProduct || !currentProduct.images || currentProduct.images.length <= 1) return;
    
    if (e.key === 'ArrowLeft' && currentImageIndex > 0) {
        selectImage(currentImageIndex - 1);
    } else if (e.key === 'ArrowRight' && currentImageIndex < currentProduct.images.length - 1) {
        selectImage(currentImageIndex + 1);
    }
});

// Add image zoom functionality
document.getElementById('mainImage')?.addEventListener('click', function() {
    if (this.requestFullscreen) {
        this.requestFullscreen();
    } else if (this.webkitRequestFullscreen) {
        this.webkitRequestFullscreen();
    } else if (this.msRequestFullscreen) {
        this.msRequestFullscreen();
    }
});