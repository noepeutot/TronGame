// js/Controller/GameController.js
import Game from "../Model/Game.js";
import Renderer from "../View/Renderer.js";
import GameView from "../View/GameView.js";
import PlayerController from "./PlayerController.js";

export default class GameController {
  constructor() {
    this.view = new GameView();
    this.canvas = null;
    this.game = null;
    this.renderer = null;
    this.ws = null;
    this.playerController = null;
  }

  start() {
    this.view.show();

    this.canvas = this.view.canvas;
    console.log("Canvas HTML récupéré");

    this.game = new Game(60, 60);
    console.log("Jeu créé");

    this.renderer = new Renderer(this.canvas, 10);
    console.log("Vue créée");

    this.ws = new WebSocket("ws://localhost:9898");

    this.ws.onopen = () => {
      console.log("Connecté au serveur WebSocket !");

      this.game.addLocalPlayer("1", "Joueur1", "cyan", 30, 30);
      console.log("Joueur1 ajouté - couleur cyan");

      this.playerController = new PlayerController(
        this.game.getLocalPlayer(),
        this.game,
        this.ws
      );

      this.game.start();

      const loop = () => {
        this.game.update();
        this.renderer.draw(this.game);
        this.renderer.updateScoreDisplay(this.game.getLocalPlayer());
        requestAnimationFrame(loop);
      };
      loop();
    };

    this.ws.onmessage = (e) => {
      console.log("Received: '" + e.data + "'");
      try {
        const msg = JSON.parse(e.data);
        this.playerController.handleServerMessage(msg);
      } catch (err) {
        console.warn("Message WS non JSON:", e.data);
      }
    };
  }
}
