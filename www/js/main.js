/* ============================================================
   IMPORTS
   ============================================================ */

import Game from './Model/Game.js';
import Renderer from './View/Renderer.js';
import Controller from './Controller/Controller.js';


/* ============================================================
   SYSTEME DE VUES (ACCUEIL / LOBBY / GAME / CLASSEMENT)
   ============================================================ */

function showView(id) {
    document.querySelectorAll(".view")
        .forEach(v => v.classList.add("hidden"));
    const view = document.getElementById(id);
    if (view) view.classList.remove("hidden");
}


/* ============================================================
   LOBBY (ÉTAT + AFFICHAGE)
   ============================================================ */

const lobbyState = {
    maxPlayers: 4,
    players: [],              // { id, name }
    countdownSeconds: null    // null = pas de compte à rebours
};

function renderLobby() {
    const info = document.getElementById('lobby-info');
    const list = document.getElementById('players-list');
    const status = document.getElementById('lobby-status');

    if (!info || !list || !status) return;

    info.textContent = `Joueurs connectés : ${lobbyState.players.length} / ${lobbyState.maxPlayers}`;

    list.innerHTML = '';
    lobbyState.players.forEach(p => {
        const li = document.createElement('li');
        li.textContent = p.name;
        list.appendChild(li);
    });

    const remaining = lobbyState.maxPlayers - lobbyState.players.length;

    if (remaining > 0) {
        lobbyState.countdownSeconds = null;
        status.textContent = `En attente de ${remaining} joueur${remaining > 1 ? 's' : ''}...`;
    } else {
        if (!countdownStarted) {
            startCountdown();
            return;
        }

        if (lobbyState.countdownSeconds !== null && lobbyState.countdownSeconds > 0) {
            status.textContent = `La partie commence dans ${lobbyState.countdownSeconds} seconde${lobbyState.countdownSeconds > 1 ? 's' : ''}...`;
        } else {
            status.textContent = 'La partie commence !';
        }
    }
}


/* ============================================================
   LOBBY – COMPTE À REBOURS
   ============================================================ */

let countdownStarted = false;
let countdownInterval = null;

function startCountdown() {
    countdownStarted = true;
    lobbyState.countdownSeconds = 10;
    renderLobby();

    countdownInterval = setInterval(() => {
        lobbyState.countdownSeconds--;

        if (lobbyState.countdownSeconds > 0) {
            renderLobby();
        } else {
            clearInterval(countdownInterval);
            countdownInterval = null;
            lobbyState.countdownSeconds = null;

            renderLobby();
            startGame();
        }
    }, 1000);
}


/* ============================================================
   LOBBY – SIMULATION (MODE SANS SERVEUR)
   ============================================================ */

function initFakeLobby() {
    lobbyState.maxPlayers = 4;

    lobbyState.players = [
        { id: '1', name: 'Kadir' },
        { id: '2', name: 'Pablo' }
    ];
    renderLobby();

    setTimeout(() => {
        lobbyState.players.push({ id: '3', name: 'Yang' });
        renderLobby();
    }, 2000);

    setTimeout(() => {
        lobbyState.players.push({ id: '4', name: 'Noé' });
        renderLobby();
    }, 4000);
}


/* ============================================================
   JEU (GAME ENGINE + RENDERER + CONTROLLER)
   ============================================================ */

let game = null;
let renderer = null;
let controller = null;
let ws = null;
let gameStarted = false;

function startGame() {
    if (gameStarted) return;
    gameStarted = true;

    console.log('Lancement de la partie depuis la salle d’attente');
    showView('view-game');

    const canvas = document.getElementById('gameCanvas');

    game = new Game(60, 60);
    renderer = new Renderer(canvas, 10);

    if (!ws) console.warn("WebSocket non initialisé, jeu local.");

    game.addLocalPlayer("1", "Joueur1", "cyan", 30, 30);
    controller = new Controller(game.getLocalPlayer(), game, ws);
    game.start();

    function loop() {
        game.update();
        renderer.draw(game);
        renderer.updateScoreDisplay(game.getLocalPlayer());
        requestAnimationFrame(loop);
    }

    loop();
}


/* ============================================================
   WEBSOCKET (CONNEXION SERVEUR)
   ============================================================ */

