const loginForm = document.getElementById('login-form');
const messageEl = document.getElementById('message');
const forgotPasswordBtn = document.getElementById('forgot-password-btn');
const forgotPasswordForm = document.getElementById('forgot-password-form');
const forgotPasswordMsg = document.getElementById('forgot-password-msg');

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

if (forgotPasswordBtn && forgotPasswordForm) {
  forgotPasswordBtn.addEventListener('click', () => {
    const isHidden = forgotPasswordForm.style.display === 'none';
    forgotPasswordForm.style.display = isHidden ? 'block' : 'none';
    if (forgotPasswordMsg) forgotPasswordMsg.textContent = '';
  });

  forgotPasswordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = document.getElementById('forgot-email').value.trim();
    forgotPasswordMsg.textContent = 'Sending email...';

    try {
      const res = await axios.post('http://localhost:3000/password/forgotpassword', {
        email,
      });
      forgotPasswordMsg.style.color = '#00796b';
      forgotPasswordMsg.textContent = res.data.message || 'Email sent!';
      forgotPasswordForm.reset();
    } catch (err) {
      console.error('Forgot password error:', err);
      forgotPasswordMsg.style.color = '#e53935';
      forgotPasswordMsg.textContent =
        err.response?.data?.message || 'Failed to send reset email.';
    }
  });
}