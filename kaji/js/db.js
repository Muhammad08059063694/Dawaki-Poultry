/**
 * Client-Side Database using LocalStorage
 * Simulates a backend database for the Dawaki Poultry application.
 */

const DB_KEYS = {
    USERS: 'dawaki_users',
    PRODUCTS: 'dawaki_products',
    ORDERS: 'dawaki_orders',
    ADDRESSES: 'dawaki_addresses',
    CART: 'dawaki_cart',
    CURRENT_USER: 'dawaki_current_user'
};

const DEFAULT_DATA = {
    products: [
        {
            id: 1,
            name: "Live Broiler Chicken",
            category: "Live Chickens",
            price: 3500,
            unit: "per bird",
            image: "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=500&q=60",
            description: "Healthy, well-fed broiler chickens raised in hygienic conditions.",
            stock: 100
        },
        {
            id: 2,
            name: "Old Layer Chicken",
            category: "Live Chickens",
            price: 2500,
            unit: "per bird",
            image: "https://images.unsplash.com/photo-1563205009-46237691882f?auto=format&fit=crop&w=500&q=60",
            description: "Mature layers, perfect for stew and tough meat lovers.",
            stock: 50
        },
        {
            id: 8,
            name: "Kajin Gida / Local Chicken",
            category: "Live Chickens",
            price: 4500,
            unit: "per bird",
            image: "https://images.unsplash.com/photo-1598512752271-33f913a5af13?auto=format&fit=crop&w=500&q=60",
            description: "Naturally raised local chickens with distinct taste and texture.",
            stock: 20
        },
        {
            id: 3,
            name: "Processed Whole Chicken (Seruwa)",
            category: "Processed",
            price: 4000,
            unit: "per kg",
            image: "https://images.unsplash.com/photo-1587593810167-a84920ea0781?auto=format&fit=crop&w=500&q=60",
            description: "Freshly slaughtered and cleaned whole chicken.",
            stock: 30
        },
        {
            id: 4,
            name: "Chicken Wings",
            category: "Frozen Cuts",
            price: 2800,
            unit: "per kg",
            image: "https://images.unsplash.com/photo-1527477396000-64ca9c028df4?auto=format&fit=crop&w=500&q=60",
            description: "Juicy frozen chicken wings.",
            stock: 40
        },
        {
            id: 5,
            name: "Chicken Breast",
            category: "Frozen Cuts",
            price: 3200,
            unit: "per kg",
            image: "https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=500&q=60",
            description: "Boneless, skinless chicken breast.",
            stock: 25
        },
        {
            id: 6,
            name: "Chicken Laps",
            category: "Frozen Cuts",
            price: 3000,
            unit: "per kg",
            image: "https://images.unsplash.com/photo-1588722730396-031d2791bb6d?auto=format&fit=crop&w=500&q=60",
            description: "Tender chicken laps (thighs and drumsticks).",
            stock: 35
        },
        {
            id: 7,
            name: "Gizzard",
            category: "Frozen Cuts",
            price: 2500,
            unit: "per kg",
            image: "https://images.unsplash.com/photo-1543553256-4f37e6962f90?auto=format&fit=crop&w=500&q=60",
            description: "Cleaned frozen gizzards.",
            stock: 20
        }
    ],
    users: [],
    addresses: [],
    orders: []
};

class Database {
    constructor() {
        this.init();
    }

