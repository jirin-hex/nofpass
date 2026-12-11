(() => {
  const form = document.getElementById('registrationForm');
  if (!form) return;
  const button = document.getElementById('registerButton');
  const notice = document.getElementById('formNotice');
  const showNotice = (message, type = 'error') => {
    notice.textContent = message;
    notice.className = `notice show ${type}`;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    notice.className = 'notice';
    const payload = {
      fullName: form.fullName.value.trim(),
      phone: form.phone.value.trim(),
      email: form.email.value.trim()
    };
    if (!payload.fullName || !payload.phone) {
      showNotice('Please enter your full name and phone number.');
      return;
    }

    button.disabled = true;
    button.textContent = 'Completing registration…';
    try {
      const response = await fetch('/api/attendees/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Registration could not be completed.');
      if (!data.confirmationToken) throw new Error('Your registration was saved, but the confirmation link could not be created. Please contact the event desk with your details.');
      window.location.href = `/registration/confirmation?token=${encodeURIComponent(data.confirmationToken)}`;
    } catch (error) {
      showNotice(error.message || 'Something went wrong. Please try again.');
      button.disabled = false;
      button.innerHTML = 'Complete registration <span aria-hidden="true">↗</span>';
    }
  });
})();
