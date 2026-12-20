const API_URL = 'http://localhost:3000/expense';
const expenseForm = document.getElementById('expense-form');
const expenseList = document.getElementById('expense-list');
const logoutBtn = document.getElementById('logout-btn');
const welcomeText = document.getElementById('welcome-text');
const token = localStorage.getItem('token');

if (!token) {
  window.location.href = 'login.html';
}

const authHeader = { headers: { Authorization: token } };

const userName = localStorage.getItem('userName');
if (userName) {
  welcomeText.textContent = `Welcome, ${userName}`;
}

// Parse JWT helper
function parseJwt(token) {
  const base64Url = token.split('.')[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
  return JSON.parse(jsonPayload);
}

// Show Premium UI + Leaderboard
function showPremiumUserUI() {
  const buyPremiumBtn = document.getElementById('buy-premium-btn');
  const premiumMsg = document.getElementById('premium-message');
  const leaderboardContainer = document.getElementById('leaderboard-container');

  if (buyPremiumBtn) {
    buyPremiumBtn.style.display = 'none';
  }

  if (premiumMsg) {
    premiumMsg.textContent = 'You are a premium user now';
  }

  // Avoid adding duplicate buttons on refresh/re-call
  if (leaderboardContainer && !document.getElementById('show-leaderboard-btn')) {
    const leaderboardBtn = document.createElement('button');
    leaderboardBtn.id = 'show-leaderboard-btn';
    leaderboardBtn.textContent = 'Show Leaderboard';
    leaderboardBtn.className = 'btn-primary';
    leaderboardBtn.style.backgroundColor = '#26a69a';
    leaderboardBtn.style.marginTop = '10px';

    const leaderboardList = document.createElement('ul');
    leaderboardList.id = 'leaderboard-list';
    leaderboardList.style.listStyle = 'none';
    leaderboardList.style.padding = '0';
    leaderboardList.style.marginTop = '10px';

    leaderboardBtn.addEventListener('click', async () => {
      try {
        const currentToken = localStorage.getItem('token');
        const res = await axios.get('http://localhost:3000/premium/showleaderboard', {
          headers: { Authorization: currentToken },
        });

        leaderboardList.innerHTML = '<h3>Leaderboard</h3>';
        res.data.forEach((userDetails) => {
          const li = document.createElement('li');
          li.style.padding = '6px 0';
          li.style.borderBottom = '1px solid #eceff1';
          li.textContent = `Name - ${userDetails.name} | Total Expense - ₹${userDetails.totalExpense || 0}`;
          leaderboardList.appendChild(li);
        });
      } catch (err) {
        console.error('Failed to load leaderboard:', err);
        alert(err.response?.data?.message || 'Failed to load leaderboard');
      }
    });

    leaderboardContainer.appendChild(leaderboardBtn);
    leaderboardContainer.appendChild(leaderboardList);
  }
}

function renderExpense(expense) {
  const li = document.createElement('li');
  li.id = `expense-${expense.id}`;
  li.style.display = 'flex';
  li.style.justifyContent = 'space-between';
  li.style.alignItems = 'center';
  li.style.padding = '10px 0';
  li.style.borderBottom = '1px solid #eceff1';
  li.style.fontSize = '0.9rem';

  const info = document.createElement('span');
  info.textContent = `₹${expense.amount} - ${expense.category} - ${expense.description}`;

  const deleteBtn = document.createElement('button');
  deleteBtn.textContent = 'Delete';
  deleteBtn.style.backgroundColor = '#e53935';
  deleteBtn.style.color = '#ffffff';
  deleteBtn.style.border = 'none';
  deleteBtn.style.borderRadius = '4px';
  deleteBtn.style.padding = '5px 10px';
  deleteBtn.style.cursor = 'pointer';

  deleteBtn.addEventListener('click', async () => {
    try {
      await axios.delete(`${API_URL}/delete-expense/${expense.id}`, authHeader);
      li.remove();
    } catch (err) {
      console.error('Delete failed:', err);
      alert('Failed to delete expense.');
    }
  });

  li.appendChild(info);
  li.appendChild(deleteBtn);
  expenseList.appendChild(li);
}

// Fetch old expenses & check premium status on page load / refresh
window.addEventListener('DOMContentLoaded', async () => {
  try {
    const decodedToken = parseJwt(token);
    if (decodedToken.isPremiumUser) {
      showPremiumUserUI();
    }

    const res = await axios.get(`${API_URL}/get-expenses`, authHeader);
    res.data.expenses.forEach((expense) => renderExpense(expense));
  } catch (err) {
    console.error('Error fetching expenses:', err);
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('userName');
      window.location.href = 'login.html';
    }
  }
});

// Add new expense
expenseForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const amount = document.getElementById('amount').value.trim();
  const description = document.getElementById('description').value.trim();
  const category = document.getElementById('category').value;

  try {
    const res = await axios.post(
      `${API_URL}/add-expense`,
      {
        amount,
        description,
        category,
      },
      authHeader
    );

    renderExpense(res.data.newExpense);
    expenseForm.reset();
  } catch (err) {
    console.error('Error adding expense:', err);
    alert(err.response?.data?.message || 'Failed to add expense.');
  }
});

// Logout
logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('token');
  localStorage.removeItem('userName');
  window.location.href = 'login.html';
});

// Cashfree Premium Membership
const cashfree = Cashfree({ mode: 'sandbox' });
const buyPremiumBtn = document.getElementById('buy-premium-btn');

if (buyPremiumBtn) {
  buyPremiumBtn.addEventListener('click', async () => {
    try {
      const res = await axios.get('http://localhost:3000/purchase/premiummembership', authHeader);
      const { orderId, paymentSessionId } = res.data;

      const checkoutOptions = {
        paymentSessionId,
        redirectTarget: '_modal',
      };

      await cashfree.checkout(checkoutOptions);

      // Verify payment status with backend (marks SUCCESSFUL or FAILED)
      const verifyRes = await axios.post(
        'http://localhost:3000/purchase/updatetransactionstatus',
        { orderId },
        authHeader
      );

      if (verifyRes.data.success) {
        alert('Transaction successful! You are now a Premium User.');
        localStorage.setItem('token', verifyRes.data.token);
        showPremiumUserUI();
      } else {
        alert('TRANSACTION FAILED');
      }
    } catch (err) {
      console.error('Payment Error:', err);
      alert('TRANSACTION FAILED');
    }
  });
}