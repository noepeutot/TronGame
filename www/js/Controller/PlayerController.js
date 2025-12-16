/**
 * Gère les inputs clavier du joueur local.
 * Envoie les changements de direction au serveur via WebSocket.
 */
export default class PlayerController {
    // Mapping touches clavier -> directions
    static KEY_MAPPINGS = {
        'ARROWUP': 'UP', 'Z': 'UP',
        'ARROWDOWN': 'DOWN', 'S': 'DOWN',
        'ARROWLEFT': 'LEFT', 'Q': 'LEFT',
        'ARROWRIGHT': 'RIGHT', 'D': 'RIGHT'
    };

    /**
     * Crée le contrôleur d'inputs.
     * @param {Object} player - Joueur local à contrôler
     * @param {WebSocket} websocket - Connexion au serveur
     */
    constructor(player, websocket) {
        this.player = player;
        this.ws = websocket;
        this.keyHandler = (e) => this.handleKey(e.key);
        document.addEventListener('keydown', this.keyHandler);
    }

    /**
     * Traite une touche pressée et envoie la direction au serveur.
     * @param {string} key - Touche pressée
     */
    handleKey(key) {
        const dir = PlayerController.KEY_MAPPINGS[key.toUpperCase()];
        if (dir) {
            this.ws.send(JSON.stringify({ type: 'CHANGE_DIRECTION', direction: dir }));
        }
    }

    /**
     * Supprime les event listeners (à appeler en fin de partie).
     */
    destroy() {
        document.removeEventListener('keydown', this.keyHandler);
    }
}
