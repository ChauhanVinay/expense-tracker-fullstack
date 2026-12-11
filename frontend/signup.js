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

  const userDetails = { name, email, password };
  console.log('Signup Payload Ready:', userDetails);

  // Ready for the next task (Backend Integration):
  // try {
  //   const response = await axios.post('http://localhost:3000/user/signup', userDetails);
  //   if (response.status === 201) {
  //     messageEl.style.color = '#2e7d32';
  //     messageEl.textContent = 'Signup successful!';
  //     signupForm.reset();
  //   }
  // } catch (err) {
  //   messageEl.style.color = '#e53935';
  //   messageEl.textContent = err.response?.data?.message || 'Signup failed.';
  // }

  messageEl.style.color = '#2e7d32';
  messageEl.textContent = `Signup data captured for ${name}!`;
  signupForm.reset();
});