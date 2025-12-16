/**
 * Classe représentant la vue d'inscription.
 */
export default class RegisterView {
    constructor() {
        this.container = document.getElementById('view-register');
        this.pseudoInput = document.getElementById('regPseudoInput');
        this.passwordInput = document.getElementById('regPasswordInput');
        this.confirmInput = document.getElementById('regConfirmInput');
        this.confirmBtn = document.getElementById('confirmRegisterBtn');
        this.messageElement = document.getElementById('registerMessage');
    }

    /**
     * Affiche la vue d'inscription.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue d'inscription.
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
     * Récupère la confirmation du mot de passe.
     * @returns {string} La confirmation du mot de passe
     */
    getConfirmPassword() {
        return this.confirmInput.value;
    }

    /**
     * Affiche un message à l'utilisateur.
     * @param {string} message Le message à afficher
     */
    showMessage(message) {
        this.messageElement.textContent = message;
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
        this.confirmInput.value = '';
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur le bouton "S'inscrire".
     * @param {Function} callback Fonction à appeler lors du clic
     */
    onConfirmRegisterClick(callback) {
        this.confirmBtn.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur le lien "Retour".
     * @param {Function} callback Fonction à appeler lors du clic
     */
    onBackToLoginClick(callback) {
        const backToLoginLink = document.getElementById('backToLoginLink');
        backToLoginLink.addEventListener('click', (e) => {
            e.preventDefault();
            callback();
        });
    }

    /**
     * Définit le gestionnaire d'événement pour la touche "Entrée" sur les champs de saisie.
     * @param {Function} callback Fonction à appeler lors de l'appui sur Entrée
     */
    onEnterKey(callback) {
        // Ajouter l'événement sur tous les champs input
        [this.pseudoInput, this.passwordInput, this.confirmInput].forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    callback();
                }
            });
        });
    }
}
