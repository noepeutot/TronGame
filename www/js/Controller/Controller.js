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
                    pseudo : this.player.pseudo,
                    direction: keyMap[e.key]
                }));
                console.log("déplacement envoyé au serveur websocket") // pour test
            }
        }
    }

    handleServerMessage(msg){
        console.log(msg)
        console.log("Action du message : " + msg.type);
        
        if(!msg || !msg.type) return;

        

        switch (msg.type) {
            case 'SPAWN':
                // msg: {"type":"spawn", "idPlayer":"2", "name":"Jojo", "color":"red", "startX":10, "startY":10}
                // this.game.addRemotePlayer(msg.idPlayer, msg.name, msg.color, msg.startX, msg.startY);
                players = msg.data.players;
                players.forEach(i => {
                    if (msg.data.players.pseudo == this.player.pseudo){
                        this.game.addLocalplayer(
                            i.pseudo,
                            i.pseudo,
                            i.color,
                            i.position.x,
                            i.position.y,
                            i.direction
                        )
                    } else {
                        this.game.addRemoteplayer(
                            i.pseudo,
                            i.pseudo,
                            i.color,
                            i.position.x,
                            i.position.y,
                            i.direction
                        )
                    }
                });
                break;

            case 'CHANGE_DIRECTION':
                // msg: {"type":"turn", "idPlayer":"4", "direction":"LEFT"}
                this.game.turnRemotePlayer(msg.pseudo, msg.direction);
                break;

            case 'COLLISION':
                // msg: {"type":"collision", "idPlayer":"1", "byWho":"wall"}
                const pseudo = String(msg.pseudo);
                const target = this.game.players.find(p => p.psuedo === pseudo);
                
                if (target){

                    if (pseudo === this.game.localPlayerPseudo){
                        this.player.die();

                        if (msg.byWho === 'wall'){
                            console.log("Le joueur" + target.pseudo + "s'est pris un mur");
                        }
                        if (msg.byWho === 'itself'){
                            console.log("Le joueur" + target.pseudo + "s'est mordu la queue");
                        }
                        else{
                            console.log(msg.byWho + "a tué le joueur" + target.pseudo);
                        }
                    }
                    else{
                        this.game.dieRemotePlayer(pseudo);
                    }

                }
                 

                break;

            default:
            
                break;
        }
    }
}
