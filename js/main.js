// login and register form with API
document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    const toggleBtn = document.getElementById("toggleBtn");
    const toggleText = document.getElementById("toggleText");
    const formTitle = document.getElementById("formTitle");

    if (!loginForm || !registerForm || !toggleBtn || !toggleText || !formTitle) {
        return;
    }

    // Login Form Submit
    loginForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        
        const email = loginForm.querySelector('input[type="email"]').value.trim();
        const password = loginForm.querySelector('input[type="password"]').value.trim();

        if (!email || !password) {
            showAlert(loginForm, "من فضلك أدخل البريد الإلكتروني وكلمة المرور", "error");
            return;
        }

        try {
            const result = await AuthAPI.login({ email, password });
            
            // Save token and user
            TokenManager.setToken(result.token);
            TokenManager.setUser(result.user);
            
            showAlert(loginForm, "تم تسجيل الدخول بنجاح! ✅", "success");
            
            // Redirect based on role
            setTimeout(() => {
                window.location.href = "index.html";
            }, 1000);
            
        } catch (error) {
            const msg = (error.message || '').toLowerCase();
            const isOffline = msg.includes('اتصال') || msg.includes('network') || 
                              msg.includes('failed to fetch') || msg.includes('fetch') ||
                              msg.includes('server') || msg.includes('connection') ||
                              error.name === 'TypeError';
            if (isOffline) {
                let mockUsers = JSON.parse(localStorage.getItem('mockUsers') || '[]');
                const found = mockUsers.find(u => u.email === email && u.password === password);
                if (found) {
                    const mockToken = 'demo-token-' + Date.now();
                    TokenManager.setToken(mockToken);
                    TokenManager.setUser({ id: Date.now(), name: found.name, email: found.email });
                    showAlert(loginForm, "تم تسجيل الدخول بنجاح! ✅ (وضع عرض)", "success");
                    setTimeout(() => {
                        window.location.href = "index.html";
                    }, 1000);
                    return;
                }
                showAlert(loginForm, "البريد الإلكتروني أو كلمة المرور غير صحيحة", "error");
                return;
            }
            showAlert(loginForm, error.message || "فشل تسجيل الدخول", "error");
        }
    });

    // Register Form Submit
    registerForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        
        const name = registerForm.querySelector('input[type="text"]').value.trim();
        const email = registerForm.querySelector('input[type="email"]').value.trim();
        const password = registerForm.querySelector('#registerPassword').value.trim();
        const confirmPassword = registerForm.querySelector('#confirmPassword').value.trim();

        if (!name || !email || !password || !confirmPassword) {
            showAlert(registerForm, "من فضلك املأ جميع الحقول", "error");
            return;
        }

        if (password !== confirmPassword) {
            showAlert(registerForm, "كلمة المرور وتأكيدها غير متطابقين", "error");
            return;
        }

        try {
            const result = await AuthAPI.register({ name, email, password, phone: "" });
            
            // Save token and user
            TokenManager.setToken(result.token);
            TokenManager.setUser(result.user);
            
            showAlert(registerForm, "تم إنشاء الحساب بنجاح! ✅", "success");
            
            // Redirect to home
            setTimeout(() => {
                window.location.href = "index.html";
            }, 1000);
            
        } catch (error) {
            // Fallback: create mock user locally if backend is down
            const msg = (error.message || '').toLowerCase();
            const isOffline = msg.includes('اتصال') || msg.includes('network') || 
                              msg.includes('failed to fetch') || msg.includes('fetch') ||
                              msg.includes('server') || msg.includes('connection') ||
                              error.name === 'TypeError';
            if (isOffline) {
                const mockUser = { id: Date.now(), name, email };
                const mockToken = 'demo-token-' + Date.now();
                TokenManager.setToken(mockToken);
                TokenManager.setUser(mockUser);
                
                // Store in local mock users for login
                let mockUsers = JSON.parse(localStorage.getItem('mockUsers') || '[]');
                mockUsers.push({ name, email, password });
                localStorage.setItem('mockUsers', JSON.stringify(mockUsers));
                
                showAlert(registerForm, "تم إنشاء الحساب والتسجيل بنجاح! ✅ (وضع عرض)", "success");
                setTimeout(() => {
                    window.location.href = "index.html";
                }, 1000);
                return;
            }
            showAlert(registerForm, error.message || "فشل إنشاء الحساب", "error");
        }
    });

    // Toggle between login and register
    toggleBtn.addEventListener("click", (e) => {
        e.preventDefault();
        loginForm.classList.toggle("hidden");
        registerForm.classList.toggle("hidden");

        if (loginForm.classList.contains("hidden")) {
            formTitle.innerText = "إنشاء حساب";
            toggleText.innerText = "لديك حساب بالفعل؟";
            toggleBtn.innerText = "تسجيل الدخول";
        } else {
            formTitle.innerText = "تسجيل الدخول";
            toggleText.innerText = "ليس لديك حساب؟";
            toggleBtn.innerText = "إنشاء حساب";
        }
    });

});



