import AppController from './Controller/AppController.js';

/**
 * Point d'entrée principal de l'application.
 * Initialise le contrôleur principal une fois le DOM chargé.
 */
window.addEventListener("DOMContentLoaded", () => {
    // Obtenir l'instance unique du contrôleur principal (Singleton)
    const app = AppController.getInstance();

    console.log("Application Tron initialisée");
});
