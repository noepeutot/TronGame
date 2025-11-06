export default class Player {
    constructor(name, x, y, color) {
        this.name = name;
        this.x = x;
        this.y = y;
        this.color = color;
        this.direction = 'RIGHT';
        this.alive = true;
        this.trail = []; // pour stocker les positions précédentes
        this.score = 0;
    }

    move() {
        this.trail.push({ x: this.x, y: this.y }); // garde une trace de la position

        switch (this.direction) {
            case 'UP': this.y -= 0.5; break;
            case 'DOWN': this.y += 0.5; break;
            case 'LEFT': this.x -= 0.5; break;
            case 'RIGHT': this.x += 0.5; break;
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

    updateScore(){
        if(this.alive){
            this.score ++;
            return this.score;
        }
    }
}