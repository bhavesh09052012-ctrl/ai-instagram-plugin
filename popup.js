// AI Instagram Content Creator - Popup logic

const apiKeyInput = document.getElementById('apiKey');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const statusMsg = document.getElementById('statusMsg');
const mainSection = document.getElementById('mainSection');
const setupSection = document.getElementById('setupSection');
const resultBox = document.getElementById('resultBox');
const storyBtn = document.getElementById('storyBtn');
const reelBtn = document.getElementById('reelBtn');
const titleBtn = document.getElementById('titleBtn');
const changeKeyBtn = document.getElementById('changeKeyBtn');

function showStatus(type, text) {
  statusMsg.className = 'status ' + type;
  statusMsg.textContent = text;
  setTimeout(() => { statusMsg.className = 'status'; }, 5000);
}

function showResult(text) {
  resultBox.style.display = 'block';
  resultBox.textContent = text;
}

function enterMainMode() {
  setupSection.style.display = 'none';
  mainSection.style.display = 'block';
}

function enterSetupMode() {
  setupSection.style.display = 'block';
  mainSection.style.display = 'none';
  resultBox.style.display = 'none';
}

// Load saved key on open
chrome.storage.local.get(['settings'], (res) => {
  const s = (res && res.settings) || {};
  if (s.apiKey) {
    apiKeyInput.value = s.apiKey;
    enterMainMode();
  } else {
    enterSetupMode();
  }
});

// Save + verify key
saveKeyBtn.addEventListener('click', async () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    showStatus('error', 'Please enter your OpenAI API key.');
    return;
  }

  saveKeyBtn.disabled = true;
  saveKeyBtn.textContent = 'Verifying…';

  const verify = await chrome.runtime.sendMessage({ action: 'verifyKey', apiKey: key });

  saveKeyBtn.disabled = false;
  saveKeyBtn.textContent = 'Save & Verify Key';

  if (verify && verify.ok) {
    await chrome.runtime.sendMessage({
      action: 'saveSettings',
      settings: { apiKey: key, provider: 'openai' }
    });
    showStatus('success', 'Key verified and saved!');
    enterMainMode();
  } else {
    showStatus('error', 'Invalid API key (HTTP ' + (verify && verify.statusCode ? verify.statusCode : '?') + '). Check it and try again.');
  }
});

changeKeyBtn.addEventListener('click', () => {
  enterSetupMode();
  apiKeyInput.focus();
});

function askTheme(label) {
  const theme = prompt(`Enter a theme/topic for your ${label}:`);
  return theme ? theme.trim() : null;
}

async function runGenerate(button, label, action, formatResult) {
  const theme = askTheme(label);
  if (!theme) return;

  const original = button.textContent;
  button.disabled = true;
  button.textContent = 'Generating…';

  try {
    const response = await chrome.runtime.sendMessage({ action, theme });

    if (response && response.status === 'success') {
      showResult(formatResult ? formatResult(response) : (response.content || ''));
    } else {
      showResult('⚠️ ' + ((response && (response.error || response.message)) || 'Generation failed.'));
    }
  } catch (e) {
    showResult('⚠️ ' + (e.message || 'Could not reach the background script.'));
  } finally {
    button.disabled = false;
    button.textContent = original;
  }
}

storyBtn.addEventListener('click', () => {
  runGenerate(storyBtn, 'story', 'generateStory', r => r.content || r.storyText);
});

reelBtn.addEventListener('click', () => {
  runGenerate(reelBtn, 'Reel', 'generateReelScript', r => r.script || r.content);
});

titleBtn.addEventListener('click', () => {
  runGenerate(titleBtn, 'post', 'generateTitles', r => {
    if (r.titles && r.titles.length) {
      return r.titles.map((t, i) => (i + 1) + '. ' + t).join('\n\n');
    }
    return r.content || '';
  });
});