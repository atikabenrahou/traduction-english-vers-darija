// ===============================
// Background service worker
// ===============================

// ===============================
// API Configuration - OpenRouter
// ===============================
// Les clés sont stockées dans chrome.storage.sync (configurable)

// ===============================
// Translation function via OpenRouter API
// ===============================
async function translateToDarija(text) {
  try {
    // Récupère la configuration du storage (OpenRouter)
    const config = await chrome.storage.sync.get(["apiUrl", "apiKey", "modelName"]);

    if (!config.apiUrl || !config.apiKey || !config.modelName) {
      throw new Error("API not configured - Please configure it in Settings");
    }

    const response = await fetch(config.apiUrl, {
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
            content: `Translate the following text to Moroccan Darija:\n\n"${text}"\n\nProvide only the translation, without explanation.`
          }
        ]
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error("Translation error:", error);
    return null;
  }
}

// Exécuté lors de l'installation de l'extension
chrome.runtime.onInstalled.addListener(() => {

  // Création d’un menu clic droit pour traduire le texte sélectionné
  chrome.contextMenus.create({
    id: "translateToDarija", // identifiant unique du menu
    title: "Translate to Darija", // texte affiché dans le clic droit
    contexts: ["selection"] // visible uniquement quand du texte est sélectionné
  });

  // Configuration du side panel :
  // il s'ouvre quand on clique sur l’icône de l’extension
  chrome.sidePanel.setPanelBehavior({
    openPanelOnActionClick: true
  });
});


// ===============================
// Gestion du clic sur le menu
// ===============================
chrome.contextMenus.onClicked.addListener((info, tab) => {

  // Vérifie que c'est le bon menu et qu'un texte est sélectionné
  if (info.menuItemId === "translateToDarija" && info.selectionText) {

    // Sauvegarde du texte sélectionné dans le stockage local
    chrome.storage.local.set({
      selectedText: info.selectionText
    });

    // Ouvre le side panel pour afficher la traduction
    chrome.sidePanel.open({
      tabId: tab.id
    });
  }
});


// ===============================
// Communication entre scripts
// ===============================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  // -------------------------------
  // Cas 1 : texte sélectionné envoyé
  // -------------------------------
  if (message.type === "TEXT_SELECTED") {

    // Sauvegarde du texte
    chrome.storage.local.set({
      selectedText: message.text
    });

    // Ouvre le side panel si possible
    if (sender.tab) {
      chrome.sidePanel.open({
        tabId: sender.tab.id
      });
    }
  }

  // -------------------------------
  // Cas 2 : récupérer le texte
  // -------------------------------
  if (message.type === "GET_SELECTED_TEXT") {

    chrome.storage.local.get(["selectedText"], (result) => {

      // Retourne le texte (ou vide si rien)
      sendResponse({
        text: result.selectedText || ""
      });
    });

    return true; // nécessaire pour réponse asynchrone
  }

  // -------------------------------
  // Cas 3 : supprimer le texte
  // -------------------------------
  if (message.type === "CLEAR_SELECTED_TEXT") {

    // Supprime le texte du stockage
    chrome.storage.local.remove("selectedText");
  }

  // -------------------------------
  // Cas 4 : traduire le texte
  // -------------------------------
  if (message.type === "TRANSLATE_TEXT") {
    translateToDarija(message.text).then((translation) => {
      sendResponse({
        translation: translation
      });
    });

    return true; // nécessaire pour réponse asynchrone
  }
});