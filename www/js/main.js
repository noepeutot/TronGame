// import Game from './Model/Game.js';
// import Renderer from './View/Renderer.js';
// import Controller from './Controller/Controller.js';

// const canvas = document.getElementById('gameCanvas');
// console.log("Canvas HTML récupéré") // pour test

// const game = new Game(60, 60);
// console.log("Jeu créé") // pour test

// const renderer = new Renderer(canvas, 10);
// console.log("Vue créée") // pour test

// // Connexion WebSocket
// const ws = new WebSocket("ws://localhost:9898");

// let controller;

// ws.onopen = function() {
//     console.log("Connecté au serveur WebSocket !");
//     game.addLocalPlayer("1", "Joueur1", "cyan", 30, 30);
//     controller = new Controller(game.getLocalPlayer(), game, ws);
//     game.start();

//     // Boucle de jeu
//     function loop() {
//         game.update();
//         renderer.draw(game);
//         renderer.updateScoreDisplay(game.getLocalPlayer());
//         requestAnimationFrame(loop);
//     }
//     setTimeout(loop(), 2000);
// };

// ws.onmessage = function(e) {
//     console.log("Received: '" + e.data + "'");
//     try {
//         const msg = JSON.parse(e.data);
//         controller.handleServerMessage(msg);
//     } catch (err) {
//         console.warn("Message WS non JSON:", e.data);
//     }
// };

import StartController from "./Controller/StartController.js";
import GameController from "./Controller/GameController.js";

function startSinglePlayerGame() {
  const gameCtrl = new GameController();
  gameCtrl.start();
}

const startCtrl = new StartController(startSinglePlayerGame);
startCtrl.show();
