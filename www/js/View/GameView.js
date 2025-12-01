export default class GameView {
  constructor() {
    this.screen = document.getElementById("gameScreen");
    this.canvas = document.getElementById("gameCanvas");
  }

  show() {
    this.screen.style.display = "block";
  }
}
