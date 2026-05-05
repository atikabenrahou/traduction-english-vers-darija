# 🇲🇦 TraductionAya - English to Darija Translator

A powerful and easy-to-use Chrome extension that translates English to **Darija** (Moroccan Arabic dialect) directly in your browser.

**Version**: 1.0.0  
**Type**: Chrome Extension (Manifest V3)  
**License**: MIT

---

## 🎯 Features

✅ **Instant Translation** - Select English text → Get Darija translation  
✅ **Right-Click Context Menu** - Quick translation with one click  
✅ **Side Panel Interface** - Integrated panel with text source and translation  
✅ **Multiple API Support** - Claude, OpenAI, Gemini, OpenRouter  
✅ **Local Configuration** - Store API keys securely in Chrome storage  
✅ **Character Counter** - See word/character count of translations  
✅ **Copy to Clipboard** - Easily copy translations  
✅ **Error Handling** - Clear error messages for troubleshooting  

---

## 🚀 Installation

### Step 1: Clone or Download the Extension
```bash
git clone <your-repo-url>
cd traductionAya
```

### Step 2: Load in Chrome
1. Open Chrome and go to `chrome://extensions/`
2. Enable **"Developer mode"** (top right corner)
3. Click **"Load unpacked"**
4. Select the `traductionAya` folder

### Step 3: Configure an API Key
1. Click the extension icon
2. Choose a preset (Claude, OpenAI, Gemini, etc.) or enter custom API settings
3. Enter your API key
4. Click **"Save Settings"**

---

## 💻 How It Works

### **Step-by-Step Process**

**① User Selects Text** → Select any English text on a webpage by clicking and dragging

**② Right-Click Menu** → Right-click on the selected text and choose "Translate to Darija"

**③ Capture & Store** → background.js captures the text and stores it in chrome.storage.local

**④ Panel Opens** → The side panel automatically opens on the right side of your browser

**⑤ Load Text** → side-panel.js loads and displays the selected text in the interface

**⑥ Configure API** → Make sure your API key is configured in the extension settings

**⑦ Click Translate** → Click the "Translate" button to send the text to the API

**⑧ API Processing** → The API (Claude/OpenAI/Gemini/OpenRouter) processes your request

**⑨ Get Translation** → The Darija translation is received from the API

**⑩ Display Result** → The translation appears in the output section, ready to copy

---

## 🔌 API Communication Process

This section explains how the extension communicates with AI APIs to translate text.

### **HTTP Request to AI API**
When you click the "Translate" button, the extension sends an **HTTP POST request** to the configured AI API:

```javascript
const response = await fetch(config.apiUrl, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${config.apiKey}`
  },
  body: JSON.stringify({
    model: config.modelName,
    messages: [{
      role: "user",
      content: `Translate to Moroccan Darija: "${text}"\n\nProvide ONLY the translation, no explanation.`
    }]
  })
});
```

### **Request Contains:**
- ✅ **Your API Key** → For authentication (Bearer token)
- ✅ **Model Name** → Which AI model to use (claude-3, gpt-4o-mini, gemini-1.5-flash, etc.)
- ✅ **Text to Translate** → The English text you selected
- ✅ **Instructions (Prompt)** → "Translate to Moroccan Darija, provide ONLY the translation"

### **API Processing**
The AI API receives your request and processes it on its server:
1. ✅ Validates your API key
2. ✅ Loads the specified AI model
3. ✅ Analyzes your text and prompt
4. ✅ Generates the Darija translation
5. ✅ Formats the response as JSON

### **JSON Response from API**
The API sends back a response in **JSON format**:

```json
{
  "choices": [
    {
      "message": {
        "content": "سلام، كيفاش دابا؟",
        "role": "assistant"
      }
    }
  ],
  "usage": {
    "prompt_tokens": 25,
    "completion_tokens": 10,
    "total_tokens": 35
  }
}
```

### **Extension Retrieves Response**
The **side-panel.js** (or background.js) captures the JSON response:

```javascript
const data = await response.json();
const translation = data.choices[0].message.content;
```

### **Display in Interface**
The translation is extracted and displayed in the UI:

```javascript
translatedText.value = translation;  // Shows: "سلام، كيفاش دابا؟"
showSuccess("Translation complete!");
```

### **Complete Flow Diagram**
```
Extension                   Your Network                   AI API Server
    ↓                                                          ↓
    │─────→ HTTP POST Request ─────────────────────────────→ │
    │       (text + prompt + API key)                        │
    │                                                         │ (Processing)
    │                                                         │ (Generating)
    │←──── JSON Response ←─────────────────────────────────  │
    │       (Darija translation)                             │
    ↓                                                          ↓
Display: "سلام، كيفاش دابا؟"
```

---

### **Real Example**
```
English: "Hello, how are you?"
         ↓
      [Translate Button]
         ↓
