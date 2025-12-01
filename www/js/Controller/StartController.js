import StartView from "../View/StartView.js";

export default class StartController {
  constructor(startGameCallback) {
    this.view = new StartView();

    this.view.onStart(() => {
      this.view.hide();
      startGameCallback();
    });
  }

  show() {
    this.view.show();
  }
}
