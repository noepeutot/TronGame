import Game from './Model/Game.js';
import Renderer from './View/Renderer.js';
import Controller from './Controller/Controller.js';

const canvas = document.getElementById('gameCanvas');
console.log("Canvas HTML récupéré") // pour test

const game = new Game(80, 60);
console.log("Jeu créé") // pour test

const renderer = new Renderer(canvas, 10);
console.log("Vue créée") // pour test



// Connexion WebSocket
const ws = new WebSocket("ws://localhost:9898");

ws.onopen = function() {
    console.log("Connecté au serveur WebSocket !");
    game.addPlayer("Joueur1", "cyan", 30, 30);
    console.log("Joueur1 ajouté - couleur cyan") // pour test
    const controller = new Controller(game.players[0], ws);
    game.start();

    // Boucle de jeu
    function loop() {
        game.update();
        renderer.draw(game);
        renderer.updateScoreDisplay(game.players[0]);
        requestAnimationFrame(loop);
    }
    loop();
};

ws.onmessage = function(e) {
    console.log("Received: '" + e.data + "'");
};
