const QuestionExtractor = {
  extractQuestionText(element) {
    let questionText = '';
    let extractionMethod = 'unknown';

    if (element.labels && element.labels.length > 0) {
      questionText = element.labels[0].innerText.trim();
      extractionMethod = 'label';
    }
    else if (element.placeholder && element.placeholder.trim().length > 0) {
      questionText = element.placeholder.trim();
      extractionMethod = 'placeholder';
    }
    else if (element.getAttribute('aria-label')) {
      questionText = element.getAttribute('aria-label').trim();
      extractionMethod = 'aria-label';
    }
    else if (element.name && element.name.trim().length > 0) {
      questionText = element.name.replace(/[-_]/g, ' ').trim();
      extractionMethod = 'name';
    }
    else {
      let parent = element.parentElement;
      let depth = 0;
      
      while (parent && depth < 3 && !questionText) {
        const textNodes = Array.from(parent.childNodes)
          .filter(node => node.nodeType === Node.TEXT_NODE)
          .map(node => node.textContent.trim())
          .filter(text => text.length > 2);
        
        if (textNodes.length > 0) {
          questionText = textNodes[0];
          extractionMethod = 'text_node';
          break;
        }

        const prevSibling = element.previousElementSibling;
        if (prevSibling) {
          const siblingText = prevSibling.innerText || prevSibling.textContent;
          if (siblingText && siblingText.trim().length > 0) {
            questionText = siblingText.trim();
            extractionMethod = 'adjacent_text';
            break;
          }
        }

        const parentText = Array.from(parent.children)
          .filter(child => !child.contains(element))
          .map(child => child.innerText || child.textContent)
          .filter(text => text && text.trim().length > 2);
        
        if (parentText.length > 0) {
          questionText = parentText[0].trim();
          extractionMethod = 'parent_sibling';
          break;
        }
        
        parent = parent.parentElement;
        depth++;
      }
    }

    if (!questionText) {
      questionText = element.id || element.className || '未識別問題';
      extractionMethod = 'fallback';
    }

    return {
      text: questionText,
      method: extractionMethod
    };
  },

  getFieldType(element) {
    const tagName = element.tagName.toLowerCase();
    
    if (tagName === 'input') {
      const inputType = element.type || 'text';
      return `input[${inputType}]`;
    } else if (tagName === 'select') {
      return 'select';
    } else if (tagName === 'textarea') {
      return 'textarea';
    }
    
    return tagName;
  },

  generateSelector(element) {
    if (element.id) {
      return `#${element.id}`;
    }
    
    if (element.name) {
      return `[name="${element.name}"]`;
    }

    if (element.className) {
      const classes = element.className.split(' ').filter(c => c.trim());
      if (classes.length > 0) {
        return `.${classes[0]}`;
      }
    }

    let path = [];
    let current = element;
    
    while (current && current.tagName) {
      let selector = current.tagName.toLowerCase();
      
      if (current.parentElement) {
        const siblings = Array.from(current.parentElement.children);
        const index = siblings.indexOf(current);
        if (index >= 0) {
          selector += `:nth-child(${index + 1})`;
        }
      }
      
      path.unshift(selector);
      current = current.parentElement;
      
      if (path.length >= 4) break;
    }
    
    return path.join(' > ');
  },

  getFieldValue(element) {
    const tagName = element.tagName.toLowerCase();
    const fieldType = element.type;

    if (fieldType === 'checkbox' || fieldType === 'radio') {
      return element.checked ? (element.value || 'checked') : '';
    }

    if (tagName === 'select') {
      const selectedOptions = Array.from(element.selectedOptions || []);
      return selectedOptions.map(opt => opt.text || opt.value).join(', ');
    }

    return element.value || '';
  },

  shouldSkipField(element) {
    const type = element.type;
    
    if (type === 'password') return true;
    if (type === 'hidden') return true;
    if (type === 'file') return true;
    if (type === 'submit') return true;
    if (type === 'button') return true;
    if (type === 'reset') return true;

    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return true;
    }

    return false;
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = QuestionExtractor;
}