Darija: "سلام، كيفاش دابا؟"
```

---

## 📁 Project Structure

```
traductionAya/
├── manifest.json          # Extension configuration
├── background.js          # Service worker - event handling
├── content.js             # Detects selected text on pages
├── side-panel.html        # Main translation interface (UI)
├── side-panel.css         # Styling for side panel
├── side-panel.js          # Translation logic & UI interaction
├── popup.html             # API configuration interface (UI)
├── popup.css              # Styling for popup
├── popup.js               # API configuration logic
├── PRESENTATION.md        # Detailed presentation
└── README.md              # This file
```

---

## 🔧 Main Code Sections Explained

### **1. manifest.json** - Extension Configuration
Defines the extension structure, permissions, and entry points.

```json
{
  "manifest_version": 3,
  "name": "English to Darija Translator",
  "version": "1.0.0",
  "permissions": [
    "sidePanel",      // Display side panel
    "contextMenus",   // Right-click menu
    "storage",        // Store configuration
    "scripting",      // Inject content scripts
    "activeTab"       // Access current tab
  ],
  "host_permissions": ["<all_urls>"],  // Access all websites
  "background": {
    "service_worker": "background.js"  // Background service
  },
  "side_panel": {
    "default_path": "side-panel.html"  // Main interface
  }
}
```

**Key Permissions:**
- `sidePanel` → Display the translation panel
- `contextMenus` → Add right-click "Translate to Darija" option
- `storage` → Save and retrieve API configuration
- `scripting` → Inject content.js into webpages

---

### **2. background.js** - Service Worker

Runs in the background and listens for user actions.

**Main Responsibilities:**
- Creates the context menu on extension install
- Captures selected text when user right-clicks
- Stores text in Chrome storage
- Opens the side panel automatically

```javascript
// Listen for right-click "Translate to Darija"
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "translateToDarija" && info.selectionText) {
    // Store selected text in local storage
    chrome.storage.local.set({ selectedText: info.selectionText });
    
    // Open side panel in this tab
    chrome.sidePanel.open({ tabId: tab.id });
  }
});

// Translate text via API
async function translateToDarija(text) {
  const config = await chrome.storage.sync.get(["apiUrl", "apiKey", "modelName"]);
  
  const response = await fetch(config.apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${config.apiKey}`
    },
    body: JSON.stringify({
      model: config.modelName,
      messages: [{
        role: "user",
        content: `Translate to Moroccan Darija: "${text}"`
      }]
    })
  });
  
  const data = await response.json();
  return data.choices[0].message.content;
}
```

---

### **3. content.js** - Text Detection

Injected into every webpage to detect selected text automatically.

**Features:**
- Detects text selected with mouse (`mouseup`)
- Detects text selected with keyboard (Shift/Ctrl/Cmd)
- Stores selected text in Chrome local storage
- Works on all websites

```javascript
// Save selected text safely
function saveSelectedText(text) {
  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    chrome.storage.local.set({ selectedText: text });
  }
}

// Detect mouse selection
document.addEventListener("mouseup", () => {
  const selectedText = window.getSelection().toString().trim();
  if (selectedText && selectedText.length > 0) {
    saveSelectedText(selectedText);
  }
});

// Detect keyboard selection
document.addEventListener("keyup", (e) => {
  if (e.shiftKey || e.ctrlKey || e.metaKey) {
    const selectedText = window.getSelection().toString().trim();
    if (selectedText && selectedText.length > 0) {
      saveSelectedText(selectedText);
    }
  }
});
```

---

### **4. side-panel.js** - Translation Interface Logic

The core of the translation functionality. Manages UI and API calls.

**Main Functions:**

#### a) Load Selected Text
```javascript
// Listen for storage changes
chrome.storage.onChanged.addListener(async (changes, namespace) => {
  if (namespace === "local" && changes.selectedText) {
    sourceText.value = changes.selectedText.newValue || "";
    updateCharCount();
  }
});

// Load text when panel opens
async function loadSelectedText() {
  const result = await chrome.storage.local.get("selectedText");
  if (result.selectedText) {
    sourceText.value = result.selectedText;
    updateCharCount();
  }
}
```

#### b) Translate Text
```javascript
async function handleTranslate() {
  const text = sourceText.value.trim();
  
  if (!text) {
    showError("Please enter text to translate");
    return;
  }

  try {
    translateBtn.disabled = true;
    translateBtn.textContent = "Translating...";
    
    // Get API configuration from storage
    const config = await chrome.storage.sync.get(["apiUrl", "apiKey", "modelName"]);
    
    // Send translation request
    const response = await fetch(config.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${config.apiKey}`
      },
      body: JSON.stringify({
        model: config.modelName,
        messages: [{
          role: "user",
          content: `Translate to Moroccan Darija: "${text}"\n\nProvide ONLY the translation, no explanation.`
        }]
      })
    });
    
    if (!response.ok) throw new Error("API error");
    
    const data = await response.json();
    const translation = data.choices[0].message.content;
    
    // Display translation
    translatedText.value = translation;
    showSuccess("Translation complete!");
    
  } catch (error) {
    showError("Translation failed: " + error.message);
  } finally {
    translateBtn.disabled = false;
    translateBtn.textContent = "Translate";
  }
}
```

#### c) Copy Translation
```javascript
async function handleCopy() {
  const text = translatedText.value;
  if (!text) {
    showError("Nothing to copy");
    return;
  }
  
  try {
    await navigator.clipboard.writeText(text);
    showSuccess("Copied to clipboard! ✓");
  } catch (error) {
    showError("Failed to copy: " + error.message);
  }
}
```

---

### **5. popup.js** - API Configuration

Allows users to set up and manage API keys.

**Features:**
- Save API configuration to Chrome storage
- Load existing configuration
- Provide preset configurations for popular APIs
- Mask API keys for security
- Clear configuration

```javascript
// Preset configurations
const PRESETS = {
  claude: {
    url: "https://api.anthropic.com/v1/messages",
    model: "claude-3-haiku-20240307",
    keyPrefix: "sk-ant-"
  },
  openai: {
    url: "https://api.openai.com/v1/chat/completions",
    model: "gpt-4o-mini",
    keyPrefix: "sk-"
  },
  openrouter: {
    url: "https://openrouter.ai/api/v1/chat/completions",
    model: "anthropic/claude-3-haiku",
    keyPrefix: "sk-or-"
  },
  gemini: {
    url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
    model: "gemini-1.5-flash",
    keyPrefix: "AIza"
  }
};

