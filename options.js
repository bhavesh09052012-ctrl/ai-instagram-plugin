// AI Instagram Content Creator - Options page logic

const form = document.getElementById('settingsForm');
const statusMsg = document.getElementById('statusMsg');
const apiKeyInput = document.getElementById('apiKey');
const tokenInput = document.getElementById('instagramToken');
const userIdInput = document.getElementById('instagramUserId');
const saveBtn = document.getElementById('saveBtn');

// Load existing settings
chrome.storage.local.get(['settings'], (res) => {
  const s = (res && res.settings) || {};
  if (s.apiKey) apiKeyInput.value = s.apiKey;
  if (s.instagramToken) tokenInput.value = s.instagramToken;
  if (s.instagramUserId) userIdInput.value = s.instagramUserId;
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const apiKey = apiKeyInput.value.trim();
  const instagramToken = tokenInput.value.trim();
  const instagramUserId = userIdInput.value.trim();

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';
  statusMsg.className = 'status-msg';

  try {
    const response = await chrome.runtime.sendMessage({
      action: 'saveSettings',
      settings: {
        apiKey,
        provider: 'openai',
        instagramToken,
        instagramUserId
      }
    });

    if (response && response.status === 'success') {
      statusMsg.className = 'status-msg success';
      statusMsg.textContent = 'Settings saved successfully!';
    } else {
      statusMsg.className = 'status-msg error';
      statusMsg.textContent = 'Failed to save settings.';
    }
  } catch (err) {
    statusMsg.className = 'status-msg error';
    statusMsg.textContent = 'Error: ' + (err.message || 'could not save settings');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Settings';
    setTimeout(() => { statusMsg.className = 'status-msg'; }, 4000);
  }
});