const crypto = require('crypto');
const AuthManager = require('./AuthManager.js');
const GameManager = require('./GameManager.js');

/**
 * Gestionnaire des lobbies.
 * Gère la création, jonction, départ et lancement de parties depuis les lobbies.
 * Implémenté en singleton pour un accès global.
 */
class LobbyManager {
    constructor() {
        // Map : lobbyCode -> { host, players: Map<connection, pseudo>, maxPlayers, createdAt }
        this.lobbies = new Map();
        // Map : pseudo -> lobbyCode (pour retrouver rapidement le lobby d'un joueur)
        this.playerLobbies = new Map();
    }

    /**
     * Récupère l'instance unique de LobbyManager.
     * @returns {LobbyManager} Instance singleton
     */
    static getInstance() {
        if (!LobbyManager.instance) {
            LobbyManager.instance = new LobbyManager();
        }
        return LobbyManager.instance;
    }

    /**
     * Récupère l'instance d'AuthManager.
     * @returns {AuthManager} Instance singleton
     */
    get authManager() {
        return AuthManager.getInstance();
    }

    /**
     * Récupère l'instance de GameManager.
     * @returns {GameManager} Instance singleton
     */
    get gameManager() {
        return GameManager.getInstance();
    }

    /**
     * Génère un code de lobby unique.
     * @returns {string} Code de 5 caractères
     */
    generateLobbyCode() {
        let code;
        do {
            code = crypto.randomBytes(3).toString('hex').slice(0, 5).toUpperCase();
        } while (this.lobbies.has(code));
        return code;
    }

    /**
     * Crée un nouveau lobby.
     * @param {Object} connection - Connexion WebSocket du créateur
     */
    createLobby(connection) {
        const pseudo = this.authManager.getPlayerPseudo(connection);

        if (!pseudo) {
            connection.sendUTF(JSON.stringify({
                type: "CREATE_LOBBY_ERROR",
                data: { message: "Vous devez être connecté." }
            }));
            return;
        }

        // Vérifier si le joueur est déjà dans un lobby
        if (this.playerLobbies.has(pseudo)) {
            connection.sendUTF(JSON.stringify({
                type: "CREATE_LOBBY_ERROR",
                data: { message: "Vous êtes déjà dans un lobby." }
            }));
            return;
        }

        const lobbyCode = this.generateLobbyCode();

        // Créer le lobby (4 joueurs par défaut, public par défaut)
        const lobby = {
            host: pseudo,
            players: new Map([[connection, pseudo]]),
            maxPlayers: 4,
            isPrivate: false,
            createdAt: new Date()
        };

        this.lobbies.set(lobbyCode, lobby);
        this.playerLobbies.set(pseudo, lobbyCode);

        console.log("[LobbyManager] Lobby " + lobbyCode + " créé par " + pseudo);

        // Envoyer la confirmation
        connection.sendUTF(JSON.stringify({
            type: "CREATE_LOBBY_SUCCESS",
            data: { lobbyCode }
        }));

        // Envoyer la mise à jour du lobby au créateur
        this.broadcastLobbyUpdate(lobbyCode);
    }

