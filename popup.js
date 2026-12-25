document.addEventListener('DOMContentLoaded', () => {
  const gamingTimeDisplay = document.getElementById('gamingTime');
  const sessionCountDisplay = document.getElementById('sessionCount');
  const resultDisplay = document.getElementById('resultDisplay');
  const resetButton = document.getElementById('reset');
  const downloadButton = document.getElementById('downloadReport');
  const shareReport = document.getElementById('shareReport');

  const probabilityDisplay = document.getElementById('probabilities');
  const labelSelect = document.getElementById('label');

  let storedTime = 0;
  let liveStartTime = null;
  let sessionCount = 0;
  let liveTimer = null;

  function formatTime(ms) {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes} min ${seconds.toString().padStart(2, '0')} sec`;
  }

  // Single source of truth for the screen, reports and saved samples
  function snapshot() {
    const state = { gamingTime: storedTime, sessionCount, gamingStartTime: liveStartTime };
    const { ms, sessions } = getTotals(state, Date.now());
    const { label, probs } = classify(MODEL, ms / 60000, sessions);
    const probText = MODEL.classes.map((c, i) => `${c}: ${(probs[i] * 100).toFixed(1)}%`);
    return { ms, sessions, label, probText, minutes: Math.floor(ms / 60000) };
  }

  function updateTimerDisplay() {
    const s = snapshot();
    gamingTimeDisplay.textContent = formatTime(s.ms);
    sessionCountDisplay.textContent = s.sessions;
    resultDisplay.textContent = `Estimated aggression level: ${s.label}`;
    probabilityDisplay.textContent = s.probText.join(" | ");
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

      updateTimerDisplay();

      if (liveStartTime) {
        chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
          const url = tabs[0]?.url || "";
          if (isGamingSite(url)) {
            startLiveTimer(); // Only run timer if actively gaming
          }
        });
      }
    });
  }

  resetButton.addEventListener('click', () => {
    if (confirm("Are you sure you want to reset gaming data?")) {
      chrome.runtime.sendMessage({ type: "resetTracking" }, () => {
        stopLiveTimer();
        storedTime = 0;
        liveStartTime = null;
        sessionCount = 0;
        updateTimerDisplay();
      });
    }
  });

  downloadButton.addEventListener("click", () => {
    const s = snapshot();

    const content = `Gaming Activity & Aggression-Proxy Report\n\nDate: ${new Date().toLocaleDateString()}\nTotal Time: ${s.minutes} min\nSessions: ${s.sessions}\nEstimated aggression-proxy level: ${s.label}\nModel probabilities (not a psychological assessment): ${s.probText.join(", ")}`;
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
    const s = snapshot();

    const message = `🕹️ Gaming Activity & Aggression-Proxy Report\n\nDate: ${new Date().toLocaleDateString()}\nTotal Time: ${s.minutes} min\nSessions: ${s.sessions}\nEstimated aggression-proxy level: ${s.label}\nModel probabilities (not a psychological assessment): ${s.probText.join(", ")}`;
    const encodedMessage = encodeURIComponent(message);

    const choice = confirm("Click OK to share via WhatsApp\nClick Cancel to share via Email");

    if (choice) {
      window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
    } else {
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&su=Gaming%20Behavior%20Report&body=${encodedMessage}`;
      window.open(gmailUrl, '_blank');
    }
  });

  // Collect real labelled data: one sample per day, labelled by a person
  document.getElementById('saveSample').addEventListener('click', () => {
    const s = snapshot();
    if (!labelSelect.value || !s.sessions) return alert("Play first, then choose a label.");
    chrome.storage.local.get({ samples: {} }, ({ samples }) => {
      samples[new Date().toDateString()] = [(s.ms / 60000).toFixed(2), s.sessions, labelSelect.value];
      chrome.storage.local.set({ samples }, () => alert("Sample saved."));
    });
  });

  document.getElementById('exportSamples').addEventListener('click', () => {
    chrome.storage.local.get({ samples: {} }, ({ samples }) => {
      const rows = Object.values(samples).map(r => r.join(","));
      if (!rows.length) return alert("No samples saved yet.");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([["duration_min,sessions,label", ...rows].join("\n")], { type: "text/csv" }));
      link.download = "collected_samples.csv";
      link.click();
      URL.revokeObjectURL(link.href);
    });
  });

  chrome.runtime.sendMessage({ type: "sync" }, init); // Refresh state, then load
});
