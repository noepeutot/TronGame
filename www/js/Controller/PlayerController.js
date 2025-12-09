/**
 * Contrôle des inputs clavier du joueur local.
 * Limite les changements de direction à 1 par tick pour éviter le spam.
 */
export default class PlayerController {
    // Mapping touches clavier -> directions
    static KEY_MAPPINGS = {
        'ARROWUP': 'UP', 'Z': 'UP',      // Flèche haut ou Z
        'ARROWDOWN': 'DOWN', 'S': 'DOWN', // Flèche bas ou S
        'ARROWLEFT': 'LEFT', 'Q': 'LEFT', // Flèche gauche ou Q
        'ARROWRIGHT': 'RIGHT', 'D': 'RIGHT' // Flèche droite ou D
    };

    /**
     * @param {Object} player - Joueur local à contrôler
     * @param {WebSocket} websocket - Connexion au serveur
     * @param {number} tickRate - Intervalle minimum entre changements (ms)
     */
    constructor(player, websocket, tickRate = 200) {
        this.player = player;
        this.ws = websocket;
        this.tickRate = tickRate;
        this.lastChange = 0;  // Timestamp du dernier changement

        // Bind du handler pour pouvoir le supprimer plus tard
        this.keyHandler = (e) => this.handleKey(e.key);
        document.addEventListener('keydown', this.keyHandler);
    }

    /**
     * Gère une touche pressée.
     * Limite la fréquence des changements au tickRate.
     * @param {string} key - Touche pressée
     */
    handleKey(key) {
        const now = Date.now();

        // Ignorer si changement trop rapide (anti-spam)
        if (now - this.lastChange < this.tickRate) return;

        // Convertir la touche en direction
        const dir = PlayerController.KEY_MAPPINGS[key.toUpperCase()];

        if (dir) {
            this.lastChange = now;
            // Envoyer au serveur - on attend TURN pour appliquer le changement
            this.ws.send(JSON.stringify({ type: 'CHANGE_DIRECTION', direction: dir }));
        }
    }

    /**
     * Nettoie les event listeners pour éviter les fuites mémoire.
     */
    destroy() {
        document.removeEventListener('keydown', this.keyHandler);
    }
}
