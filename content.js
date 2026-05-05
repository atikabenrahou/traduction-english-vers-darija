// Content script pour détecter le texte sélectionné

// Fonction sécurisée pour sauvegarder le texte
function saveSelectedText(text) {
  try {
    // Vérifie que l'API chrome est disponible
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      
      // Sauvegarde le texte sélectionné
      chrome.storage.local.set({ selectedText: text });
    }
  } catch (e) {
    // Ignore les erreurs (pages protégées comme Chrome Web Store)
  }
}


// Détection avec la souris (quand on relâche le clic)
document.addEventListener("mouseup", () => {

  // Récupère le texte sélectionné
  const selectedText = window.getSelection().toString().trim();

  // Vérifie que le texte n'est pas vide
  if (selectedText && selectedText.length > 0) {
    
    // Sauvegarde le texte
    saveSelectedText(selectedText);
  }
});


// Détection avec le clavier (Shift, Ctrl, Cmd)
document.addEventListener("keyup", (e) => {

  // Vérifie si une touche de sélection est utilisée
  if (e.shiftKey || e.ctrlKey || e.metaKey) {

    // Récupère le texte sélectionné
    const selectedText = window.getSelection().toString().trim();

    // Vérifie qu’il n’est pas vide
    if (selectedText && selectedText.length > 0) {

      // Sauvegarde le texte
      saveSelectedText(selectedText);
    }
  }
});