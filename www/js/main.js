import AppController from './Controller/AppController.js';

/**
 * Point d'entrée principal de l'application.
 * Initialise le contrôleur principal une fois le DOM chargé.
 */
window.addEventListener("DOMContentLoaded", () => {
    // Créer et initialiser le contrôleur principal
    const app = new AppController();

    console.log("Application Tron initialisée");
});

// TODO: à supprimer
import LoginController from "./Controller/LoginController.js";

new LoginController().show();