    /**
     * Met à jour les paramètres d'un lobby (hôte uniquement).
     * @param {Object} connection - Connexion WebSocket de l'hôte
     * @param {string} lobbyCode - Code du lobby
     * @param {number|undefined} maxPlayers - Nouveau nombre maximum de joueurs
     * @param {boolean|undefined} isPrivate - Nouveau statut privé/public
     */
    updateLobby(connection, lobbyCode, maxPlayers, isPrivate) {
        const pseudo = this.authManager.getPlayerPseudo(connection);
        const lobby = this.lobbies.get(lobbyCode);

        if (!lobby) {
            connection.sendUTF(JSON.stringify({
                type: "UPDATE_LOBBY_ERROR",
                data: { message: "Lobby introuvable." }
            }));
            return;
        }

        // Vérifier que c'est bien l'hôte
        if (lobby.host !== pseudo) {
            connection.sendUTF(JSON.stringify({
                type: "UPDATE_LOBBY_ERROR",
                data: { message: "Seul l'hôte peut modifier les paramètres." }
            }));
            return;
        }

        // Mettre à jour maxPlayers si fourni
        if (maxPlayers !== undefined) {
            const validMaxPlayers = [2, 4].includes(maxPlayers) ? maxPlayers : lobby.maxPlayers;

            // Vérifier qu'il n'y a pas plus de joueurs que le nouveau max
            if (lobby.players.size > validMaxPlayers) {
                connection.sendUTF(JSON.stringify({
                    type: "UPDATE_LOBBY_ERROR",
                    data: { message: "Impossible : " + lobby.players.size + " joueurs déjà présents." }
                }));
                return;
            }

            lobby.maxPlayers = validMaxPlayers;
            console.log("[LobbyManager] Lobby " + lobbyCode + " mis à jour : " + validMaxPlayers + " joueurs max");
        }

        // Mettre à jour isPrivate si fourni
        if (isPrivate !== undefined) {
            lobby.isPrivate = isPrivate;
            console.log("[LobbyManager] Lobby " + lobbyCode + " est maintenant " + (isPrivate ? "privé" : "public"));
        }

        // Notifier tous les joueurs
        this.broadcastLobbyUpdate(lobbyCode);
    }

    /**
     * Permet à l'hôte de kick un joueur du lobby.
     * @param {Object} connection - Connexion WebSocket de l'hôte
     * @param {string} lobbyCode - Code du lobby
     * @param {string} targetPseudo - Pseudo du joueur à virer
     */
    kickPlayer(connection, lobbyCode, targetPseudo) {
        const pseudo = this.authManager.getPlayerPseudo(connection);
        const lobby = this.lobbies.get(lobbyCode);

        if (!lobby) {
            connection.sendUTF(JSON.stringify({
                type: "KICK_PLAYER_ERROR",
                data: { message: "Lobby introuvable." }
            }));
            return;
        }

        // Vérifier que c'est bien l'hôte
        if (lobby.host !== pseudo) {
            connection.sendUTF(JSON.stringify({
                type: "KICK_PLAYER_ERROR",
                data: { message: "Seul l'hôte peut virer des joueurs." }
            }));
            return;
        }

        // On ne peut pas se virer soi-même
        if (targetPseudo === pseudo) {
            connection.sendUTF(JSON.stringify({
                type: "KICK_PLAYER_ERROR",
                data: { message: "Vous ne pouvez pas vous virer vous-même." }
            }));
            return;
        }

        // Trouver la connexion du joueur cible
        let targetConnection = null;
        for (const [conn, playerPseudo] of lobby.players) {
            if (playerPseudo === targetPseudo) {
                targetConnection = conn;
                break;
            }
        }

        if (!targetConnection) {
            connection.sendUTF(JSON.stringify({
                type: "KICK_PLAYER_ERROR",
                data: { message: "Joueur non trouvé dans le lobby." }
            }));
            return;
        }

        // Retirer le joueur
        lobby.players.delete(targetConnection);
        this.playerLobbies.delete(targetPseudo);

        console.log("[LobbyManager] " + targetPseudo + " a été viré du lobby " + lobbyCode + " par " + pseudo);

        // Notifier le joueur viré
        targetConnection.sendUTF(JSON.stringify({
            type: "KICKED_FROM_LOBBY",
            data: { message: "Vous avez été viré du lobby." }
        }));

        // Notifier les joueurs restants
        this.broadcastLobbyUpdate(lobbyCode);
    }

