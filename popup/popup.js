const toggleBtn = document.getElementById('toggleBtn');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const recentList = document.getElementById('recentList');
const viewHistoryBtn = document.getElementById('viewHistoryBtn');

let isRecording = false;

function updateUI(recording) {
  isRecording = recording;
  
  if (recording) {
    statusDot.classList.add('recording');
    statusText.textContent = '記錄中...';
    toggleBtn.textContent = '停止記錄';
    toggleBtn.classList.add('recording');
  } else {
    statusDot.classList.remove('recording');
    statusText.textContent = '未記錄';
    toggleBtn.textContent = '開始記錄';
    toggleBtn.classList.remove('recording');
  }
}

function loadRecentSessions() {
  chrome.storage.local.get(['sessions'], (result) => {
    const sessions = result.sessions || [];
    
    if (sessions.length === 0) {
      recentList.innerHTML = '<p class="no-data">暫無記錄</p>';
      return;
    }
    
    const recent = sessions.slice(-5).reverse();
    
    recentList.innerHTML = recent.map(session => {
      const date = new Date(session.timestamp);
      const timeStr = date.toLocaleString('zh-TW', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      const url = new URL(session.url);
      const displayUrl = url.hostname + url.pathname;
      
      return `
        <div class="recent-item">
          <span class="recent-url" title="${session.url}">${displayUrl}</span>
          <span class="recent-count">${session.questions.length} 個問題</span>
          <span class="recent-time"> · ${timeStr}</span>
        </div>
      `;
    }).join('');
  });
}

toggleBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'toggleRecording' }, (response) => {
    updateUI(response.isRecording);
    if (!response.isRecording) {
      setTimeout(loadRecentSessions, 500);
    }
  });
});

viewHistoryBtn.addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('history/history.html') });
});

chrome.runtime.sendMessage({ action: 'getRecordingStatus' }, (response) => {
  updateUI(response.isRecording);
});

loadRecentSessions();
