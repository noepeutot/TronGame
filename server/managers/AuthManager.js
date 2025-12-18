/**
 * Gestionnaire d'authentification des joueurs.
 * Gère les connexions/déconnexions et associe les WebSockets aux pseudos.
 * Implémenté en singleton pour un accès global.
 */
const { createPlayer, checkLogin } = require("../services/playerService.js");

class AuthManager {
    constructor() {
        // Map : connection WebSocket -> pseudo du joueur
        this.connections = new Map();
    }

    /**
     * Récupère l'instance unique d'AuthManager.
     * @returns {AuthManager} Instance singleton
     */
    static getInstance() {
        if (!AuthManager.instance) {
            AuthManager.instance = new AuthManager();
        }
        return AuthManager.instance;
    }

    /**
     * Gère l'inscription d'un nouveau joueur.
     * @param {Object} connection - Connexion WebSocket
     * @param {string} pseudo - Pseudo choisi
     * @param {string} password - Mot de passe
     * @returns {Promise<void>}
     */
    async handleRegister(connection, pseudo, password) {
        try {
            const result = await createPlayer(pseudo, password);
            connection.sendUTF(JSON.stringify(result));
        } catch (error) {
            console.error('[AuthManager] Erreur inscription:', error);
            connection.sendUTF(JSON.stringify({
                type: "REGISTER_ERROR",
                data: { message: "Erreur serveur lors de l'enregistrement" }
            }));
        }
    }

    /**
     * Gère la connexion d'un joueur.
     * @param {Object} connection - Connexion WebSocket
     * @param {string} pseudo - Pseudo
     * @param {string} password - Mot de passe
     * @returns {Promise<void>}
     */
    async handleLogin(connection, pseudo, password) {
        try {
            const loginResult = await checkLogin(pseudo, password);

            if (loginResult.type === "LOGIN_SUCCESS") {
                // Vérifier si déjà connecté ailleurs
                if (this.isPseudoConnected(pseudo)) {
                    connection.sendUTF(JSON.stringify({
                        type: "LOGIN_ERROR",
                        data: { message: "Ce compte est déjà connecté." }
                    }));
                    return;
                }

                // Associer la connexion au pseudo
                this.connections.set(connection, pseudo);
                console.log("[AuthManager] " + pseudo + " connecté");
            }

            connection.sendUTF(JSON.stringify(loginResult));
        } catch (error) {
            console.error('[AuthManager] Erreur connexion:', error);
            connection.sendUTF(JSON.stringify({
                type: "LOGIN_ERROR",
                data: { message: "Erreur serveur lors de la connexion" }
            }));
        }
    }

    /**
     * Récupère le pseudo associé à une connexion.
     * @param {Object} connection - Connexion WebSocket
     * @returns {string|null} Pseudo ou null si non connecté
     */
    getPlayerPseudo(connection) {
        return this.connections.get(connection) || null;
    }

    /**
     * Vérifie si un pseudo est déjà connecté.
     * @param {string} pseudo - Pseudo à vérifier
     * @returns {boolean} true si déjà connecté
     */
    isPseudoConnected(pseudo) {
        return Array.from(this.connections.values()).includes(pseudo);
    }

    /**
     * Gère la déconnexion d'un client.
     * @param {Object} connection - Connexion WebSocket
     * @returns {string|null} Pseudo du joueur déconnecté
     */
    handleDisconnect(connection) {
        const pseudo = this.connections.get(connection);

        if (pseudo) {
            this.connections.delete(connection);
            console.log("[AuthManager] " + pseudo + " déconnecté");
        }

        return pseudo || null;
    }
}

// Export du singleton
module.exports = AuthManager;