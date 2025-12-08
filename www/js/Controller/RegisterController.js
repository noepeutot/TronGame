import RegisterView from "../View/RegisterView.js";

export default class RegisterController {
  constructor(appController) {
    this.appController = appController;
    this.view = new RegisterView();
    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.view.onConfirmRegisterClick(() => this.handleRegister());
    this.view.onBackToLoginClick(() => this.handleBackToLogin());
    this.view.onEnterKey(() => this.handleRegister());
  }

  show() {
    this.view.clearMessage();
    this.view.show();
  }

  hide() {
    this.view.hide();
  }

  handleRegister() {
    const pseudo = this.view.getPseudo();
    const password = this.view.getPassword();
    const confirmPassword = this.view.getConfirmPassword();

    // Validation
    if (!pseudo || !password || !confirmPassword) {
      this.view.showMessage("Tous les champs sont requis.");
      return;
    }

    if (password !== confirmPassword) {
      this.view.showMessage("Les mots de passe ne correspondent pas.");
      return;
    }

    // Envoyer la demande d'inscription au serveur
    this.appController.sendMessage({
      type: "REGISTER",
      pseudo: pseudo,
      password: password
    });
  }

  handleBackToLogin() {
    this.hide();
    this.appController.showLogin();
  }
}
