// Node.js WebSocket server script
const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocketServer = require('websocket').server;

// const server = http.createServer();

// Début du projet
// On sert le fichier index.html pour vérifier que le serveur tourne bien
const server = http.createServer((req, res) => {
    if (req.url === '/' || req.url === '/index.html') {
        fs.readFile(path.join(__dirname, '../www/index.html'), (err, data) => { // path.join car Node.js ne connait pas les chemin relatifs -> création du chemin absolu pour éviter les erreurs
            if (err) {
                res.writeHead(500);
                res.end('Erreur de chargement du fichier');
            } else {
                res.writeHead(200, {'Content-Type': 'text/html'});
                res.end(data);
            }
        });
    }
});

server.listen(9898, () => console.log('Server is listening on port 9898 (localhost:9898)'));
const wsServer = new WebSocketServer({
    httpServer: server
});
wsServer.on('request', function(request) {
    const connection = request.accept(null, request.origin);
    connection.on('message', function(message) {
      console.log('Received Message:', message.utf8Data);
      connection.sendUTF('Hi this is WebSocket server!');
    });
    connection.on('close', function(reasonCode, description) {
        console.log('Client has disconnected.');
    });
});