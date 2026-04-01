const elements = {
    dailyVal: document.getElementById('daily-val'),
    timeDisplay: document.getElementById('time-display'),
    circle: document.getElementById('progress-circle'),
    streak: document.getElementById('streak-badge')
};

async function updateUI() {
    const data = await chrome.storage.local.get(['usageToday', 'dailyLimit', 'streak']);
    
    // Update text
    elements.dailyVal.innerText = data.dailyLimit;
    elements.timeDisplay.innerText = Math.floor(data.usageToday);
    elements.streak.innerText = `🔥 ${data.streak}-day streak`;

    // Update Circle
    const circumference = 364.4;
    const progress = Math.min(data.usageToday / data.dailyLimit, 1);
    const offset = circumference - (progress * circumference);
    elements.circle.style.strokeDashoffset = offset;
}

document.getElementById('daily-inc').onclick = async () => {
    const data = await chrome.storage.local.get('dailyLimit');
    chrome.storage.local.set({ dailyLimit: data.dailyLimit + 5 });
    updateUI();
};

document.getElementById('daily-dec').onclick = async () => {
    const data = await chrome.storage.local.get('dailyLimit');
    if(data.dailyLimit > 5) {
        chrome.storage.local.set({ dailyLimit: data.dailyLimit - 5 });
        updateUI();
    }
};

setInterval(updateUI, 1000);
updateUI();