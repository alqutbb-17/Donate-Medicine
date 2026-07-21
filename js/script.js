// Active nav link
const navItems = document.querySelectorAll(".nav-item");
const currentPage = location.pathname.split("/").pop();

navItems.forEach(link => {
    const linkPage = link.getAttribute("href");
    if (linkPage === currentPage) {
        link.classList.add("active");
    }
});

// Hero order now
function heroOrderNow() {
    const section = document.querySelector(".products-section");
    const firstBtn = document.querySelector(".product-card button");

    if (section) {
        section.scrollIntoView({ behavior: "smooth" });
    }

    setTimeout(() => {
        if (firstBtn) firstBtn.click();
    }, 600);
}

// CTA animation
window.addEventListener('load', () => {
    const cta = document.querySelector('.cta-content');
    if (!cta) return;

    cta.style.opacity = '0';
    cta.style.transform = 'translateY(30px)';

    setTimeout(() => {
        cta.style.transition = '0.8s ease';
        cta.style.opacity = '1';
        cta.style.transform = 'translateY(0)';
    }, 200);
});

// Donate form - next step
function nextStep(step) {
    document.querySelectorAll('.form-card').forEach(card => card.classList.remove('active'));
    document.getElementById('step-' + step).classList.add('active');

    document.querySelectorAll('.step').forEach((s, index) => {
        if (index + 1 <= step) {
            s.classList.add('active');
        } else {
            s.classList.remove('active');
        }
    });
}

function prevStep(step) {
    nextStep(step);
}

// Submit donate form via API
function redirectToDonationTabs() {
    window.location.href = 'tabs_donation.html';
}

async function submitForm() {

    const medicineName = document.querySelector('#step-1 input[type="text"]')?.value.trim();
    const quantity = document.querySelector('#step-1 input[type="number"]')?.value;
    const expiryDate = document.querySelector('#step-1 input[type="date"]')?.value;
    const citySelect = document.querySelector('#step-2 select');
    const city = citySelect ? citySelect.value : 'غير محدد';

    if (!medicineName || !quantity || !expiryDate) {
        showAlert("من فضلك املأ جميع الحقول المطلوبة", "error");
        return;
    }

    if (typeof TokenManager !== 'undefined' && !TokenManager.isLoggedIn()) {
        showAlert("يرجى تسجيل الدخول أولاً", "error");
        window.location.href = "login.html";
        return;
    }

    try {
        showLoading(document.querySelector('#submitDonate'), 'جاري الإرسال...');
        
        const formData = {
            medicineName,
            quantity: parseInt(quantity),
            expiryDate,
            city,
            donorId: TokenManager.getUser()?.id
        };

        const created = await DonationsAPI.create(formData);

        showAlert("تم إرسال طلب التبرع بنجاح! ✅ شكراً لك", "success");

        // تحديث مربع القبول في صفحة التبرع
        const acceptanceText = document.getElementById('donateAcceptanceText');
        if (acceptanceText) {
            const donationId = created?.id ?? created?.donationId ?? created?._id;
            acceptanceText.textContent = donationId ? `تم قبول الطلب بنجاح. رقم الطلب: ${donationId}` : 'تم قبول الطلب بنجاح.';
        }

        const redirectHint = document.getElementById('redirectToTabsHint');
        if (redirectHint) redirectHint.style.display = 'block';

        // تخفيف احتمال أن المستخدم يضغط زر قبل ما يظهر
        // (الزر موجود في donate.html ويقود لصفحة tabs)



        // بدل redirect مباشرة: المستخدم يفضل يشوف رسالة القبول
        // (لو عايز ترجع للصفحة الرئيسية بعد ثواني، نغير قيمة setTimeout)
        setTimeout(() => {
            window.location.href = "tabs_donation.html";
        }, 2500);


    } catch (error) {
        // Fallback: save donation locally if backend is down
        if (error.message.includes('اتصال') || error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
            let mockDonations = JSON.parse(localStorage.getItem('mockDonations') || '[]');
            mockDonations.push({
                id: Date.now(),
                medicineName,
                quantity: parseInt(quantity),
                expiryDate,
                city,
                date: new Date().toISOString()
            });
            localStorage.setItem('mockDonations', JSON.stringify(mockDonations));
            showAlert("تم إرسال التبرع بنجاح! ✅ (وضع عرض)", "success");
            setTimeout(() => window.location.href = "index.html", 1500);
            return;
        }
        showAlert(error.message || "فشل في إرسال التبرع", "error");
    }
}


