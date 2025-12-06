import LoginView from "../View/LoginView.js";

export default class LoginController {
  constructor(appController) {
    this.appController = appController;
    this.view = new LoginView();
    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.view.onLoginClick(() => this.handleLogin());
    this.view.onRegisterClick(() => this.handleRegister());
    this.view.onEnterKey(() => this.handleLogin());
  }

  show() {
    this.view.clearMessage();
    this.view.show();
  }

  hide() {
    this.view.hide();
  }

  handleLogin() {
    const pseudo = this.view.getPseudo();
    const password = this.view.getPassword();

    // Validation des champs
    if (!pseudo || !password) {
      this.view.showMessage("Veuillez remplir tous les champs.");
      return;
    }

    this.view.clearMessage();

    // Utiliser la WebSocket de l'AppController
    const ws = this.appController.ws;

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      this.view.showMessage("Connexion au serveur en cours... Veuillez réessayer dans quelques secondes.");
      return;
    }

    console.log("[LoginController] Envoi de la requête LOGIN");

    // Enregistrer un callback pour recevoir la réponse
    this.appController.loginCallback = (response) => {
      console.log("[LoginController] Réponse reçue:", response);

      if (response.type === "LOGIN_SUCCESS") {
        // Sauvegarder le pseudo dans sessionStorage
        sessionStorage.setItem('playerName', pseudo);
        console.log('[LoginController] ' + pseudo + ' authentifié avec succès');

        // Mettre à jour le playerName dans AppController
        this.appController.playerName = pseudo;
        this.appController.homeView.setPlayerName(pseudo);

        // Nettoyer le callback
        this.appController.loginCallback = null;

        // Nettoyer et naviguer vers la vue start
        this.view.clearInputs();
        this.hide();
        this.appController.showStart();

      } else if (response.type === "LOGIN_ERROR") {
        // Afficher le message d'erreur
        this.view.showMessage(response.data.message);

        // Nettoyer le callback
        this.appController.loginCallback = null;
      }
    };

    // Envoyer la requête de login via la WebSocket de l'AppController
    ws.send(JSON.stringify({
      type: "LOGIN",
      pseudo: pseudo,
      password: password
    }));
  }

  handleRegister() {
    this.hide();
    this.appController.showRegister();
  }
}
