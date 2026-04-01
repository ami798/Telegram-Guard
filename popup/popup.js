'use strict';
/**
 * TelegramGuard Popup Logic (UTF-8 compliant)
 * Uses direct messaging to update usage tracking in real time.
 */

const elements = {
    circle: document.getElementById('progress-circle'),
    time: document.getElementById('time-display'),
    daily: document.getElementById('daily-val'),
    streak: document.getElementById('streak-badge'),
    toggle: document.getElementById('main-toggle'),
    minusBtn: document.getElementById('daily-dec')
};

// Circumference is 2 * PI * r = 2 * PI * 72 ~ 452.39
const CIRCUMFERENCE = 452.39;

// Ensure minus button character is set as UTF-8 Unicode manually if needed
// elements.minusBtn.innerText = "\u2212";

// Directly Message Service Worker for Real-time Data
async function fetchRealTimeUsage() {
    try {
        const response = await chrome.runtime.sendMessage({ type: "GET_USAGE_NOW" });
        if (response) {
            updateUI(response);
        }
    } catch (error) {
        // Fallback to storage if service worker isn't responding
        chrome.storage.local.get(['usageToday', 'dailyLimit', 'streak', 'isActive'], (data) => {
            updateUI(data);
        });
    }
}

function updateUI(data) {
    const usage = data.usageToday || 0;
    const limit = data.dailyLimit || 30;
    
    // 1. Update Streak (Unicode check)
    // elements.streak.innerText = "\uD83D\uDD25 " + (data.streak || 0) + "-day streak"; // 🔥 as Unicode
    elements.streak.innerText = `🔥 ${data.streak || 0}-day streak`;

    // 2. Update Progress (The Middle Counter)
    elements.time.innerText = Math.floor(usage);
    elements.daily.innerText = limit;

    // 3. Update Ring Animation (SMOOTH)
    elements.circle.style.transition = 'stroke-dashoffset 0.6s cubic-bezier(0.1, 0, 0, 1)';
    const progress = Math.min(usage / limit, 1);
    elements.circle.style.strokeDashoffset = CIRCUMFERENCE - (progress * CIRCUMFERENCE);
    
    // 4. Update Main Toggle State
    if (elements.toggle.checked !== data.isActive) {
        elements.toggle.checked = data.isActive;
    }
}

// Controls Logic (Persistent Storage)
document.getElementById('daily-inc').onclick = () => {
    chrome.storage.local.get('dailyLimit', (d) => {
        const currentLimit = d.dailyLimit || 30;
        if (currentLimit < 240) { // Max 4 hours
            chrome.storage.local.set({ dailyLimit: currentLimit + 5 }, fetchRealTimeUsage);
        }
    });
};

document.getElementById('daily-dec').onclick = () => {
    chrome.storage.local.get('dailyLimit', (d) => {
        const currentLimit = d.dailyLimit || 30;
        if (currentLimit > 5) { // Min 5 minutes
            chrome.storage.local.set({ dailyLimit: currentLimit - 5 }, fetchRealTimeUsage);
        }
    });
};

elements.toggle.onchange = () => {
    chrome.storage.local.set({ isActive: elements.toggle.checked });
};

// Execution Flow
// 1. Initial Load
fetchRealTimeUsage();

// 2. Poll the Service Worker for REAL Real-Time updates (the ticking middle counter)
const trackingSyncId = setInterval(fetchRealTimeUsage, 1000); // Poll once per second

// 3. Clean up on close
window.onbeforeunload = () => {
    clearInterval(trackingSyncId);
};