const loginForm = document.getElementById('login-form');
const messageEl = document.getElementById('message');

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();

  if (!email || !password) {
    messageEl.style.color = '#e53935';
    messageEl.textContent = 'Please enter both email and password.';
    return;
  }

  const loginDetails = { email, password };
  console.log('Login Payload:', loginDetails);

  try {
    const response = await axios.post('http://localhost:3000/user/login', loginDetails);

    if (response.status === 200) {
     messageEl.style.color = '#2e7d32';
    messageEl.textContent = response.data.message;
   localStorage.setItem('token', response.data.token);
   if(response.data.user?.name) {
    localStorage.setItem('userName', response.data.user.name);
   }
   window.location.href = 'expense.html';

      // loginForm.reset();
    }
  } catch (err) {
    messageEl.style.color = '#e53935';
    messageEl.textContent =
      err.response?.data?.message || 'Login failed. Please check your credentials.';
  }
});