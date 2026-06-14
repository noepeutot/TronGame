/**
 * Serveur WebSocket principal pour le jeu Tron.
 * Gère les connexions, l'authentification, la file d'attente, les lobbies et les parties.
 */
const http = require("http");
const WebSocketServer = require("websocket").server;

// Configuration et services
const connectDB = require("./config/db.js");
const { getLeaderboard } = require("./services/playerService.js");
const { getPlayerHistory } = require("./services/gameService.js");

// Gestionnaires (singletons)
const authManager = require("./managers/AuthManager.js").getInstance();
const queueManager = require("./managers/QueueManager.js").getInstance();
const gameManager = require("./managers/GameManager.js").getInstance();
const lobbyManager = require("./managers/LobbyManager.js").getInstance();

// Connexion à MongoDB
connectDB();

// Création du serveur HTTP
const server = http.createServer();

// Démarrage du serveur
server.listen(8080, "0.0.0.0", () => console.log("[Server] Écoute sur le port 8080"));

// Serveur WebSocket
const wsServer = new WebSocketServer({ httpServer: server });

wsServer.on('request', function (request) {
    const connection = request.accept(null, request.origin);

    /**
     * Gère les messages reçus depuis un client.
     */
    connection.on('message', async function (message) {
        try {
            const data = JSON.parse(message.utf8Data);

            switch (data.type) {
                // === AUTHENTIFICATION ===
                case "REGISTER":
                    await authManager.handleRegister(connection, data.pseudo, data.password);
                    break;

                case "LOGIN":
                    await authManager.handleLogin(connection, data.pseudo, data.password);
                    break;

                // === CLASSEMENT ===
                case "LEADERBOARD":
                    // Récupérer le leaderboard pour le mode demandé (défaut: FOUR_PLAYERS)
                    connection.sendUTF(JSON.stringify(await getLeaderboard(data.gameMode)));
                    break;

                // === HISTORIQUE DES PARTIES ===
                case "PLAYER_HISTORY":
                    // Récupérer l'historique des parties du joueur
                    connection.sendUTF(JSON.stringify(await getPlayerHistory(data.pseudo)));
                    break;

                // === FILE D'ATTENTE ===
                case "JOIN_QUEUE":
                    const gameData = queueManager.handleJoinQueue(connection, data.gameMode);
                    if (gameData) {
                        gameManager.createGame(gameData.players, gameData.gameMode);
                    }
                    break;

                case "LEAVE_QUEUE":
                    const pseudoQueue = authManager.getPlayerPseudo(connection);
                    if (pseudoQueue) queueManager.removePlayer(pseudoQueue);
                    break;

                // === LOBBIES ===
                case "GET_LOBBIES":
                    lobbyManager.getLobbies(connection);
                    break;

                case "CREATE_LOBBY":
                    lobbyManager.createLobby(connection);
                    break;

                case "UPDATE_LOBBY":
                    lobbyManager.updateLobby(connection, data.lobbyCode, data.maxPlayers, data.isPrivate);
                    break;

                case "JOIN_LOBBY":
                    lobbyManager.joinLobby(connection, data.lobbyCode, data.codeEntered);
                    break;

                case "LEAVE_LOBBY":
                    lobbyManager.leaveLobby(connection);
                    break;

                case "KICK_PLAYER":
                    lobbyManager.kickPlayer(connection, data.lobbyCode, data.pseudo);
                    break;

                case "START_LOBBY_GAME":
                    lobbyManager.startGame(connection, data.lobbyCode);
                    break;

                // === REMATCH ===
                case "REQUEST_REMATCH":
                    const pseudoRematch = authManager.getPlayerPseudo(connection);
                    if (pseudoRematch) {
                        const rematchData = gameManager.handleRematchRequest(pseudoRematch, data.gameId, connection, data.gameMode);
                        if (rematchData) {
                            gameManager.createGame(rematchData.players, rematchData.gameMode);
                        }
                    }
                    break;

                case "CANCEL_REMATCH":
                    const pseudoCancel = authManager.getPlayerPseudo(connection);
                    if (pseudoCancel) {
                        gameManager.handleCancelRematch(pseudoCancel, data.gameId);
                    }
                    break;

                // === JEU ===
                case "CHANGE_DIRECTION":
                    gameManager.handleChangeDirection(connection, data.direction);
                    break;
            }
        } catch (error) {
            console.error('[Server] Erreur:', error);
            connection.sendUTF(JSON.stringify({
                type: "ERROR",
                data: { message: "Erreur serveur" }
            }));
        }
    });

    /**
     * Gère la déconnexion d'un client.
     */
    connection.on('close', function () {
        const pseudo = authManager.handleDisconnect(connection);
        if (pseudo) {
            queueManager.removePlayer(pseudo);
            gameManager.handlePlayerDisconnect(pseudo);
            lobbyManager.handleDisconnect(pseudo);
        }
    });
});