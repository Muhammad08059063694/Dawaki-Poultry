document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const currentUser = db.getCurrentUser();
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    // Update Sidebar User Info
    document.querySelector('.user-profile h3').textContent = `${currentUser.firstName} ${currentUser.lastName}`;
    document.querySelector('.user-profile p').textContent = currentUser.email;

    // Tab Switching Logic
    const tabs = document.querySelectorAll('.dashboard-menu a');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            // If it's the logout link, let it function normally
            if (tab.getAttribute('href').includes('index.html')) return;

            e.preventDefault();

            // Remove active class from all tabs
            tabs.forEach(t => t.classList.remove('active'));
            // Add active class to clicked tab
            tab.classList.add('active');

            // Hide all content sections
            contents.forEach(c => c.classList.remove('active'));

            // Show target content
            const targetId = tab.getAttribute('data-target');
            const targetContent = document.getElementById(targetId);
            if (targetContent) {
                targetContent.classList.add('active');
                loadSectionData(targetId, currentUser);
            }
        });
    });

    // Initial Load
    loadSectionData('overview', currentUser);

    // Setup Event Listeners for Forms
    setupProfileForm(currentUser);
    setupAddressForm(currentUser);
});

function loadSectionData(sectionId, user) {
    switch (sectionId) {
        case 'overview':
            loadOverview(user);
            break;
        case 'orders':
            loadOrders(user);
            break;
        case 'settings':
            loadProfile(user);
            break;
        case 'addresses':
            loadAddresses(user);
            break;
    }
}

// --- Overview Section ---
function loadOverview(user) {
    const orders = db.getOrders(user.id);
    const totalOrders = orders.length;
    const completedOrders = orders.filter(o => o.status === 'Delivered').length;
    const pendingOrders = orders.filter(o => o.status === 'Pending').length;

    // Update Stats
    const statCards = document.querySelectorAll('.stat-info h3');
    if (statCards.length >= 3) {
        statCards[0].textContent = totalOrders;
        statCards[1].textContent = completedOrders;
        statCards[2].textContent = pendingOrders;
    }

    // Update Recent Orders Table (First 5)
    const recentOrders = orders.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
    renderOrderTable(recentOrders, document.querySelector('#overview .order-table tbody'));
}

// --- Orders Section ---
function loadOrders(user) {
    const orders = db.getOrders(user.id);
    // Sort by date desc
    orders.sort((a, b) => new Date(b.date) - new Date(a.date));
    renderOrderTable(orders, document.querySelector('#orders .order-table tbody'));
}

function renderOrderTable(orders, tbody) {
    if (!tbody) return;
    tbody.innerHTML = '';

    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No orders found.</td></tr>';
        return;
    }

    orders.forEach(order => {
        const tr = document.createElement('tr');
        const statusClass = order.status === 'Pending' ? 'status-pending' : 'status-completed';
        tr.innerHTML = `
            <td>#${order.id}</td>
            <td>${new Date(order.date).toLocaleDateString()}</td>
            <td><span class="status-badge ${statusClass}">${order.status}</span></td>
            <td>₦${order.total.toLocaleString()}</td>
            <td><button class="btn-sm" onclick="viewOrder('${order.id}')">View</button></td>
        `;
        tbody.appendChild(tr);
    });
}

