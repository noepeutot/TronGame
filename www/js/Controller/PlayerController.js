/**
 * Gère les inputs clavier et tactiles du joueur local.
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

    // Seuil minimum de déplacement pour détecter un swipe (en pixels)
    static SWIPE_THRESHOLD = 30;

    /**
     * Crée le contrôleur d'inputs.
     * @param {Object} player - Joueur local à contrôler
     * @param {WebSocket} websocket - Connexion au serveur
     */
    constructor(player, websocket) {
        this.player = player;
        this.ws = websocket;

        // Coordonnées de début du touch
        this.touchStartX = 0;
        this.touchStartY = 0;

        // Handler clavier
        this.keyHandler = (e) => this.handleKey(e.key);
        document.addEventListener('keydown', this.keyHandler);

        // Handlers tactiles
        this.touchStartHandler = (e) => this.handleTouchStart(e);
        this.touchEndHandler = (e) => this.handleTouchEnd(e);
        document.addEventListener('touchstart', this.touchStartHandler, { passive: true });
        document.addEventListener('touchend', this.touchEndHandler, { passive: true });
    }

    /**
     * Traite une touche pressée et envoie la direction au serveur.
     * @param {string} key - Touche pressée
     */
    handleKey(key) {
        const dir = PlayerController.KEY_MAPPINGS[key.toUpperCase()];
        if (dir) {
            this.sendDirection(dir);
        }
    }

    /**
     * Enregistre le point de départ du touch.
     * @param {TouchEvent} e - Événement touch
     */
    handleTouchStart(e) {
        const touch = e.touches[0];
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;
    }

    /**
     * Détecte la direction du swipe et envoie au serveur.
     * @param {TouchEvent} e - Événement touch
     */
    handleTouchEnd(e) {
        const touch = e.changedTouches[0];
        const deltaX = touch.clientX - this.touchStartX;
        const deltaY = touch.clientY - this.touchStartY;

        // Vérifier si le mouvement est assez grand
        const absX = Math.abs(deltaX);
        const absY = Math.abs(deltaY);

        if (absX < PlayerController.SWIPE_THRESHOLD && absY < PlayerController.SWIPE_THRESHOLD) {
            return; // Mouvement trop petit, ignorer
        }

        // Déterminer la direction principale
        let direction;
        if (absX > absY) {
            // Mouvement horizontal dominant
            direction = deltaX > 0 ? 'RIGHT' : 'LEFT';
        } else {
            // Mouvement vertical dominant
            direction = deltaY > 0 ? 'DOWN' : 'UP';
        }

        this.sendDirection(direction);
    }

    /**
     * Envoie la direction au serveur via WebSocket.
     * @param {string} direction - Direction (UP, DOWN, LEFT, RIGHT)
     */
    sendDirection(direction) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'CHANGE_DIRECTION', direction }));
        }
    }

    /**
     * Supprime les event listeners (à appeler en fin de partie).
     */
    destroy() {
        document.removeEventListener('keydown', this.keyHandler);
        document.removeEventListener('touchstart', this.touchStartHandler);
        document.removeEventListener('touchend', this.touchEndHandler);
    }
}
