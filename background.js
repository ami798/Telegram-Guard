/**
 * TelegramGuard Service Worker (UTF-8 compliant)
 * Handles centralized state and daily resets.
 */

const DEFAULT_SETTINGS = {
  isActive: true,
  dailyLimit: 30, // minutes
  usageToday: 0,   // minutes (decimal)
  lastResetDate: new Date().toDateString(),
  streak: 0,
  extendUsed: false
};

// Initialize or migrate settings
chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  const settings = { ...DEFAULT_SETTINGS, ...data };
  
  // Daily Reset Check
  const today = new Date().toDateString();
  if (settings.lastResetDate !== today) {
    const newStreak = settings.usageToday > 0.05 ? (settings.streak + 1) : 0; // Requires at least 3 seconds use
    settings.usageToday = 0;
    settings.lastResetDate = today;
    settings.streak = newStreak;
    settings.extendUsed = false;
  }
  
  await chrome.storage.local.set(settings);
});

// Periodic Daily Reset Check Alarm
chrome.alarms.create("dailyResetAlarm", { periodInMinutes: 60 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "dailyResetAlarm") {
    const data = await chrome.storage.local.get(['lastResetDate', 'streak', 'usageToday']);
    const today = new Date().toDateString();
    
    if (data.lastResetDate !== today) {
      const newStreak = data.usageToday > 0.05 ? (data.streak + 1) : 0;
      chrome.storage.local.set({
        usageToday: 0,
        lastResetDate: today,
        streak: newStreak,
        extendUsed: false
      });
    }
  }
});

// Listen for messages from content or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "TICK") {
    // Add 1 second to the total usage
    chrome.storage.local.get(['usageToday'], (data) => {
      let updatedTime = (data.usageToday || 0) + (1 / 60); 
      chrome.storage.local.set({ usageToday: updatedTime });
    });
    // True must be returned if we use async sendResponse, but here we don't.
  }
  
  // Real-time tracking check for Popup
  if (request.type === "GET_USAGE_NOW") {
    chrome.storage.local.get(['usageToday', 'dailyLimit', 'streak', 'isActive'], (data) => {
      sendResponse({
        usageToday: data.usageToday || 0,
        dailyLimit: data.dailyLimit || 30,
        streak: data.streak || 0,
        isActive: data.isActive
      });
    });
    return true; // Keep message channel open for async response
  }
});