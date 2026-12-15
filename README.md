# Codex Tactics 40K — Version 0.1.3

Application Web Progressive (PWA) tactique inspirée de l'univers 40K, structurée autour du déploiement d'escouade, de l'arsenal, de l'instruction et des réquisitions d'éclats.

## Version courante

* **Version :** `0.1.3`
* **Stockage local :** `codex_40k_state_v013`
* **Cache Service Worker :** `codex-40k-v0.1.3`

## Nouveautés de la v0.1.3

* **Barre d'en-tête & barre d'onglets :** ajout d'icônes vectorielles sur la barre d'onglets inférieure (*Déploiement*, *Arsenal*, *Instruction*, *Réquisitions*) avec mise en valeur dorée de l'onglet actif, ainsi qu'une barre d'en-tête codex avec icônes pour le rang, les réserves tactiques et l'Adamantium.
* **Page Réquisitions :** cartes d'éclats **C**, **B**, **V** et **P** avec emblèmes, stocks, tirage sans pitié et conversion des doublons en Adamantium.
* **Liste des personnages :** catalogue complet des 12 unités (`GI`, `SM`, `OR`, `CH`) filtrable par faction, avec encadrements par rareté, statistiques de base et statut de recrutement.

## Structure du dossier

* `index.html` — Point d'entrée de l'application et navigation principale.
* `manifest.json` — Configuration PWA.
* `sw.js` — Gestion du cache hors ligne (`codex-40k-v0.1.3`).
* `css/style.css` — Thème sombre, mise en forme des cartes, barres et portraits.
* `js/statsCurves.js` — Courbes d'expérience et calcul des statistiques.
* `js/gameData.js` — Données des factions, raretés, éclats, personnages et état initial.
* `js/gameEngine.js` — Logique métier (escarmouches, équipement, livres d'instruction, invocations, verrouillage de faction).
* `js/unitTests.js` — Suite de tests unitaires exécutée au démarrage.
* `js/app.js` — Rendu des vues et gestion des interactions.
* `README.md` — Documentation de version.

## Déploiement

1. Extraire le contenu de l'archive à la racine du dépôt synchronisé.
2. Synchroniser les modifications (ex. via GitSync) puis recharger la page (navigation privée ou rechargement forcé).