// Upload image
document.addEventListener("DOMContentLoaded", () => {
    const uploadBox = document.getElementById("uploadBox");
    const imageInput = document.getElementById("imageInput");
    const previewImage = document.getElementById("previewImage");

    if (uploadBox && imageInput && previewImage) {
        uploadBox.addEventListener("click", () => {
            imageInput.click();
        });

        imageInput.addEventListener("change", () => {
            const file = imageInput.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                previewImage.src = e.target.result;
                previewImage.style.display = "block";
                uploadBox.classList.add("has-image");
            };
            reader.readAsDataURL(file);
        });
    }
});

// Hamburger menu
document.addEventListener("DOMContentLoaded", () => {
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.querySelector(".nav-links");

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            navLinks.classList.toggle("active");
        });

        document.querySelectorAll('.nav-item').forEach(n => n.addEventListener('click', () => {
            navLinks.classList.remove('active');
        }));
    }
});



// REQUEST PAGE - DYNAMIC API LOADING & FILTER 
let currentCategory = "all";
let allMedicines = [];
let showAllMedicines = false;

function limitMedicines() {
    if (showAllMedicines) return;
    const cards = document.querySelectorAll('.product-card');
    const visibleCards = Array.from(cards).filter(card => !card.classList.contains('hidden-card'));
    visibleCards.forEach((card, index) => {
        if (index >= 4) {
            card.classList.add('hidden-card');
            card.dataset.limited = 'true';
        } else {
            card.classList.remove('hidden-card');
            card.dataset.limited = 'false';
        }
    });
}

function toggleShowAll() {
    showAllMedicines = !showAllMedicines;
    const btn = document.getElementById('showAllBtn');
    if (showAllMedicines) {
        btn.textContent = 'إخفاء البعض ↑';
        filterCategory(currentCategory, null);
    } else {
        btn.textContent = 'إظهار الكل ↓';
        filterCategory(currentCategory, null);
    }
}

function updateVisibleCount() {
    const countEl = document.getElementById('count');
    if (!countEl) return;
    const visible = document.querySelectorAll('.product-card:not(.hidden-card)').length;
    countEl.textContent = visible;
}

async function loadMedicines() {
    const productsGrid = document.querySelector('.products-grid') || document.querySelector('.request-grid');
    if (!productsGrid || !isRequestPage()) return;

    showLoading(productsGrid, 'جاري تحميل الأدوية المتاحة...');

    try {
        allMedicines = await MedicinesAPI.getAvailable();
        renderMedicines(allMedicines);
    } catch (error) {
        productsGrid.innerHTML = '<p style="text-align:center; color:#ff4d4f; padding:40px;">خطأ في تحميل الأدوية، تأكد من الاتصال</p>';
    }
}

function isRequestPage() {
    return window.location.href.includes('request.html');
}

function renderMedicines(medicines) {
    const productsGrid = document.querySelector('.products-grid') || document.querySelector('.request-grid');
    
    if (!productsGrid) return;

    const filtered = medicines.filter(m => currentCategory === 'all' || m.category === currentCategory);
    productsGrid.innerHTML = filtered.map(medicine => createMedicineCard(medicine)).join('');

    limitMedicines();
    updateVisibleCount();
}

function createMedicineCard(medicine) {
    return `
        <div class="product-card" data-id="${medicine.id}" data-category="${medicine.category}" data-name="${medicine.name}">
            <div class="image">
                <span class="tag" style="background: ${getCategoryColor(medicine.category)}">${medicine.category}</span>
                <img src="${medicine.image || 'images/medicine-1.jpg'}" alt="${medicine.name}">
            </div>
            <div class="content">
                <h3>${medicine.name}</h3>
                <div class="info">
                    <span>📍 ${medicine.city || 'غير محدد'}</span>
                    <span><i class="fa-solid fa-calendar"></i> صالح حتى ${medicine.expiryDate}</span>
                </div>
                <button class="request-btn" onclick="addToCart(this)">اطلب الآن →</button>
            </div>
        </div>
    `;
}

function getCategoryColor(category) {
    const colors = {
        'مكملات': '#1fb58a', 'إسعافات': '#00bcd4', 'عام': '#ff9800',
        'عيون': '#1fb58a', 'تنفسي': '#00bcd4', 'مسكنات': '#ff9800',
        'قلب': '#00bcd4', 'سكر': '#ff9800'
    };
    return colors[category] || '#666';
}

