# AI Instagram Content Creator

A Chrome extension that uses AI to generate Instagram Stories, Reels scripts, captions, and titles. Post directly to Instagram with AI-powered content.

## Features

- **🤖 AI Story Generation**: Generate engaging story concepts with creative text and hashtags
- **📱 AI Reel Scripts**: Write complete Reel scripts with hook, body, CTA, and music suggestions
- **📝 Catchy Titles & Captions**: Generate 5 unique caption options with hashtags
- **🏷️ Hashtag Suggestions**: Relevant hashtags for your content
- **📸 Direct Instagram Posting**: Post generated content directly to Instagram
- **🔐 Secure API Key Management**: Store your OpenAI/Google AI keys securely

## Installation

1. **Clone or download this repository**
2. **Open Chrome and navigate to `chrome://extensions/`**
3. **Enable "Developer mode"** (toggle in the top right)
4. **Click "Load unpacked"** and select the `ai-instagram-plugin` directory
5. **The extension is now installed!**

## Configuration

1. **Click the extension icon** in your Chrome toolbar
2. **Enter your OpenAI API key** (get it from [platform.openai.com](https://platform.openai.com/account/api-keys))
3. **Select your AI provider** (OpenAI GPT-4o Mini or Google Gemini)
4. **Click "Save Settings"**
5. **Click "Connect Instagram"** to authorize the plugin

## Usage

### While on Instagram.com:

1. **Click the AI Instagram button** that appears on your screen
2. **Generate content** using the popup interface:
   - **Story**: Get AI-generated story text
   - **Reel Script**: Get a complete Reel script with hook, body, and CTA
   - **Titles**: Get 5 caption options with hashtags
3. **Review and edit** the generated content
4. **Post to Instagram** directly from the plugin

### Workflow:

```
🔑 Set up API key → 📱 Connect Instagram → ✍️ Generate content → 📤 Post to Instagram
```

## API Keys Required

### OpenAI (Recommended)
- Get key from: [platform.openai.com/account/api-keys](https://platform.openai.com/account/api-keys)
- Free tier includes $5 credit (enough for thousands of generations)
- Model used: `gpt-4o-mini` (cost-effective, high quality)

### Instagram Graph API
- Automatically handled during Instagram connection process
- Requires Meta Developer account for full features
- Basic functionality works with personal Instagram accounts

## Project Structure

```
ai-instagram-plugin/
├── manifest.json          # Extension configuration
├── popup.html           # Main popup UI
├── popup.js             # Popup logic
├── options.html         # Settings page
├── options.js           # Settings logic
├── content.js           # Content script (injects into Instagram)
├── background.js        # Background script (API handling)
├── content.css          # Custom styles for Instagram
├── icon16.png          # Extension icon (16x16)
├── icon48.png          # Extension icon (48x48)
├── icon128.png         # Extension icon (128x128)
└── README.md           # This file
```

## Development

### Adding New Features

1. **Add message action** in `popup.html` buttons
2. **Handle in `background.js`** with AI generation + Instagram posting
3. **Add UI in `popup.html`** if needed
4. **Test on Instagram.com** to ensure proper injection

### API Integration

The plugin currently supports:
- **OpenAI**: GPT-4o-mini for text generation
- **Google AI**: Gemini 1.5-flash (enable in options)

To add more AI providers, modify `background.js` to handle additional providers.

## Security

- API keys are stored in Chrome's `local storage` (encrypted with OS encryption)
- Keys are never sent to our servers - all API calls go directly to OpenAI/Google
- Instagram OAuth flow uses Meta's official OAuth 2.0 protocol
- Content scripts only inject into `instagram.com` domains

## Customization

### Modify AI Models
Edit `background.js` to change the model:
```javascript
model: provider === 'google' ? 'gemini-1.5-flash' : 'gpt-4o-mini'
```

### Add More Features
1. Add new message handlers in `background.js`
2. Add UI elements in `popup.html`
3. Handle responses in `content.js`

## Troubleshooting

### "API Key Invalid"
- Ensure you've entered a valid OpenAI key
- Check you have sufficient quota/credits
- Try generating a test completion

### "Instagram Connection Failed"
- Ensure you're logged into Instagram in your browser
- Grant all permission requests
- Try refreshing the Instagram page

### Content Not Appearing
- Make sure you're on `instagram.com`
- The content script needs the post/composer area to be visible
- Some Instagram pages may have different DOM structures

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a new branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## Support

- Issues: Create a GitHub Issue
- Questions: Discuss in the Discussions tab
- Email: [your-email@example.com]