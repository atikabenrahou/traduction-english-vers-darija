// Popup JavaScript for API configuration

// Wait for DOM to be fully loaded before accessing elements
let apiUrlInput, apiKeyInput, modelNameInput, saveBtn, clearBtn, status, currentConfigSection, currentConfig;
let presetBtns = [];

function initializeElements() {
  apiUrlInput = document.getElementById("apiUrl");
  apiKeyInput = document.getElementById("apiKey");
  modelNameInput = document.getElementById("modelName");
  saveBtn = document.getElementById("saveBtn");
  clearBtn = document.getElementById("clearBtn");
  status = document.getElementById("status");
  currentConfigSection = document.getElementById("currentConfigSection");
  currentConfig = document.getElementById("currentConfig");
  presetBtns = document.querySelectorAll(".preset-btn");

  console.log("Elements initialized:", {
    apiUrlInput: !!apiUrlInput,
    apiKeyInput: !!apiKeyInput,
    modelNameInput: !!modelNameInput,
    saveBtn: !!saveBtn,
    presetBtns: presetBtns.length
  });
}

// Presets configuration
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
  },
  aiStudio: {
    url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
    model: "gemini-1.5-flash",
    keyPrefix: "AIza"
  }
};

// Load existing settings
document.addEventListener("DOMContentLoaded", async () => {
  // Initialize all DOM elements
  initializeElements();

  const result = await chrome.storage.sync.get(["apiUrl", "apiKey", "modelName"]);

  console.log("Loading existing settings:", {
    hasUrl: !!result.apiUrl,
    hasKey: !!result.apiKey,
    hasModel: !!result.modelName
  });

  if (result.apiUrl) apiUrlInput.value = result.apiUrl;
  if (result.modelName) modelNameInput.value = result.modelName;

  if (result.apiKey) {
    currentConfig.innerHTML = `
      ✅ URL: ${result.apiUrl || "Not set"}<br>
      ✅ Key: ${maskApiKey(result.apiKey)}<br>
      ✅ Model: ${result.modelName || "Not set"}
    `;
    currentConfigSection.style.display = "block";
    clearBtn.style.display = "block";
    saveBtn.textContent = "Update Settings";
  }

  // Setup preset buttons
  setupPresetButtons();

  // Setup save button listener
  saveBtn.addEventListener("click", handleSaveSettings);

  // Setup clear button listener
  clearBtn.addEventListener("click", handleClearSettings);

  // Setup Enter key listeners
  [apiUrlInput, apiKeyInput, modelNameInput].forEach(input => {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") saveBtn.click();
    });
  });

  console.log("Popup initialization complete");
});

function setupPresetButtons() {
  presetBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      console.log("Preset clicked:", btn.dataset.preset);
      const preset = PRESETS[btn.dataset.preset];
      console.log("Preset data:", preset);

      if (preset) {
        // Directly set the values
        apiUrlInput.value = preset.url;
        modelNameInput.value = preset.model;
        apiKeyInput.value = ""; // Clear any existing input
        apiKeyInput.placeholder = `${preset.keyPrefix}...`;
        
        console.log("Preset applied:", {
          url: apiUrlInput.value,
          model: modelNameInput.value
        });

        apiKeyInput.focus(); // Focus on API key field
        showStatus(`${btn.dataset.preset} preset loaded - Now paste your API key`, "success");
      }
    });
  });
}

// Mask API key
function maskApiKey(key) {
  if (!key || key.length <= 8) return "********";
  return key.substring(0, 8) + "********" + key.substring(key.length - 4);
}

// Save settings handler
async function handleSaveSettings() {
  const apiUrl = apiUrlInput.value.trim();
  const apiKey = apiKeyInput.value.trim();
  const modelName = modelNameInput.value.trim();

  console.log("Saving settings:", {
    apiUrl,
    apiKeyLength: apiKey.length,
    apiKeyStart: apiKey.substring(0, 10),
    modelName
  });

  // STRICT VALIDATION - Always require a new API key
  if (!apiUrl) {
    showStatus("❌ Please enter API URL", "error");
    console.error("Missing API URL");
    return;
  }

  if (!apiKey) {
    showStatus("❌ API Key is required - Please paste your full API key", "error");
    apiKeyInput.focus();
    return;
  }

  if (!modelName) {
    showStatus("❌ Please enter Model Name", "error");
    return;
  }

  // Validate API key format
  if (apiKey.length < 15) {
    showStatus("❌ API Key seems too short (minimum 15 characters). Please check it.", "error");
    return;
  }

  try {
    const settings = {
      apiUrl: apiUrl,
      apiKey: apiKey,  // Always save the new key
      modelName: modelName
    };

    console.log("About to save settings to chrome.storage");

    // Save to chrome storage
    await chrome.storage.sync.set(settings);

    // Verify settings were saved
    const verified = await chrome.storage.sync.get(["apiUrl", "apiKey", "modelName"]);
    
    console.log("Verification after save:", {
      hasUrl: !!verified.apiUrl,
      hasKey: !!verified.apiKey,
      keyLength: verified.apiKey?.length,
      hasModel: !!verified.modelName
    });

    if (!verified.apiKey) {
      showStatus("❌ Failed to save API Key to storage", "error");
      return;
    }

    if (verified.apiKey !== apiKey) {
      showStatus("❌ API Key was not saved correctly", "error");
      return;
    }

    const savedKey = verified.apiKey;
    currentConfig.innerHTML = `
      ✅ URL: ${apiUrl}<br>
      ✅ Key: ${maskApiKey(savedKey)}<br>
      ✅ Model: ${modelName}
    `;
    currentConfigSection.style.display = "block";
    clearBtn.style.display = "block";
    saveBtn.textContent = "Update Settings";
    apiKeyInput.value = "";

    showStatus("✅ Settings saved successfully! API Key is ready.", "success");
    console.log("Settings saved successfully");
  } catch (error) {
    console.error("Save error:", error);
    showStatus("❌ Failed to save: " + error.message, "error");
  }
}

// Clear settings handler
async function handleClearSettings() {
  await chrome.storage.sync.remove(["apiUrl", "apiKey", "modelName"]);

  apiUrlInput.value = "";
  apiKeyInput.value = "";
  modelNameInput.value = "";
  currentConfigSection.style.display = "none";
  clearBtn.style.display = "none";
  saveBtn.textContent = "Save Settings";

  showStatus("✅ Settings cleared", "success");
}

// Show status
function showStatus(message, type) {
  status.textContent = message;
  status.className = `status ${type}`;
  setTimeout(() => { status.className = "status"; }, 3000);
}