(() => {
  const drawButton = document.getElementById('drawButton');
  if (!drawButton) return;

  const stage = document.getElementById('raffleStage');
  const nameNode = document.getElementById('raffleName');
  const messageNode = document.getElementById('raffleMessage');
  const codeNode = document.getElementById('raffleCode');
  const notice = document.getElementById('raffleNotice');
  const eligibleNode = document.getElementById('raffleEligibleCount');
  const openPresentationButton = document.getElementById('openPresentationButton');
  const PRESENTATION_KEY = 'nofpass:raffle-presentation';
  const channel = ('BroadcastChannel' in window)
    ? new BroadcastChannel('nofpass-raffle-presentation')
    : null;
  let busy = false;
  let presentationWindow = null;

  const showNotice = (message, type = 'error') => {
    notice.textContent = message;
    notice.className = `notice show ${type}`;
  };

  const sendToPresentation = (payload) => {
    const message = { ...payload, sentAt: Date.now() };
    try { localStorage.setItem(PRESENTATION_KEY, JSON.stringify(message)); } catch {}
    if (channel) channel.postMessage(message);
  };

  openPresentationButton?.addEventListener('click', () => {
    presentationWindow = window.open('/admin/presentation', 'nofpass-raffle-presentation');
    if (!presentationWindow) {
      showNotice('Your browser blocked the TV window. Allow pop-ups for this site, then try again.');
      return;
    }
    presentationWindow.focus();
    showNotice('TV presentation opened. Move its window to the TV screen and select “Enter full screen”.', 'success');
  });

  const loadEligibility = async () => {
    try {
      const response = await fetch('/api/dashboard/stats', { credentials: 'same-origin' });
      const data = await response.json();
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      if (response.ok && data.success) {
        const remaining = data.stats.eligibleAttendees;
        eligibleNode.textContent = remaining.toLocaleString();
        drawButton.disabled = remaining < 1 || busy;
        if (!busy) drawButton.textContent = remaining < 1 ? 'No eligible attendees' : 'Draw a winner ✧';
      }
    } catch {
      eligibleNode.textContent = '—';
    }
  };

  drawButton.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    notice.className = 'notice';
    drawButton.disabled = true;
    drawButton.textContent = 'Drawing…';
    stage.classList.add('drawing');
    nameNode.textContent = 'Selecting a winner…';
    messageNode.textContent = 'The official draw is being processed securely.';
    codeNode.textContent = '••••';
    const drawId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    sendToPresentation({ type: 'DRAW_STARTED', drawId });

    const frames = ['✧', '••', '•••', '••••', '✦'];
    let frame = 0;
    const animation = setInterval(() => {
      codeNode.textContent = frames[frame++ % frames.length];
    }, 130);

    try {
      const response = await fetch('/api/raffle/draw', {
        method: 'POST',
        credentials: 'same-origin'
      });
      const data = await response.json();
      if (response.status === 401) {
        window.location.replace('/admin/login');
        return;
      }
      if (!response.ok || !data.success || !data.winner) {
        throw new Error(data.message || 'The draw could not be completed.');
      }

      const winner = {
        fullName: data.winner.fullName,
        uniqueCode: data.winner.uniqueCode,
        drawnAt: data.winner.drawnAt
      };
      sendToPresentation({ type: 'DRAW_RESULT', drawId, winner });

      await new Promise((resolve) => setTimeout(resolve, 2100));
      clearInterval(animation);
      stage.classList.remove('drawing');
      nameNode.textContent = winner.fullName;
      messageNode.textContent = 'A winner has been selected. Congratulations!';
      codeNode.textContent = winner.uniqueCode;
      drawButton.textContent = 'Draw next winner';
      showNotice(`${winner.fullName} is the official winner. Their registration code is ${winner.uniqueCode}.`, 'success');
      await loadEligibility();
    } catch (error) {
      clearInterval(animation);
      stage.classList.remove('drawing');
      nameNode.textContent = 'Ready for the next draw.';
      messageNode.textContent = 'No winner was revealed. You can try again when the issue is resolved.';
      codeNode.textContent = '••••';
      sendToPresentation({ type: 'DRAW_FAILED', drawId, message: error.message });
      showNotice(error.message || 'The draw failed. Please try again.');
      await loadEligibility();
      if (!drawButton.disabled) drawButton.textContent = 'Try draw again';
    } finally {
      busy = false;
      if (!drawButton.disabled) drawButton.disabled = false;
    }
  });

  loadEligibility();
})();
