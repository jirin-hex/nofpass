(() => {
  const idle = document.getElementById('presentationIdle');
  const drawing = document.getElementById('presentationDrawing');
  const winnerPanel = document.getElementById('presentationWinner');
  const errorPanel = document.getElementById('presentationError');
  const countdownNode = document.getElementById('presentationCountdown');
  const progressNode = document.getElementById('presentationProgress');
  const winnerName = document.getElementById('presentationWinnerName');
  const winnerCode = document.getElementById('presentationWinnerCode');
  const errorMessage = document.getElementById('presentationErrorMessage');
  const fullscreenButton = document.getElementById('fullscreenButton');
  const PRESENTATION_KEY = 'nofpass:raffle-presentation';
  const REVEAL_SECONDS = 20;
  let activeDrawId = null;
  let countdownTimer = null;
  let currentState = 'idle';

  const panels = [idle, drawing, winnerPanel, errorPanel];
  const show = (panel) => panels.forEach((item) => { item.hidden = item !== panel; });

  const setState = (state) => {
    currentState = state;
    document.body.dataset.presentationState = state;
  };

  const stopCountdown = () => {
    if (countdownTimer) clearInterval(countdownTimer);
    countdownTimer = null;
  };

  const showIdle = () => {
    stopCountdown();
    activeDrawId = null;
    show(idle);
    setState('idle');
  };

  const showWinner = (winner) => {
    stopCountdown();
    winnerName.textContent = winner.fullName || 'Winner';
    winnerCode.textContent = winner.uniqueCode || '----';
    show(winnerPanel);
    setState('winner');
  };

  const startReveal = (message) => {
    if (!message.drawId || !message.winner) return;
    if (message.drawId === activeDrawId && (currentState === 'drawing' || currentState === 'winner')) return;
    activeDrawId = message.drawId;
    stopCountdown();
    show(drawing);
    setState('drawing');

    let remaining = REVEAL_SECONDS;
    countdownNode.textContent = String(remaining);
    progressNode.style.width = '0%';
    const startedAt = Date.now();
    const finishAt = startedAt + REVEAL_SECONDS * 1000;

    const tick = () => {
      const millisecondsLeft = Math.max(0, finishAt - Date.now());
      remaining = Math.ceil(millisecondsLeft / 1000);
      countdownNode.textContent = String(remaining);
      progressNode.style.width = `${Math.min(100, ((REVEAL_SECONDS * 1000 - millisecondsLeft) / (REVEAL_SECONDS * 1000)) * 100)}%`;
      if (millisecondsLeft <= 0) {
        stopCountdown();
        showWinner(message.winner);
      }
    };
    tick();
    countdownTimer = setInterval(tick, 100);
  };

  const handleMessage = (message) => {
    if (!message || typeof message !== 'object') return;
    if (message.type === 'DRAW_STARTED') {
      activeDrawId = message.drawId || null;
      stopCountdown();
      show(drawing);
      countdownNode.textContent = '…';
      progressNode.style.width = '0%';
      setState('waiting-for-result');
      return;
    }
    if (message.type === 'DRAW_RESULT') {
      startReveal(message);
      return;
    }
    if (message.type === 'DRAW_FAILED') {
      stopCountdown();
      errorMessage.textContent = message.message || 'The draw could not be completed. The administrator will try again.';
      show(errorPanel);
      setState('error');
    }
  };

  if ('BroadcastChannel' in window) {
    const channel = new BroadcastChannel('nofpass-raffle-presentation');
    channel.addEventListener('message', (event) => handleMessage(event.data));
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== PRESENTATION_KEY || !event.newValue) return;
    try { handleMessage(JSON.parse(event.newValue)); } catch {}
  });

  fullscreenButton.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      fullscreenButton.textContent = 'Use F11 for full screen';
    }
  });

  document.addEventListener('fullscreenchange', () => {
    fullscreenButton.textContent = document.fullscreenElement ? 'Exit full screen' : 'Enter full screen';
  });

  // Verify the administrator session before exposing the presentation screen.
  fetch('/api/admin/me', { credentials: 'same-origin', cache: 'no-store' })
    .then(async (response) => {
      if (!response.ok) throw new Error('Administrator session required.');
      const data = await response.json();
      if (!data.success) throw new Error('Administrator session required.');
      showIdle();
      try {
        const saved = localStorage.getItem(PRESENTATION_KEY);
        if (saved) handleMessage(JSON.parse(saved));
      } catch {}
    })
    .catch(() => window.location.replace('/admin/login'));
})();
