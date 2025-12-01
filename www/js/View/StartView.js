export default class StartView {
  constructor() {
    this.screen = document.getElementById("startScreen");
    this.singleBtn = document.getElementById("startSingleBtn");
  }

  show() {
    this.screen.style.display = "block";
  }

  hide() {
    this.screen.style.display = "none";
  }

  onStart(callback) {
    this.singleBtn.addEventListener("click", callback);
  }
}