    init() {
        if (!localStorage.getItem(DB_KEYS.PRODUCTS)) {
            localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(DEFAULT_DATA.products));
        }
        if (!localStorage.getItem(DB_KEYS.USERS)) {
            localStorage.setItem(DB_KEYS.USERS, JSON.stringify(DEFAULT_DATA.users));
        }
        if (!localStorage.getItem(DB_KEYS.ADDRESSES)) {
            localStorage.setItem(DB_KEYS.ADDRESSES, JSON.stringify(DEFAULT_DATA.addresses));
        }
        if (!localStorage.getItem(DB_KEYS.ORDERS)) {
            localStorage.setItem(DB_KEYS.ORDERS, JSON.stringify(DEFAULT_DATA.orders));
        }
    }

    // --- Generic Helpers ---
    _getAll(key) {
        return JSON.parse(localStorage.getItem(key)) || [];
    }

    _saveAll(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    _add(key, item) {
        const data = this._getAll(key);
        data.push(item);
        this._saveAll(key, data);
        return item;
    }

    _update(key, id, updates) {
        const data = this._getAll(key);
        const index = data.findIndex(item => item.id == id);
        if (index !== -1) {
            data[index] = { ...data[index], ...updates };
            this._saveAll(key, data);
            return data[index];
        }
        return null;
    }

    _delete(key, id) {
        let data = this._getAll(key);
        data = data.filter(item => item.id != id);
        this._saveAll(key, data);
    }

    // --- User Methods ---
    getUsers() { return this._getAll(DB_KEYS.USERS); }
    getUserById(id) { return this.getUsers().find(u => u.id == id); }
    getUserByEmail(email) { return this.getUsers().find(u => u.email === email); }

    createUser(user) {
        const users = this.getUsers();
        user.id = users.length ? Math.max(...users.map(u => u.id)) + 1 : 1;
        return this._add(DB_KEYS.USERS, user);
    }

    updateUser(id, updates) { return this._update(DB_KEYS.USERS, id, updates); }

    login(email, password) {
        const user = this.getUserByEmail(email);
        if (user && user.password === password) {
            localStorage.setItem(DB_KEYS.CURRENT_USER, JSON.stringify(user));
            return user;
        }
        return null;
    }

    getCurrentUser() {
        return JSON.parse(localStorage.getItem(DB_KEYS.CURRENT_USER));
    }

    logout() {
        localStorage.removeItem(DB_KEYS.CURRENT_USER);
    }

    // --- Product Methods ---
    getProducts() { return this._getAll(DB_KEYS.PRODUCTS); }
    getProductById(id) { return this.getProducts().find(p => p.id == id); }

    // --- Order Methods ---
    getOrders(userId) {
        const orders = this._getAll(DB_KEYS.ORDERS);
        if (userId) {
            return orders.filter(o => o.userId == userId);
        }
        return orders;
    }

    createOrder(order) {
        return this._add(DB_KEYS.ORDERS, order);
    }

    // --- Address Methods ---
    getAddresses(userId) {
        const addresses = this._getAll(DB_KEYS.ADDRESSES);
        if (userId) {
            return addresses.filter(a => a.userId == userId);
        }
        return addresses;
    }

    addAddress(address) {
        const addresses = this.getAddresses();
        address.id = addresses.length ? Math.max(...addresses.map(a => a.id)) + 1 : 1;
        return this._add(DB_KEYS.ADDRESSES, address);
    }

    updateAddress(id, updates) { return this._update(DB_KEYS.ADDRESSES, id, updates); }
    deleteAddress(id) { this._delete(DB_KEYS.ADDRESSES, id); }

    // --- Cart Methods ---
    getCart() { return this._getAll(DB_KEYS.CART); }

    saveCart(cart) { this._saveAll(DB_KEYS.CART, cart); }

    addToCart(product) {
        const cart = this.getCart();
        const existingItem = cart.find(item => item.id === product.id);
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({ ...product, quantity: 1 });
        }
        this.saveCart(cart);
        return cart;
    }

    updateCartItem(productId, change) {
        let cart = this.getCart();
        const item = cart.find(item => item.id === productId);
        if (item) {
            item.quantity += change;
            if (item.quantity <= 0) {
                cart = cart.filter(i => i.id !== productId);
            }
            this.saveCart(cart);
        }
        return cart;
    }

    removeFromCart(productId) {
        let cart = this.getCart();
        cart = cart.filter(item => item.id !== productId);
        this.saveCart(cart);
        return cart;
    }

    clearCart() {
        this.saveCart([]);
    }
}

// Initialize DB
const db = new Database();
