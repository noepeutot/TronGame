import ViewLoader from "../ViewLoader.js";
import LoginController from "./LoginController.js";

export default class RegisterController {
  async show() {
    await ViewLoader.load("js/View/register.html");

    const pseudo = document.getElementById("regPseudoInput");
    const pass = document.getElementById("regPasswordInput");
    const confirm = document.getElementById("regConfirmInput");
    const message = document.getElementById("registerMessage");

    document.getElementById("confirmRegisterBtn").onclick = () => {
      if (pass.value !== confirm.value) {
        message.textContent = "Les mots de passe ne correspondent pas.";
        return;
      }
      // TODO 注册逻辑
      console.log("Register OK");
      new LoginController().show();
    };

    document.getElementById("backToLoginBtn").onclick = () => {
      new LoginController().show();
    };
  }
}
