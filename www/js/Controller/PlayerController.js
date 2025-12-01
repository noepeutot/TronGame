export default class Controller {
  constructor(player, game, websocket) {
    this.player = player;
    this.game = game;
    this.ws = websocket;

    window.addEventListener("keydown", (e) => this.handleKey(e));
  }

  handleKey(e) {
    const keyMap = {
      ArrowUp: "UP",
      ArrowDown: "DOWN",
      ArrowLeft: "LEFT",
      ArrowRight: "RIGHT",
    };

    if (keyMap[e.key]) {
      this.player.setDirection(keyMap[e.key]);
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(
          JSON.stringify({
            type: "turn",
            pseudo: this.player.pseudo,
            direction: keyMap[e.key],
          })
        );
        console.log("déplacement envoyé au serveur websocket"); // pour test
      }
    }
  }

  handleServerMessage(msg) {
    console.log(msg);
    console.log("Type du message : " + msg.type);

    if (!msg || !msg.type) return;

    switch (msg.type) {
      case "GAME_PREPARING":
        players = msg.data.players;

        players.forEach((i) => {
          if (msg.data.players.pseudo == this.game.localPlayerPseudo) {
            this.game.addLocalplayer(
              i.pseudo,
              i.color,
              i.position.x,
              i.position.y,
              i.direction
            );
          } else {
            this.game.addRemoteplayer(
              i.pseudo,
              i.color,
              i.position.x,
              i.position.y,
              i.direction
            );
          }
        });
        break;

      case "CHANGE_DIRECTION":
        this.game.turnRemotePlayer(msg.pseudo, msg.direction);
        break;

      case "COLLISION":
        const pseudo = String(msg.pseudo);
        const target = this.game.players.find((p) => p.pseudo === pseudo);

        if (target) {
          if (pseudo === this.game.localPlayerPseudo) {
            this.player.die();
          } else {
            this.game.dieRemotePlayer(pseudo);
          }
          if (msg.byWho === "wall") {
            console.log("Le joueur" + target.pseudo + "s'est pris un mur");
          }
          if (msg.byWho === "self") {
            console.log("Le joueur" + target.pseudo + "s'est mordu la queue");
          }
          if (msg.byWho === "disconnect") {
            console.log("Le joueur " + target.pseudo + "s'est déconnecté")
          }
          else {
            console.log(msg.byWho + "a tué le joueur" + target.pseudo);
          }
        }

        break;

      default:
        break;
    }
  }
}
