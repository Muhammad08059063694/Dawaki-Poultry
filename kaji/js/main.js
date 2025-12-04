// Mobile Menu Toggle
const menuToggle = document.getElementById('mobile-menu');
const navLinks = document.querySelector('.nav-links');

if (menuToggle) {
    menuToggle.addEventListener('click', () => {
        navLinks.classList.toggle('active');
    });
}

// Cart Logic (Using db.js)
// db is initialized in db.js which is loaded before this script

function updateCartCount() {
    const countElement = document.getElementById('cart-count');
    if (countElement) {
        const cart = db.getCart();
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        countElement.textContent = totalItems;
    }
}

function addToCart(productId) {
    // Get product from db
    const product = db.getProductById(productId);

    if (!product) {
        console.error("Product not found");
        return;
    }

    db.addToCart(product);
    updateCartCount();

    if (document.querySelector('.cart-modal-overlay.active')) {
        renderCart();
    } else {
        alert(`${product.name} added to cart!`);
    }
}

function toggleCart() {
    const modalOverlay = document.querySelector('.cart-modal-overlay');
    if (!modalOverlay) {
        injectCartModal();
        // Re-select after injection
        document.querySelector('.cart-modal-overlay').classList.add('active');
        renderCart();
    } else {
        modalOverlay.classList.toggle('active');
        if (modalOverlay.classList.contains('active')) {
            renderCart();
        }
    }
}

function injectCartModal() {
    const modalHTML = `
        <div class="cart-modal-overlay">
            <div class="cart-modal">
                <div class="cart-header">
                    <h2>Your Cart</h2>
                    <button class="close-cart" onclick="toggleCart()">&times;</button>
                </div>
                <div class="cart-items" id="cart-items">
                    <!-- Items will be injected here -->
                </div>
                <div class="cart-footer">
                    <div class="cart-total">
                        <span>Total:</span>
                        <span id="cart-total-price">₦0</span>
                    </div>
                    <button class="checkout-btn" onclick="checkout()">Checkout</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Close on click outside
    document.querySelector('.cart-modal-overlay').addEventListener('click', (e) => {
        if (e.target.classList.contains('cart-modal-overlay')) {
            toggleCart();
        }
    });
}

function renderCart() {
    const cartItemsContainer = document.getElementById('cart-items');
    const cartTotalPriceElement = document.getElementById('cart-total-price');

    if (!cartItemsContainer) return;

    const cart = db.getCart();
    cartItemsContainer.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p style="text-align:center; color:#666; margin-top:2rem;">Your cart is empty.</p>';
        cartTotalPriceElement.textContent = '₦0';
        return;
    }

    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;

        const itemElement = document.createElement('div');
        itemElement.className = 'cart-item';
        itemElement.innerHTML = `
            <img src="${item.image}" alt="${item.name}">
            <div class="cart-item-details">
                <div class="cart-item-title">${item.name}</div>
                <div class="cart-item-price">₦${item.price.toLocaleString()}</div>
                <div class="cart-item-controls">
                    <button class="qty-btn" onclick="updateQuantity(${item.id}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                    <button class="remove-btn" onclick="removeFromCart(${item.id})">Remove</button>
                </div>
            </div>
        `;
        cartItemsContainer.appendChild(itemElement);
    });

    cartTotalPriceElement.textContent = `₦${total.toLocaleString()}`;
}

function updateQuantity(productId, change) {
    db.updateCartItem(productId, change);
    updateCartCount();
    renderCart();
}

function removeFromCart(productId) {
    db.removeFromCart(productId);
    updateCartCount();
    renderCart();
}

function checkout() {
    const cart = db.getCart();
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    // Check if user is logged in
    const currentUser = db.getCurrentUser();
    if (!currentUser) {
        alert("Please login to place an order.");
        window.location.href = 'login.html';
        return;
    }

    // Calculate total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Create order object
    const order = {
        userId: currentUser.id,
        items: cart.map(item => ({
            productId: item.id,
            quantity: item.quantity,
            price: item.price
        })),
        total: total,
        status: 'Pending',
        date: new Date().toISOString()
    };

    // Save order to database
    db.createOrder(order);

    // Clear cart
    db.clearCart();
    updateCartCount();

    // Close cart modal
    toggleCart();

    // Show success message and redirect
    alert(`Order placed successfully! Total: ₦${total.toLocaleString()}\n\nYou can view your order in the dashboard.`);

    // Redirect to dashboard if not already there
    if (!window.location.pathname.includes('dashboard.html')) {
        window.location.href = 'dashboard.html';
    }
}


// Initialize
document.addEventListener('DOMContentLoaded', () => {
    updateCartCount();
    // Pre-inject modal so it's ready? Or just wait for first click. 
    // Let's wait for first click to keep DOM light initially.
});
