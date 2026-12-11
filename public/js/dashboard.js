(() => {
  const byId = (id) => document.getElementById(id);
  const formatDate = (date) => new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const loadDashboard = async () => {
    try {
      const [statsResponse, attendeesResponse] = await Promise.all([
        fetch('/api/dashboard/stats'),
        fetch('/api/dashboard/attendees?page=1&limit=6')
      ]);
      if (!statsResponse.ok || !attendeesResponse.ok) throw new Error('Dashboard data could not be loaded.');
      const statsData = await statsResponse.json();
      const attendeesData = await attendeesResponse.json();
      byId('totalRegistrations').textContent = statsData.stats.totalRegistrations;
      byId('eligibleAttendees').textContent = statsData.stats.eligibleAttendees;
      byId('totalWinners').textContent = statsData.stats.totalWinners;
      const rows = byId('recentAttendees');
      if (!attendeesData.attendees.length) {
        rows.innerHTML = '<tr><td colspan="3" class="empty-state">No registrations yet.</td></tr>';
      } else {
        rows.innerHTML = attendeesData.attendees.map((person) => `<tr><td><div class="td-main">${escapeHtml(person.fullName)}</div><div class="td-sub">${escapeHtml(person.phone)}</div></td><td><span class="code-pill">${escapeHtml(person.uniqueCode)}</span></td><td>${formatDate(person.createdAt)}</td></tr>`).join('');
      }
    } catch (error) {
      byId('recentAttendees').innerHTML = `<tr><td colspan="3" class="empty-state">${escapeHtml(error.message)}</td></tr>`;
    }
  };
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

  const registrationUrl = `${window.location.origin}/register`;
  byId('registrationUrl').textContent = registrationUrl;
  const qrImage = byId('registrationQr');
  if (window.QRCode) {
    const holder = document.createElement('div');
    new QRCode(holder, { text: registrationUrl, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.H });
    setTimeout(() => {
      const canvas = holder.querySelector('canvas');
      const image = holder.querySelector('img');
      if (canvas) qrImage.src = canvas.toDataURL('image/png');
      else if (image) qrImage.src = image.src;
    }, 100);
  } else {
    qrImage.alt = 'QR code library did not load. Use the registration link instead.';
  }

  byId('copyRegistrationLink').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(registrationUrl);
      byId('copyRegistrationLink').textContent = 'Copied!';
    } catch {
      window.prompt('Copy the public registration link:', registrationUrl);
    }
  });
  byId('downloadQr').addEventListener('click', () => {
    if (!qrImage.src || qrImage.src === window.location.href || !qrImage.src.startsWith('data:image/')) {
      window.alert('The QR code is not ready yet. Please wait a moment and try again.');
      return;
    }
    const link = document.createElement('a');
    link.href = qrImage.src;
    link.download = 'night-of-feast-26-registration-qr.png';
    link.click();
  });

  byId('printQr').addEventListener('click', () => {
    if (!qrImage.src || qrImage.src === window.location.href) return;
    const printWindow = window.open('', '_blank', 'width=650,height=750');
    if (!printWindow) return;
    printWindow.document.write(`<!doctype html><html><head><title>Night of Feast '26 — Registration QR</title><style>@page{size:A4;margin:18mm}body{font-family:Arial,sans-serif;text-align:center;padding:45px 25px;color:#271a22}h1{font-size:36px;margin:18px}p{color:#655b62;font-size:15px}img{width:310px;height:310px;margin:30px auto}.brand{letter-spacing:6px;font-weight:bold;color:#681d3b;font-size:16px}.church{margin-top:55px;font-size:12px;letter-spacing:1px}</style></head><body><div class="brand">NOFPASS</div><h1>Night of Feast '26</h1><p>Scan to register for the event</p><img src="${qrImage.src}" alt="Registration QR"><p>${registrationUrl}</p><p class="church">FOURSQUARE GOSPEL CHURCH<br>WARRI CENTRAL MISSIONARY DISTRICT</p></body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 500);
  });
  loadDashboard();
})();
