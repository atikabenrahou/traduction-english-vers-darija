
// Récupération des éléments HTML
const sourceText = document.getElementById("sourceText"); // zone texte source
const translatedText = document.getElementById("translatedText"); // zone traduction
const translateBtn = document.getElementById("translateBtn"); // bouton traduire
const copyBtn = document.getElementById("copyBtn"); // bouton copier
const charCount = document.getElementById("charCount"); // compteur caractères
const errorMessage = document.getElementById("errorMessage"); // bloc erreur
const errorText = document.getElementById("errorText"); // texte erreur
const apiKeySection = document.getElementById("apiKeySection"); // section API
const configureApiBtn = document.getElementById("configureApiBtn"); // bouton config

// Prompt de traduction
const TRANSLATION_PROMPT = `
Translate the following English text to Moroccan Arabic Dialect (Darija).
Use Arabic script. Provide ONLY the translation, no explanations:
`;

// Initialisation au chargement
document.addEventListener("DOMContentLoaded", async () => {

  await checkApiKey();       // vérifier API
  await loadSelectedText();  // charger texte sélectionné

  // écouter changements du storage
  chrome.storage.onChanged.addListener(async (changes, namespace) => {

    // si texte change
    if (namespace === "local" && changes.selectedText) {
      sourceText.value = changes.selectedText.newValue || "";
      updateCharCount();
    }

    // si API change (apiUrl, apiKey, ou modelName)
    if (namespace === "sync" && (changes.apiUrl || changes.apiKey || changes.modelName)) {
      console.log("API configuration changed, reloading...");
      await checkApiKey();
    }
  });

  // Vérifier la configuration toutes les 2 secondes pour détecter les changements
  setInterval(async () => {
    await checkApiKey();
  }, 2000);
});


// ===============================
// Vérifier configuration API
// ===============================
async function checkApiKey() {

  const result = await chrome.storage.sync.get(["apiUrl", "apiKey", "modelName"]);

  // Debug logging
  console.log("API Config Check:", {
    hasUrl: !!result.apiUrl,
    hasKey: !!result.apiKey,
    hasModel: !!result.modelName,
    apiUrl: result.apiUrl,
    modelName: result.modelName
  });

  const isConfigured = result.apiUrl && result.apiKey && result.modelName;
  const apiKeyWarning = document.querySelector(".api-key-warning");

  if (isConfigured) {
    // API prête - CHANGER LE MESSAGE
    apiKeySection.classList.add("configured");
    configureApiBtn.textContent = "Settings";
    
    // Remplacer le message d'avertissement par un message de succès
    if (apiKeyWarning) {
      apiKeyWarning.innerHTML = `
        <span class="warning-icon">✅</span>
        <span>API Key configured successfully</span>
      `;
      apiKeyWarning.style.backgroundColor = "rgba(34, 197, 94, 0.1)";
      apiKeyWarning.style.borderColor = "rgba(34, 197, 94, 0.3)";
      apiKeyWarning.style.color = "#4ade80";
    }
    
    console.log("✅ API configured successfully");
  } else {
    // API non configurée
    apiKeySection.classList.remove("configured");
    configureApiBtn.textContent = "Configure";
    
    // Réafficher le message d'avertissement
    if (apiKeyWarning) {
      apiKeyWarning.innerHTML = `
        <span class="warning-icon">⚠️</span>
        <span>API Key not configured</span>
      `;
      apiKeyWarning.style.backgroundColor = "";
      apiKeyWarning.style.borderColor = "";
      apiKeyWarning.style.color = "";
    }
    
    console.log("❌ API not configured:", {
      missingUrl: !result.apiUrl,
      missingKey: !result.apiKey,
      missingModel: !result.modelName
    });
  }
}


// ===============================
// Charger texte sélectionné
// ===============================
async function loadSelectedText() {

  const result = await chrome.storage.local.get(["selectedText"]);

  if (result.selectedText) {
    sourceText.value = result.selectedText;
    updateCharCount();

    // supprimer après utilisation
    chrome.storage.local.remove("selectedText");
  }
}


// ===============================
// Compteur de caractères
// ===============================
function updateCharCount() {
  charCount.textContent = sourceText.value.length;
}

// mise à jour en temps réel
sourceText.addEventListener("input", updateCharCount);


// ===============================
// Bouton configuration API
// ===============================
configureApiBtn.addEventListener("click", () => {
  window.open(
    chrome.runtime.getURL("popup.html"), // ouvre popup
    "apiConfig",
    "width=420,height=550"
  );
});