    /**
     * Permet à un joueur de rejoindre un lobby.
     * @param {Object} connection - Connexion WebSocket
     * @param {string} lobbyCode - Code du lobby à rejoindre
     * @param {boolean} codeEntered - True si le code a été saisi manuellement
     */
    joinLobby(connection, lobbyCode, codeEntered = false) {
        const pseudo = this.authManager.getPlayerPseudo(connection);

        if (!pseudo) {
            connection.sendUTF(JSON.stringify({
                type: "JOIN_LOBBY_ERROR",
                data: { message: "Vous devez être connecté." }
            }));
            return;
        }

        // Vérifier si le joueur est déjà dans un lobby
        if (this.playerLobbies.has(pseudo)) {
            connection.sendUTF(JSON.stringify({
                type: "JOIN_LOBBY_ERROR",
                data: { message: "Vous êtes déjà dans un lobby." }
            }));
            return;
        }

        const lobby = this.lobbies.get(lobbyCode);
        if (!lobby) {
            connection.sendUTF(JSON.stringify({
                type: "JOIN_LOBBY_ERROR",
                data: { message: "Le code entré est incorrect." }
            }));
            return;
        }

        // Vérifier si le lobby est privé (sauf si code saisi manuellement)
        if (lobby.isPrivate && !codeEntered) {
            connection.sendUTF(JSON.stringify({
                type: "LOBBY_REQUIRES_CODE",
                data: { message: "Ce lobby est privé. Veuillez entrer le code." }
            }));
            return;
        }

        // Vérifier si le lobby est plein
        if (lobby.players.size >= lobby.maxPlayers) {
            connection.sendUTF(JSON.stringify({
                type: "JOIN_LOBBY_ERROR",
                data: { message: "Ce lobby est complet." }
            }));
            return;
        }

        // Ajouter le joueur au lobby
        lobby.players.set(connection, pseudo);
        this.playerLobbies.set(pseudo, lobbyCode);

        console.log("[LobbyManager] " + pseudo + " a rejoint le lobby " + lobbyCode);

        // Confirmer au joueur
        connection.sendUTF(JSON.stringify({
            type: "JOIN_LOBBY_SUCCESS",
            data: { lobbyCode }
        }));

        // Notifier tous les joueurs du lobby
        this.broadcastLobbyUpdate(lobbyCode);
    }

    /**
     * Permet à un joueur de quitter un lobby.
     * @param {Object} connection - Connexion WebSocket
     */
    leaveLobby(connection) {
        const pseudo = this.authManager.getPlayerPseudo(connection);
        if (!pseudo) return;

        const lobbyCode = this.playerLobbies.get(pseudo);
        if (!lobbyCode) return;

        this.removePlayerFromLobby(pseudo, lobbyCode);
    }

    /**
     * Retire un joueur d'un lobby.
     * @param {string} pseudo - Pseudo du joueur
     * @param {string} lobbyCode - Code du lobby
     */
    removePlayerFromLobby(pseudo, lobbyCode) {
        const lobby = this.lobbies.get(lobbyCode);
        if (!lobby) return;

        // Trouver et supprimer la connexion du joueur
        for (const [conn, playerPseudo] of lobby.players) {
            if (playerPseudo === pseudo) {
                lobby.players.delete(conn);
                break;
            }
        }

        this.playerLobbies.delete(pseudo);

        console.log("[LobbyManager] " + pseudo + " a quitté le lobby " + lobbyCode);

        // Si le lobby est vide, le fermer
        if (lobby.players.size === 0) {
            this.closeLobby(lobbyCode, "Le lobby est vide.");
            return;
        }

        // Si c'était l'hôte, transférer le rôle au prochain joueur
        if (pseudo === lobby.host) {
            // Prendre le premier joueur restant comme nouvel hôte
            const newHost = lobby.players.values().next().value;
            lobby.host = newHost;
            console.log("[LobbyManager] Nouvel hôte du lobby " + lobbyCode + ": " + newHost);

            // Notifier tous les joueurs du changement d'hôte
            for (const [conn, playerPseudo] of lobby.players) {
                conn.sendUTF(JSON.stringify({
                    type: "HOST_CHANGED",
                    data: {
                        newHost,
                        isHost: playerPseudo === newHost
                    }
                }));
            }
        }

        // Notifier les joueurs restants
        this.broadcastLobbyUpdate(lobbyCode);
    }

    /**
     * Ferme un lobby et notifie tous les joueurs.
     * @param {string} lobbyCode - Code du lobby
     * @param {string} reason - Raison de la fermeture
     */
    closeLobby(lobbyCode, reason = "Le lobby a été fermé.") {
        const lobby = this.lobbies.get(lobbyCode);
        if (!lobby) return;

        console.log("[LobbyManager] Fermeture du lobby " + lobbyCode);

        // Notifier tous les joueurs restants
        for (const [conn, pseudo] of lobby.players) {
            this.playerLobbies.delete(pseudo);
            conn.sendUTF(JSON.stringify({
                type: "LOBBY_CLOSED",
                data: { message: reason }
            }));
        }

        this.lobbies.delete(lobbyCode);
    }

