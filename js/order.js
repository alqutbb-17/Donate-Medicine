// Order Page API Integration
// Handles loading user orders/requests and cart checkout

document.addEventListener('DOMContentLoaded', async () => {
    setupOrderPage();
    setupOrderToggle();
});

function setupOrderToggle() {
    const toggleBtn = document.getElementById('toggleOrderModeBtn');
    const cartSection = document.getElementById('cartSection');
    const pastOrdersSection = document.getElementById('pastOrdersSection');

    if (!toggleBtn || !cartSection || !pastOrdersSection) return;

    const showCart = () => {
        cartSection.style.display = 'block';
        pastOrdersSection.style.display = 'none';
        toggleBtn.textContent = 'عرض الطلبات السابقة';
        toggleBtn.dataset.mode = 'past';
    };

    const showPast = () => {
        cartSection.style.display = 'none';
        pastOrdersSection.style.display = 'block';
        toggleBtn.textContent = 'طلب ان الآن';
        toggleBtn.dataset.mode = 'cart';
    };

    // default: إذا السلة فاضية نعرض السابق
    const cart = CartManager.get();
    if (!cart || cart.length === 0) {
        showPast();
    } else {
        showCart();
    }

    toggleBtn.addEventListener('click', () => {
        if (toggleBtn.dataset.mode === 'past') {
            showPast();
        } else {
            showCart();
        }
    });
}


async function loadUserOrders() {
    const orderGrid = document.getElementById('orderGrid');
    if (!orderGrid) return;

    showLoading(orderGrid, 'جاري تحميل الطلبات...');

    try {
        // Load donations (user's donations)
        const donations = await DonationsAPI.getMyDonations();
        // Load medicine requests
        const requests = await MedicineRequestsAPI.getMyRequests();

        const orders = [...donations, ...requests].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        if (orders.length === 0) {
            orderGrid.innerHTML = '<p style=\"text-align:center; color:#666; grid-column:1/-1; padding:40px;\">لا يوجد طلبات بعد</p>';
            return;
        }

        orderGrid.innerHTML = orders.map(order => `
            <div class="confirm-card">
                <img src=\"${order.image || 'images/medicine-1.jpg'}\">
                <h3>${order.medicineName || order.title}</h3>
                <p>📍 ${order.city || order.location}</p>
                <p>📅 ${new Date(order.createdAt).toLocaleDateString('ar-EG')}</p>
                <span class="status ${order.status === 'delivered' ? 'success' : 'pending'}">${order.status === 'delivered' ? 'تم التسليم' : 'قيد الانتظار'}</span>
                ${order.id && order.type === 'request' ? `<button onclick=\"deleteRequest('${order.id}')\" style=\"background:#ff4d4f;\">حذف</button>` : ''}
            </div>
        `).join('');

    }catch (error) {
        orderGrid.innerHTML = '<p style=\"text-align:center; color:#ff4d4f;\">خطأ في تحميل الطلبات، تأكد من الاتصال</p>';
        console.error('Orders load error:', error);
    }
}

function setupOrderPage() {
    const cart = CartManager.get();
    const cartSection = document.getElementById('cartSection');
    const cartItems = document.getElementById('cartItems');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const emptyCart = document.getElementById('emptyCart');
    const pastOrdersSection = document.getElementById('pastOrdersSection');

    // Cart display
    if (cart.length > 0) {
        cartSection.style.display = 'block';
        emptyCart.style.display = 'none';
        cartItems.innerHTML = cart.map((item, index) => `
            <div class="confirm-card">
                <img src="${item.image}">
                <h3>${item.title}</h3>
                <div class="info">
                    <span>📍 ${item.city}</span>
                    <span>📅 ${item.expiryDate}</span>
                </div>
                <button onclick="removeFromCart(${index})" style="background:#ff6b6b;color:white;padding:8px 16px;border:none;border-radius:20px;font-size:14px;cursor:pointer;">حذف</button>
            </div>
        `).join('');
        loadUserOrders(); // past orders
    } else {
        cartSection.style.display = 'none';
        pastOrdersSection.style.display = 'none';
        emptyCart.style.display = 'block';
    }

    // Checkout handler
    if (checkoutBtn) {
        checkoutBtn.onclick = () => {
            checkoutBtn.textContent = 'جاري التأكيد...';
            checkoutBtn.disabled = true;
            showAlert('تم تأكيد طلبك بنجاح! شكراً لك ♡', 'success');
            localStorage.removeItem('cart');
            setTimeout(() => {
                location.reload();
            }, 2000);
        };
    }
}

function removeFromCart(index) {
    CartManager.remove(index);
    setupOrderPage();
}

async function createOrder(orderData) {
    // Will use new OrderAPI once added to api.js
    const response = await apiCall('/orders', {
        method: 'POST',
        body: JSON.stringify(orderData)
    });
    return response;
}

async function deleteRequest(id) {
    if (!confirm('هل تريد حذف الطلب نهائياً؟')) return;

    try {
        await MedicineRequestsAPI.delete(id);
        showAlert('تم حذف الطلب', 'success');
        loadUserOrders();
    } catch (error) {
        showAlert('خطأ في الحذف', 'error');
    }
}

// Helpers (global)
function showLoading(element, text) {
    const loader = document.createElement('div');
    loader.className = 'loader';
    loader.innerHTML = `<span>${text}</span>`;
    element.parentNode.replaceChild(loader, element);
}

function showAlert(message, type = 'info') {
    // Simple global alert (can be enhanced)
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert ${type}`;
    alertDiv.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);padding:15px 25px;border-radius:8px;color:white;z-index:9999;';
    alertDiv.textContent = message;
    document.body.appendChild(alertDiv);
    setTimeout(() => alertDiv.remove(), 4000);
}
