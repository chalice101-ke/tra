const signupForm = document.getElementById('signupForm');
const loginForm = document.getElementById('loginForm');
const depositForm = document.getElementById('depositForm');
const welcomeName = document.getElementById('welcomeName');
const balanceValue = document.getElementById('balanceValue');
const logoutBtn = document.getElementById('logoutBtn');

const apiBase = 'http://localhost:4000/api';

function getCurrentUser() {
  return JSON.parse(localStorage.getItem('chaliceFxUser') || 'null');
}

function saveCurrentUser(user) {
  localStorage.setItem('chaliceFxUser', JSON.stringify(user));
}

async function signup(payload) {
  try {
    const response = await fetch(`${apiBase}/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (err) {
    console.error('Signup network error', err);
    return { error: 'Network error — could not reach server.' };
  }
}

async function login(payload) {
  try {
    const response = await fetch(`${apiBase}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (err) {
    console.error('Login network error', err);
    return { error: 'Network error — could not reach server.' };
  }
}

async function deposit(id, amount) {
  const response = await fetch(`${apiBase}/deposit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, amount }),
  });
  return response.json();
}

if (signupForm) {
  signupForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(signupForm);
    const payload = {
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
      deposit: Number(formData.get('deposit')) || 1000,
    };
    const result = await signup(payload);
    if (result.error) {
      alert(result.error);
      return;
    }
    saveCurrentUser(result.user);
    window.location.href = 'dashboard.html';
  });
}

if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const payload = {
      email: formData.get('loginEmail'),
      password: formData.get('loginPassword'),
    };
    const result = await login(payload);
    if (result.error) {
      alert(result.error);
      return;
    }
    saveCurrentUser(result.user);
    window.location.href = 'dashboard.html';
  });
}

if (depositForm && balanceValue) {
  depositForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const amount = Number(document.getElementById('depositAmount').value);
    if (amount > 0) {
      const user = getCurrentUser();
      if (!user) {
        window.location.href = 'login.html';
        return;
      }
      const result = await deposit(user.id, amount);
      if (result.error) {
        alert(result.error);
        return;
      }
      user.balance = result.balance;
      saveCurrentUser(user);
      balanceValue.textContent = `$${result.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      document.getElementById('depositAmount').value = '';
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('chaliceFxUser');
    window.location.href = 'login.html';
  });
}

if (welcomeName && balanceValue) {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
  } else {
    welcomeName.textContent = `Welcome back, ${user.name}`;
    balanceValue.textContent = `$${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}

const currentPage = window.location.pathname.split('/').pop().toLowerCase();
if ((currentPage === 'index.html' || currentPage === '') && !getCurrentUser()) {
  window.location.href = 'login.html';
}

// --- Quick trade widget interactions ---
const tradeAmountInput = document.getElementById('tradeAmount');
const amtInc = document.getElementById('amtInc');
const amtDec = document.getElementById('amtDec');
const buyBtn = document.getElementById('buyBtn');
const sellBtn = document.getElementById('sellBtn');

if (amtInc && tradeAmountInput) {
  amtInc.addEventListener('click', () => {
    const step = Number(tradeAmountInput.step) || 50;
    tradeAmountInput.value = Number(tradeAmountInput.value || 0) + step;
  });
}

if (amtDec && tradeAmountInput) {
  amtDec.addEventListener('click', () => {
    const step = Number(tradeAmountInput.step) || 50;
    const min = Number(tradeAmountInput.min) || 1;
    tradeAmountInput.value = Math.max(min, Number(tradeAmountInput.value || 0) - step);
  });
}

async function placeTrade(side) {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  const amount = Number(tradeAmountInput.value || 0);
  if (amount <= 0) {
    alert('Please enter a valid amount');
    return;
  }
  try {
    const res = await fetch(`${apiBase}/trade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: user.id, symbol: 'EUR/USD', side, amount }),
    });
    const result = await res.json();
    if (result.error) {
      alert(result.error);
      return;
    }
    if (result.balance !== undefined) {
      user.balance = result.balance;
      saveCurrentUser(user);
      if (balanceValue) {
        balanceValue.textContent = `$${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      }
    }
    alert(`${side.toUpperCase()} order placed for ${amount}`);
  } catch (err) {
    alert('Failed to place trade — try again.');
    console.error(err);
  }
}

if (buyBtn) buyBtn.addEventListener('click', () => placeTrade('buy'));
if (sellBtn) sellBtn.addEventListener('click', () => placeTrade('sell'));
