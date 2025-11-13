let isRecording = false;
let currentSession = null;
let recordedQuestions = new Map();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'startRecording') {
    startRecording();
    sendResponse({ success: true });
  } else if (message.action === 'stopRecording') {
    stopRecording();
    sendResponse({ success: true });
  } else if (message.action === 'getStatus') {
    sendResponse({ isRecording, sessionId: currentSession?.session_id });
  }
  return true;
});

function startRecording() {
  if (isRecording) return;
  
  isRecording = true;
  currentSession = {
    session_id: generateUUID(),
    url: window.location.href,
    timestamp: new Date().toISOString(),
    questions: []
  };
  recordedQuestions.clear();
  
  attachEventListeners();
  console.log('[問卷記錄器] 開始記錄', currentSession.session_id);
}

function stopRecording() {
  if (!isRecording) return;
  
  isRecording = false;
  
  if (currentSession && currentSession.questions.length > 0) {
    chrome.runtime.sendMessage({
      action: 'saveSession',
      session: currentSession
    });
    console.log('[問卷記錄器] 停止記錄，已保存', currentSession.questions.length, '個問題');
  }
  
  removeEventListeners();
  currentSession = null;
  recordedQuestions.clear();
}

function attachEventListeners() {
  const formFields = document.querySelectorAll('input, select, textarea');
  
  formFields.forEach(field => {
    if (QuestionExtractor.shouldSkipField(field)) return;
    
    field.addEventListener('change', handleFieldChange);
    field.addEventListener('blur', handleFieldChange);
    
    if (field.tagName.toLowerCase() === 'input' && 
        (field.type === 'text' || field.type === 'email' || field.type === 'number' || field.type === 'tel')) {
      field.addEventListener('input', debounce(handleFieldChange, 1000));
    }
  });
}

function removeEventListeners() {
  const formFields = document.querySelectorAll('input, select, textarea');
  
  formFields.forEach(field => {
    field.removeEventListener('change', handleFieldChange);
    field.removeEventListener('blur', handleFieldChange);
    field.removeEventListener('input', handleFieldChange);
  });
}

function handleFieldChange(event) {
  if (!isRecording) return;
  
  const element = event.target;
  
  if (QuestionExtractor.shouldSkipField(element)) return;
  
  const value = QuestionExtractor.getFieldValue(element);
  
  if (!value || value.trim().length === 0) return;
  
  const selector = QuestionExtractor.generateSelector(element);
  const questionData = QuestionExtractor.extractQuestionText(element);
  const fieldType = QuestionExtractor.getFieldType(element);
  
  const questionRecord = {
    question_text: questionData.text,
    field_type: fieldType,
    field_selector: selector,
    answer: value,
    extraction_method: questionData.method,
    timestamp: new Date().toISOString()
  };
  
  const existingIndex = currentSession.questions.findIndex(
    q => q.field_selector === selector
  );
  
  if (existingIndex >= 0) {
    currentSession.questions[existingIndex] = questionRecord;
  } else {
    currentSession.questions.push(questionRecord);
  }
  
  console.log('[問卷記錄器] 記錄:', questionData.text, '=', value);
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

chrome.storage.local.get(['isRecording'], (result) => {
  if (result.isRecording) {
    startRecording();
  }
});
