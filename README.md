# Codex Tactics 40K — Version 0.1.10

Application Web Progressive (PWA) tactique inspirée de l'univers 40K, structurée autour du déploiement d'escouade, de l'arsenal, de l'instruction et des réquisitions d'éclats.

## Version courante

* **Version :** `0.1.10`
* **Stockage local :** `codex_40k_state_v0110`
* **Cache Service Worker :** `codex-40k-v0.1.10`

## Nouveautés de la v0.1.10

* **Visuels des 4 éclats (`C`, `B`, `V`, `P`) :** illustrations dédiées (`assets/shard-C.jpg`, `assets/shard-B.jpg`, `assets/shard-V.jpg`, `assets/shard-P.jpg`) sur un autel reliquaire gothique industriel.
* **Tirage unitaire & doublons proportionnels :** 1 tirage par clic (éclats rares sans pitié) et conversion des doublons en Adamantium proportionnellement à la rareté de l'unité tirée (`C` +20, `B` +45, `V` +90, `P` +160).
* **Filtre Faction + Clan :** double filtrage combiné sur le catalogue des personnages.
* **Grille carrée 3 par ligne & fiche détaillée :** personnages affichés en carrés (3 par ligne), **en lumière** sans badge ni compteur `xN` lorsqu'ils sont recrutés, ou **assombris** lorsqu'ils ne le sont pas ; clic sur un carré pour ouvrir une fiche agrandie (stats, compétence, niveau, rang, faction, clan, race).

## Structure du dossier

* `index.html` — Point d'entrée de l'application et navigation principale.
* `manifest.json` — Configuration PWA (`v0.1.10`).
* `sw.js` — Gestion du cache hors ligne (`codex-40k-v0.1.10`).
* `css/style.css` — Thème sombre, grille carrée 3×N, modale d'inspection et styles des barres.
* `assets/shard-C.jpg`, `shard-B.jpg`, `shard-V.jpg`, `shard-P.jpg` — Artworks des 4 éclats.
* `js/statsCurves.js` — Courbes d'expérience et calcul des statistiques.
* `js/gameData.js` — Données des factions, clans, races, compétences, raretés, éclats et personnages.
* `js/gameEngine.js` — Logique métier (escarmouches, équipement, livres d'instruction, invocations uniques, verrouillage de faction).
* `js/unitTests.js` — Suite de 8 tests unitaires exécutée au démarrage.
* `js/app.js` — Rendu des vues et gestion des interactions.
* `README.md` — Documentation de version.

* `PROMPT_CAHIER_DES_CHARGES.md` — Prompt consolidé pour générer le cahier des charges technique et fonctionnel et régénérer une application identique à la v0.1.10.

## Portraits de l'Imperium (`assets/imperium/`)

* `assets/imperium/conscrit_gi.png` — Conscrit Cadien (`conscrit_gi`)
* `assets/imperium/kasrkin_gi.png` — Kasrkin d'Élite (`kasrkin_gi`)
* `assets/imperium/commissaire_gi.png` — Lord Commissaire (`commissaire_gi`)
* `assets/imperium/intercessor_sm.png` — Intercessor Tactique (`intercessor_sm`)
* `assets/imperium/chapelain_sm.png` — Chapelain Interragis (`chapelain_sm`)
* `assets/imperium/capitaine_sm.png` — Capitaine Primaris (`capitaine_sm`)
