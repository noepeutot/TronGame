/**
 * Serveur WebSocket principal pour le jeu Tron.
 * Gère les connexions, l'authentification, la file d'attente et les parties.
 */
const http = require("http");
const WebSocketServer = require("websocket").server;

// Configuration et services
const connectDB = require("./config/db.js");
const { getLeaderboard } = require("./services/playerService.js");
const { addGame, getPlayerHistory } = require("./services/gameService.js");

// Gestionnaires
const AuthManager = require("./managers/AuthManager.js");
const QueueManager = require("./managers/QueueManager.js");
const GameManager = require("./managers/GameManager.js");

// Connexion à MongoDB
connectDB();

// Création du serveur HTTP
const server = http.createServer();
const authManager = new AuthManager();
const queueManager = new QueueManager();
const gameManager = new GameManager();

// Lier les gestionnaires entre eux
gameManager.setQueueManager(queueManager);

// Démarrage du serveur
server.listen(9898, () => console.log("[Server] Écoute sur le port 9898"));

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
                    const gameData = queueManager.handleJoinQueue(connection, authManager, gameManager, data.gameMode);
                    if (gameData) {
                        gameManager.createGame(gameData.players, gameData.gameMode);
                    }
                    break;

                // === REMATCH ===
                case "REQUEST_REMATCH":
                    const pseudo = authManager.getPseudo(connection);
                    if (!pseudo) {
                        connection.sendUTF(JSON.stringify({
                            type: "REMATCH_ERROR",
                            data: { message: "Vous devez être connecté." }
                        }));
                        break;
                    }

                    // Si tous les joueurs sont prêts, créer la partie immédiatement
                    const rematchData = gameManager.handleRematchRequest(pseudo, data.gameId, connection);
                    if (rematchData) {
                        gameManager.createGame(rematchData.players, rematchData.gameMode);
                    }
                    break;

                // === JEU ===
                case "CHANGE_DIRECTION":
                    gameManager.handleChangeDirection(connection, authManager, data.direction);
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
        }
    });
});