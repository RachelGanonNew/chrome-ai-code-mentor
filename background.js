chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'askGemini') {
    handleGeminiRequest(message.prompt)
      .then(response => sendResponse({ feedback: response }))
      .catch(error => sendResponse({ error: error.message }));
    return true; // Keep message channel open for async response
  }
});

async function handleGeminiRequest(prompt) {
  try {
    // Try to use Chrome's built-in Gemini API
    if (chrome.aiOriginTrial && chrome.aiOriginTrial.languageModel) {
      const session = await chrome.aiOriginTrial.languageModel.create({
        systemPrompt: "You are a helpful coding mentor. Provide encouraging, educational feedback to help developers learn and improve. Keep responses concise but informative."
      });
      
      const response = await session.prompt(prompt);
      return response;
    }
    
    // Fallback: Use the page's Gemini integration
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: async (promptText) => {
        // Try to access Gemini through the page context
        if (window.ai && window.ai.languageModel) {
          try {
            const session = await window.ai.languageModel.create();
            return await session.prompt(promptText);
          } catch (e) {
            return null;
          }
        }
        return null;
      },
      args: [prompt]
    });
    
    if (result[0].result) {
      return result[0].result;
    }
    
    // Final fallback: Smart pattern-based responses
    return generateSmartFallback(prompt);
    
  } catch (error) {
    console.error('Gemini request failed:', error);
    return generateSmartFallback(prompt);
  }
}

function generateSmartFallback(prompt) {
  const responses = {
    error: [
      "This error usually happens when there's a syntax issue. Check your brackets and semicolons!",
      "Looks like a common mistake. Try checking your variable names and function calls.",
      "This type of error often means something is undefined. Make sure all variables are declared."
    ],
    function: [
      "Functions are great for organizing code! Consider breaking complex logic into smaller functions.",
      "Nice function! Remember that functions should do one thing well. Keep them focused and reusable.",
      "Functions help make code readable. Try giving your functions descriptive names that explain what they do."
    ],
    variable: [
      "Good variable usage! Remember to use const for values that don't change and let for values that do.",
      "Variables should have meaningful names. 'userData' is better than 'data' or 'x'.",
      "Consider the scope of your variables. Declare them as close to where they're used as possible."
    ],
    loop: [
      "Loops are powerful! Just make sure you have a proper exit condition to avoid infinite loops.",
      "Great use of iteration! Consider if array methods like map() or filter() might be cleaner here.",
      "Loops can be optimized. Think about whether you really need to process every item or if you can break early."
    ]
  };
  
  // Simple keyword matching for fallback responses
  const lowerPrompt = prompt.toLowerCase();
  
  if (lowerPrompt.includes('error') || lowerPrompt.includes('bug')) {
    return responses.error[Math.floor(Math.random() * responses.error.length)];
  }
  if (lowerPrompt.includes('function')) {
    return responses.function[Math.floor(Math.random() * responses.function.length)];
  }
  if (lowerPrompt.includes('variable') || lowerPrompt.includes('var ') || lowerPrompt.includes('let ') || lowerPrompt.includes('const ')) {
    return responses.variable[Math.floor(Math.random() * responses.variable.length)];
  }
  if (lowerPrompt.includes('loop') || lowerPrompt.includes('for') || lowerPrompt.includes('while')) {
    return responses.loop[Math.floor(Math.random() * responses.loop.length)];
  }
  
  return "That's a great question! Keep experimenting and learning. The best way to improve is by writing more code and trying new things.";
}