(() => {
  const form = document.getElementById('loginForm');
  if (!form) return;
  const button = document.getElementById('loginButton');
  const notice = document.getElementById('loginNotice');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    notice.className = 'notice';
    button.disabled = true;
    button.textContent = 'Signing in…';
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: form.username.value.trim(), password: form.password.value })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Sign in failed.');
      window.location.href = '/admin';
    } catch (error) {
      notice.textContent = error.message || 'Unable to sign in.';
      notice.className = 'notice show error';
      button.disabled = false;
      button.innerHTML = 'Sign in <span>↗</span>';
    }
  });
})();
