// ===== AUTH SYSTEM =====
// Users stored in localStorage as: { username: { passwordHash, bestScore } }

let currentUser = null;

function hashPassword(password) {
  // Simple deterministic hash for client-side storage
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return hash.toString(16);
}

function getUsers() {
  return JSON.parse(localStorage.getItem('flappy_users') || '{}');
}

function saveUsers(users) {
  localStorage.setItem('flappy_users', JSON.stringify(users));
}

function showTab(tab) {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const tabLogin = document.getElementById('tab-login');
  const tabReg = document.getElementById('tab-register');

  if (tab === 'login') {
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    tabLogin.classList.add('active');
    tabReg.classList.remove('active');
  } else {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    tabLogin.classList.remove('active');
    tabReg.classList.add('active');
  }
}

function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');

  const users = getUsers();

  if (!users[username]) {
    errorEl.textContent = 'שם המשתמש לא קיים';
    return;
  }

  if (users[username].passwordHash !== hashPassword(password)) {
    errorEl.textContent = 'סיסמה שגויה';
    return;
  }

  errorEl.textContent = '';
  currentUser = username;
  enterGame();
}

function handleRegister(e) {
  e.preventDefault();
  const username = document.getElementById('reg-username').value.trim();
  const password = document.getElementById('reg-password').value;
  const confirm = document.getElementById('reg-confirm').value;
  const errorEl = document.getElementById('reg-error');
  const successEl = document.getElementById('reg-success');

  errorEl.textContent = '';
  successEl.textContent = '';

  if (username.length < 2) {
    errorEl.textContent = 'שם המשתמש חייב להכיל לפחות 2 תווים';
    return;
  }

  if (password.length < 4) {
    errorEl.textContent = 'הסיסמה חייבת להכיל לפחות 4 תווים';
    return;
  }

  if (password !== confirm) {
    errorEl.textContent = 'הסיסמאות אינן תואמות';
    return;
  }

  const users = getUsers();

  if (users[username]) {
    errorEl.textContent = 'שם המשתמש כבר קיים';
    return;
  }

  users[username] = { passwordHash: hashPassword(password), bestScore: 0 };
  saveUsers(users);

  successEl.textContent = 'נרשמת בהצלחה! עובר לכניסה...';
  setTimeout(() => {
    currentUser = username;
    enterGame();
  }, 1000);
}

function enterGame() {
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'flex';

  const users = getUsers();
  const best = users[currentUser]?.bestScore || 0;

  document.getElementById('user-greeting').textContent = `שלום, ${currentUser}! 🐦`;
  document.getElementById('header-best').textContent = `שיא: ${best}`;

  initGame();
}

function logout() {
  currentUser = null;
  stopGame();
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('login-form').reset();
  document.getElementById('register-form').reset();
  document.getElementById('login-error').textContent = '';
  document.getElementById('reg-error').textContent = '';
  document.getElementById('reg-success').textContent = '';
  showTab('login');
}

function getUserBest() {
  const users = getUsers();
  return users[currentUser]?.bestScore || 0;
}

function saveUserBest(score) {
  const users = getUsers();
  if (!users[currentUser]) return;
  if (score > (users[currentUser].bestScore || 0)) {
    users[currentUser].bestScore = score;
    saveUsers(users);
    document.getElementById('header-best').textContent = `שיא: ${score}`;
  }
}
