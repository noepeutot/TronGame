# Tron Game — Groupe4WebClient

Jeu Tron multijoueur (client Cordova + serveur Node.js/WebSocket + MongoDB) permettant : création de compte, connexion, partie rapide, lobbies, classement et historique.

Ce README est une notice d'installation et de lancement. La documentation complète du protocole WebSocket est dans [`server/API_DOCUMENTATION.md`](server/API_DOCUMENTATION.md).

## Contenu du dépôt

```
Groupe4WebClient/
├── www/                    # Client Cordova (HTML/CSS/JS)
│   ├── index.html
│   ├── css/
│   └── js/
│       ├── main.js         # Point d'entrée
│       ├── Controller/     # Contrôleurs
│       ├── View/           # Vues
│       └── Model/          # Modèles
└── server/                 # Serveur Node.js
    ├── Server.js           # Point d'entrée WebSocket
    ├── config/
    │   ├── db.js           # Configuration MongoDB
    │   └── init_db.js      # Script d'initialisation BD
    ├── managers/           # Logique métier (Auth, Queue, Lobby, Game, Rematch)
    ├── entities/           # Entités de jeu (Game, Player)
    ├── services/           # Services BD (leaderboard, historique)
    ├── models/             # Schémas Mongoose
    └── API_DOCUMENTATION.md
```

## Prérequis

- Node.js + npm
- MongoDB (local)
- Cordova

## Installation

```sh
npm install
cd server
npm install
```

---

## Démarrage local (une seule machine)

Cette section permet de tester l'application sur une seule machine (serveur + client sur le même PC).

### 1. Démarrer MongoDB

```sh
# Windows
net start MongoDB

# macOS (Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongodb
```

### 2. (Optionnel) Initialiser la base de données

```sh
cd server
node config/init_db.js
```

Comptes de test : `player1` à `player8` (mot de passe : `1234`).

### 3. Lancer le serveur

```sh
cd server
npm start
```

Le serveur écoute sur `ws://localhost:8080`.

### 4. Lancer le client

```sh
cordova platform add browser
cordova run browser
```

Sur Windows, vous pouvez utiliser le script `LaunchCordova.bat` si fourni.

---

## Test multijoueur en réseau

Cette section explique comment héberger le serveur sur une machine et connecter plusieurs clients (PC, Android) sur le même réseau WiFi.

### Étape 1 : Héberger le serveur

Sur la **machine serveur** :

1. **Démarrer MongoDB** (voir section précédente)

2. **Trouver l'IP locale de la machine** :

   ```sh
   # Windows
   ipconfig
   # macOS/Linux
   ifconfig | grep "inet "
   ```

   Prendre l'adresse IPv4 de l'interface **WiFi active** (ex: `192.168.1.186`).  
   ⚠️ Ne pas utiliser `169.254.x.x` (pas de connexion réseau).

3. **Lancer le serveur** :

   ```sh
   cd server
   npm start
   ```

   Le serveur écoute sur `0.0.0.0:8080` (toutes les interfaces réseau).

4. **Vérifier le pare-feu** : autoriser les connexions entrantes sur le port **8080**.

### Étape 2 : Configurer les clients

Sur **chaque machine cliente** (PC ou mobile), modifier l'URL WebSocket dans `www/js/Controller/AppController.js` :

```js
// Remplacer localhost par l'IP du serveur
this.ws = new WebSocket("ws://192.168.1.186:8080");
```

### Étape 3 : Lancer les clients

#### Client sur PC (navigateur)

```sh
cordova run browser
```

#### Client sur Android (USB + adb)

Cette méthode permet de garder `localhost` dans le code grâce à la redirection USB.

```sh
# Connecter le téléphone en USB (mode débogage activé)
adb reverse tcp:8080 tcp:8080

# Build et lancer
cordova build android
cordova run android --device
```

#### Client sur Android (WiFi, sans USB)

1. Modifier l'URL WebSocket avec l'IP du serveur (voir étape 2)
2. Build l'APK :
   ```sh
   cordova build android
   ```
3. Installer l'APK manuellement depuis `platforms/android/app/build/outputs/apk/`

---

## Ports

| Service           | Port  |
| ----------------- | ----- |
| Serveur WebSocket | 8080  |
| MongoDB           | 27017 |

---

## Dépannage

| Problème                           | Solution                                                                 |
| ---------------------------------- | ------------------------------------------------------------------------ |
| MongoDB non démarré                | Le serveur affiche une erreur de connexion. Lancer MongoDB.              |
| Port 8080 occupé                   | Arrêter le processus qui écoute sur le port, puis relancer.              |
| Client ne se connecte pas          | Vérifier que l'IP est correcte et que le pare-feu autorise le port 8080. |
| Android ne se connecte pas en WiFi | Vérifier que le téléphone est sur le même réseau WiFi que le serveur.    |

---

## Auteurs

Projet académique M2 MIASHS — Informatique et Cognition, Université Grenoble Alpes.

- Kadir Eramil
- Pablo Montanier
- Noé Peutot
- Célia Tropel
- Jinyang Zhang

## Licence

Ce dépôt est fourni dans le cadre d'un travail universitaire.
