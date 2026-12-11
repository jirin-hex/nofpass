(() => {
  const isLoginPage = window.location.pathname === '/admin/login';
  if (isLoginPage) return;

  const signOut = document.getElementById('logoutButton');
  fetch('/api/admin/me', { credentials: 'same-origin' })
    .then(async (response) => {
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return null;
      }
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error('Unable to verify administrator session.');
      return data;
    })
    .then((data) => {
      if (!data) return;
      const username = document.getElementById('adminUsername');
      if (username) username.textContent = data.admin.username;
      document.body.dataset.adminReady = 'true';
    })
    .catch(() => window.location.replace('/admin/login'));

  if (signOut) {
    signOut.addEventListener('click', async () => {
      signOut.disabled = true;
      try {
        await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
      } finally {
        window.location.replace('/admin/login');
      }
    });
  }
})();