// --- Address Section ---
function loadAddresses(user) {
    const addresses = db.getAddresses(user.id);
    const container = document.querySelector('#addresses > div'); // The grid container
    if (!container) return;

    // Clear existing cards (keep the "Add New Address" form below, so we need to target the grid specifically)
    // Actually the HTML structure has the grid separate from the form.
    // Let's find the grid container more robustly.
    // In HTML: <div style="display: grid; ..."> is the container for cards.

    // We'll rebuild the grid content.
    container.innerHTML = '';

    addresses.forEach(addr => {
        const card = document.createElement('div');
        card.style.border = '1px solid #ddd';
        card.style.padding = '1.5rem';
        card.style.borderRadius = '10px';
        card.style.position = 'relative';

        const defaultBadge = addr.isDefault ?
            `<span style="position: absolute; top: 1rem; right: 1rem; background: var(--secondary-color); color: white; padding: 0.2rem 0.5rem; border-radius: 5px; font-size: 0.8rem;">Default</span>` : '';

        card.innerHTML = `
            ${defaultBadge}
            <h3>${addr.title}</h3>
            <p style="margin: 0.5rem 0; color: #666;">
                ${user.firstName} ${user.lastName}<br>
                ${addr.street}<br>
                ${addr.city}, ${addr.state}<br>
                ${user.phone}
            </p>
            <div style="margin-top: 1rem;">
                <button class="btn-sm" style="background-color: #d32f2f;" onclick="deleteAddress(${addr.id})">Delete</button>
            </div>
        `;
        container.appendChild(card);
    });
}

function setupAddressForm(user) {
    const form = document.getElementById('address-form');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const newAddr = {
                userId: user.id,
                title: document.getElementById('addr-title').value,
                street: document.getElementById('addr-street').value,
                city: document.getElementById('addr-city').value,
                state: document.getElementById('addr-state').value,
                isDefault: false // Default to false for new ones for now
            };
            db.addAddress(newAddr);
            alert('Address added successfully!');
            form.reset();
            loadAddresses(user);
        });
    }
}

// Global functions for onclick handlers
window.viewOrder = function (orderId) {
    const order = db.getOrders().find(o => o.id == orderId); // Search all orders or current user's? ID is unique so all is fine.
    if (!order) return;

    // We need to inject the modal if it doesn't exist, or update it.
    // The previous code had injectOrderModal inside the event listener which was wrong.
    // Let's check if modal exists, if not inject it.
    let modalOverlay = document.querySelector('.order-modal-overlay');
    if (!modalOverlay) {
        injectOrderModal();
        modalOverlay = document.querySelector('.order-modal-overlay');
    }

    // Populate Modal
    document.getElementById('modal-order-id').textContent = '#' + order.id;
    document.getElementById('modal-order-date').textContent = new Date(order.date).toLocaleDateString();
    document.getElementById('modal-order-status').textContent = order.status;
    document.getElementById('modal-order-status').className = `status-badge ${order.status === 'Pending' ? 'status-pending' : 'status-completed'}`;
    document.getElementById('modal-order-total').textContent = '₦' + order.total.toLocaleString();

    const itemsContainer = document.getElementById('modal-order-items');
    itemsContainer.innerHTML = '';

    order.items.forEach(item => {
        const product = db.getProductById(item.productId);
        const itemDiv = document.createElement('div');
        itemDiv.style.display = 'flex';
        itemDiv.style.justifyContent = 'space-between';
        itemDiv.style.marginBottom = '0.5rem';
        itemDiv.innerHTML = `
            <span>${product ? product.name : 'Unknown Product'} (x${item.quantity})</span>
            <span>₦${(item.price * item.quantity).toLocaleString()}</span>
        `;
        itemsContainer.appendChild(itemDiv);
    });

    modalOverlay.classList.add('active');
};

window.closeOrderModal = function () {
    const modalOverlay = document.querySelector('.order-modal-overlay');
    if (modalOverlay) {
        modalOverlay.classList.remove('active');
    }
};

window.deleteAddress = function (id) {
    if (confirm('Are you sure you want to delete this address?')) {
        db.deleteAddress(id);
        const currentUser = db.getCurrentUser();
        loadAddresses(currentUser);
    }
}

// --- Profile Settings Section ---
function loadProfile(user) {
    // Populate form fields with current user data
    document.getElementById('first-name').value = user.firstName || '';
    document.getElementById('last-name').value = user.lastName || '';
    document.getElementById('email').value = user.email || '';
    document.getElementById('phone').value = user.phone || '';
    document.getElementById('password').value = ''; // Always empty for security

    // Load profile photo if exists
    if (user.profilePhoto) {
        const preview = document.getElementById('profile-preview');
        const icon = document.getElementById('profile-icon');
        preview.src = user.profilePhoto;
        preview.style.display = 'block';
        icon.style.display = 'none';
    }
}

