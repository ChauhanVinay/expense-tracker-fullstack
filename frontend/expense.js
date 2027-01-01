const API_URL = 'http://localhost:3000/expense';
const AI_API_URL = 'http://localhost:3000/ai';
const expenseForm = document.getElementById('expense-form');
const expenseList = document.getElementById('expense-list');
const paginationContainer = document.getElementById('pagination-container');
const itemsPerPageSelect = document.getElementById('items-per-page');
const logoutBtn = document.getElementById('logout-btn');
const welcomeText = document.getElementById('welcome-text');
const descriptionInput = document.getElementById('description');
const categorySelect = document.getElementById('category');
const aiSuggestBtn = document.getElementById('ai-suggest-btn');
const aiStatus = document.getElementById('ai-status');
const aiInsightsBtn = document.getElementById('ai-insights-btn');
const aiInsightsText = document.getElementById('ai-insights-text');
const token = localStorage.getItem('token');

// Dynamic pagination state persisted in localStorage
let itemsPerPage = parseInt(localStorage.getItem('expensesPerPage'), 10) || 10;
let currentPage = 1;

if (!token) {
  window.location.href = 'login.html';
}

function getAuthHeader() {
  return { headers: { Authorization: localStorage.getItem('token') } };
}

const userName = localStorage.getItem('userName');
if (userName) {
  welcomeText.textContent = `Welcome, ${userName}`;
}

// Sync dropdown with saved preference & listen for changes
if (itemsPerPageSelect) {
  itemsPerPageSelect.value = String(itemsPerPage);
  itemsPerPageSelect.addEventListener('change', async () => {
    itemsPerPage = parseInt(itemsPerPageSelect.value, 10) || 10;
    localStorage.setItem('expensesPerPage', String(itemsPerPage));
    await loadExpenses(1);
  });
}

function renderPagination({
  currentPage: page,
  hasNextPage,
  nextPage,
  hasPreviousPage,
  previousPage,
  lastPage,
  totalItems,
}) {
  if (!paginationContainer) return;
  paginationContainer.innerHTML = '';

  if (totalItems === 0) return;

  const makeBtn = (label, targetPage, isActive = false) => {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.style.padding = '6px 12px';
    btn.style.borderRadius = '4px';
    btn.style.border = '1px solid #cfd8dc';
    btn.style.cursor = 'pointer';
    btn.style.fontWeight = isActive ? '700' : '500';
    btn.style.backgroundColor = isActive ? '#00796b' : '#ffffff';
    btn.style.color = isActive ? '#ffffff' : '#263238';
    btn.addEventListener('click', () => loadExpenses(targetPage));
    return btn;
  };

  if (hasPreviousPage) {
    paginationContainer.appendChild(makeBtn('← Prev', previousPage));
  }

  paginationContainer.appendChild(makeBtn(`${page}`, page, true));

  if (hasNextPage) {
    paginationContainer.appendChild(makeBtn('Next →', nextPage));
  }

  if (lastPage > 1 && page !== lastPage) {
    paginationContainer.appendChild(makeBtn(`Last (${lastPage})`, lastPage));
  }

  const info = document.createElement('span');
  info.style.fontSize = '0.85rem';
  info.style.color = '#607d8b';
  info.style.marginLeft = '6px';
  info.textContent = `Page ${page} of ${lastPage} (${totalItems} total)`;
  paginationContainer.appendChild(info);
}

async function loadExpenses(page = 1) {
  try {
    currentPage = Math.max(1, page);
    const res = await axios.get(
      `${API_URL}/get-expenses?page=${currentPage}&limit=${itemsPerPage}`,
      getAuthHeader()
    );

    // Edge case: if user deleted the last item on the current page, step back to the new last page
    if (
      res.data.expenses.length === 0 &&
      res.data.totalItems > 0 &&
      currentPage > res.data.lastPage
    ) {
      return loadExpenses(res.data.lastPage);
    }

    expenseList.innerHTML = '';
    res.data.expenses.forEach((expense) => renderExpense(expense));
    renderPagination(res.data);
  } catch (err) {
    console.error('Error fetching expenses:', err);
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('userName');
      window.location.href = 'login.html';
    }
  }
}

