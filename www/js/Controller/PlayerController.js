/**
 * Contrôleur pour gérer les inputs du joueur local
 */
export default class PlayerController {
    constructor(player, websocket, tickRate = 1000) {
        this.player = player;
        this.ws = websocket;
        this.tickRate = tickRate; // Intervalle minimum entre les changements de direction
        this.lastDirectionChange = 0; // Timestamp du dernier changement
        this.setupControls();
    }

    setupControls() {
        document.addEventListener('keydown', (event) => {
            this.handleKeyPress(event.key);
        });
    }

    handleKeyPress(key) {
        const currentTime = Date.now();

        // Vérifier si assez de temps s'est écoulé depuis le dernier changement
        if (currentTime - this.lastDirectionChange < this.tickRate) {
            return; // Ignorer le changement si trop rapide
        }

        let newDirection = null;
        key = key.toUpperCase();

        switch (key) {
            case 'ARROWUP':
            case 'Z':
                newDirection = 'UP';
                break;
            case 'ARROWDOWN':
            case 'S':
                newDirection = 'DOWN';
                break;
            case 'ARROWLEFT':
            case 'Q':
                newDirection = 'LEFT';
                break;
            case 'ARROWRIGHT':
            case 'D':
                newDirection = 'RIGHT';
                break;
        }

        if (newDirection) {
            // Appliquer le changement localement
            this.player.setDirection(newDirection);

            // Enregistrer le temps du changement
            this.lastDirectionChange = currentTime;

            // Envoyer au serveur
            this.ws.send(JSON.stringify({
                type: 'CHANGE_DIRECTION',
                direction: newDirection
            }));

            console.log('Direction envoyée au serveur:', newDirection);
        }
    }

    destroy() {
        // Nettoyer les event listeners si nécessaire
        // Pour l'instant, on garde le listener global
    }
}