function setupWebSocket() {
    ws = new WebSocket("ws://localhost:9898");

    ws.onopen = () => {
        console.log("Connecté au serveur WebSocket !");
    };

    ws.onmessage = (e) => {
        console.log("Received:", e.data);
        let msg;

        try {
            msg = JSON.parse(e.data);
        } catch {
            console.warn("Message non JSON:", e.data);
            return;
        }

        if (controller && msg.type) {
            controller.handleServerMessage(msg);
        }
    };

    ws.onclose = () => {
        console.log("WebSocket fermé");
    };
}


/* ============================================================
   CLASSEMENT – LOGIQUE
   ============================================================ */

let playerName = localStorage.getItem("playerName") || "Joueur";

const leaderboard = [
    { rank: 1, pseudo: "Alpha", score: 150, winrate: "80%" },
    { rank: 2, pseudo: "Bravo", score: 120, winrate: "60%" },
    { rank: 3, pseudo: "Charlie", score: 90,  winrate: "50%" },
    { rank: 4, pseudo: "Delta", score: 89,   winrate: "49%" },
    { rank: 5, pseudo: "Echo", score: 75,    winrate: "40%" },
];

function loadPlayerRank() {
    const tbody = document.getElementById("playerRankBody");
    tbody.innerHTML = "";

    const player = leaderboard.find(p => p.pseudo === playerName);

    if (player) {
        tbody.innerHTML = `
            <tr>
                <td>${player.rank}</td>
                <td>${player.pseudo}</td>
                <td>${player.score}</td>
                <td>${player.winrate}</td>
            </tr>`;
    } else {
        tbody.innerHTML = `<tr><td colspan="4">Non classé</td></tr>`;
    }
}


/* ============================================================
   CLASSEMENT – PAGINATION
   ============================================================ */

let currentPage = 1;
let rowsPerPage = 10; // Nombre de lignes par page, A ajuster, volontairement mis bas pour qu'on ait pas a créer plein de joueurs

function renderPaginatedLeaderboard(leaderboard) {
    const tbody = document.getElementById("classementBody");
    tbody.innerHTML = "";

    const start = (currentPage - 1) * rowsPerPage;
    const pageData = leaderboard.slice(start, start + rowsPerPage);

    pageData.forEach(p => {
        tbody.innerHTML += `
            <tr>
                <td>${p.rank}</td>
                <td>${p.pseudo}</td>
                <td>${p.score}</td>
                <td>${p.winrate}</td>
            </tr>`;
    });

    renderPaginationControls(leaderboard.length);
}

function renderPaginationControls(totalItems) {
    const container = document.getElementById("paginationControls");
    container.innerHTML = "";

    const totalPages = Math.ceil(totalItems / rowsPerPage);
    if (totalPages <= 1) return;

    container.innerHTML = `
        <button id="prevPage" ${currentPage === 1 ? "disabled" : ""}>◀</button>
        <span>Page ${currentPage} / ${totalPages}</span>
        <button id="nextPage" ${currentPage === totalPages ? "disabled" : ""}>▶</button>
    `;

    document.getElementById("prevPage").onclick = () => {
        currentPage--;
        renderPaginatedLeaderboard(window.cachedLeaderboard);
    };

    document.getElementById("nextPage").onclick = () => {
        currentPage++;
        renderPaginatedLeaderboard(window.cachedLeaderboard);
    };
}

function loadClassementPage() {
    window.cachedLeaderboard = leaderboard;
    currentPage = 1;
    renderPaginatedLeaderboard(leaderboard);
}


/* ============================================================
   INITIALISATION DOM
   ============================================================ */

window.addEventListener("DOMContentLoaded", () => {
    showView("view-accueil");

    document.getElementById("playerNameDisplay").innerText = playerName;

    document.getElementById("btnJouer").onclick = () => {
        showView("view-lobby");
        renderLobby();
        initFakeLobby();
    };

    document.getElementById("btnVoirClassement").onclick = () => {
        loadPlayerRank();
        loadClassementPage();
        showView("view-classement");
    };

    document.getElementById("btnRetourAccueil").onclick = () => {
        showView("view-accueil");
    };
});
