// AI Instagram Content Creator - Background Script
// Handles API communications, token management, and AI generation

const { OpenAI } = require('openai');

// Store user settings
let userSettings = {
  openAIKey: '',
  instagramToken: '',
  instagramUserId: '',
  aiProvider: 'openai' // or 'google', 'anthropic'
};

// Initialize OpenAI
function initOpenAI() {
  if (!userSettings.openAIKey) return null;
  return new OpenAI({ apiKey: userSettings.openAIKey });
}

// Generate content using AI
async function generateWithAI(prompt, provider = 'openai') {
  const openai = initOpenAI();
  if (!openai) {
    return { error: 'OpenAI API key not configured. Please set it in options.' };
  }

  try {
    const response = await openai.chat.completions.create({
      model: provider === 'google' ? 'gemini-1.5-flash' : 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1000
    });

    return {
      success: true,
      content: response.choices[0].message.content
    };
  } catch (error) {
    console.error('AI Generation Error:', error);
    return { error: error.message || 'Failed to generate content' };
  }
}

// Handle messages from popup or content script
chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
  console.log('Background: Received message', message.action);

  if (message.action === 'generateStory') {
    generateWithAI(`Generate an engaging Instagram story concept and text based on: "${message.theme}". Make it creative, engaging, and include hashtags. Keep it under 200 characters for the caption.`, userSettings.aiProvider)
      .then(result => {
        if (result.success) {
          chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {
              action: 'storyGenerated',
              storyText: result.content
            });
          });
        } else {
          sendResponse({ status: 'error', message: result.error });
        }
      });
    return true; // Keep message channel open
  }

  if (message.action === 'generateReelScript') {
    generateWithAI(`Write a complete Instagram Reel script based on: "${message.theme}". Include:
1. Hook (first 3 seconds - must be captivating)
2. Main content/body
3. Call-to-action (CTA)
4. Suggested background music/audio
5. Shot suggestions

Make it engaging and trending. Format as a complete script.`, userSettings.aiProvider)
      .then(result => {
        if (result.success) {
          sendResponse({ status: 'success', script: result.content });
        } else {
          sendResponse({ status: 'error', message: result.error });
        }
      });
    return true;
  }

  if (message.action === 'generateTitles') {
    generateWithAI(`Generate 5 catchy Instagram post titles/captions based on: "${message.theme}". Each should be unique, engaging, and include relevant hashtags. Keep each under 250 characters.`, userSettings.aiProvider)
      .then(result => {
        if (result.success) {
          const titles = result.content.split('\n').filter(t => t.trim()).map(t => t.trim());
          sendResponse({ status: 'success', titles: titles });
        } else {
          sendResponse({ status: 'error', message: result.error });
        }
      });
    return true;
  }

  if (message.action === 'postToInstagram') {
    // Post content to Instagram Graph API
    const { mediaType, mediaUrl, caption } = message;
    
    fetch(`https://graph.facebook.com/${userSettings.instagramUserId}/media`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        image_url: mediaUrl,
        caption: caption,
        access_token: userSettings.instagramToken
      })
    })
    .then(async response => {
      const data = await response.json();
      if (data.id) {
        // Publish the media
        return fetch(`https://graph.facebook.com/${userSettings.instagramUserId}/media`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            creation_id: data.id,
            access_token: userSettings.instagramToken
          })
        });
      }
      throw new Error(data.error || 'Failed to create media');
    })
    .then(publishResponse => {
      const publishData = publishResponse.json();
      sendResponse({ status: 'success', postId: publishData.id });
    })
    .catch(error => {
      console.error('Instagram Post Error:', error);
      sendResponse({ status: 'error', message: error.message });
    });
    return true;
  }

  if (message.action === 'getRecentMedia') {
    // Get recent media for AI analysis
    fetch(`https://graph.facebook.com/${userSettings.instagramUserId}/media?limit=10&fields=id,caption,media_type,timestamp&access_token=${userSettings.instagramToken}`)
      .then(response => response.json())
      .then(data => {
        sendResponse({ status: 'success', media: data.data });
      })
      .catch(error => {
        sendResponse({ status: 'error', message: error.message });
      });
    return true;
  }

  if (message.action === 'saveSettings') {
    userSettings = { ...userSettings, ...message.settings };
    chrome.storage.local.set({ userSettings }, function() {
      sendResponse({ status: 'success', message: 'Settings saved!' });
    });
    return true;
  }

  if (message.action === 'getSettings') {
    chrome.storage.local.get(['userSettings'], function(result) {
      sendResponse({ status: 'success', settings: result.userSettings || {} });
    });
    return true;
  }

  return true; // Keep message channel open for async
});

// Initialize settings on extension install/upgrade
chrome.runtime.onInstalled.addListener(function() {
  chrome.storage.local.get(['userSettings'], function(result) {
    if (!result.userSettings) {
      chrome.storage.local.set({
        userSettings: {
          openAIKey: '',
          instagramToken: '',
          instagramUserId: '',
          aiProvider: 'openai'
        }
      });
    }
  });
});