// contact form with API

document.addEventListener("DOMContentLoaded", async () => {

    const form = document.getElementById("contactForm");

    if (form) {
        form.addEventListener("submit", async function (e) {
            e.preventDefault();
            const submitBtn = form.querySelector('button[type="submit"]');
            
            const name = form.querySelector('input[type="text"]').value.trim();
            const email = form.querySelector('input[type="email"]').value.trim();
            const phone = form.querySelector('input[placeholder*="+20"]')?.value.trim() || "";
            const subject = form.querySelector("select")?.value;
            const message = form.querySelector("textarea").value.trim();

            if (!name || !email || !message || subject === "اختر الموضوع") {
                showAlert(form, "من فضلك املأ جميع الحقول المطلوبة", "error");
                return;
            }

            if (!validateEmail(email)) {
                showAlert(form, "من فضلك أدخل بريد إلكتروني صحيح", "error");
                return;
            }

            try {
                showLoading(submitBtn, 'جاري الإرسال...');
                await ContactAPI.send({
                    name,
                    email,
                    phone,
                    subject,
                    message
                });

                showAlert(form, "تم إرسال رسالتك بنجاح ✅", "success");
                form.reset();
            } catch (error) {
                showAlert(form, error.message || "فشل إرسال الرسالة", "error");
            } finally {
                restoreLoading(submitBtn);
            }
        });
    }

    function validateEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

}); 

