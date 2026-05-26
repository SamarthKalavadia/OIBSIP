// Initialize local storage array for users if it doesn't exist
if (!localStorage.getItem('users')) {
    localStorage.setItem('users', JSON.stringify([]));
}

// Toggle between Login and Register forms
function toggleForm(formType) {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginError = document.getElementById('login-error');
    const regError = document.getElementById('reg-error');

    // Clear errors
    if(loginError) loginError.textContent = '';
    if(regError) regError.textContent = '';

    if (formType === 'register') {
        loginForm.classList.add('hidden');
        setTimeout(() => {
            loginForm.style.display = 'none';
            registerForm.style.display = 'block';
            setTimeout(() => registerForm.classList.remove('hidden'), 10);
        }, 300);
    } else {
        registerForm.classList.add('hidden');
        setTimeout(() => {
            registerForm.style.display = 'none';
            loginForm.style.display = 'block';
            setTimeout(() => loginForm.classList.remove('hidden'), 10);
        }, 300);
    }
}

// Handle User Registration
function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const errorDiv = document.getElementById('reg-error');

    const users = JSON.parse(localStorage.getItem('users'));

    // Check if user already exists
    if (users.find(u => u.email === email)) {
        errorDiv.textContent = 'Email is already registered.';
        return;
    }

    // Add new user
    users.push({ name, email, password });
    localStorage.setItem('users', JSON.stringify(users));

    // Show success and switch to login
    alert('Registration successful! Please login.');
    document.getElementById('reg-email').value = '';
    document.getElementById('reg-password').value = '';
    document.getElementById('reg-name').value = '';
    
    toggleForm('login');
}

// Handle User Login
function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const errorDiv = document.getElementById('login-error');

    const users = JSON.parse(localStorage.getItem('users'));
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        // Create session
        localStorage.setItem('currentUser', JSON.stringify(user));
        // Redirect to secure page
        window.location.href = 'secure.html';
    } else {
        errorDiv.textContent = 'Invalid email or password.';
    }
}

// Check Authentication for Secure Page
function checkAuth() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    if (!currentUser) {
        // Not logged in, redirect to login page
        window.location.href = 'index.html';
    } else {
        // Update welcome message
        const welcomeMessage = document.getElementById('welcome-message');
        if (welcomeMessage) {
            welcomeMessage.textContent = `Welcome back, ${currentUser.name}!`;
        }
        
        // Update last login time
        const lastLogin = document.getElementById('last-login');
        if(lastLogin) {
            const now = new Date();
            lastLogin.textContent = now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        }
    }
}

// Handle Logout
function handleLogout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}
