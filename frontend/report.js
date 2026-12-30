const token = localStorage.getItem('token');
if (!token) {
  window.location.href = 'login.html';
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

// Check Premium status for Download button
const decoded = parseJwt(token);
const isPremium = Boolean(decoded.isPremiumUser);
const downloadBtn = document.getElementById('download-btn');
const premiumNotice = document.getElementById('premium-notice');

if (isPremium) {
  downloadBtn.disabled = false;
  downloadBtn.addEventListener('click', () => {
    alert('Frontend ready! Backend file download will be connected in the next task.');
  });
} else {
  downloadBtn.disabled = true;
  premiumNotice.style.display = 'block';
}

// Sample frontend data (will be replaced by backend API in the next task)
const reportData = {
  daily: [
    { period: '2026-12-30', description: 'Lunch at Domino\'s', category: 'Food', income: 0, expense: 350 },
    { period: '2026-12-30', description: 'Bike Petrol', category: 'Petrol', income: 0, expense: 500 },
    { period: '2026-12-30', description: 'Freelance Task', category: 'Salary', income: 2500, expense: 0 },
  ],
  weekly: [
    { period: 'Week 4 (Dec 22 - 28)', description: 'Weekly Summary', category: 'Mixed', income: 12000, expense: 4850 },
    { period: 'Week 5 (Dec 29 - 31)', description: 'Weekly Summary', category: 'Mixed', income: 2500, expense: 850 },
  ],
  monthly: [
    { period: 'November 2026', description: 'Monthly Summary', category: 'Salary & Expenses', income: 45000, expense: 19200 },
    { period: 'December 2026', description: 'Monthly Summary', category: 'Salary & Expenses', income: 48000, expense: 21500 },
  ],
};

const titles = {
  daily: 'Daily Transactions',
  weekly: 'Weekly Report',
  monthly: 'Monthly Report',
};

function renderReport(view) {
  const rows = reportData[view] || [];
  const tbody = document.getElementById('report-tbody');
  document.getElementById('table-title').textContent = titles[view];
  tbody.innerHTML = '';

  let totalIncome = 0;
  let totalExpense = 0;

  rows.forEach((item) => {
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

  const savings = totalIncome - totalExpense;
  document.getElementById('total-income').textContent = `₹${totalIncome}`;
  document.getElementById('total-expense').textContent = `₹${totalExpense}`;
  document.getElementById('total-savings').textContent = `₹${savings}`;
  document.getElementById('foot-income').innerHTML = `<strong>₹${totalIncome}</strong>`;
  document.getElementById('foot-expense').innerHTML = `<strong>₹${totalExpense}</strong>`;
}

// Wire up Daily / Weekly / Monthly buttons
document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderReport(btn.dataset.view);
  });
});

// Initial render
renderReport('daily');