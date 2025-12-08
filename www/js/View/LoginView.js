/**
 * Classe représentant la vue de connexion.
 */
export default class LoginView {
    constructor() {
        this.container = document.getElementById('view-login');
        this.pseudoInput = document.getElementById('pseudoInput');
        this.passwordInput = document.getElementById('passwordInput');
        this.loginBtn = document.getElementById('loginBtn');
        this.messageElement = document.getElementById('loginMessage');
    }

    /**
     * Affiche la vue de connexion.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue de connexion.
     */
    hide() {
        this.container.classList.add('hidden');
        this.container.classList.remove('active');
    }

    /**
     * Récupère le pseudo saisi.
     * @returns {string} Le pseudo
     */
    getPseudo() {
        return this.pseudoInput.value.trim();
    }

    /**
     * Récupère le mot de passe saisi.
     * @returns {string} Le mot de passe
     */
    getPassword() {
        return this.passwordInput.value;
    }

    /**
     * Affiche un message à l'utilisateur.
     * @param {string} message Le message à afficher
     */
    showMessage(message) {
        this.messageElement.textContent = message;
        this.messageElement.style.color = '#ff6b6b';
    }

    /**
     * Efface le message affiché.
     */
    clearMessage() {
        this.messageElement.textContent = '';
    }

    /**
     * Réinitialise les champs de saisie.
     */
    clearInputs() {
        this.pseudoInput.value = '';
        this.passwordInput.value = '';
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur le bouton "Connexion".
     * @param {Function} callback Fonction à appeler lors du clic
     */
    onLoginClick(callback) {
        this.loginBtn.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur le lien "S'inscrire".
     * @param {Function} callback Fonction à appeler lors du clic
     */
    onRegisterClick(callback) {
        const registerLink = document.getElementById('registerLink');
        registerLink.addEventListener('click', (e) => {
            e.preventDefault();
            callback();
        });
    }

    /**
     * Définit le gestionnaire d'événement pour la touche "Entrée" sur les champs de saisie.
     * @param {Function} callback Fonction à appeler lors de l'appui sur Entrée
     */
    onEnterKey(callback) {
        // Ajouter l'événement sur le champ pseudo
        this.pseudoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                callback();
            }
        });

        // Ajouter l'événement sur le champ password
        this.passwordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                callback();
            }
        });
    }
}
