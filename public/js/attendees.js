(() => {
  const rows = document.getElementById('attendeeRows');
  if (!rows) return;
  const pageSize = 20;
  let currentPage = 1;
  let totalPages = 1;
  let search = '';
  let searchTimer;
  const notice = document.getElementById('addNotice');
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const dateText = (value) => new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  const loadAttendees = async () => {
    rows.innerHTML = '<tr><td colspan="6" class="empty-state">Loading attendees…</td></tr>';
    try {
      const params = new URLSearchParams({ page: String(currentPage), limit: String(pageSize), search });
      const response = await fetch(`/api/dashboard/attendees?${params}`);
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Unable to load attendees.');
      totalPages = Math.max(1, data.pagination.totalPages);
      document.getElementById('attendeeCount').textContent = `${data.pagination.total.toLocaleString()} attendee${data.pagination.total === 1 ? '' : 's'} found`;
      document.getElementById('paginationInfo').textContent = `Page ${data.pagination.page} of ${totalPages}`;
      document.getElementById('previousPage').disabled = currentPage <= 1;
      document.getElementById('nextPage').disabled = currentPage >= totalPages;
      if (!data.attendees.length) {
        rows.innerHTML = '<tr><td colspan="6" class="empty-state"><strong>No attendees found</strong>Try a different search or register a new attendee.</td></tr>';
        return;
      }
      rows.innerHTML = data.attendees.map((person) => `<tr>
        <td><div class="td-main">${escapeHtml(person.fullName)}</div><div class="td-sub">${escapeHtml(person.email || 'No email provided')}</div></td>
        <td>${escapeHtml(person.phone)}</td><td><span class="code-pill">${escapeHtml(person.uniqueCode)}</span></td>
        <td><span class="status ${person.hasWon ? 'winner' : ''}">${person.hasWon ? 'Winner' : 'Eligible'}</span></td>
        <td>${dateText(person.createdAt)}</td><td><button class="btn btn-outline view-attendee" data-id="${escapeHtml(person._id)}" style="padding:7px 10px">Details</button></td>
      </tr>`).join('');
    } catch (error) {
      rows.innerHTML = `<tr><td colspan="6" class="empty-state">${escapeHtml(error.message)}</td></tr>`;
    }
  };

  document.getElementById('attendeeSearch').addEventListener('input', (event) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { search = event.target.value.trim(); currentPage = 1; loadAttendees(); }, 280);
  });
  document.getElementById('refreshAttendees').addEventListener('click', loadAttendees);
  document.getElementById('previousPage').addEventListener('click', () => { if (currentPage > 1) { currentPage--; loadAttendees(); } });
  document.getElementById('nextPage').addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; loadAttendees(); } });

  document.getElementById('adminRegistrationForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    notice.className = 'notice';
    const form = event.currentTarget;
    const button = document.getElementById('addAttendeeButton');
    button.disabled = true;
    button.textContent = 'Adding…';
    try {
      const response = await fetch('/api/attendees/admin-register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: form.fullName.value.trim(), phone: form.phone.value.trim(), email: form.email.value.trim() })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Attendee could not be added.');
      notice.replaceChildren();
      notice.className = 'notice show success';
      notice.appendChild(document.createTextNode(`${data.attendee.fullName} has been registered. Their code is ${data.attendee.uniqueCode}. `));
      if (data.confirmationToken) {
        const confirmationUrl = `${window.location.origin}/registration/confirmation?token=${encodeURIComponent(data.confirmationToken)}`;
        const openLink = document.createElement('a');
        openLink.href = confirmationUrl;
        openLink.target = '_blank';
        openLink.rel = 'noopener noreferrer';
        openLink.textContent = 'Open confirmation';
        openLink.style.cssText = 'font-weight:800;text-decoration:underline;margin-right:12px';
        notice.appendChild(openLink);
        const copyLink = document.createElement('button');
        copyLink.type = 'button';
        copyLink.textContent = 'Copy confirmation link';
        copyLink.style.cssText = 'border:0;background:transparent;color:inherit;font-weight:800;text-decoration:underline;cursor:pointer';
        copyLink.addEventListener('click', async () => {
          try { await navigator.clipboard.writeText(confirmationUrl); copyLink.textContent = 'Copied'; }
          catch { window.prompt('Copy the confirmation link:', confirmationUrl); }
        });
        notice.appendChild(copyLink);
      }
      form.reset(); currentPage = 1; search = ''; document.getElementById('attendeeSearch').value = '';
      await loadAttendees();
    } catch (error) {
      notice.textContent = error.message;
      notice.className = 'notice show error';
    } finally {
      button.disabled = false;
      button.innerHTML = '＋ Add attendee';
    }
  });

  // A small accessible detail dialog, populated only from the authenticated API response.
  const dialog = document.createElement('dialog');
  dialog.style.cssText = 'border:0;border-radius:18px;padding:0;width:min(520px,calc(100% - 28px));box-shadow:0 25px 90px rgba(0,0,0,.25);color:#17131a';
  dialog.innerHTML = '<div style="padding:22px;border-bottom:1px solid #e9e2dd;display:flex;justify-content:space-between;align-items:center"><div><div class="eyebrow">Attendee record</div><h2 style="margin:4px 0 0;font-size:22px">Registration details</h2></div><button type="button" class="btn btn-outline" id="closeAttendeeDialog" style="padding:7px 10px">Close</button></div><div id="attendeeDialogBody" style="padding:22px"></div>';
  document.body.appendChild(dialog);
  dialog.querySelector('#closeAttendeeDialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });

  rows.addEventListener('click', async (event) => {
    const button = event.target.closest('.view-attendee');
    if (!button) return;
    button.disabled = true;
    try {
      const response = await fetch(`/api/dashboard/attendees/${encodeURIComponent(button.dataset.id)}`);
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not load attendee details.');
      const person = data.attendee;
      const body = dialog.querySelector('#attendeeDialogBody');
      body.replaceChildren();
      const grid = document.createElement('div'); grid.className = 'detail-grid';
      const fields = [
        ['Full name', person.fullName], ['Registration code', person.uniqueCode], ['Phone number', person.phone],
        ['Email address', person.email || 'Not provided'], ['Registration method', person.registrationSource === 'admin' ? 'Assisted at event desk' : 'Online'],
        ['Raffle status', person.hasWon ? 'Winner' : 'Eligible'], ['Registered', dateText(person.createdAt)]
      ];
      fields.forEach(([label, value]) => {
        const item = document.createElement('div'); item.className = 'detail-item';
        const span = document.createElement('span'); span.textContent = label;
        const strong = document.createElement('strong'); strong.textContent = value;
        item.append(span, strong); grid.appendChild(item);
      });
      body.appendChild(grid); dialog.showModal();
    } catch (error) {
      window.alert(error.message);
    } finally { button.disabled = false; }
  });

  loadAttendees();
})();
