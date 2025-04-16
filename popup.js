document.addEventListener('DOMContentLoaded', () => {
  const gamingTimeDisplay = document.getElementById('gamingTime');
  const sessionCountDisplay = document.getElementById('sessionCount');
  const resultDisplay = document.getElementById('resultDisplay');
  const resetButton = document.getElementById('reset');
  const downloadButton = document.getElementById('downloadReport');
  const shareReport = document.getElementById('shareReport');

  const GAMING_SITES = ["steampowered.com", "roblox.com"];

  let storedTime = 0;
  let liveStartTime = null;
  let sessionCount = 0;
  let liveTimer = null;

  function formatTime(ms) {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes} min ${seconds.toString().padStart(2, '0')} sec`;
  }

  function predictAggressionLevel(minutes, sessions) {
    const avg = sessions > 0 ? minutes / sessions : 0;
    const features = [minutes, sessions, avg];

    const weights = [
      [-2, 0, 0], // Low
      [1, 0, 0],  // Medium
      [3, 0, 0]   // High
    ];
    const intercepts = [5, -12, -30];

    function softmax(z) {
      const max = Math.max(...z);
      const exps = z.map(v => Math.exp(v - max));
      const sum = exps.reduce((a, b) => a + b, 0);
      return exps.map(e => e / sum);
    }

    const z = weights.map((w, i) =>
      w.reduce((sum, val, j) => sum + val * features[j], intercepts[i])
    );

    const probs = softmax(z);
    const maxIndex = probs.indexOf(Math.max(...probs));
    return ["Low", "Medium", "High"][maxIndex];
  }

  function updateTimerDisplay() {
    const now = Date.now();
    const total = storedTime + (liveStartTime ? now - liveStartTime : 0);

    gamingTimeDisplay.textContent = formatTime(total);
    const minutes = Math.floor(total / 60000);
    const aggression = predictAggressionLevel(minutes, sessionCount);
    resultDisplay.textContent = `Behavior: ${aggression} Aggression`;
  }

  function startLiveTimer() {
    if (liveTimer) clearInterval(liveTimer);
    liveTimer = setInterval(updateTimerDisplay, 1000);
  }

  function stopLiveTimer() {
    if (liveTimer) clearInterval(liveTimer);
  }

  function init() {
    chrome.storage.local.get(['gamingTime', 'sessionCount', 'gamingStartTime'], data => {
      storedTime = data.gamingTime || 0;
      liveStartTime = data.gamingStartTime || null;
      sessionCount = data.sessionCount || 0;

      sessionCountDisplay.textContent = sessionCount;
      updateTimerDisplay();

      if (liveStartTime) {
        chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
          const url = tabs[0]?.url || "";
          const isGaming = GAMING_SITES.some(site => url.includes(site));
          if (isGaming) {
            startLiveTimer(); // Only run timer if actively gaming
          }
        });
      }
    });
  }

  resetButton.addEventListener('click', () => {
    if (confirm("Are you sure you want to reset gaming data?")) {
      chrome.runtime.sendMessage({ type: "resetTracking" }, () => {
        chrome.storage.local.set({
          gamingTime: 0,
          sessionCount: 0,
          gamingStartTime: null
        }, () => {
          stopLiveTimer();
          storedTime = 0;
          liveStartTime = null;
          sessionCount = 0;
          sessionCountDisplay.textContent = 0;
          updateTimerDisplay();
          resultDisplay.textContent = "Behavior: Low Aggression";
        });
      });
    }
  });

  downloadButton.addEventListener("click", () => {
    const now = Date.now();
    const total = storedTime + (liveStartTime ? now - liveStartTime : 0);
    const minutes = Math.floor(total / 60000);
    const aggression = predictAggressionLevel(minutes, sessionCount);

    const content = `Gaming Behavior Report\n\nDate: ${new Date().toLocaleDateString()}\nTotal Time: ${minutes} min\nSessions: ${sessionCount}\nAggression Level: ${aggression}`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `Gaming_Report_${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  });

  shareReport.addEventListener("click", () => {
    const now = Date.now();
    const total = storedTime + (liveStartTime ? now - liveStartTime : 0);
    const minutes = Math.floor(total / 60000);
    const aggression = predictAggressionLevel(minutes, sessionCount);

    const message = `🕹️ Gaming Behavior Report\n\nDate: ${new Date().toLocaleDateString()}\nTotal Time: ${minutes} min\nSessions: ${sessionCount}\nAggression: ${aggression}`;
    const encodedMessage = encodeURIComponent(message);

    const choice = confirm("Click OK to share via WhatsApp\nClick Cancel to share via Email");

    if (choice) {
      window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
    } else {
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=parent@example.com&su=Gaming%20Behavior%20Report&body=${encodedMessage}`;
      window.open(gmailUrl, '_blank');
    }
  });

  init(); // Initialize on load
});
