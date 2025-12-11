import LoginView from "../View/LoginView.js";
import AppController from "./AppController.js";

/**
 * Contrôleur pour la gestion de la connexion utilisateur.
 * Gère la validation des champs et l'envoi des requêtes de login au serveur.
 */
export default class LoginController {
  constructor() {
    this.view = new LoginView();
    this.setupEventHandlers();
  }

  /**
   * Récupère l'instance du contrôleur principal.
   * @returns {AppController} Instance singleton d'AppController
   */
  get appController() {
    return AppController.getInstance();
  }

  /**
   * Configure les gestionnaires d'événements de la vue.
   */
  setupEventHandlers() {
    this.view.onLoginClick(() => this.handleLogin());
    this.view.onRegisterClick(() => this.handleRegister());
    this.view.onEnterKey(() => this.handleLogin());
  }

  /**
   * Affiche la vue de connexion.
   */
  show() {
    this.view.clearMessage();
    this.view.show();
  }

  /**
   * Cache la vue de connexion.
   */
  hide() {
    this.view.hide();
  }

  /**
   * Valide les champs de saisie du formulaire de login.
   * @param {string} pseudo - Pseudo saisi
   * @param {string} password - Mot de passe saisi
   * @returns {boolean} true si valide, false sinon
   */
  validateInputs(pseudo, password) {
    if (!pseudo || !password) {
      this.view.showMessage("Veuillez remplir tous les champs.");
      return false;
    }
    return true;
  }

  /**
   * Gère la tentative de login de l'utilisateur.
   * Valide les champs, envoie la requête au serveur via WebSocket.
   * La réponse sera gérée par AppController.handleServerMessage().
   */
  handleLogin() {
    const pseudo = this.view.getPseudo();
    const password = this.view.getPassword();

    if (!this.validateInputs(pseudo, password)) return;

    this.view.clearMessage();
    const ws = this.appController.ws;

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      this.view.showMessage("Connexion au serveur en cours...");
      return;
    }

    sessionStorage.setItem('playerName', pseudo);
    ws.send(JSON.stringify({ type: "LOGIN", pseudo, password }));
  }

  /**
   * Redirige vers la vue d'inscription.
   */
  handleRegister() {
    this.hide();
    this.appController.showRegister();
  }
}
