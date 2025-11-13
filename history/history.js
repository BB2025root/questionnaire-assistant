const tabBtns = document.querySelectorAll('.tab-btn');
const sessionsTab = document.getElementById('sessionsTab');
const statsTab = document.getElementById('statsTab');
const sessionsList = document.getElementById('sessionsList');
const statsList = document.getElementById('statsList');
const sessionCount = document.getElementById('sessionCount');
const questionCount = document.getElementById('questionCount');
const exportBtn = document.getElementById('exportBtn');
const clearBtn = document.getElementById('clearBtn');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    const tab = btn.dataset.tab;
    if (tab === 'sessions') {
      sessionsTab.classList.remove('hidden');
      statsTab.classList.add('hidden');
    } else {
      sessionsTab.classList.add('hidden');
      statsTab.classList.remove('hidden');
    }
  });
});

function loadData() {
  chrome.storage.local.get(['sessions', 'question_stats'], (result) => {
    const sessions = result.sessions || [];
    const stats = result.question_stats || {};
    
    renderSessions(sessions);
    renderStats(stats);
  });
}

function renderSessions(sessions) {
  sessionCount.textContent = `${sessions.length} 筆`;
  
  if (sessions.length === 0) {
    sessionsList.innerHTML = '<p class="no-data">暫無記錄</p>';
    return;
  }
  
  const reversedSessions = [...sessions].reverse();
  
  sessionsList.innerHTML = reversedSessions.map((session, index) => {
    const date = new Date(session.timestamp);
    const timeStr = date.toLocaleString('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    
    const questionsHTML = session.questions.map(q => `
      <tr>
        <td>${q.question_text}</td>
        <td><span class="field-type">${q.field_type}</span></td>
        <td>${q.answer}</td>
      </tr>
    `).join('');
    
    return `
      <div class="session-card">
        <div class="session-header">
          <span class="session-url">${session.url}</span>
          <span class="session-time">${timeStr}</span>
        </div>
        <table class="questions-table">
          <thead>
            <tr>
              <th>問題</th>
              <th>類型</th>
              <th>答案</th>
            </tr>
          </thead>
          <tbody>
            ${questionsHTML}
          </tbody>
        </table>
      </div>
    `;
  }).join('');
}

function renderStats(stats) {
  const questionNames = Object.keys(stats);
  questionCount.textContent = `${questionNames.length} 個問題`;
  
  if (questionNames.length === 0) {
    statsList.innerHTML = '<p class="no-data">暫無統計數據</p>';
    return;
  }
  
  statsList.innerHTML = questionNames.map(questionText => {
    const stat = stats[questionText];
    const totalCount = stat.count;
    
    const answersHTML = Object.entries(stat.answers)
      .sort((a, b) => b[1] - a[1])
      .map(([answer, count]) => {
        const percent = ((count / totalCount) * 100).toFixed(1);
        return `
          <tr>
            <td class="answer-text">${answer}</td>
            <td class="answer-count">${count} 次</td>
            <td class="answer-percent">${percent}%</td>
          </tr>
        `;
      }).join('');
    
    return `
      <div class="stat-card">
        <div class="stat-header">${questionText}</div>
        <div class="stat-total">總計填寫：${totalCount} 次</div>
        <table class="answers-table">
          <thead>
            <tr>
              <th>答案</th>
              <th>使用次數</th>
              <th>百分比</th>
            </tr>
          </thead>
          <tbody>
            ${answersHTML}
          </tbody>
        </table>
      </div>
    `;
  }).join('');
}

exportBtn.addEventListener('click', () => {
  chrome.storage.local.get(['sessions', 'question_stats'], (result) => {
    const data = {
      export_date: new Date().toISOString(),
      sessions: result.sessions || [],
      question_stats: result.question_stats || {}
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `questionnaire-data-${Date.now()}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
  });
});

clearBtn.addEventListener('click', () => {
  if (confirm('確定要清除所有記錄數據嗎？此操作無法恢復！')) {
    chrome.runtime.sendMessage({ action: 'clearAllData' }, () => {
      alert('已清除所有數據');
      loadData();
    });
  }
});

loadData();
