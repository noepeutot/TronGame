/**
 * EndGameView.js
 * 
 * Vue de l'écran de fin de jeu.
 */
export default class EndGameView {

    constructor() {
        this.screen = document.getElementById("end-screen");

        this.winnerTitle = document.getElementById("winner-title");
        this.winnerName = document.getElementById("winner-name");

        this.tableWrapper = document.getElementById("end-ranking-wrapper");
        this.tbody = document.getElementById("end-ranking-body");

        this.soloScore = document.getElementById("solo-score");

        this.buttonReplay = document.getElementById("btn-replay");
        this.buttonMenu = document.getElementById("btn-menu");
    }

    show(data, mode) {
        document.getElementById("view-game").classList.add("hidden");
        this.screen.classList.remove("hidden");

        if (mode === "SOLO") {
            this.winnerTitle.style.display = "none";
            this.tableWrapper.style.display = "none";

            const p = data.ranking[0];
            this.soloScore.textContent = `Score final : ${p.score} pts`;
            this.soloScore.style.display = "block";
            return;
        }

        this.soloScore.style.display = "none";
        this.winnerTitle.style.display = "block";
        this.tableWrapper.style.display = "block";

        const winner = data.ranking.find(p => p.winner);
        this.winnerName.textContent = winner ? winner.pseudo : "Aucun";

        this.tbody.innerHTML = "";

        data.ranking.forEach(p => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${p.rank}</td>
                <td>${p.pseudo}</td>
                <td>${p.score}</td>
                <td>${p.kills}</td>
            `;
            this.tbody.appendChild(tr);
        });
    }

    hide() {
        this.screen.classList.add("hidden");
    }

    bindButtons(onReplay, onMenu) {
        this.buttonReplay.addEventListener("click", onReplay);
        this.buttonMenu.addEventListener("click", onMenu);
    }
}
