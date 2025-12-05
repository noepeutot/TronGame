import ViewLoader from "../ViewLoader.js";
import GameController from "./GameController.js";

export default class StartController {
  async show() {
    await ViewLoader.load("js/View/start.html");

    document.getElementById("startSingleBtn").onclick = () => {
      const game = new GameController();
      game.start();
    };
  }
}
