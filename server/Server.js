// Node.js WebSocket server script
const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocketServer = require('websocket').server;

// Import database connection and service functions
const connectDB = require("./config/db.js");
const { createPlayer, checkLogin, getLeaderboard } = require("./services/playerService.js");
const { addGame } = require("./services/gameService.js");

// Connect to the database
connectDB();

const server = http.createServer();

server.listen(9898, () => console.log('Server is listening on port 9898 (localhost:9898)'));
const wsServer = new WebSocketServer({
    httpServer: server
});
wsServer.on('request', function(request) {
    const connection = request.accept(null, request.origin);
    connection.on('message', async function(message) {        
        console.log('Received Message:', message.utf8Data);
        // connection.sendUTF('Hi this is WebSocket server!');
        const data = JSON.parse(message.utf8Data);

        switch (data.type) {
            case "register": // Create new player
                connection.sendUTF(JSON.stringify(
                    await createPlayer(data.pseudo, data.password)
                ));
                break;

            case "login": // Player login
                connection.sendUTF(JSON.stringify(
                    await checkLogin(data.pseudo, data.password)
                ));
                break;

            case "leaderboard": // Get leaderboard data
                connection.sendUTF(JSON.stringify(
                    await getLeaderboard()
                ));
                break;

            case "addGame": // Add new game and update player stats
                connection.sendUTF(JSON.stringify(
                    await addGame(data.players)
                ));
                break;
        }
    });
    connection.on('close', function(reasonCode, description) {
        console.log('Client has disconnected.');
    });
});