// Initializing default settings
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    isActive: true,
    dailyLimit: 30,
    sessionLimit: 5,
    coolDown: 5,
    usageToday: 0,
    lastResetDate: new Date().toDateString(),
    streak: 0,
    intentCheck: true
  });
});

// Daily Reset Logic
chrome.alarms.create("dailyReset", { periodInMinutes: 60 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "dailyReset") {
    const data = await chrome.storage.local.get(['lastResetDate', 'streak', 'usageToday']);
    const today = new Date().toDateString();
    
    if (data.lastResetDate !== today) {
      let newStreak = data.usageToday > 0 ? (data.streak + 1) : 0;
      chrome.storage.local.set({
        usageToday: 0,
        lastResetDate: today,
        streak: newStreak,
        extendUsed: false
      });
    }
  }
});

// Listen for time tracking from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "TICK") {
    chrome.storage.local.get(['usageToday'], (data) => {
      let updatedTime = (data.usageToday || 0) + (1 / 60); // Add 1 second in minutes
      chrome.storage.local.set({ usageToday: updatedTime });
    });
  }
});