// Node.js WebSocket server script
const http = require("http");
const fs = require("fs");
const path = require("path");
const WebSocketServer = require("websocket").server;

// Import des fonctions de connexion à la base de données et des services
const connectDB = require("./config/db.js");
const { createPlayer, checkLogin, getLeaderboard } = require("./services/playerService.js");
const { addGame } = require("./services/gameService.js");

// Import des gestionnaires
const QueueManager = require("./managers/QueueManager.js");
const GameManager = require("./managers/GameManager.js");

// Connexion à la base de données
connectDB();

const server = http.createServer();

// Initialiser les gestionnaires
const queueManager = new QueueManager();
const gameManager = new GameManager();

// Map pour associer les connexions aux pseudos des joueurs
const connections = new Map(); // connection -> pseudo

server.listen(9898, () => console.log('Server is listening on port 9898 (localhost:9898)'));
const wsServer = new WebSocketServer({
    httpServer: server,
});
wsServer.on('request', function (request) {
    const connection = request.accept(null, request.origin);

    connection.on('message', async function (message) {
        console.log('Received Message:', message.utf8Data);

        try {
            const data = JSON.parse(message.utf8Data);

            switch (data.type) {
                case "REGISTER": // Création d'un nouveau joueur
                    connection.sendUTF(JSON.stringify(
                        await createPlayer(data.pseudo, data.password)
                    ));
                    break;

                case "LOGIN": // Identification d'un joueur
                    const loginResult = await checkLogin(data.pseudo, data.password);

                    // Vérifier si le pseudo est déjà connecté
                    if (loginResult.type === "LOGIN_SUCCESS") {
                        const alreadyConnected = Array.from(connections.values()).includes(data.pseudo);

                        if (alreadyConnected) {
                            connection.sendUTF(JSON.stringify({
                                type: "LOGIN_ERROR",
                                data: {
                                    message: "Ce compte est déjà connecté."
                                }
                            }));
                            break;
                        }

                        // Si connexion réussie et pas déjà connecté, associer la connexion au pseudo
                        connections.set(connection, data.pseudo);
                        console.log('[Server] ' + data.pseudo + ' connecté');
                    }

                    connection.sendUTF(JSON.stringify(loginResult));
                    break;

                case "LEADERBOARD": // Récupération des données du classement
                    connection.sendUTF(JSON.stringify(
                        await getLeaderboard()
                    ));
                    break;

                case "PLAYER_RANK": // Récupération du rang d'un joueur
                    if (!msg.pseudo) {
                        connection.sendUTF(JSON.stringify({
                            type: "error",
                            action: "player_rank",
                            message: "Player not found"
                        }));
                        break;
                    }

                case "JOIN_QUEUE": // Rejoindre la file d'attente
                    const pseudo = connections.get(connection);

                    if (!pseudo) {
                        connection.sendUTF(JSON.stringify({
                            type: "JOIN_QUEUE_ERROR",
                            data: {
                                message: "Vous devez être connecté pour rejoindre une partie."
                            }
                        }));
                        break;
                    }

                    // Vérifier si le joueur n'est pas déjà dans une partie
                    if (gameManager.isPlayerInGame(pseudo)) {
                        connection.sendUTF(JSON.stringify({
                            type: "JOIN_QUEUE_ERROR",
                            data: {
                                message: "Vous êtes déjà dans une partie en cours."
                            }
                        }));
                        break;
                    }

                    // Récupérer le mode de jeu (par défaut FOUR_PLAYERS)
                    const gameMode = data.gameMode || 'FOUR_PLAYERS';

                    // Ajouter le joueur à la file avec le mode de jeu
                    const queueResult = queueManager.addPlayer(pseudo, connection, gameMode);
                    connection.sendUTF(JSON.stringify(queueResult));

                    // Notifier tous les joueurs en attente du même mode (SAUF celui qui vient de rejoindre)
                    queueManager.notifyWaitingPlayers(gameMode, pseudo);

                    // Vérifier si on peut créer une partie dans ce mode
                    const gameData = queueManager.checkAndCreateGame(gameMode);
                    if (gameData) {
                        console.log(`[Server] Création d'une partie ${gameData.gameMode} avec:`, gameData.players.map(p => p.pseudo).join(', '));

                        // Créer la partie avec le GameManager en passant le mode de jeu
                        const gameId = gameManager.createGame(gameData.players, gameData.gameMode);

                        // Planifier la sauvegarde de la partie après sa fin
                        scheduleGameSave(gameId);
                    }
                    break;

                case "CHANGE_DIRECTION": // Changer la direction d'un joueur
                    const playerPseudo = connections.get(connection);

                    if (!playerPseudo) {
                        connection.sendUTF(JSON.stringify({
                            type: "CHANGE_DIRECTION_ERROR",
                            data: {
                                message: "Vous devez être connecté."
                            }
                        }));
                        break;
                    }

                    if (!data.direction) {
                        connection.sendUTF(JSON.stringify({
                            type: "CHANGE_DIRECTION_ERROR",
                            data: {
                                message: "Direction manquante."
                            }
                        }));
                        break;
                    }

                    // Valider la direction
                    const validDirections = ["UP", "DOWN", "LEFT", "RIGHT"];
                    if (!validDirections.includes(data.direction)) {
                        connection.sendUTF(JSON.stringify({
                            type: "CHANGE_DIRECTION_ERROR",
                            data: {
                                message: "Direction invalide."
                            }
                        }));
                        break;
                    }

                    // Changer la direction via le GameManager
                    const success = gameManager.changePlayerDirection(playerPseudo, data.direction);

                    if (!success) {
                        connection.sendUTF(JSON.stringify({
                            type: "CHANGE_DIRECTION_ERROR",
                            data: {
                                message: "Impossible de changer de direction."
                            }
                        }));
                    }
                    break;

                case "ADD_GAME": // Ajout d'une nouvelle partie et mise à jour des statistiques des joueurs (Legacy)
                    connection.sendUTF(JSON.stringify(
                        await addGame(data.players)
                    ));
                    break;

                case "STATS": // Récupérer les statistiques du serveur
                    const stats = {
                        queue: queueManager.getWaitingCount(),
                        games: gameManager.getStats()
                    };
                    connection.sendUTF(JSON.stringify({
                        type: "STATS",
                        data: stats
                    }));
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
        const pseudo = connections.get(connection);

        if (pseudo) {
            console.log('[Server] ' + pseudo + ' déconnecté');

            // Retirer le joueur de la file d'attente s'il y était et récupérer son mode
            const gameMode = queueManager.removePlayer(pseudo);

            // Notifier le GameManager de la déconnexion
            gameManager.handlePlayerDisconnect(pseudo);

            // Notifier les autres joueurs en attente du même mode
            if (gameMode) {
                queueManager.notifyWaitingPlayers(gameMode);
            }

            // Supprimer la connexion de la map
            connections.delete(connection);
        }
    });
});

/**
 * Planifie la sauvegarde d'une partie terminée en base de données
 * @param {string} gameId - ID de la partie à surveiller
 */
function scheduleGameSave(gameId) {
    // Vérifier régulièrement si la partie est terminée
    const checkInterval = setInterval(async () => {
        const gameData = gameManager.getGameDataForDB(gameId);

        if (gameData) {
            // La partie est terminée, la sauvegarder
            clearInterval(checkInterval);

            try {
                await addGame(gameData.players);
                console.log('[Server] Partie ' + gameId + ' sauvegardée en BD');
            } catch (error) {
                console.error('[Server] Erreur sauvegarde partie ' + gameId + ':', error);
            }

            // Nettoyer la partie après un délai
            setTimeout(() => {
                gameManager.cleanupGame(gameId);
            }, 30000); // Nettoyer après 30 secondes
        }
    }, 2000); // Vérifier toutes les 2 secondes

    // Timeout de sécurité (arrêter après 10 minutes max)
    setTimeout(() => {
        clearInterval(checkInterval);
        gameManager.cleanupGame(gameId);
    }, 600000); // 10 minutes
}
