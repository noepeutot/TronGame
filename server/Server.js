// Node.js WebSocket server script
const http = require("http");
const fs = require("fs");
const path = require("path");
const WebSocketServer = require("websocket").server;

// Import des fonctions de connexion à la base de données et des services
const connectDB = require("./config/db.js");
const { getLeaderboard } = require("./services/playerService.js");
const { addGame } = require("./services/gameService.js");

// Import des gestionnaires
const AuthManager = require("./managers/AuthManager.js");
const QueueManager = require("./managers/QueueManager.js");
const GameManager = require("./managers/GameManager.js");

// Connexion à la base de données
connectDB();

const server = http.createServer();

// Initialiser les gestionnaires
const authManager = new AuthManager();
const queueManager = new QueueManager();
const gameManager = new GameManager();

server.listen(9898, () => console.log('Server is listening on port 9898 (localhost:9898)'));
const wsServer = new WebSocketServer({
    httpServer: server,
});
wsServer.on('request', function (request) {
    const connection = request.accept(null, request.origin);

    connection.on('message', async function (message) {
        try {
            const data = JSON.parse(message.utf8Data);

            switch (data.type) {
                case "REGISTER": // Création d'un nouveau joueur
                    await authManager.handleRegister(connection, data.pseudo, data.password);
                    break;

                case "LOGIN": // Identification d'un joueur
                    await authManager.handleLogin(connection, data.pseudo, data.password);
                    break;

                case "LEADERBOARD": // Récupération des données du classement
                    connection.sendUTF(JSON.stringify(
                        await getLeaderboard()
                    ));
                    break;

                case "JOIN_QUEUE": // Rejoindre la file d'attente
                    const gameData = queueManager.handleJoinQueue(connection, authManager, gameManager, data.gameMode);

                    // Si une partie peut être créée, la démarrer
                    if (gameData) {
                        gameManager.createGame(gameData.players, gameData.gameMode);
                    }
                    break;

                case "CHANGE_DIRECTION": // Changer la direction d'un joueur
                    gameManager.handleChangeDirection(connection, authManager, data.direction);
                    break;

            }
        } catch (error) {
            console.error('[Server] Erreur traitement message:', error);
            connection.sendUTF(JSON.stringify({
                type: "ERROR",
                data: {
                    message: "Erreur serveur lors du traitement du message"
                }
            }));
        }
    });

    connection.on('close', function (reasonCode, description) {
        const pseudo = authManager.handleDisconnect(connection);

        if (pseudo) {
            // Retirer le joueur de la file d'attente s'il y était
            queueManager.removePlayer(pseudo);

            // Notifier le GameManager de la déconnexion
            gameManager.handlePlayerDisconnect(pseudo);
        }
    });
});