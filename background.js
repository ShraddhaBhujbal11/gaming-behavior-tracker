// All state lives in chrome.storage: Manifest V3 service workers are stopped when idle.
const GAMING_SITES = ["steampowered.com", "roblox.com"];
const DEFAULTS = { gamingTime: 0, sessionCount: 0, gamingStartTime: null, lastSeen: null, day: null };

function isGamingSite(url) {
  try {
    const host = new URL(url).hostname;
    return GAMING_SITES.some(d => host === d || host.endsWith("." + d));
  } catch {
    return false;
  }
}

// Run storage updates one at a time so events cannot overwrite each other
let queue = Promise.resolve();
function update(change) {
  queue = queue.then(async () => {
    const state = await chrome.storage.local.get(DEFAULTS);
    startNewDay(state);
    await change(state);
    await chrome.storage.local.set(state);
  }).catch(console.error);
  return queue;
}

// Totals cover today only; a session running past midnight restarts at 00:00
function startNewDay(state) {
  const today = new Date().toDateString();
  if (state.day === today) return;
  const midnight = new Date().setHours(0, 0, 0, 0);
  if (state.gamingStartTime) state.gamingStartTime = Math.max(state.gamingStartTime, midnight);
  Object.assign(state, { gamingTime: 0, sessionCount: 0, day: today });
}

// gamingTime holds finished sessions only; the popup adds the running one
function endSession(state, endTime) {
  if (!state.gamingStartTime) return;
  if (endTime > state.gamingStartTime) {
    state.gamingTime += endTime - state.gamingStartTime;
    state.sessionCount += 1;
  }
  state.gamingStartTime = null;
}

function checkActiveTab() {
  return update(async state => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const now = Date.now();
    // A long gap between checks means the computer slept: end at the last check
    if (state.lastSeen && now - state.lastSeen > 2 * 60000) endSession(state, state.lastSeen);
    if (tab && isGamingSite(tab.url)) {
      state.gamingStartTime = state.gamingStartTime || now;
      state.lastSeen = now;
    } else {
      endSession(state, now);
    }
  });
}

chrome.tabs.onActivated.addListener(checkActiveTab);
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "complete") checkActiveTab();
});

chrome.alarms.create("regularCheck", { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === "regularCheck") checkActiveTab();
});

// A session left open when the browser closed ends at its last check
chrome.runtime.onStartup.addListener(() => {
  update(state => endSession(state, state.lastSeen || state.gamingStartTime));
  checkActiveTab();
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "sync") {
    checkActiveTab().then(() => sendResponse({ success: true }));
    return true;
  }
  if (msg.type === "resetTracking") {
    update(state => Object.assign(state, DEFAULTS))
      .then(() => sendResponse({ success: true }));
    return true;
  }
});
