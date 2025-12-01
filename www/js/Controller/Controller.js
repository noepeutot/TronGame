export default class Controller {
    constructor(player, game, websocket) {
        this.player = player;
        this.game = game;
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
                    type: 'turn',
                    idPlayer : this.player.id,
                    direction: keyMap[e.key]
                }));
                console.log("déplacement envoyé au serveur websocket") // pour test
            }
        }
    }

    handleServerMessage(msg){
        console.log(msg)
        console.log("Type du message : " + msg.type);
        
        if(!msg || !msg.type) return;

        

        switch (msg.type) {
            case 'spawn':
                // msg: {"type":"spawn", "idPlayer":"2", "name":"Jojo", "color":"red", "startX":10, "startY":10}
                this.game.addRemotePlayer(msg.idPlayer, msg.name, msg.color, msg.startX, msg.startY);
                break;

            case 'turn':
                // msg: {"type":"turn", "idPlayer":"4", "direction":"LEFT"}
                this.game.turnRemotePlayer(msg.idPlayer, msg.direction);
                break;

            case 'collision':
                // msg: {"type":"collision", "idPlayer":"1", "byWho":"wall"}
                const id = String(msg.idPlayer);
                const target = this.game.players.find(p => String(p.id) === id);
                
                if (target){

                    if (id === this.game.localPlayerId){
                        this.player.die();

                        if (msg.byWho === 'wall'){
                            console.log("Le joueur" + target.name + "s'est pris un mur");
                        }
                        if (msg.byWho === 'itself'){
                            console.log("Le joueur" + target.name + "s'est mordu la queue");
                        }
                        else{
                            console.log(msg.byWho + "a tué le joueur" + target.name);
                        }
                    }
                    else{
                        this.game.dieRemotePlayer(id);
                    }

                }
                 

                break;

            default:
            
                break;
        }
    }
}
