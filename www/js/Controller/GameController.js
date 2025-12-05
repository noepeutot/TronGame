import Game from "../Model/Game.js";
import PlayerController from "./PlayerController.js";
import ViewLoader from "../ViewLoader.js";

export default class GameController {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.cellSize = 10;

    this.game = null;
    this.ws = null;
    this.playerController = null;

    // C'est la méthode de View/Renderer.js originale.
    this.renderer = {
      clear: () => {
        this.ctx.fillStyle = "black";
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      },

      drawPlayer: (player) => {
        const ctx = this.ctx;
        const cellSize = this.cellSize;

        ctx.fillStyle = player.color;

        // trace du joueur
        for (const pos of player.trail) {
          ctx.fillRect(pos.x * cellSize, pos.y * cellSize, cellSize, cellSize);
        }

        // tête du joueur
        ctx.fillRect(
          player.x * cellSize,
          player.y * cellSize,
          cellSize,
          cellSize
        );
      },

      updateScoreDisplay: (player) => {
        const scoreElement = document.getElementById("score");
        if (scoreElement) scoreElement.textContent = player.score;
      },

      draw: (game) => {
        this.renderer.clear();

        for (const player of this.game.players) {
          if (player.alive) {
            this.renderer.drawPlayer(player);
          }
        }
      },
    };
  }

  async start() {
    await ViewLoader.load("js/View/game.html");

    this.canvas = document.getElementById("gameCanvas");
    this.ctx = this.canvas.getContext("2d");

    this.game = new Game(60, 60);
    console.log("Jeu créé");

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
