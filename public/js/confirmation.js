(() => {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  const nameNode = document.getElementById('attendeeName');
  const codeNode = document.getElementById('uniqueCode');
  const notice = document.getElementById('confirmationNotice');
  let attendee = null;

  const showError = (message) => {
    nameNode.textContent = 'We could not load your confirmation.';
    codeNode.textContent = '— — — —';
    notice.textContent = message;
    notice.className = 'notice show error';
  };

  if (!token) {
    showError('The confirmation link is incomplete. If you have your registration code, keep it safe. Otherwise, please contact the event registration desk.');
  } else {
    fetch(`/api/attendees/confirmation/${encodeURIComponent(token)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || 'Confirmation could not be found.');
        attendee = data.attendee;
        nameNode.textContent = attendee.fullName;
        codeNode.textContent = attendee.uniqueCode;
      })
      .catch((error) => showError(error.message));
  }

  document.getElementById('printButton').addEventListener('click', () => window.print());
  document.getElementById('shareButton').addEventListener('click', async () => {
    if (!attendee) return;
    const shareText = `I'm registered for Night of Feast '26!\nName: ${attendee.fullName}\nRegistration code: ${attendee.uniqueCode}`;
    try {
      if (navigator.share) await navigator.share({ title: "Night of Feast '26 registration", text: shareText });
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        notice.textContent = 'Your registration details have been copied.';
        notice.className = 'notice show success';
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        notice.textContent = 'Unable to share from this browser. You can take a screenshot of this confirmation.';
        notice.className = 'notice show error';
      }
    }
  });
})();
