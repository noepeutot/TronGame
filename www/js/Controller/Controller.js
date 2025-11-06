export default class Controller {
    constructor(player, websocket) {
        this.player = player;
        this.ws = websocket;

        window.addEventListener('keydown', (e) => this.handleKey(e));
    }

    handleKey(e) {
        const keyMap = {
            ArrowUp: 'UP',
            ArrowDown: 'DOWN',
            ArrowLeft: 'LEFT',
            ArrowRight: 'RIGHT'
        };

        if (keyMap[e.key]) {
            this.player.setDirection(keyMap[e.key]);
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(JSON.stringify({
                    type: 'move',
                    playername : this.player.name,
                    direction: keyMap[e.key]
                }));
                console.log("déplacement envoyé au serveur websocket") // pour test
            }
        }
    }
}
