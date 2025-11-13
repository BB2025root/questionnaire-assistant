chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'toggleRecording') {
    chrome.storage.local.get(['isRecording'], (result) => {
      const currentState = result.isRecording || false;
      const newState = !currentState;
      
      chrome.storage.local.set({ isRecording: newState }, () => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]) {
            const action = newState ? 'startRecording' : 'stopRecording';
            chrome.tabs.sendMessage(tabs[0].id, { action }, (response) => {
              if (chrome.runtime.lastError) {
                console.log('Could not send message to content script');
              }
            });
          }
        });
        
        sendResponse({ isRecording: newState });
      });
    });
    return true;
  }
  
  if (message.action === 'getRecordingStatus') {
    chrome.storage.local.get(['isRecording'], (result) => {
      sendResponse({ isRecording: result.isRecording || false });
    });
    return true;
  }
  
  if (message.action === 'saveSession') {
    saveSession(message.session);
    sendResponse({ success: true });
    return true;
  }
  
  if (message.action === 'getSessions') {
    getSessions((sessions) => {
      sendResponse({ sessions });
    });
    return true;
  }
  
  if (message.action === 'clearAllData') {
    chrome.storage.local.set({ sessions: [], question_stats: {} }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

function saveSession(session) {
  chrome.storage.local.get(['sessions', 'question_stats'], (result) => {
    const sessions = result.sessions || [];
    const stats = result.question_stats || {};
    
    sessions.push(session);
    
    session.questions.forEach(q => {
      const questionText = q.question_text;
      
      if (!stats[questionText]) {
        stats[questionText] = {
          count: 0,
          answers: {}
        };
      }
      
      stats[questionText].count++;
      
      const answer = q.answer;
      if (!stats[questionText].answers[answer]) {
        stats[questionText].answers[answer] = 0;
      }
      stats[questionText].answers[answer]++;
    });
    
    chrome.storage.local.set({ sessions, question_stats: stats }, () => {
      console.log('[背景服務] 已保存 session:', session.session_id);
    });
  });
}

function getSessions(callback) {
  chrome.storage.local.get(['sessions'], (result) => {
    callback(result.sessions || []);
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['isRecording', 'sessions', 'question_stats'], (result) => {
    const defaults = {};
    
    if (result.isRecording === undefined) {
      defaults.isRecording = false;
    }
    if (!result.sessions) {
      defaults.sessions = [];
    }
    if (!result.question_stats) {
      defaults.question_stats = {};
    }
    
    if (Object.keys(defaults).length > 0) {
      chrome.storage.local.set(defaults, () => {
        console.log('[問卷記錄器] 插件已初始化');
      });
    }
  });
});
