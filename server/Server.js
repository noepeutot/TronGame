// Node.js WebSocket server script
const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocketServer = require('websocket').server;

const server = http.createServer();

server.listen(9898, () => console.log('Server is listening on port 9898 (localhost:9898)'));
const wsServer = new WebSocketServer({
    httpServer: server
});
wsServer.on('request', function(request) {
    const connection = request.accept(null, request.origin);
    connection.on('message', function(message) {
        console.log('Received Message:', message.utf8Data);
    });
    

    connection.sendUTF('Hi this is WebSocket server!');

    // TEST CREATION JOUEUR
    connection.sendUTF(JSON.stringify({
                type: 'spawn',
                idPlayer: '2',
                name: "Jojo",
                color: "red",
                startX: 10,
                startY: 10
            }));

    // TEST JOUEUR QUI TOURNE
    connection.sendUTF(JSON.stringify({
                type: 'turn',
                idPlayer: '2',
                direction: 'DOWN'
            }));     
        

    connection.on('close', function(reasonCode, description) {
        console.log('Client has disconnected.');
    });
});