let gamingStartTime = null;
let totalGamingTime = 0;
let sessionCount = 0;

const GAMING_SITES = ["steampowered.com", "roblox.com"];

function isGamingSite(url) {
  return GAMING_SITES.some(domain => url.includes(domain));
}

function saveToStorage() {
  chrome.storage.local.set({
    gamingTime: totalGamingTime,
    sessionCount,
    gamingStartTime
  });
}

function loadFromStorage() {
  chrome.storage.local.get(["gamingTime", "sessionCount", "gamingStartTime"], data => {
    totalGamingTime = data.gamingTime || 0;
    sessionCount = data.sessionCount || 0;
    gamingStartTime = data.gamingStartTime || null;
    console.log("✅ Loaded data from storage");
  });
}

function startSession() {
  if (!gamingStartTime) {
    gamingStartTime = Date.now();
    console.log("🎮 Gaming started at", new Date(gamingStartTime).toLocaleTimeString());
    saveToStorage();
  }
}

function endSession() {
  if (gamingStartTime) {
    const now = Date.now();
    const sessionTime = now - gamingStartTime;
    totalGamingTime += sessionTime;
    sessionCount += 1;
    console.log(`🛑 Session ended. +${Math.floor(sessionTime / 60000)} min`);
    gamingStartTime = null;
    saveToStorage();
  }
}

function checkActiveTab() {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    const tab = tabs[0];
    if (tab && isGamingSite(tab.url)) {
      startSession();
    } else {
      endSession();
    }
  });
}

// Track tab changes
chrome.tabs.onActivated.addListener(checkActiveTab);
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete") {
    checkActiveTab();
  }
});

// Backup update every 1 minute
setInterval(() => {
  if (gamingStartTime) {
    const now = Date.now();
    const ongoing = now - gamingStartTime;
    chrome.storage.local.set({
      gamingTime: totalGamingTime + ongoing,
      sessionCount,
      gamingStartTime
    });
    console.log("💾 Auto-save in progress...");
  }
}, 60000);

// Periodic check to keep tracking
chrome.alarms.create("regularCheck", { periodInMinutes: 0.2 });
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === "regularCheck") {
    checkActiveTab();
  }
});

// On startup or install
chrome.runtime.onStartup.addListener(loadFromStorage);
chrome.runtime.onInstalled.addListener(loadFromStorage);

// Manual reset from popup
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "resetTracking") {
    totalGamingTime = 0;
    sessionCount = 0;
    gamingStartTime = null;
    saveToStorage();
    console.log("🔄 Manual reset");
    sendResponse({ success: true });
  }
});
