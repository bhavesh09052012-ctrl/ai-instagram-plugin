// AI Instagram Content Creator - Background Script (Manifest V3)
// Uses fetch() directly against the OpenAI API (no npm packages needed)

let settings = {
  apiKey: '',
  provider: 'openai',
  instagramToken: '',
  instagramUserId: ''
};

// Load saved settings at service worker startup
chrome.storage.local.get(['settings'], (res) => {
  if (res && res.settings) settings = { ...settings, ...res.settings };
});

// Keep settings in sync when the popup or options page saves
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.settings) {
    settings = { ...settings, ...(changes.settings.newValue || {}) };
  }
});

// Generate text with OpenAI
async function generateWithAI(prompt) {
  if (!settings.apiKey) {
    return { error: 'OpenAI API key not configured. Open the extension popup and save your key first.' };
  }

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + settings.apiKey
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 800
      })
    });

    const data = await res.json();

    if (data.error) {
      return { error: data.error.message || 'OpenAI returned an error.' };
    }

    const content = data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : null;

    if (!content) return { error: 'No content returned by the AI.' };
    return { success: true, content: content.trim() };
  } catch (e) {
    return { error: e.message || 'Network error contacting OpenAI.' };
  }
}

// Verify an OpenAI key by listing models
async function verifyKey(apiKey) {
  try {
    const res = await fetch('https://api.openai.com/v1/models', {
      headers: { 'Authorization': 'Bearer ' + apiKey }
    });
    return { ok: res.ok, status: res.status };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// Post an image to Instagram via the Graph API
async function postToInstagram(mediaUrl, caption) {
  if (!settings.instagramToken || !settings.instagramUserId) {
    return { error: 'Instagram is not connected. Click "Connect Instagram" in the popup first.' };
  }

  try {
    // Step 1: create the media container
    const createRes = await fetch(
      `https://graph.facebook.com/${settings.instagramUserId}/media`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_url: mediaUrl,
          caption: caption,
          access_token: settings.instagramToken
        })
      }
    );
    const created = await createRes.json();
    if (created.error) return { error: created.error.message || 'Failed to create media container.' };

    // Step 2: publish the container
    const publishRes = await fetch(
      `https://graph.facebook.com/${settings.instagramUserId}/media`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creation_id: created.id,
          access_token: settings.instagramToken
        })
      }
    );
    const published = await publishRes.json();
    if (published.error) return { error: published.error.message || 'Failed to publish media.' };

    return { success: true, postId: published.id };
  } catch (e) {
    return { error: e.message || 'Network error contacting Instagram.' };
  }
}

// Message router
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message.action === 'verifyKey') {
        const result = await verifyKey(message.apiKey || '');
        sendResponse({ status: result.ok ? 'success' : 'error', ok: result.ok, statusCode: result.status });
        return;
      }

      if (message.action === 'saveSettings') {
        settings = { ...settings, ...(message.settings || {}) };
        await chrome.storage.local.set({ settings });
        sendResponse({ status: 'success', message: 'Settings saved!' });
        return;
      }

      if (message.action === 'getSettings') {
        sendResponse({ status: 'success', settings });
        return;
      }

      if (message.action === 'generateStory') {
        const result = await generateWithAI(
          `Generate an engaging Instagram story concept and short story caption based on this theme: "${message.theme}". ` +
          `Include 1-2 emojis and 3 relevant hashtags. Keep the caption under 200 characters. ` +
          `Format: first line = story idea, second line = caption with hashtags.`
        );
        if (result.success) {
          sendResponse({ status: 'success', content: result.content, storyText: result.content });
        } else {
          sendResponse({ status: 'error', error: result.error });
        }
        return;
      }

      if (message.action === 'generateReelScript' || message.action === 'generateContent') {
        const result = await generateWithAI(
          `Write a complete Instagram Reel script based on: "${message.theme}". ` +
          `Include: 1) HOOK (first 3 seconds), 2) BODY (main content with 3-4 key points), ` +
          `3) CTA (call to action), 4) music suggestion, 5) 3-5 hashtags. ` +
          `Make it engaging and trending.`
        );
        if (result.success) {
          sendResponse({ status: 'success', script: result.content, content: result.content });
        } else {
          sendResponse({ status: 'error', error: result.error });
        }
        return;
      }

      if (message.action === 'generateTitles') {
        const result = await generateWithAI(
          `Generate 5 catchy Instagram post titles/captions about: "${message.theme}". ` +
          `Each must be unique and include 3 relevant hashtags. ` +
          `Put each title on its own line, numbered 1 to 5. Nothing else.`
        );
        if (result.success) {
          const titles = result.content
            .split('\n')
            .map(t => t.trim())
            .filter(t => t.length > 0 && /^[1-5][.)]/.test(t))
            .map(t => t.replace(/^[1-5][.)]\s*/, ''));
          sendResponse({
            status: 'success',
            titles: titles.length > 0 ? titles : result.content.split('\n').filter(t => t.trim()),
            content: result.content
          });
        } else {
          sendResponse({ status: 'error', error: result.error });
        }
        return;
      }

      if (message.action === 'postToInstagram') {
        const result = await postToInstagram(message.mediaUrl, message.caption);
        sendResponse(result.success
          ? { status: 'success', postId: result.postId }
          : { status: 'error', message: result.error });
        return;
      }

      if (message.action === 'getRecentMedia') {
        const res = await fetch(
          `https://graph.facebook.com/${settings.instagramUserId}/media?limit=10&fields=id,caption,media_type,timestamp&access_token=${settings.instagramToken}`
        );
        const data = await res.json();
        sendResponse(data.error
          ? { status: 'error', message: data.error.message }
          : { status: 'success', media: data.data });
        return;
      }

      sendResponse({ status: 'error', message: 'Unknown action: ' + message.action });
    } catch (e) {
      sendResponse({ status: 'error', message: e.message || 'Unexpected error in background script.' });
    }
  })();

  return true; // keep the message channel open for async responses
});
