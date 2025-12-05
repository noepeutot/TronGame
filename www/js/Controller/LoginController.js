import ViewLoader from "../ViewLoader.js";
import StartController from "./StartController.js";
import RegisterController from "./RegisterController.js";

export default class LoginController {
  async show() {
    await ViewLoader.load("js/View/login.html");

    const pseudo = document.getElementById("pseudoInput");
    const password = document.getElementById("passwordInput");

    document.getElementById("loginBtn").onclick = () => {
      new StartController().show();
    };

    document.getElementById("registerBtn").onclick = () => {
      new RegisterController().show();
    };
  }
}
