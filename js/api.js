// API Configuration
const API_BASE_URL = 'https://localhost:7299';

// Helper function for API calls
async function apiCall(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        }
    };

    const mergedOptions = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, mergedOptions);
        
        if (!response.ok) {
            let errorMsg = 'حدث خطأ غير متوقع';
            try {
                const data = await response.json();
                errorMsg = data.message || `خطأ ${response.status}: ${data.error || 'مشكلة في الخادم'}`;
            } catch {
                errorMsg = `خطأ في الاتصال (${response.status})`;
            }
            throw new Error(errorMsg);
        }
        
        return response.headers.get('content-type')?.includes('application/json') 
            ? await response.json() 
            : await response.text();
    } catch (error) {
        console.error('API Error:', error);
        
        // Arabic error mapping for common issues
        if (error.message.includes('NetworkError')) {
            throw new Error('لا يوجد اتصال بالإنترنت، تحقق من الاتصال');
        }
        if (error.message.includes('401')) {
            TokenManager.removeToken();
            TokenManager.removeUser();
            throw new Error('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى');
        }
        throw error;
    }
}


// Auth API
const AuthAPI = {
    register: (userData) => apiCall('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData)
    }),
    
    login: (credentials) => apiCall('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials)
    }),
    
    getUser: (id) => apiCall(`/auth/${id}`)
};

// Medicines API
const MedicinesAPI = {
    getAll: () => apiCall('/medicines'),
    getAvailable: () => apiCall('/medicines/available'),
    search: (search, category) => apiCall(`/medicines/search?search=${search || ''}&category=${category || ''}`),
    getById: (id) => apiCall(`/medicines/${id}`),
    create: (medicineData) => apiCall('/medicines', {
        method: 'POST',
        body: JSON.stringify(medicineData)
    })
};

// Donations API
const DonationsAPI = {
    getAll: () => apiCall('/donations'),
    getMyDonations: () => apiCall('/donations/my-donations'),
    create: (donationData) => apiCall('/donations', {
        method: 'POST',
        body: JSON.stringify(donationData)
    }),
    updateStatus: (id, status) => apiCall(`/donations/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify(status)
    })
};

// Medicine Requests API
const MedicineRequestsAPI = {
    getAll: () => apiCall('/medicinerequests'),
    getMyRequests: () => apiCall('/medicinerequests/my-requests'),
    create: (requestData) => apiCall('/medicinerequests', {
        method: 'POST',
        body: JSON.stringify(requestData)
    }),
    delete: (id) => apiCall(`/medicinerequests/${id}`, {
        method: 'DELETE'
    })
};

// Contact API
const ContactAPI = {
    getAll: () => apiCall('/contact'),
    getUnread: () => apiCall('/contact/unread'),
    send: (messageData) => apiCall('/contact', {
        method: 'POST',
        body: JSON.stringify(messageData)
    })
};

// Token Management
const TokenManager = {
    setToken: (token) => localStorage.setItem('token', token),
    getToken: () => localStorage.getItem('token'),
    removeToken: () => localStorage.removeItem('token'),
    setUser: (user) => localStorage.setItem('user', JSON.stringify(user)),
    getUser: () => JSON.parse(localStorage.getItem('user')),
    removeUser: () => localStorage.removeItem('user'),
    isLoggedIn: () => !!localStorage.getItem('token')
};

// Cart Management (localStorage for cart items before checkout)
const CartManager = {
    add: (item) => {
        let cart = JSON.parse(localStorage.getItem('cart')) || [];
        const exists = cart.find(i => i.id === item.id);
        if (!exists) {
            cart.push(item);
            localStorage.setItem('cart', JSON.stringify(cart));
        }
        return cart;
    },
    get: () => JSON.parse(localStorage.getItem('cart')) || [],
    remove: (index) => {
        let cart = JSON.parse(localStorage.getItem('cart')) || [];
        cart.splice(index, 1);
        localStorage.setItem('cart', JSON.stringify(cart));
        return cart;
    },
    clear: () => localStorage.removeItem('cart')
};

// Orders API (for checkout and user orders)
const OrderAPI = {
    getMyOrders: () => apiCall('/orders/my-orders'),
    createOrder: (orderData) => apiCall('/orders', {
        method: 'POST',
        body: JSON.stringify(orderData)
    }),
    updateStatus: (id, status) => apiCall(`/orders/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
    })
};

// Variables are global when loaded via <script> tag (no export needed)

