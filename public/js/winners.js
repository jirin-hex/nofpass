(() => {
  const rows = document.getElementById('winnerRows');
  if (!rows) return;
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const loadWinners = async () => {
    rows.innerHTML = '<tr><td colspan="5" class="empty-state">Loading winners…</td></tr>';
    try {
      const response = await fetch('/api/raffle/winners');
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not load winners.');
      document.getElementById('winnerCount').textContent = `${data.count} winner${data.count === 1 ? '' : 's'} recorded`;
      if (!data.winners.length) {
        rows.innerHTML = '<tr><td colspan="5" class="empty-state"><strong>No winners yet</strong>Winners will appear here after the first successful draw.</td></tr>';
        return;
      }
      rows.innerHTML = data.winners.map((winner, index) => {
        const name = winner.attendee?.fullName || 'Attendee record unavailable';
        const phone = winner.attendee?.phone || '—';
        const date = new Date(winner.drawnAt).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
        return `<tr><td>${index + 1}</td><td><div class="td-main">${escapeHtml(name)}</div></td><td><span class="code-pill">${escapeHtml(winner.uniqueCode)}</span></td><td>${escapeHtml(phone)}</td><td>${escapeHtml(date)}</td></tr>`;
      }).join('');
    } catch (error) {
      rows.innerHTML = `<tr><td colspan="5" class="empty-state">${escapeHtml(error.message)}</td></tr>`;
    }
  };
  document.getElementById('refreshWinners').addEventListener('click', loadWinners);
  loadWinners();
})();
