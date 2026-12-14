const signupForm = document.getElementById('signup-form');
const messageEl = document.getElementById('message');

signupForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();

  if (!name || !email || !password) {
    messageEl.style.color = '#e53935';
    messageEl.textContent = 'Please fill in all fields.';
    return;
  }



  //  (Backend Integration):
  try {
    const response = await axios.post('http://localhost:3000/user/signup', {
      name,
      email,
      password,
    });

    if (response.status === 201) {
      messageEl.style.color = '#2e7d32';
      messageEl.textContent = response.data.message || 'Signup successful!';
      signupForm.reset();
    }
  } catch (err) {
    messageEl.style.color = '#e53935';
    messageEl.textContent = err.response?.data?.message || 'Signup failed.';
  }
});