    /**
     * Diffuse la mise à jour du lobby à tous les joueurs.
     * @param {string} lobbyCode - Code du lobby
     */
    broadcastLobbyUpdate(lobbyCode) {
        const lobby = this.lobbies.get(lobbyCode);
        if (!lobby) return;

        const players = Array.from(lobby.players.values());
        const updateMessage = JSON.stringify({
            type: "LOBBY_UPDATE",
            data: {
                lobbyCode,
                players,
                host: lobby.host,
                maxPlayers: lobby.maxPlayers,
                isPrivate: lobby.isPrivate
            }
        });

        // Envoyer à tous les joueurs du lobby
        for (const conn of lobby.players.keys()) {
            conn.sendUTF(updateMessage);
        }
    }

    /**
     * Retourne la liste des lobbies disponibles (publics et privés).
     * @param {Object} connection - Connexion WebSocket
     */
    getLobbies(connection) {
        const lobbiesList = [];

        for (const [lobbyCode, lobby] of this.lobbies) {
            // Ne pas afficher les lobbies pleins
            if (lobby.players.size < lobby.maxPlayers) {
                lobbiesList.push({
                    lobbyCode,
                    host: lobby.host,
                    playerCount: lobby.players.size,
                    maxPlayers: lobby.maxPlayers,
                    isPrivate: lobby.isPrivate
                });
            }
        }

        connection.sendUTF(JSON.stringify({
            type: "LOBBIES_LIST",
            data: { lobbies: lobbiesList }
        }));
    }

    /**
     * Lance la partie depuis un lobby (hôte uniquement).
     * @param {Object} connection - Connexion WebSocket de l'hôte
     * @param {string} lobbyCode - Code du lobby
     */
    startGame(connection, lobbyCode) {
        const pseudo = this.authManager.getPlayerPseudo(connection);
        const lobby = this.lobbies.get(lobbyCode);

        if (!lobby) {
            connection.sendUTF(JSON.stringify({
                type: "START_LOBBY_ERROR",
                data: { message: "Lobby introuvable." }
            }));
            return;
        }

        // Vérifier que c'est bien l'hôte
        if (lobby.host !== pseudo) {
            connection.sendUTF(JSON.stringify({
                type: "START_LOBBY_ERROR",
                data: { message: "Seul l'hôte peut lancer la partie." }
            }));
            return;
        }

        // Vérifier que le lobby est plein
        if (lobby.players.size !== lobby.maxPlayers) {
            const missing = lobby.maxPlayers - lobby.players.size;
            connection.sendUTF(JSON.stringify({
                type: "START_LOBBY_ERROR",
                data: { message: "Il manque " + missing + " joueur" + (missing > 1 ? "s" : "") + " pour lancer." }
            }));
            return;
        }

        console.log("[LobbyManager] Lancement de la partie depuis le lobby " + lobbyCode);

        // Préparer les données des joueurs pour le GameManager
        const players = [];
        for (const [conn, playerPseudo] of lobby.players) {
            players.push({ connection: conn, pseudo: playerPseudo });
        }

        // Déterminer le mode de jeu selon le nombre de joueurs
        let gameMode;
        switch (lobby.players.size) {
            case 1: gameMode = 'SOLO'; break;
            case 2: gameMode = 'TWO_PLAYERS'; break;
            default: gameMode = 'FOUR_PLAYERS'; break;
        }

        // Nettoyer le lobby
        for (const playerPseudo of lobby.players.values()) {
            this.playerLobbies.delete(playerPseudo);
        }
        this.lobbies.delete(lobbyCode);

        // Créer la partie
        this.gameManager.createGame(players, gameMode);
    }

    /**
     * Gère la déconnexion d'un joueur.
     * @param {string} pseudo - Pseudo du joueur déconnecté
     */
    handleDisconnect(pseudo) {
        const lobbyCode = this.playerLobbies.get(pseudo);
        if (lobbyCode) {
            this.removePlayerFromLobby(pseudo, lobbyCode);
        }
    }
}

// Export du singleton
module.exports = LobbyManager;