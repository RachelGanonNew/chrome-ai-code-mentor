class CodeMentor {
  constructor() {
    this.isActive = false;
    this.lastCode = '';
    this.learningPath = [];
    this.init();
  }

  async init() {
    console.log('AI Mentor initializing...');
    this.createMentorUI();
    this.detectCodeEditor();
    this.startMentoring();
    console.log('AI Mentor ready!');
  }

  createMentorUI() {
    const mentor = document.createElement('div');
    mentor.id = 'ai-mentor';
    mentor.innerHTML = `
      <div class="mentor-header">
        <span>🤖 AI Mentor</span>
        <button id="mentor-toggle">Start Learning</button>
      </div>
      <div class="mentor-content">
        <div id="live-feedback">Write some code to get started!</div>
        <div id="learning-tips"></div>
        <button id="ask-gemini">Ask Gemini</button>
      </div>
    `;
    document.body.appendChild(mentor);

    document.getElementById('mentor-toggle').onclick = () => this.toggleMentor();
    document.getElementById('ask-gemini').onclick = () => this.askGemini();
  }

  detectCodeEditor() {
    // GitHub
    this.codeEditor = document.querySelector('.CodeMirror textarea') || 
                     document.querySelector('textarea[data-testid="file-editor-textarea"]') ||
                     // CodePen  
                     document.querySelector('#code_editor textarea') ||
                     // JSFiddle
                     document.querySelector('.CodeMirror-code') ||
                     // Generic
                     document.querySelector('textarea, .monaco-editor, .ace_editor');
  }

  async startMentoring() {
    if (!this.codeEditor) return;
    
    setInterval(() => {
      if (this.isActive) {
        this.analyzeCode();
      }
    }, 2000);
  }

  async analyzeCode() {
    const currentCode = this.getCurrentCode();
    if (currentCode === this.lastCode || !currentCode.trim()) return;
    
    this.lastCode = currentCode;
    
    // Detect language
    const language = this.detectLanguage(currentCode);
    
    // Analyze with AI
    const feedback = await this.getAIFeedback(currentCode, language);
    this.displayFeedback(feedback);
    
    // Check for common issues
    const issues = this.detectIssues(currentCode, language);
    if (issues.length > 0) {
      this.showIssues(issues);
    }
  }

  getCurrentCode() {
    if (this.codeEditor.value) return this.codeEditor.value;
    if (this.codeEditor.textContent) return this.codeEditor.textContent;
    
    // CodeMirror
    const cm = this.codeEditor.closest('.CodeMirror');
    if (cm && cm.CodeMirror) return cm.CodeMirror.getValue();
    
    return '';
  }

  detectLanguage(code) {
    if (code.includes('function') && code.includes('{')) return 'javascript';
    if (code.includes('def ') && code.includes(':')) return 'python';
    if (code.includes('public class')) return 'java';
    if (code.includes('<html') || code.includes('<div')) return 'html';
    if (code.includes('display:') || code.includes('color:')) return 'css';
    return 'javascript'; // default
  }

  async getAIFeedback(code, language) {
    try {
      // Use Chrome's Gemini API
      const response = await chrome.runtime.sendMessage({
        type: 'askGemini',
        prompt: `As a coding mentor, analyze this ${language} code and provide helpful feedback. Focus on: 1) What they're doing well 2) One improvement suggestion 3) Why it matters for learning. Keep it encouraging and educational. Code: ${code.substring(0, 500)}`
      });
      
      return response.feedback || this.getFallbackFeedback(code, language);
    } catch (e) {
      return this.getFallbackFeedback(code, language);
    }
  }

  getFallbackFeedback(code, language) {
    const tips = {
      javascript: [
        "Great! You're using JavaScript. Try using const/let instead of var for better scope control.",
        "Nice function! Consider adding error handling with try/catch blocks.",
        "Good progress! Remember to use meaningful variable names for better readability."
      ],
      python: [
        "Excellent Python code! Consider using list comprehensions for more Pythonic style.",
        "Good work! Remember to follow PEP 8 naming conventions (snake_case).",
        "Nice! Try adding type hints to make your code more maintainable."
      ],
      html: [
        "Great HTML structure! Don't forget to add alt attributes to images for accessibility.",
        "Good markup! Consider using semantic HTML5 elements like <section> and <article>.",
        "Nice work! Remember to include proper meta tags for SEO."
      ]
    };
    
    const langTips = tips[language] || tips.javascript;
    return langTips[Math.floor(Math.random() * langTips.length)];
  }

  detectIssues(code, language) {
    const issues = [];
    
    // Common issues across languages
    if (code.includes('console.log') && language === 'javascript') {
      issues.push({
        type: 'debug',
        message: 'Remember to remove console.log statements before production!',
        severity: 'low'
      });
    }
    
    if (code.length > 1000 && !code.includes('function') && !code.includes('def')) {
      issues.push({
        type: 'structure',
        message: 'Consider breaking this into smaller functions for better organization.',
        severity: 'medium'
      });
    }
    
    if (language === 'javascript' && code.includes('==') && !code.includes('===')) {
      issues.push({
        type: 'best-practice',
        message: 'Use === instead of == for strict equality comparison.',
        severity: 'medium'
      });
    }
    
    return issues;
  }

  displayFeedback(feedback) {
    const feedbackDiv = document.getElementById('live-feedback');
    feedbackDiv.innerHTML = `
      <div class="feedback-item">
        <span class="feedback-icon">💡</span>
        <span>${feedback}</span>
      </div>
    `;
  }

  showIssues(issues) {
    const tipsDiv = document.getElementById('learning-tips');
    tipsDiv.innerHTML = issues.map(issue => `
      <div class="tip-item ${issue.severity}">
        <span class="tip-icon">${issue.severity === 'high' ? '⚠️' : '💡'}</span>
        <span>${issue.message}</span>
      </div>
    `).join('');
  }

  async askGemini() {
    const currentCode = this.getCurrentCode();
    if (!currentCode.trim()) {
      alert('Write some code first, then ask me anything!');
      return;
    }
    
    const question = prompt('What would you like to know about your code?');
    if (!question) return;
    
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'askGemini',
        prompt: `User question: "${question}" about this code: ${currentCode.substring(0, 800)}. Provide a helpful, educational answer.`
      });
      
      this.displayFeedback(`Q: ${question}\nA: ${response.feedback || 'Try rephrasing your question!'}`);
    } catch (e) {
      this.displayFeedback('Sorry, I couldn\'t connect to Gemini right now. Try again!');
    }
  }

  toggleMentor() {
    this.isActive = !this.isActive;
    const button = document.getElementById('mentor-toggle');
    button.textContent = this.isActive ? 'Stop Learning' : 'Start Learning';
    
    if (this.isActive) {
      document.getElementById('live-feedback').textContent = 'AI Mentor is watching... Start coding!';
    } else {
      document.getElementById('live-feedback').textContent = 'AI Mentor paused. Click "Start Learning" to resume.';
    }
  }
}

// Initialize when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new CodeMentor());
} else {
  new CodeMentor();
}