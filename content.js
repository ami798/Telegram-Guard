let currentSessionMinutes = 0;
let isBlocked = false;

// 1. CSS Injection for the Premium UI
const style = document.createElement('style');
style.textContent = `
  #tg-guard-overlay {
    position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
    background: radial-gradient(circle at center, #0a1428 0%, #050a14 100%);
    z-index: 999999; display: flex; align-items: center; justify-content: center;
    color: white; font-family: 'Segoe UI', Roboto, sans-serif; text-align: center;
  }
  .glass-card {
    background: rgba(255, 255, 255, 0.03);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 24px; padding: 40px;
    box-shadow: 0 20px 50px rgba(0,0,0,0.5), 0 0 20px rgba(16, 185, 129, 0.1);
  }
  .btn-primary {
    background: #10b981; color: #0a1428; border: none; padding: 12px 24px;
    border-radius: 12px; font-weight: 700; cursor: pointer; transition: 0.3s;
    margin-top: 20px;
  }
  .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 0 15px #10b981; }
  .intent-chip {
    display: inline-block; padding: 8px 16px; margin: 5px;
    border: 1px solid #10b981; border-radius: 20px; cursor: pointer;
    transition: 0.2s; color: #10b981;
  }
  .intent-chip:hover { background: #10b981; color: white; }
`;
document.head.appendChild(style);

// 2. Intent Check Logic
function showIntentCheck() {
  const overlay = document.createElement('div');
  overlay.id = 'tg-guard-intent';
  overlay.innerHTML = `
    <div id="tg-guard-overlay">
      <div class="glass-card">
        <h2 style="color: #fbbf24">What is your goal?</h2>
        <p>Stay intentional. Why are you opening Telegram?</p>
        <div style="margin: 20px 0;">
          <div class="intent-chip">Reply to messages</div>
          <div class="intent-chip">Check work updates</div>
          <div class="intent-chip">Send a file</div>
          <div class="intent-chip">Quick browse</div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  
  overlay.querySelectorAll('.intent-chip').forEach(chip => {
    chip.onclick = () => overlay.remove();
  });
}

// 3. Blocking Logic
async function enforceLimits() {
  const data = await chrome.storage.local.get(['usageToday', 'dailyLimit', 'sessionLimit', 'isActive', 'extendUsed']);
  if (!data.isActive) return;

  const isDailyOver = data.usageToday >= data.dailyLimit;
  
  if (isDailyOver && !isBlocked) {
    showBlocker("Daily Limit Reached", `You've used your ${data.dailyLimit} min today.`, !data.extendUsed);
  }
}

function showBlocker(title, sub, allowExtend) {
  isBlocked = true;
  const overlay = document.createElement('div');
  overlay.id = 'tg-guard-blocker';
  overlay.innerHTML = `
    <div id="tg-guard-overlay">
      <div class="glass-card">
        <h1 style="font-size: 3rem; margin-bottom: 10px;">⌛</h1>
        <h2 style="font-size: 2rem; color: #fbbf24;">${title}</h2>
        <p style="opacity: 0.7;">${sub}</p>
        ${allowExtend ? '<button class="btn-primary" id="extend-btn">Extend 5 Minutes</button>' : '<p>Cool down active. Go offline.</p>'}
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  if (allowExtend) {
    document.getElementById('extend-btn').onclick = () => {
      chrome.storage.local.set({ dailyLimit: (data.dailyLimit + 5), extendUsed: true });
      location.reload();
    };
  }
}

// 4. Main Loop
if (location.href.includes('web.telegram.org')) {
  chrome.storage.local.get('intentCheck', (d) => { if(d.intentCheck) showIntentCheck(); });
  
  setInterval(() => {
    if (document.visibilityState === 'visible' && !isBlocked) {
      chrome.runtime.sendMessage({ type: "TICK" });
      currentSessionMinutes += (1/60);
      enforceLimits();
    }
  }, 1000);
}