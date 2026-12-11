(() => {
  const drawButton = document.getElementById('drawButton');
  if (!drawButton) return;
  const stage = document.getElementById('raffleStage');
  const nameNode = document.getElementById('raffleName');
  const messageNode = document.getElementById('raffleMessage');
  const codeNode = document.getElementById('raffleCode');
  const notice = document.getElementById('raffleNotice');
  const eligibleNode = document.getElementById('raffleEligibleCount');
  let busy = false;

  const showNotice = (message, type = 'error') => { notice.textContent = message; notice.className = `notice show ${type}`; };
  const loadEligibility = async () => {
    try {
      const response = await fetch('/api/dashboard/stats');
      const data = await response.json();
      if (response.ok && data.success) {
        eligibleNode.textContent = data.stats.eligibleAttendees.toLocaleString();
        drawButton.disabled = data.stats.eligibleAttendees < 1;
        if (data.stats.eligibleAttendees < 1) drawButton.textContent = 'No eligible attendees';
      }
    } catch { eligibleNode.textContent = '—'; }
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
    const frames = ['✧', '••', '•••', '••••', '✦'];
    let frame = 0;
    const animation = setInterval(() => { codeNode.textContent = frames[frame++ % frames.length]; }, 130);
    try {
      const response = await fetch('/api/raffle/draw', { method: 'POST' });
      const data = await response.json();
      if (!response.ok || !data.success || !data.winner) throw new Error(data.message || 'The draw could not be completed.');
      await new Promise((resolve) => setTimeout(resolve, 2100));
      clearInterval(animation);
      stage.classList.remove('drawing');
      nameNode.textContent = data.winner.fullName;
      messageNode.textContent = 'A winner has been selected. Congratulations!';
      codeNode.textContent = data.winner.uniqueCode;
      drawButton.textContent = 'Draw next winner';
      showNotice(`${data.winner.fullName} is the official winner. Their registration code is ${data.winner.uniqueCode}.`, 'success');
      await loadEligibility();
      if (!drawButton.disabled) drawButton.textContent = 'Draw next winner';
    } catch (error) {
      clearInterval(animation);
      stage.classList.remove('drawing');
      nameNode.innerHTML = 'Ready for the<br>next draw.';
      messageNode.textContent = 'No winner was revealed. You can try again when the issue is resolved.';
      codeNode.textContent = '••••';
      showNotice(error.message || 'The draw failed. Please try again.');
      drawButton.disabled = false;
      drawButton.textContent = 'Try draw again';
      await loadEligibility();
    } finally {
      busy = false;
    }
  });
  loadEligibility();
})();
