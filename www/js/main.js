import Game from './Model/Game.js';
import Renderer from './View/Renderer.js';
import Controller from './Controller/Controller.js';


// --- Gestion des vues (lobby / game) ---

function showView(idView) {
    const views = document.querySelectorAll('.view');
    views.forEach(v => v.classList.remove('active'));

    const target = document.getElementById(idView);
    if (target) {
        target.classList.add('active');
    }
}

// --- État de la salle d'attente côté client ---

const lobbyState = {
    maxPlayers: 4,
    players: [],          // { id, name }
    countdownSeconds: null // null = pas de compte à rebours en cours
};

function renderLobby() {
    const info = document.getElementById('lobby-info');
    const list = document.getElementById('players-list');
    const status = document.getElementById('lobby-status');

    if (!info || !list || !status) return;

    // "Joueurs connectés : X / Y"
    info.textContent = `Joueurs connectés : ${lobbyState.players.length} / ${lobbyState.maxPlayers}`;

    // Liste des joueurs
    list.innerHTML = '';
    lobbyState.players.forEach(p => {
        const li = document.createElement('li');
        li.textContent = p.name;
        list.appendChild(li);
    });

    const remaining = lobbyState.maxPlayers - lobbyState.players.length;

    if (remaining > 0) {
        // Pas assez de joueurs : pas de timer
        lobbyState.countdownSeconds = null;
        status.textContent = `En attente de ${remaining} joueur${remaining > 1 ? 's' : ''}...`;
    } else {
        // Lobby complet
        if (!countdownStarted) {
            // On démarre le compte à rebours UNE seule fois
            startCountdown();
            return; // startCountdown rappellera renderLobby()
        }

        // Timer en cours ?
        if (lobbyState.countdownSeconds !== null && lobbyState.countdownSeconds > 0) {
            status.textContent =
                `La partie commence dans ${lobbyState.countdownSeconds} seconde${lobbyState.countdownSeconds > 1 ? 's' : ''}...`;
        } else {
            // Normalement, on ne reste pas longtemps dans cet état :
            status.textContent = 'La partie commence !';
        }
    }
}


function startCountdown() {
    countdownStarted = true;
    lobbyState.countdownSeconds = 10;
    renderLobby(); // affiche "La partie commence dans 10 secondes..."

    countdownInterval = setInterval(() => {
        lobbyState.countdownSeconds--;

        if (lobbyState.countdownSeconds > 0) {
            renderLobby(); // met à jour le texte à l'écran
        } else {
            clearInterval(countdownInterval);
            countdownInterval = null;
            lobbyState.countdownSeconds = null;

            renderLobby(); // affiche "La partie commence !"
            startGame();   // on lance la partie
        }
    }, 1000);
}


// --- Simulation de lobby pour test (sans serveur) ---

function initFakeLobby() {
    lobbyState.maxPlayers = 4;

    // Au début : 2 joueurs
    lobbyState.players = [
        { id: '1', name: 'Kadir' },
        { id: '2', name: 'Célia' }
    ];
    renderLobby();

    // Après 2 secondes : 1 joueur de plus
    setTimeout(() => {
        lobbyState.players.push({ id: '3', name: 'Yang' });
        renderLobby();
    }, 2000);

    // Après 4 secondes : encore 1 joueur
    setTimeout(() => {
        lobbyState.players.push({ id: '4', name: 'Noé' });
        renderLobby();

        // Ici, plus tard, on pourra lancer la partie automatiquement :
        // startGame();
    }, 4000);
}

// --- Logique du jeu (ton ancien code, mais rangé dans startGame) ---

let game = null;
let renderer = null;
let controller = null;
let ws = null;
let gameStarted = false;
let countdownStarted = false;
let countdownInterval = null;


function startGame() {
    if (gameStarted) return;
    gameStarted = true;

    console.log('Lancement de la partie depuis la salle d’attente');

    // On affiche la vue "jeu"
    showView('view-game');

    const canvas = document.getElementById('gameCanvas');
    console.log("Canvas HTML récupéré");

    game = new Game(60, 60);
    console.log("Jeu créé");

    renderer = new Renderer(canvas, 10);
    console.log("Vue créée");

    if (!ws) {
        // si la connexion WebSocket n’est pas encore prête, on peut quand même lancer le jeu localement
        console.warn("WebSocket non initialisé, le jeu tourne en local.");
    }

    // Joueur local (en attendant des infos du serveur)
    game.addLocalPlayer("1", "Joueur1", "cyan", 30, 30);
    controller = new Controller(game.getLocalPlayer(), game, ws);
    game.start();

    function loop() {
        game.update();
        renderer.draw(game);
        renderer.updateScoreDisplay(game.getLocalPlayer());
        requestAnimationFrame(loop);
    }

    // ton setTimeout précédent appelait loop() tout de suite
    // ici on lance juste la boucle directement :
    loop();
}

// --- WebSocket (reprend ta logique, adaptée) ---

function setupWebSocket() {
    ws = new WebSocket("ws://localhost:9898");

    ws.onopen = function() {
        console.log("Connecté au serveur WebSocket !");
        // plus tard : on pourra envoyer au serveur des infos de lobby ou de joueur
    };

    ws.onmessage = function(e) {
        console.log("Received: '" + e.data + "'");

        let msg;
        try {
            msg = JSON.parse(e.data);
        } catch (err) {
            console.warn("Message WS non JSON:", e.data);
            return;
        }

        // Ici on pourra gérer des messages liés au lobby plus tard, ex:
        // if (msg.type === 'lobbyUpdate') { ... }

        // Pour l’instant on garde ta logique jeu
        if (controller && msg.type) {
            controller.handleServerMessage(msg);
        }
    };

    ws.onclose = function() {
        console.log("WebSocket fermé");
    };
}

// --- Point d'entrée ---

window.addEventListener('load', () => {
    // On commence sur la salle d'attente
    showView('view-lobby');

    // Affichage initial
    renderLobby();

    // Pour l’instant : simulation de joueurs qui entrent dans le lobby
    initFakeLobby();

    // On prépare la connexion WebSocket (comme avant)
    setupWebSocket();
});


