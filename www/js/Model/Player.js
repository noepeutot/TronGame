/**
 * Classe représentant un joueur dans le jeu Tron.
 */
export default class Player {
    constructor(pseudo, x, y, color, direction) {
        this.pseudo = pseudo;
        this.x = x;
        this.y = y;
        this.color = color;
        this.direction = direction;
        this.alive = true;
        this.trail = []; // pour stocker les positions précédentes
        this.score = 0;
        this.isLocal = false;
    }

    move() {
        this.trail.push({ x: this.x, y: this.y }); // garde une trace de la position

        switch (this.direction) {
            case 'UP': this.y -= 1; break;
            case 'DOWN': this.y += 1; break;
            case 'LEFT': this.x -= 1; break;
            case 'RIGHT': this.x += 1; break;
        }
    }

    setDirection(newDirection) {
        // pour empecher de faire demi-tour
        const oppositeDirections = {
            'UP': 'DOWN',
            'DOWN': 'UP',
            'LEFT': 'RIGHT',
            'RIGHT': 'LEFT'
        };
        if (newDirection !== oppositeDirections[this.direction]) {
            this.direction = newDirection;
        }
    }

    updateScore() {
        if (this.alive) {
            this.score++;
            return this.score;
        }
    }

    die() {
        this.alive = false;
        console.log(this.pseudo + "est mort")
    }
}