function setupProfileForm(user) {
    // Profile Photo Upload Handler
    const profileImageInput = document.getElementById('profile-image');
    if (profileImageInput) {
        profileImageInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const preview = document.getElementById('profile-preview');
                    const icon = document.getElementById('profile-icon');
                    preview.src = event.target.result;
                    preview.style.display = 'block';
                    icon.style.display = 'none';

                    // Save to user object (will be persisted on form submit)
                    user.profilePhoto = event.target.result;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Profile Form Submit Handler
    const form = document.getElementById('settings-form');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();

            // Get form values
            const firstName = document.getElementById('first-name').value.trim();
            const lastName = document.getElementById('last-name').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const password = document.getElementById('password').value;

            // Prepare updates object
            const updates = {
                firstName,
                lastName,
                phone
            };

            // Add profile photo if it was changed
            if (user.profilePhoto) {
                updates.profilePhoto = user.profilePhoto;
            }

            // Only update password if a new one was provided
            if (password && password.trim() !== '') {
                updates.password = password;
            }

            // Update user in database
            const updatedUser = db.updateUser(user.id, updates);

            if (updatedUser) {
                // Update current user in localStorage
                localStorage.setItem(DB_KEYS.CURRENT_USER, JSON.stringify(updatedUser));

                // Update sidebar display
                document.querySelector('.user-profile h3').textContent = `${updatedUser.firstName} ${updatedUser.lastName}`;
                document.querySelector('.user-profile p').textContent = updatedUser.email;

                // Update user avatar in sidebar if photo exists
                const sidebarAvatar = document.querySelector('.user-avatar');
                if (updatedUser.profilePhoto && sidebarAvatar) {
                    sidebarAvatar.innerHTML = `<img src="${updatedUser.profilePhoto}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
                }

                alert('Profile updated successfully!');

                // Clear password field for security
                document.getElementById('password').value = '';

                // Reload the current user object
                Object.assign(user, updatedUser);
            } else {
                alert('Failed to update profile. Please try again.');
            }
        });
    }
}

function injectOrderModal() {
    const modalHTML = `
        <div class="order-modal-overlay cart-modal-overlay" style="z-index: 2100;">
            <div class="cart-modal" style="max-width: 500px; margin: auto; height: auto; border-radius: 10px; overflow: hidden;">
                <div class="cart-header">
                    <h2>Order Details <span id="modal-order-id"></span></h2>
                    <button class="close-cart" onclick="closeOrderModal()">&times;</button>
                </div>
                <div class="cart-items" style="padding: 1.5rem;">
                    <div style="margin-bottom: 1rem; display: flex; justify-content: space-between;">
                        <strong>Date:</strong> <span id="modal-order-date"></span>
                    </div>
                    <div style="margin-bottom: 1rem; display: flex; justify-content: space-between;">
                        <strong>Status:</strong> <span id="modal-order-status" class="status-badge"></span>
                    </div>
                    <h3 style="margin-bottom: 1rem; font-size: 1rem; border-bottom: 2px solid #eee; padding-bottom: 0.5rem;">Items</h3>
                    <div id="modal-order-items">
                        <!-- Items injected here -->
                    </div>
                </div>
                <div class="cart-footer">
                    <div class="cart-total">
                        <span>Total:</span>
                        <span id="modal-order-total"></span>
                    </div>
                    <button class="checkout-btn" onclick="closeOrderModal()" style="background-color: #666;">Close</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Close on click outside
    document.querySelector('.order-modal-overlay').addEventListener('click', (e) => {
        if (e.target.classList.contains('order-modal-overlay')) {
            closeOrderModal();
        }
    });
}
