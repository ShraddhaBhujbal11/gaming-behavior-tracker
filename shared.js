// Used by both the background worker and the popup so they always agree
const GAMING_SITES = ["steampowered.com", "roblox.com"];

function isGamingSite(url) {
  try {
    const host = new URL(url).hostname;
    return GAMING_SITES.some(d => host === d || host.endsWith("." + d));
  } catch {
    return false;
  }
}

// Totals for today, including the session that is still running
function getTotals(state, now) {
  const running = state.gamingStartTime ? 1 : 0;
  return {
    ms: (state.gamingTime || 0) + (running ? now - state.gamingStartTime : 0),
    sessions: (state.sessionCount || 0) + running
  };
}
