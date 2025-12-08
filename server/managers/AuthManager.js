const { createPlayer, checkLogin } = require("../services/playerService.js");

/**
 * AuthManager class
 * Gère l'authentification et les connexions des utilisateurs
 */
class AuthManager {
    constructor() {
        // Map pour associer les connexions WebSocket aux pseudos des joueurs
        this.connections = new Map(); // connection -> pseudo
    }

    /**
     * Gère l'enregistrement d'un nouveau joueur
     * @param {object} connection - Connexion WebSocket
     * @param {string} pseudo - Pseudo du joueur
     * @param {string} password - Mot de passe
     * @returns {Promise<void>} Envoie la réponse via la connexion
     */
    async handleRegister(connection, pseudo, password) {
        try {
            const result = await createPlayer(pseudo, password);
            connection.sendUTF(JSON.stringify(result));
        } catch (error) {
            console.error('[AuthManager] Erreur lors de l\'enregistrement:', error);
            connection.sendUTF(JSON.stringify({
                type: "REGISTER_ERROR",
                data: {
                    message: "Erreur serveur lors de l'enregistrement"
                }
            }));
        }
    }

    /**
     * Gère la connexion d'un joueur
     * @param {object} connection - Connexion WebSocket
     * @param {string} pseudo - Pseudo du joueur
     * @param {string} password - Mot de passe
     * @returns {Promise<void>} Envoie la réponse via la connexion
     */
    async handleLogin(connection, pseudo, password) {
        try {
            const loginResult = await checkLogin(pseudo, password);

            // Vérifier si le pseudo est déjà connecté
            if (loginResult.type === "LOGIN_SUCCESS") {
                if (this.isPseudoConnected(pseudo)) {
                    connection.sendUTF(JSON.stringify({
                        type: "LOGIN_ERROR",
                        data: {
                            message: "Ce compte est déjà connecté."
                        }
                    }));
                    return;
                }

                // Si connexion réussie et pas déjà connecté, associer la connexion au pseudo
                this.connections.set(connection, pseudo);
                console.log('[AuthManager] ' + pseudo + ' connecté');
            }

            connection.sendUTF(JSON.stringify(loginResult));
        } catch (error) {
            console.error('[AuthManager] Erreur lors de la connexion:', error);
            connection.sendUTF(JSON.stringify({
                type: "LOGIN_ERROR",
                data: {
                    message: "Erreur serveur lors de la connexion"
                }
            }));
        }
    }

    /**
     * Récupère le pseudo d'un utilisateur connecté
     * @param {object} connection - Connexion WebSocket
     * @returns {string|null} Pseudo or null si non connecté
     */
    getPseudo(connection) {
        return this.connections.get(connection) || null;
    }

    /**
     * Vérifie si un pseudo est déjà connecté
     * @param {string} pseudo - Pseudo à vérifier
     * @returns {boolean} true si déjà connecté
     */
    isPseudoConnected(pseudo) {
        return Array.from(this.connections.values()).includes(pseudo);
    }

    /**
     * Gère la déconnexion d'un utilisateur
     * @param {object} connection - Connexion WebSocket
     * @returns {string|null} Le pseudo qui s'est déconnecté, ou null si non connecté
     */
    handleDisconnect(connection) {
        const pseudo = this.connections.get(connection);

        if (pseudo) {
            this.connections.delete(connection);
            console.log('[AuthManager] ' + pseudo + ' déconnecté');
        }

        return pseudo || null;
    }

}

module.exports = AuthManager;