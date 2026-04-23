// ===== IN-MEMORY + localStorage DUAL STORAGE =====
var _memUsers = {};
var _memCurrentEmail = '';
var _memCurrentName  = '';

(function initStorage() {
    try {
        var stored = localStorage.getItem('skill2intern_users');
        if (stored) _memUsers = JSON.parse(stored);
        _memCurrentEmail = localStorage.getItem('skill2intern_current_email') || '';
        _memCurrentName  = localStorage.getItem('skill2intern_current')       || '';
    } catch(e) {
        console.warn('localStorage not available, using memory only');
    }
})();

function getUsers() { return _memUsers; }
function saveUsers(users) {
    _memUsers = users;
    try { localStorage.setItem('skill2intern_users', JSON.stringify(users)); } catch(e) {}
}
function getCurrentEmail() { return _memCurrentEmail; }
function setCurrentUser(email, name) {
    _memCurrentEmail = email;
    _memCurrentName  = name;
    try {
        localStorage.setItem('skill2intern_current_email', email);
        localStorage.setItem('skill2intern_current', name);
    } catch(e) {}
    showUserBar(name, email);
}

// ===== MODAL HELPERS =====
function openModal(id) {
    var el = document.getElementById(id);
    if (el) { el.classList.add('active'); document.body.style.overflow = 'hidden'; }
}
function closeModal(id) {
    var el = document.getElementById(id);
    if (el) { el.classList.remove('active'); document.body.style.overflow = ''; }
}
function closeModalOutside(event, id) {
    if (event.target.id === id) closeModal(id);
}
function switchModal(fromId, toId) {
    closeModal(fromId);
    setTimeout(function() { openModal(toId); }, 200);
}

// ===== USER BAR =====
function showUserBar(name, email) {
    var dispName = document.getElementById('user-display-name');
    var userBar  = document.getElementById('user-bar');
    var btnLogin = document.querySelector('.btn-login');
    var btnReg   = document.querySelector('.btn-register');
    if (dispName) dispName.textContent = name.charAt(0).toUpperCase();
    if (userBar)  userBar.classList.remove('hidden');
    if (btnLogin) btnLogin.classList.add('hidden');
    if (btnReg)   btnReg.classList.add('hidden');
}

// ===== LOGOUT — FIXED =====
function handleLogout() {
    _memCurrentEmail = '';
    _memCurrentName  = '';
    try {
        localStorage.removeItem('skill2intern_current_email');
        localStorage.removeItem('skill2intern_current');
    } catch(e) {}
    var userBar  = document.getElementById('user-bar');
    var btnLogin = document.querySelector('.btn-login');
    var btnReg   = document.querySelector('.btn-register');
    if (userBar)  userBar.classList.add('hidden');
    if (btnLogin) btnLogin.classList.remove('hidden');
    if (btnReg)   btnReg.classList.remove('hidden');
}

// ===== REGISTER =====
function handleRegister() {
    var name    = document.getElementById('reg-name').value.trim();
    var email   = document.getElementById('reg-email').value.trim().toLowerCase();
    var pass    = document.getElementById('reg-password').value;
    var confirm = document.getElementById('reg-confirm').value;
    var edu     = document.getElementById('reg-education').value;
    var msg     = document.getElementById('reg-msg');

    if (!name || !email || !pass || !confirm || !edu) { showMsg(msg, 'Please fill in all fields.', 'error'); return; }
    if (!/\S+@\S+\.\S+/.test(email)) { showMsg(msg, 'Please enter a valid email.', 'error'); return; }
    if (pass.length < 6) { showMsg(msg, 'Password must be at least 6 characters.', 'error'); return; }
    if (pass !== confirm) { showMsg(msg, 'Passwords do not match.', 'error'); return; }

    var users = getUsers();
    if (users[email]) { showMsg(msg, 'Account already exists.', 'error'); return; }
    users[email] = {
        name: name, email: email, password: btoa(pass), education: edu,
        joinDate: new Date().toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' }),
        skills: '', location: ''
    };
    saveUsers(users);
    showMsg(msg, '✅ Account created! Logging you in...', 'success');
    setTimeout(function() { closeModal('registerModal'); setCurrentUser(email, name); msg.textContent = ''; }, 1200);
}

// ===== LOGIN =====
function handleLogin() {
    var email = document.getElementById('login-email').value.trim().toLowerCase();
    var pass  = document.getElementById('login-password').value;
    var msg   = document.getElementById('login-msg');
    if (!email || !pass) { showMsg(msg, 'Please enter email and password.', 'error'); return; }
    var users = getUsers();
    var user  = users[email];
    if (!user || atob(user.password) !== pass) { showMsg(msg, 'Invalid email or password.', 'error'); return; }
    showMsg(msg, '✅ Login successful!', 'success');
    setTimeout(function() { closeModal('loginModal'); setCurrentUser(email, user.name); msg.textContent = ''; }, 900);
}

// ===== PROFILE MODAL — FIXED =====
function openProfile() {
    var email = getCurrentEmail();
    if (!email) { openModal('loginModal'); return; }
    var users = getUsers();
    var user  = users[email];
    if (!user) return;

    var el;
    el = document.getElementById('profile-name');   if(el) el.textContent = user.name;
    el = document.getElementById('profile-email');  if(el) el.textContent = user.email;
    el = document.getElementById('profile-edu');    if(el) el.textContent = user.education;
    el = document.getElementById('profile-join');   if(el) el.textContent = user.joinDate || 'N/A';
    el = document.getElementById('profile-avatar-letter'); if(el) el.textContent = user.name.charAt(0).toUpperCase();
    el = document.getElementById('profile-skills-input');  if(el) el.value = user.skills   || '';
    el = document.getElementById('profile-location-input');if(el) el.value = user.location || '';

    openModal('profileModal');
}

function saveProfile() {
    var email = getCurrentEmail();
    if (!email) return;
    var users = getUsers();
    var sEl = document.getElementById('profile-skills-input');
    var lEl = document.getElementById('profile-location-input');
    if (users[email]) {
        users[email].skills   = sEl   ? sEl.value.trim()   : '';
        users[email].location = lEl   ? lEl.value.trim()   : '';
        saveUsers(users);
    }
    showMsg(document.getElementById('profile-msg'), '✅ Profile saved!', 'success');
    setTimeout(function() { var m=document.getElementById('profile-msg'); if(m) m.textContent=''; }, 2000);
}

function showMsg(el, text, type) {
    if (el) { el.textContent = text; el.className = 'modal-message ' + type; }
}

// ===== ON LOAD =====
window.addEventListener('DOMContentLoaded', function() {
    if (_memCurrentEmail && _memCurrentName) showUserBar(_memCurrentName, _memCurrentEmail);
});