// Parse JWT helper
function parseJwt(tokenStr) {
  const base64Url = tokenStr.split('.')[1];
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

const downloadBtn = document.getElementById('download-report-btn');
  if (downloadBtn) {
    downloadBtn.disabled = false;
    downloadBtn.style.backgroundColor = '#2e7d32';
    downloadBtn.style.opacity = '1';
    downloadBtn.style.cursor = 'pointer';
    downloadBtn.onclick = async () => {
      try {
        const res = await axios.get(
          `${API_URL}/get-expenses?page=1&limit=1000`,
          getAuthHeader()
        );
        const expenses = res.data.expenses || [];

        if (expenses.length === 0) {
          alert('No expenses to download yet.');
          return;
        }

        const headers = ['Date', 'Amount (INR)', 'Category', 'Description'];
        const csvLines = [headers.join(',')];

        expenses.forEach((e) => {
          const date = e.createdAt ? new Date(e.createdAt).toISOString().split('T')[0] : '';
          const safeDesc = `"${String(e.description || '').replace(/"/g, '""')}"`;
          csvLines.push([date, e.amount, e.category, safeDesc].join(','));
        });

        const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'expenses.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error('Download expenses failed:', err);
        alert('Failed to download expenses.');
      }
    };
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
        const res = await axios.get(
          'http://localhost:3000/premium/showleaderboard',
          getAuthHeader()
        );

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
 info.textContent = `₹${expense.amount} - ${expense.category} - ${expense.description}${expense.note ? ` (Note: ${expense.note})` : ''}`;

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
      await axios.delete(`${API_URL}/delete-expense/${expense.id}`, getAuthHeader());
      await loadExpenses(currentPage);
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
  const decodedToken = parseJwt(token);
  if (decodedToken.isPremiumUser) {
    showPremiumUserUI();
  }
  await loadExpenses(1);
});

// Add new expense
expenseForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const amount = document.getElementById('amount').value.trim();
  const description = descriptionInput.value.trim();
  const category = categorySelect.value;
  const note = document.getElementById('note').value.trim();
  try {
    await axios.post(
      `${API_URL}/add-expense`,
      {
        amount,
        description,
        category,
        note,
      },
      getAuthHeader()
    );

    await loadExpenses(1);
    expenseForm.reset();
    if (aiStatus) {
      aiStatus.textContent = '';
    }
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
      const res = await axios.get(
        'http://localhost:3000/purchase/premiummembership',
        getAuthHeader()
      );
      const { orderId, paymentSessionId } = res.data;

      const checkoutOptions = {
        paymentSessionId,
        redirectTarget: '_modal',
      };

      await cashfree.checkout(checkoutOptions);

      const verifyRes = await axios.post(
        'http://localhost:3000/purchase/updatetransactionstatus',
        { orderId },
        getAuthHeader()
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

// AI Auto-Categorization
async function autoSuggestCategory() {
  const description = descriptionInput.value.trim();
  if (!description) return;

  aiStatus.textContent = 'AI is choosing a category...';
  try {
    const res = await axios.post(
      `${AI_API_URL}/suggest-category`,
      { description },
      getAuthHeader()
    );
    categorySelect.value = res.data.category;
    aiStatus.textContent = `AI suggested: ${res.data.category}`;
  } catch (err) {
    console.error('AI suggest error:', err);
    aiStatus.textContent = 'Could not auto-suggest category.';
  }
}

if (aiSuggestBtn) {
  aiSuggestBtn.addEventListener('click', autoSuggestCategory);
}

if (descriptionInput) {
  descriptionInput.addEventListener('blur', autoSuggestCategory);
}

// Bonus AI feature: Spending Insights
if (aiInsightsBtn) {
  aiInsightsBtn.addEventListener('click', async () => {
    aiInsightsText.textContent = 'Analyzing your expenses...';
    try {
      const res = await axios.get(`${AI_API_URL}/insights`, getAuthHeader());
      aiInsightsText.textContent = res.data.insight;
    } catch (err) {
      console.error('AI insights error:', err);
      aiInsightsText.textContent = 'Failed to load AI insights.';
    }
  });
}