function filterCategory(category, event) {
    currentCategory = category;
    const buttons = document.querySelectorAll(".filter");
    buttons.forEach(btn => btn.classList.remove("active"));
    if (event && event.target) {
        event.target.classList.add("active");
    } else {
        buttons.forEach(btn => {
            if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes("'" + category + "'")) {
                btn.classList.add("active");
            }
        });
    }
    const cards = document.querySelectorAll('.product-card');
    cards.forEach(card => {
      if (category === 'all' || card.dataset.category === category) {
        card.classList.remove('hidden-card');
      } else {
        card.classList.add('hidden-card');
      }
    });
    limitMedicines();
    updateVisibleCount();
}

function searchMedicine() {
    const input = document.getElementById("searchInput");
    if (!input) return;

    const searchValue = input.value.toLowerCase();
    const cards = document.querySelectorAll('.product-card');
    cards.forEach(card => {
      const name = (card.dataset.name || card.querySelector('h3')?.textContent || '').toLowerCase();
      const city = card.querySelector('.info span')?.textContent.toLowerCase() || '';
      if (searchValue === '' || name.includes(searchValue) || city.includes(searchValue)) {
        card.classList.remove('hidden-card');
      } else {
        card.classList.add('hidden-card');
      }
    });
    limitMedicines();
    updateVisibleCount();
}


// Enhanced add to cart with API medicine fetch
function addToCart(btn) {
  let cart = JSON.parse(localStorage.getItem('cart') || '[]');
  const card = btn.closest('.product-card');
  const id = card.dataset.id;

  try {
    const allCards = document.querySelectorAll('.product-card');
    if (allCards && allCards.length > 0) {
      const medicinesCache = Array.from(allCards).map(c => ({
        id: c.dataset.id,
        category: c.dataset.category,
        name: (c.dataset.name || c.querySelector('h3')?.textContent || '').trim(),
        image: c.querySelector('img')?.src || '',
        city: (c.querySelector('.info span')?.textContent || '').replace('📍', '').trim(),
        expiryDate: (c.querySelector('.info span:last-child')?.textContent || '').replace('📅', '').trim()
      }));
      localStorage.setItem('medicinesCache', JSON.stringify(medicinesCache));
    }
  } catch (e) {
  }

  cart.push({
    id: id,
    title: card.querySelector('h3').textContent,
    image: card.querySelector('img').src,
    city: card.querySelector('.info span').textContent,
    expiryDate: card.querySelector('.info span:last-child').textContent
  });
  localStorage.setItem('cart', JSON.stringify(cart));


  btn.textContent = 'تم ✓';
  btn.disabled = true;
  const badge = document.getElementById('cartCount');
  if (badge) {
    badge.textContent = cart.length;
    badge.style.display = 'inline';
  }

  alert('تم الإضافة للسلة (' + cart.length + ')!');

  setTimeout(() => {
    window.location.href = 'order.html';
  }, 600);
}


function updateCartCount() {
    if (typeof CartManager === 'undefined') return;
    const cart = CartManager.get();
    const badge = document.getElementById('cartCount');
    if (badge) {
        badge.textContent = cart.length;
        badge.style.display = cart.length > 0 ? 'inline' : 'none';
    }
}

// Remove item from cart
function removeItem(index) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    location.reload();
}

// Clear cart
function clearCart() {
    if (confirm('هل أنت متأكد من حذف جميع الأدوية؟')) {
        localStorage.removeItem('cart');
        location.reload();
    }
}

// Init API features on load
function initApp() {
    console.log('initApp called, readyState:', document.readyState);
    console.log('isRequestPage:', isRequestPage());
    console.log('product cards count:', document.querySelectorAll('.product-card').length);
    
    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
        searchInput.addEventListener("input", searchMedicine);
    }

    updateCartCount();

    // Apply medicine limit on request page load
    if (isRequestPage()) {
        console.log('Calling limitMedicines...');
        limitMedicines();
        updateVisibleCount();
    }
    const donateBtn = document.querySelector('#submitDonate');
    if (donateBtn) donateBtn.onclick = submitForm;
}

window.addEventListener('load', initApp);

// Global helpers
function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.style.cssText = `
        position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
        padding: 15px 25px; border-radius: 8px; color: white; z-index: 9999;
        background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
    `;
    alertDiv.textContent = message;
    document.body.appendChild(alertDiv);
    setTimeout(() => alertDiv.remove(), 4000);
}

function showLoading(element, text) {
    const originalHTML = element.outerHTML;
    element.outerHTML = `<div class="loading" style="text-align:center; padding:20px;">${text}<div style="border:3px solid #f3f3f3;border-top:3px solid #3498db;border-radius:50%;width:30px;height:30px;margin:10px auto;animation:spin 1s linear infinite;"></div></div>`;
    window.loadingElements = window.loadingElements || {};
    window.loadingElements[element.id || Date.now()] = { element, originalHTML };
}
