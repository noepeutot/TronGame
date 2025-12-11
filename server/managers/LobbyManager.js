const crypto = require('crypto');
const AuthManager = require('./AuthManager.js');

const authManager = AuthManager.getInstance();

/**
 * Gestionnaire des lobby
 */

class LobbyManager {
    constructor() {
        this.lobbies = new Map();
    }

    createLobby(connection) {
        const pseudo = authManager.getPlayerPseudo(connection);

        if (!pseudo) {
            connection.sendUTF(JSON.stringify({
                type: "CREATE_LOBBY_ERROR",
                data: { message: "Vous devez être connecté." }
            }));
            return;
        }

        if (this.lobbies.has(pseudo)) {
            connection.sendUTF(JSON.stringify({
                type: "CREATE_LOBBY_ERROR",
                data: { message: "Vous êtes déjà dans un lobby." }
            }));
            return;
        }

        const lobbyCode = crypto.randomBytes(3).toString('hex').slice(0, 5).toUpperCase();

        this.lobbies.set(pseudo, { connection, players: [pseudo], lobbyCode });
        connection.sendUTF(JSON.stringify({
            type: "CREATE_LOBBY_SUCCESS",
            data: { lobbyCode: lobbyCode }
        }));

    }

    joinLobby(connection, lobbyCode) {
        const pseudo = authManager.getPlayerPseudo(connection);

        if (!pseudo) {
            connection.sendUTF(JSON.stringify({
                type: "JOIN_LOBBY_ERROR",
                data: { message: "Vous devez être connecté." }
            }));
            return;
        }

        if (this.lobbies.has(pseudo)) {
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
                data: { message: "Lobby non trouvé." }
            }));
            return;
        }

        lobby.players.push(pseudo);
        connection.sendUTF(JSON.stringify({
            type: "JOIN_LOBBY_SUCCESS",
            data: { lobbyCode: lobbyCode }
        }));
    }
}

module.exports = LobbyManager;