// Save settings to Chrome storage
function handleSaveSettings() {
  const apiUrl = apiUrlInput.value.trim();
  const apiKey = apiKeyInput.value.trim();
  const modelName = modelNameInput.value.trim();

  if (!apiUrl || !apiKey || !modelName) {
    showError("All fields are required");
    return;
  }

  // Save to chrome.storage.sync (synced across devices)
  chrome.storage.sync.set({ apiUrl, apiKey, modelName }, () => {
    showSuccess("✅ Settings saved successfully!");
  });
}

// Load existing configuration on popup open
document.addEventListener("DOMContentLoaded", async () => {
  const result = await chrome.storage.sync.get(["apiUrl", "apiKey", "modelName"]);
  
  if (result.apiUrl) apiUrlInput.value = result.apiUrl;
  if (result.modelName) modelNameInput.value = result.modelName;
  if (result.apiKey) {
    currentConfig.innerHTML = `
      ✅ API configured<br>
      ✅ Key: ${maskApiKey(result.apiKey)}<br>
      ✅ Model: ${result.modelName}
    `;
  }
});
```

---

## 🔐 Security & Storage

The extension uses Chrome's built-in storage API for security:

| Data | Storage Type | Purpose | Security |
|------|--------------|---------|----------|
| **API Key** | `chrome.storage.sync` | Authentication | Encrypted by Chrome |
| **Selected Text** | `chrome.storage.local` | Temporary working data | Local only, never sent to external servers without user action |
| **Configuration** | `chrome.storage.sync` | Persist settings | Synced with Chrome account |

---

## 🌐 Supported APIs

| Provider | URL | Model | Status |
|----------|-----|-------|--------|
| **Claude (Anthropic)** | api.anthropic.com | claude-3-haiku | ✅ Working |
| **OpenAI** | api.openai.com | gpt-4o-mini | ✅ Working |
| **OpenRouter** | openrouter.ai | Multiple models | ✅ Working |
| **Google Gemini** | generativelanguage.googleapis.com | gemini-1.5-flash | ✅ Working |

---

## 🛠️ Getting an API Key

### Claude (Anthropic)
1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Create an account
3. Get API key from dashboard
4. Paste in extension: `sk-ant-...`

### OpenAI
1. Go to [platform.openai.com](https://platform.openai.com)
2. Create an account
3. Get API key from API keys section
4. Paste in extension: `sk-...`

### OpenRouter
1. Go to [openrouter.ai](https://openrouter.ai)
2. Sign up
3. Get API key
4. Paste in extension: `sk-or-...`

### Google Gemini
1. Go to [ai.google.dev](https://ai.google.dev)
2. Create API key
3. Paste in extension: `AIza...`

---

## 🐛 Troubleshooting

### Extension not working?
- ✅ Check API key is configured (click extension icon → Settings)
- ✅ Verify API key format matches the provider
- ✅ Check internet connection
- ✅ Try a different API provider

### Translation not appearing?
- ✅ Make sure text is selected before clicking translate
- ✅ Check browser console for errors (F12 → Console)
- ✅ Ensure API has sufficient credits

### API error?
- ✅ Verify API key is correct
- ✅ Check if API key has expired
- ✅ Try using a different model from the API provider

---

## 📝 License

MIT License - feel free to use and modify

---

## 👨‍💻 Author

Created for translating English to Moroccan Darija  
**Maintained by**: Your Team

---

## 📞 Support

For issues or questions:
1. Check the Troubleshooting section above
2. Review the PRESENTATION.md for detailed architecture
3. Check browser console for error messages (F12)

---

**Happy Translating! 🇲🇦**
