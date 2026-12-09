// AI Instagram Content Creator - Content Script
// This script injects AI buttons and interfaces into Instagram.com

// Wait for Instagram to load
function waitForInstagramReady(callback) {
  const maxAttempts = 50;
  let attempts = 0;

  function check() {
    attempts++;
    const postTextArea = document.querySelector('textarea[placeholder="Add a caption..."]');
    const storyComposer = document.querySelector('div[role="textbox"][placeholder="What do you want to share?"]');
    const reelUploadButton = document.querySelector('shoestring-button[icon="camera"]');

    if (attempts >= maxAttempts) {
      console.log("AI Instagram: Max attempts reached, injecting anyway");
      callback({ textarea: null, storyComposer: null, reelButton: null });
      return;
    }

    // Check if key elements exist
    if (postTextArea || storyComposer || reelUploadButton) {
      callback({ textarea: postTextArea, storyComposer: storyComposer, reelButton: reelUploadButton });
    } else {
      setTimeout(check, 500);
    }
  }

  check();
}

// Create AI action button
function createAIButton() {
  const button = document.createElement('div');
  button.className = '_ai-instagram-button';
  button.innerHTML = `
    <div style="
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 2147483647;
      background: linear-gradient(135deg, #f09433 0%, #eb4d4b 100%);
      color: white;
      padding: 12px 20px;
      border-radius: 20px;
      font-family: 'SF Pro Rounded', 'SF UI Display', sans-serif;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      backdrop-filter: blur(10px);
    ">
      🤖 AI Instagram
    </div>
  `;

  button.addEventListener('click', function() {
    // Extension popups cannot be opened programmatically; show a hint instead
    const hint = document.createElement('div');
    hint.style.cssText = `
      position: fixed; bottom: 85px; right: 20px; z-index: 2147483647;
      background: #262626; color: #fff; padding: 10px 16px; border-radius: 10px;
      font-family: sans-serif; font-size: 13px; box-shadow: 0 4px 12px rgba(0,0,0,0.4);
    `;
    hint.textContent = 'Click the AI Instagram icon in your Chrome toolbar to create content!';
    document.body.appendChild(hint);
    setTimeout(() => hint.remove(), 3500);
  });

  return button;
}

// Inject button into page
(function() {
  const existing = document.querySelector('_ai-instagram-button');
  if (existing) return;

  const button = createAIButton();
  document.body.appendChild(button);

  // Also check for Instagram's default post dialog
  waitForInstagramReady(function(elements) {
    if (elements.textarea) {
      // Add AI button next to the caption field
      const wrapper = document.createElement('div');
      wrapper.style.cssText = `
        position: relative;
        margin-top: 10px;
      `;
      wrapper.innerHTML = `
        <button style="
          position: absolute;
          right: 0;
          top: -35px;
          background: #1278D7;
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 12px;
          cursor: pointer;
          font-family: 'SF Pro Rounded', sans-serif;
        ">
          AI Caption
        </button>
      `;
      
      wrapper.querySelector('button').addEventListener('click', function() {
        const caption = elements.textarea.value;
        if (!caption) {
          alert('Please add some text first');
          return;
        }
        chrome.runtime.sendMessage({
          action: 'generateCaption',
          caption: caption
        });
      });

      elements.textarea.parentNode.appendChild(wrapper);
    }
  });
})();

// Listen for messages from popup/background
chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
  if (message.action === 'generateStory') {
    const textarea = document.querySelector('div[role="textbox"][placeholder="What do you want to share?"]');
    if (textarea) {
      textarea.value = message.storyText;
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  if (message.action === 'generateReelScript') {
    // Create a modal with the reel script
    const modal = document.createElement('div');
    modal.style.cssText = `
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.8);
      z-index: 999999;
      color: white;
      font-family: 'SF Pro Display', sans-serif;
    `;
    modal.innerHTML = `
      <div style="
        position: absolute;
        top: 50%; left: 50%; transform: translate(-50%, -50%);
        background: #262626;
        padding: 30px;
        border-radius: 15px;
        max-width: 500px;
        width: 90%;
        max-height: 80%;
        overflow-y: auto;
        font-size: 14px;
      ">
        <h3 style="margin: 0 0 20px 0; color: #f09433;">📱 AI Reel Script</h3>
        <pre style="white-space: pre-wrap; margin: 0; font-size: 13px;">${message.script}</pre>
        <button style="
          position: absolute;
          bottom: 20px;
          right: 30px;
          background: #f09433;
          color: #000;
          border: none;
          padding: 10px 20px;
          border-radius: 20px;
          cursor: pointer;
          font-weight: 600;
        ">
          Copy Script
        </button>
      </div>
    `;
    document.body.appendChild(modal);

    // Copy to clipboard on button click
    modal.querySelector('button').addEventListener('click', async function() {
      await navigator.clipboard.writeText(message.script);
      alert('Reel script copied to clipboard!');
      document.body.removeChild(modal);
    });
  }

  if (message.action === 'generateTitle') {
    // Show title suggestions
    const suggestions = message.titles;
    const ul = document.createElement('ul');
    ul.style.cssText = 'margin: 0; padding: 10px 0;';
    
    suggestions.forEach((title, i) => {
      const li = document.createElement('li');
      li.style.cssText = 'margin: 5px 0; padding: 8px; background: #333; border-radius: 6px;';
      li.textContent = `${i + 1}. ${title}`;
      li.addEventListener('click', function() {
        const textarea = document.querySelector('textarea[placeholder="Add a caption..."]');
        if (textarea) {
          textarea.value = title;
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
          document.body.removeChild(modal);
        }
      });
      ul.appendChild(li);
    });

    const modal = document.createElement('div');
    modal.style.cssText = `
      position: fixed;
      top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: #262626;
      padding: 20px;
      border-radius: 15px;
      max-width: 400px;
      width: 90%;
      z-index: 999999;
      color: white;
      font-family: 'SF Pro Display', sans-serif;
    `;
    modal.innerHTML = `
      <h3 style="margin: 0 0 15px 0; color: #f09433;">📝 Title Suggestions</h3>
      ${ul.outerHTML}
      <button style="
        position: absolute;
        top: 20px;
        right: 20px;
        background: #1278d7;
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 12px;
      ">Close
      </button>
    `;
    document.body.appendChild(modal);
  }

  return true; // Keep message channel open for async responses
});