// Password toggle
function togglePassword(id) {
    const input = document.getElementById(id);
    const icon = input.nextElementSibling;
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

// Google social login - email based linking (local mock)
// بيربط المستخدم على نفس حسابه حسب email
function socialLogin(provider) {
    if (provider !== 'google') {
        showAlert(document.body, `${provider} قيد التطوير`, 'info');
        return;
    }

    const doLoginByEmail = (email, name) => {
        email = (email || '').toString().trim().toLowerCase();
        name = (name || '').toString().trim();

        if (!email) {
            showAlert(document.body, 'فشل الحصول على بريد Google', 'error');
            return;
        }

        // Users stored locally for demo purpose
        let users = [];
        try {
            users = JSON.parse(localStorage.getItem('mockUsers') || '[]');
            if (!Array.isArray(users)) users = [];
        } catch (e) {
            users = [];
        }

        // Find user by email
        const found = users.find(u => (u.email || '').toString().trim().toLowerCase() === email);

        // Create if not found
        if (!found) {
            users.push({
                id: Date.now(),
                name: name || 'مستخدم Google',
                email,
                password: ''
            });
            localStorage.setItem('mockUsers', JSON.stringify(users));
        }

        const user = users.find(u => (u.email || '').toString().trim().toLowerCase() === email) || found;

        const mockToken = 'google-mock-token-' + Date.now();
        TokenManager.setToken(mockToken);
        TokenManager.setUser({
            id: user.id || Date.now(),
            // اسم المستخدم الظاهر لازم يطابق اللي كتبه في prompt
            name: name || user.name || 'مستخدم Google',
            email: user.email || email,
            provider: 'google'
        });

        showAlert(document.body, `مرحباً ${name || user.name || ''}! تم تسجيل الدخول بـ Google ✅`, 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    };

    // Demo-safe flow: prompt email (keeps same account by email)
    try {
        const email = prompt('أدخل بريدك الإلكتروني (Google) لربط الحساب:', '');
        if (email === null) return;
        const name = prompt('أدخل اسمك (اختياري):', '');
        doLoginByEmail(email, name);
    } catch (e) {
        showAlert(document.body, 'تعذر تسجيل Google', 'error');
    }
}


// Global unified alert (consistent across app)
function showAlert(container, message, type = 'info') {
    document.querySelectorAll('.global-alert').forEach(el => el.remove());

    const alertBox = document.createElement("div");
    alertBox.className = `global-alert form-alert ${type}`;
    alertBox.innerText = message;
    alertBox.style.cssText = `
        position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999;
        padding: 15px 25px; border-radius: 8px; color: white; max-width: 90vw; text-align: center;
        background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    document.body.prepend(alertBox);

    setTimeout(() => alertBox.remove(), 4000);
}

// Global loading
function showLoading(element, text = 'جاري التحميل...') {
    const loader = document.createElement('div');
    loader.className = 'global-loader';
    loader.innerHTML = `
        <div style="text-align:center; padding:20px;">
            <div style="border:3px solid #f3f3f3; border-top:3px solid #3498db; border-radius:50%; width:30px; height:30px; margin:10px auto; animation:spin 1s linear infinite;"></div>
            <span>${text}</span>
        </div>
    `;
    if (element.tagName === 'BUTTON' || element.tagName === 'A') {
        const original = element.innerHTML;
        element.innerHTML = loader.innerHTML;
        element.disabled = true;
        element._originalHTML = original;
    } else {
        element.style.opacity = '0.6';
        element.parentNode.insertBefore(loader, element.nextSibling);
    }
}

// Restore loading element
function restoreLoading(element) {
    if (element._originalHTML) {
        element.innerHTML = element._originalHTML;
        element.disabled = false;
        delete element._originalHTML;
    }
    document.querySelectorAll('.global-loader, .global-loading').forEach(el => el.remove());
}

// Auth guard for protected pages
function requireAuth(redirect = 'login.html') {
    if (typeof TokenManager === 'undefined' || !TokenManager.isLoggedIn()) {
        showAlert(document.body, 'الصفحة محمية، يرجى تسجيل الدخول', 'error');
        setTimeout(() => window.location.href = redirect, 1500);
        return false;
    }
    return true;
}

// Init app on load
document.addEventListener('DOMContentLoaded', () => {
    checkAuthStatus();
});

function checkAuthStatus() {
    if (typeof TokenManager === 'undefined') return;
    const isLoggedIn = TokenManager.isLoggedIn();
    const loginBtn = document.querySelector('.login-btn');
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (loginBtn) {
        if (isLoggedIn) {
            const user = TokenManager.getUser();
            loginBtn.textContent = user?.name || 'حسابي';
            loginBtn.href = 'order.html';
            loginBtn.classList.add('user-profile');
            loginBtn.style.display = 'inline-block';
        } else {
            loginBtn.textContent = 'تسجيل الدخول';
            loginBtn.href = 'login.html';
            loginBtn.classList.remove('user-profile');
            loginBtn.style.display = 'inline-block';
        }
    }

    if (logoutBtn) {
        logoutBtn.style.display = isLoggedIn ? 'inline-block' : 'none';
    }

    // Protect specific pages
    const protectedPages = ['donate.html', 'order.html', 'request.html'];
    if (protectedPages.some(p => location.pathname.includes(p)) && !isLoggedIn) {
        requireAuth();
    }
}

// Logout
function logout() {
    if (typeof TokenManager !== 'undefined') {
        TokenManager.removeToken();
        TokenManager.removeUser();
    }
    if (typeof CartManager !== 'undefined') {
        CartManager.clear();
    }
    showAlert(document.body, 'تم تسجيل الخروج بنجاح', 'success');
    setTimeout(() => window.location.href = 'index.html', 1000);
}