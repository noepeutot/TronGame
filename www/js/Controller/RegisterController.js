import RegisterView from "../View/RegisterView.js";
import AppController from "./AppController.js";

/**
 * Contrôleur pour la gestion de l'inscription utilisateur.
 * Gère la validation des champs et l'envoi des requêtes d'inscription au serveur.
 */
export default class RegisterController {
  constructor() {
    this.view = new RegisterView();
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
    this.view.onConfirmRegisterClick(() => this.handleRegister());
    this.view.onBackToLoginClick(() => this.handleBackToLogin());
    this.view.onEnterKey(() => this.handleRegister());
  }

  /**
   * Affiche la vue d'inscription.
   */
  show() {
    this.view.clearMessage();
    this.view.show();
  }

  /**
   * Cache la vue d'inscription.
   */
  hide() {
    this.view.hide();
  }

  /**
   * Valide les champs de saisie du formulaire d'inscription.
   * @param {string} pseudo - Pseudo saisi
   * @param {string} password - Mot de passe saisi
   * @param {string} confirmPassword - Confirmation du mot de passe
   * @returns {boolean} true si valide, false sinon
   */
  validateInputs(pseudo, password, confirmPassword) {
    if (!pseudo || !password || !confirmPassword) {
      this.view.showMessage("Tous les champs sont requis.");
      return false;
    }
    if (password !== confirmPassword) {
      this.view.showMessage("Les mots de passe ne correspondent pas.");
      return false;
    }
    return true;
  }

  /**
   * Gère la tentative d'inscription de l'utilisateur.
   * Valide les champs et envoie la requête au serveur.
   * La réponse sera gérée par AppController.handleServerMessage().
   */
  handleRegister() {
    const pseudo = this.view.getPseudo();
    const password = this.view.getPassword();
    const confirmPassword = this.view.getConfirmPassword();

    if (!this.validateInputs(pseudo, password, confirmPassword)) return;

    this.appController.sendMessage({ type: "REGISTER", pseudo, password });
  }

  /**
   * Redirige vers la vue de connexion.
   */
  handleBackToLogin() {
    this.hide();
    this.appController.showLogin();
  }
}
