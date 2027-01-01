const API_URL = 'http://localhost:3000/expense';
const token = localStorage.getItem('token');

if (!token) {
  window.location.href = 'login.html';
}

function getAuthHeader() {
  return { headers: { Authorization: localStorage.getItem('token') } };
}

function parseJwt(tokenStr) {
  try {
    const base64Url = tokenStr.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return {};
  }
}

const decoded = parseJwt(token);
const isPremium = Boolean(decoded.isPremiumUser);
const downloadBtn = document.getElementById('download-btn');
const premiumNotice = document.getElementById('premium-notice');

let allExpenses = [];
let currentView = 'daily';
let currentRows = [];

const titles = {
  daily: 'Daily Transactions',
  weekly: 'Weekly Report',
  monthly: 'Monthly Report',
};

// Format date as YYYY-MM-DD
function formatDate(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'Unknown Date';
  return d.toISOString().split('T')[0];
}

// Get week range label for weekly grouping
function getWeekLabel(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'Unknown Week';
  const day = d.getDay(); // 0 (Sun) - 6 (Sat)
  const diffToMonday = d.getDate() - day + (day === 0 ? -6 : 1);
  const start = new Date(d);
  start.setDate(diffToMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return `${formatDate(start)} to ${formatDate(end)}`;
}

// Get Month Year label for monthly grouping
function getMonthLabel(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'Unknown Month';
  return d.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
}

// Build Daily / Weekly / Monthly rows from real expenses
function buildRows(view) {
  if (view === 'daily') {
    return allExpenses.map((e) => {
      const isIncome = e.category === 'Salary';
      const amt = Number(e.amount) || 0;
      return {
        period: formatDate(e.createdAt),
        description: e.description || '-',
        category: e.category || 'Other',
        income: isIncome ? amt : 0,
        expense: isIncome ? 0 : amt,
      };
    });
  }

  // Group by week or month
  const grouped = {};
  allExpenses.forEach((e) => {
    const key = view === 'weekly' ? getWeekLabel(e.createdAt) : getMonthLabel(e.createdAt);
    if (!grouped[key]) {
      grouped[key] = {
        period: key,
        description: view === 'weekly' ? 'Weekly Summary' : 'Monthly Summary',
        category: 'Mixed',
        income: 0,
        expense: 0,
      };
    }
    const amt = Number(e.amount) || 0;
    if (e.category === 'Salary') {
      grouped[key].income += amt;
    } else {
      grouped[key].expense += amt;
    }
  });

  return Object.values(grouped);
}

function renderReport(view) {
  currentView = view;
  currentRows = buildRows(view);

  const tbody = document.getElementById('report-tbody');
  document.getElementById('table-title').textContent = titles[view];
  tbody.innerHTML = '';

  let totalIncome = 0;
  let totalExpense = 0;

  if (currentRows.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; color: #607d8b; padding: 20px;">
          No transactions found yet. Add some expenses on your dashboard!
        </td>
      </tr>
    `;
  } else {
    currentRows.forEach((item) => {
      totalIncome += item.income;
      totalExpense += item.expense;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.period}</td>
        <td>${item.description}</td>
        <td>${item.category}</td>
        <td class="income-text">${item.income > 0 ? `₹${item.income}` : '-'}</td>
        <td class="expense-text">${item.expense > 0 ? `₹${item.expense}` : '-'}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  const savings = totalIncome - totalExpense;
  document.getElementById('total-income').textContent = `₹${totalIncome}`;
  document.getElementById('total-expense').textContent = `₹${totalExpense}`;
  document.getElementById('total-savings').textContent = `₹${savings}`;
  document.getElementById('foot-income').innerHTML = `<strong>₹${totalIncome}</strong>`;
  document.getElementById('foot-expense').innerHTML = `<strong>₹${totalExpense}</strong>`;
}

// Download current report as CSV
function downloadCSV() {
  if (!currentRows.length) {
    alert('No expenses to download yet.');
    return;
  }

  const headers = ['Date / Period', 'Description', 'Category', 'Income (INR)', 'Expense (INR)'];
  const csvLines = [headers.join(',')];

  currentRows.forEach((row) => {
    const safeDesc = `"${String(row.description).replace(/"/g, '""')}"`;
    const safePeriod = `"${String(row.period).replace(/"/g, '""')}"`;
    csvLines.push([safePeriod, safeDesc, row.category, row.income, row.expense].join(','));
  });

  const csvContent = csvLines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `expense-report-${currentView}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Enable Download button only for Premium users
if (isPremium) {
  downloadBtn.disabled = false;
  downloadBtn.addEventListener('click', downloadCSV);
} else {
  downloadBtn.disabled = true;
  premiumNotice.style.display = 'block';
}

// Wire up Daily / Weekly / Monthly buttons
document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderReport(btn.dataset.view);
  });
});

// Fetch all real expenses from backend (high limit so report covers everything)
async function loadReportData() {
  try {
    const res = await axios.get(`${API_URL}/get-expenses?page=1&limit=1000`, getAuthHeader());
    allExpenses = res.data.expenses || [];
    renderReport(currentView);
  } catch (err) {
    console.error('Failed to load report data:', err);
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('userName');
      window.location.href = 'login.html';
    }
  }
}

loadReportData();