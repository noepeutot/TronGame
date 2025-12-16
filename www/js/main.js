import AppController from "./Controller/AppController.js";

/**
 * Point d'entrée principal de l'application.
 * Initialise le contrôleur principal une fois le DOM chargé.
 */

/* Utile pour vérifier si la page est chargée en http/https */
console.log("PAGE URL =", window.location.href);

/**
 * Fonction de démarrage unique.
 * On centralise ici l’initialisation pour éviter de dupliquer la logique.
 *
 * AppController est un Singleton. Il faut appeler getInstance()
 * pour créer (une seule fois) l’instance et lancer son init().
 */
function startApp() {
  console.log("startApp() : initialisation de l'application");
  AppController.getInstance();
}

/**
 * Détection de l’environnement d’exécution :
 * Si window.cordova existe,on est dans l’app Cordova (Android)
 * Sinon, on est dans un navigateur classique (PC)
 */
if (window.cordova) {
  //   Cas 1 : Application Cordova (Android)
  document.addEventListener(
    "deviceready",
    () => {
      console.log("deviceready loaded");
      startApp();
    },
    false
  );
}
// Cas 2 : Navigateur PC
else {
  window.addEventListener("DOMContentLoaded", () => {
    console.log("DOMContentLoaded loaded");
    startApp();
  });
}