// ===============================
// Anti-spam (rate limiting)
// ===============================
let lastTranslationTime = 0;
const MIN_TRANSLATION_INTERVAL = 2000; // 2 secondes


// ===============================
// Bouton Traduire
// ===============================
translateBtn.addEventListener("click", async () => {

  const text = sourceText.value.trim();

  // vérifier texte
  if (!text) {
    showError("Veuillez entrer un texte.");
    return;
  }

  // vérifier délai
  const now = Date.now();
  if (now - lastTranslationTime < MIN_TRANSLATION_INTERVAL) {
    showError("Attendez un peu avant de retraduire.");
    return;
  }

  // récupérer config API
  const config = await chrome.storage.sync.get(["apiUrl", "apiKey", "modelName"]);

  console.log("Retrieved config:", {
    hasUrl: !!config.apiUrl,
    hasKey: !!config.apiKey,
    hasModel: !!config.modelName,
    url: config.apiUrl,
    keyLength: config.apiKey?.length,
    model: config.modelName
  });

  if (!config.apiUrl || !config.apiKey || !config.modelName) {
    console.error("Missing config:", config);
    showError("❌ Configurer l'API d'abord - Missing: " + 
      [!config.apiUrl && "URL", !config.apiKey && "API Key", !config.modelName && "Model"]
        .filter(Boolean).join(", "));
    return;
  }

  lastTranslationTime = now;

  // lancer traduction
  await translateText(text, config);
});


// ===============================
// Détection du type API
// ===============================
function detectApiType(url) {
  if (url.includes("anthropic")) return "claude";
  if (url.includes("google")) return "gemini";
  return "openai";
}


// ===============================
// Requête OpenAI
// ===============================
function buildOpenAIRequest(text, config) {

  // Debug API Key
  console.log("Building request with config:", {
    hasUrl: !!config.apiUrl,
    hasKey: !!config.apiKey,
    keyLength: config.apiKey?.length,
    keyStart: config.apiKey?.substring(0, 10),
    modelName: config.modelName
  });

  return {
    url: config.apiUrl,
    options: {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${config.apiKey}`
      },
      body: JSON.stringify({
        model: config.modelName,
        messages: [
          {
            role: "user",
            content: `${TRANSLATION_PROMPT}\n\n"${text}"`
          }
        ]
      })
    }
  };
}


// ===============================
// Traduction principale
// ===============================
async function translateText(text, config) {

  setLoading(true); // afficher loading
  hideError();

  try {

    const apiType = detectApiType(config.apiUrl);

    let request = buildOpenAIRequest(text, config);

    console.log("Sending request to:", request.url);
    console.log("Request headers:", request.options.headers);

    // envoyer requête API
    const response = await fetch(request.url, request.options);
    
    console.log("Response status:", response.status);
    
    const data = await response.json();

    console.log("Response data:", data);

    if (!response.ok) {
      // Meilleure gestion des erreurs API
      let errorMsg = data.error?.message || data.message || "API Error";
      
      if (response.status === 401) {
        errorMsg = "❌ INVALID API KEY - Check your OpenRouter API key in Settings\n\nDebugging info:\n" +
          "- Status: 401 Unauthorized\n" +
          "- Make sure you saved the full key\n" +
          "- Try refreshing the page and configuring again\n" +
          "- Error: " + (data.error?.message || "No details");
          
        console.error("401 Error details:", data);
      } else if (response.status === 429) {
        errorMsg = "⏱️ Too many requests. Please wait a moment.";
      } else if (response.status === 400) {
        errorMsg = "❌ Bad request:\n" + JSON.stringify(data.error, null, 2);
      } else if (response.status === 500) {
        errorMsg = "❌ OpenRouter server error. Please try again later.";
      }
      
      throw new Error(errorMsg);
    }

    // récupérer traduction
    const result = data.choices?.[0]?.message?.content;

    if (result) {
      translatedText.value = result.trim();
    } else {
      throw new Error("❌ Invalid response from API - No content in response");
    }

  } catch (error) {
    console.error("Translation error:", error);
    showError(error.message || "❌ Translation failed");
  } finally {
    setLoading(false);
  }
}

// Copier traduction
copyBtn.addEventListener("click", async () => {

  const text = translatedText.value;

  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    showError("Erreur copie");
  }
});


// UI helpers
function setLoading(loading) {
  translateBtn.disabled = loading;
}

function showError(message) {
  errorText.textContent = message;
  errorMessage.style.display = "block";
}

function hideError() {
  errorMessage.style.display = "none";
}

// Raccourci clavier (Ctrl + Enter)
sourceText.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    translateBtn.click();
  }
});