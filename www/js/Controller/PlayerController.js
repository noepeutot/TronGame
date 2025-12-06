/**
 * Contrôleur pour gérer les entrées clavier du joueur local.
 */
export default class PlayerController {
    constructor(player, websocket) {
        this.player = player;
        this.ws = websocket;

        // Écouter les touches clavier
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
            // Changer la direction localement
            this.player.setDirection(keyMap[e.key]);
            
            // Envoyer au serveur si connecté
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(
                    JSON.stringify({
                        type: "CHANGE_DIRECTION",
                        direction: keyMap[e.key],
                    })
                );
                console.log("Direction envoyée au serveur:", keyMap[e.key]);
            }
        }
    }

    destroy() {
        // Nettoyer les event listeners si nécessaire
        window.removeEventListener("keydown", this.handleKey);
    }
}
