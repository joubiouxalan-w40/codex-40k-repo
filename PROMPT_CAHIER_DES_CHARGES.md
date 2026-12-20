# Prompt de génération — Cahier des charges technique et fonctionnel (Codex Tactics 40K — v0.3.2)

> **Instruction d'utilisation pour l'outil IA :** Injecte l'intégralité de ce document comme prompt système ou prompt principal afin de produire d'abord le **Cahier des Charges Technique et Fonctionnel (CCTF)** complet, puis de régénérer une application PWA **strictement identique** à la version `0.1.10` (`codex-40k-pwa-v0.3.2.zip`).

---

## 1. Objectif du prompt

Tu es un architecte logiciel et game designer senior. À partir des spécifications exhaustives ci-dessous, tu dois :
1. Rédiger un **Cahier des Charges Technique et Fonctionnel (CCTF)** structuré, précis et sans ambiguïté (architecture, modèle de données, règles métier, comportements d'interface, persistance, tests unitaires et stratégie PWA hors ligne).
2. Générer l'ensemble des fichiers de l'application Web Progressive (**PWA**) **Codex Tactics 40K — Version `0.1.10`**, en respectant à la lettre chaque identifiant, libellé, formule, règle de tirage, comportement de modale et règle CSS décrits ci-après.

---

## 2. Identité de l'application & constantes de version (`v0.3.2`)

* **Nom complet de l'application :** `Codex Tactics 40K`
* **Nom court (`short_name`) :** `Codex 40K`
* **Description manifeste :** `PWA tactique 4v4 inspirée de l'univers 40K (v0.3.2)`
* **Titre HTML (`<title>`) :** `Codex Tactics 40K — v0.3.2`
* **Clé `localStorage` (`STORAGE_KEY`) :** `codex_40k_state_v0110`
* **Nom du cache Service Worker (`CACHE_NAME`) :** `codex-40k-v0.3.2`
* **Bannière de tests unitaires :** `Tests unitaires : 8/8 validés (v0.3.2)`
* **Orientation & affichage PWA :** `display: "standalone"`, `orientation: "portrait"`, `start_url: "./"`, `background_color: "#0b0e14"`, `theme_color: "#0b0e14"`.

---

## 3. Architecture des fichiers & arborescence

L'application est une PWA vanilla JavaScript/HTML5/CSS3 sans dépendance externe ni framework, organisée ainsi :

* `index.html` — Structure DOM (`#app.app-shell`, `#top-bar`, `#test-banner`, `#main-view`, `#bottom-nav` avec 4 boutons `deploy`, `arsenal`, `instruction`, `requisitions`) et chargement séquentiel des scripts :
  1. `js/statsCurves.js`
  2. `js/gameData.js`
  3. `js/gameEngine.js`
  4. `js/unitTests.js`
  5. `js/app.js`
* `manifest.json` — Métadonnées PWA.
* `sw.js` — Service Worker : stratégie *Network First* avec mise en cache des réponses `status === 200` et repli sur `caches.match(event.request)` hors ligne. Liste `ASSETS` :
  * `./`, `./index.html`, `./manifest.json`, `./css/style.css`, `./assets/shard-C.jpg`, `./assets/shard-B.jpg`, `./assets/shard-V.jpg`, `./assets/shard-P.jpg`, `./js/statsCurves.js`, `./js/gameData.js`, `./js/gameEngine.js`, `./js/unitTests.js`, `./js/app.js`.
* `css/style.css` — Thème sombre (`#0b0e14`, `#121722`, `#182030`, `#1e283b`), bordures `#283349`, accents dorés (`#d9a73e`, `#f2c45a`), conteneur mobile centré `max-width: 520px`, grille carrée `repeat(3, 1fr)`, modales d'inspection et de tirage.
* `js/statsCurves.js` — Expose `root.StatsCurves` (`RARITY_MULTIPLIERS`, `xpForNextLevel`, `computeHeroStats`).
* `js/gameData.js` — Expose `root.GameData` (`FACTIONS`, `CLANS`, `RARITY_LABELS`, `DUPLICATE_ADAMANTIUM_BY_RARITY`, `SHARD_CONFIG`, `HEROES`, `SKILL_TIERS`, `SHARD_POOL`, `MAX_SQUAD_SIZE`, `createInitialState`).
* `js/gameEngine.js` — Expose `root.GameEngine` (`findHeroDef`, `getSquadValidation`, `setLockedFaction`, `toggleHeroInSquad`, `runSkirmish`, `upgradeGearPiece`, `applyBook`, `resolveRarityForShard`, `summonHero`, `getHeroEffectiveStats`).
* `js/unitTests.js` — Expose `root.UnitTests` (`runAllTests` : suite de 8 assertions exécutée au démarrage).
* `js/app.js` — État UI, rendu des 4 onglets, modales, écouteurs d'événements, `localStorage` et enregistrement du Service Worker.
* `assets/shard-C.jpg`, `assets/shard-B.jpg`, `assets/shard-V.jpg`, `assets/shard-P.jpg` — Illustrations des 4 éclats (à conserver à l'identique).

---

## 4. Spécifications fonctionnelles & game design

### 4.1 Barre supérieure (`#top-bar`) et bannière de tests (`#test-banner`)
* Trois pilules en haut :
  1. Rang du commandant (`Rang ${state.cmdRank}` + ` · ${state.lockedFaction}` si `state.lockedFaction` est défini).
  2. Réserves tactiques (`${state.tacticalReserves}/${state.maxReserves}`).
  3. Adamantium (`${state.adamantium} Adam.`).
* Sous-barre (`top-subbar`) :
  * Tag des livres : `Livres +1(${state.books[1] || 0}) +2(${state.books[2] || 0}) +3(${state.books[3] || 0})`.
  * Tag des éclats : `Cendre(${state.shards.C || 0}) Blindé(${state.shards.B || 0}) Vétéran(${state.shards.V || 0}) Primordial(${state.shards.P || 0})`.
  * Bouton `Reset` (`#btn-reset`) : réinitialise l'état via `createInitialState()`, remet `inspectedHeroId = null`, sauvegarde dans `localStorage` et relance `render()`.
* Bannière de tests : exécute `runAllTests()` au chargement et affiche `Tests unitaires : 8/8 validés (v0.3.2)` en vert (`.test-banner.ok`) ou l'erreur en rouge (`.test-banner.fail`).

### 4.2 Factions, clans, raretés et gains de doublons
* **Factions (`FACTIONS`) :**
  * `GI`: `"Garde Impériale"`
  * `SM`: `"Space Marines"`
  * `OR`: `"Orks"`
  * `CH`: `"Chaos"`
* **Clans (`CLANS`) :**
  * `CADIA`: `"Régiments Cadiens"`
  * `ULTRAMAR`: `"Ultramarines"`
  * `DARK_ANGELS`: `"Dark Angels"`
  * `GOFFS`: `"Clan Goff"`
  * `BAD_MOONS`: `"Clan Bad Moons"`
  * `DEATH_GUARD`: `"Death Guard"`
  * `THOUSAND_SONS`: `"Thousand Sons"`
* **Raretés (`RARITY_LABELS`) :**
  * `C`: `"Commun (C)"`
  * `B`: `"Blindé / Rare (B)"`
  * `V`: `"Vétéran / Épique (V)"`
  * `P`: `"Primordial / Légendaire (P)"`
* **Conversion des doublons en Adamantium (`DUPLICATE_ADAMANTIUM_BY_RARITY`) :**
  * `C`: `20`
  * `B`: `45`
  * `V`: `90`
  * `P`: `160`

### 4.3 Éclats et tirages unitaires (sans pitié)
* **Noms exacts des 4 éclats (`SHARD_CONFIG`) :**
  * `C` : label `"Éclat Cendre"`, couleur `#8fa1b8`, artwork `"./assets/shard-C.jpg"`.
  * `B` : label `"Éclat Blindé"`, couleur `#4ea8de`, artwork `"./assets/shard-B.jpg"`.
  * `V` : label `"Éclat Vétéran"`, couleur `#b36bff`, artwork `"./assets/shard-V.jpg"`.
  * `P` : label `"Éclat Primordial"`, couleur `#f2b830`, artwork `"./assets/shard-P.jpg"`.
* **Règle de tirage (`summonHero` & `resolveRarityForShard`) :**
  * 1 tirage par clic, consommant `1` éclat du type choisi (`C`, `B`, `V` ou `P`). Si le stock est `<= 0`, retourne `{ ok: false }`.
  * Tirage sans pitié : la rareté est déterminée uniquement par `resolveRarityForShard(shardType, roll)` où `r = Math.max(0, Math.min(0.999999, Number(roll)))` :
    * Éclat `P` : `r < 0.75` -> `"P"`, sinon `r < 0.95` -> `"V"`, sinon `"B"`.
    * Éclat `V` : `r < 0.25` -> `"P"`, sinon `r < 0.85` -> `"V"`, sinon `"B"`.
    * Éclat `B` : `r < 0.12` -> `"V"`, sinon `r < 0.85` -> `"B"`, sinon `"C"`.
    * Éclat `C` : `r < 0.82` -> `"C"`, sinon `"B"`.
  * Sélection du personnage : filtre `HEROES` sur `h.rarity === targetRarity` (repli sur `HEROES` si vide) et choisit l'index `Math.floor(rPick * candidates.length)`.
  * **Si le personnage n'est pas encore possédé (`isNew = true`) :**
    * Crée l'instance `{ level: 1, xp: 0, rankStars: 1, skillTier: 0, gearPieces: 0 }` dans `next.ownedHeroes[picked.id]`.
    * Si `next.squad.length < MAX_SQUAD_SIZE` (`4`) et `(!next.lockedFaction || picked.faction === next.lockedFaction)`, ajoute `picked.id` à `next.squad` (`autoDeployed = true`).
    * Ajoute au journal : `Nouvelle recrue [${picked.rarity}] : ${picked.name}${autoDeployed ? " (déployé)" : ""} !`.
    * **Affichage UI :** ouvre la carte dédiée de nouveau personnage (`#summon-card-dismiss` / `#summon-result-backdrop`). **Un clic sur la carte (ou sur l'overlay) la ferme immédiatement.**
  * **Si le personnage est déjà possédé (`isNew = false`, doublon) :**
    * Ajoute `DUPLICATE_ADAMANTIUM_BY_RARITY[picked.rarity] || 20` à `next.adamantium`.
    * Ajoute au journal : `Doublon ${picked.name} [${picked.rarity}] → +${bonusAdam} Adamantium.`.
    * **Affichage UI :** ouvre une fenêtre dédiée (`#summon-result-backdrop` / `.summon-dup-box`) indiquant clairement le titre `Doublon obtenu`, le nom/rareté de l'unité, le montant `+${gain} Adamantium` (`.summon-dup-amount`), et un bouton `OK` (`#btn-close-dup-modal`) pour la fermer.

### 4.4 Catalogue des 12 personnages (`HEROES`)
Conserver exactement ces 12 personnages avec leurs `id`, `name`, `sigil`, `faction`, `clan`, `race`, `rarity`, `skill` et `base` :
1. `conscrit_gi` — `"Conscrit Cadien"` (`GI`, `GI`, `CADIA`, `"Humain"`, `C`, PV 520, ATQ 65, DEF 48, VIT 98)
2. `kasrkin_gi` — `"Kasrkin d'Élite"` (`KS`, `GI`, `CADIA`, `"Humain"`, `B`, PV 710, ATQ 92, DEF 72, VIT 106)
3. `commissaire_gi` — `"Lord Commissaire"` (`LC`, `GI`, `CADIA`, `"Humain"`, `V`, PV 920, ATQ 118, DEF 96, VIT 112)
4. `intercessor_sm` — `"Intercessor Tactique"` (`IT`, `SM`, `ULTRAMAR`, `"Astartes"`, `B`, PV 740, ATQ 88, DEF 76, VIT 104)
5. `chapelain_sm` — `"Chapelain Interragis"` (`CH`, `SM`, `DARK_ANGELS`, `"Astartes"`, `V`, PV 980, ATQ 124, DEF 104, VIT 110)
6. `capitaine_sm` — `"Capitaine Primaris"` (`CP`, `SM`, `ULTRAMAR`, `"Astartes"`, `P`, PV 1240, ATQ 155, DEF 130, VIT 118)
7. `boy_ork` — `"Boy d'Assaut"` (`BA`, `OR`, `GOFFS`, `"Ork"`, `C`, PV 610, ATQ 82, DEF 45, VIT 102)
8. `nob_ork` — `"Nob Kikoup"` (`NK`, `OR`, `GOFFS`, `"Ork"`, `B`, PV 850, ATQ 108, DEF 64, VIT 105)
9. `bigboss_ork` — `"Big Boss Méga-Armure"` (`BB`, `OR`, `BAD_MOONS`, `"Ork"`, `P`, PV 1360, ATQ 162, DEF 118, VIT 109)
10. `cultiste_ch` — `"Cultiste Pesteux"` (`CP`, `CH`, `DEATH_GUARD`, `"Humain Corrompu"`, `C`, PV 540, ATQ 70, DEF 52, VIT 96)
11. `marine_ch` — `"Élu du Chaos"` (`EC`, `CH`, `DEATH_GUARD`, `"Astartes Renégat"`, `B`, PV 760, ATQ 95, DEF 74, VIT 103)
12. `sorcier_ch` — `"Sorcier Exalté"` (`SE`, `CH`, `THOUSAND_SONS`, `"Psyker Renégat"`, `V`, PV 940, ATQ 132, DEF 90, VIT 114)

### 4.5 Courbes de progression et statistiques (`statsCurves.js`)
* `RARITY_MULTIPLIERS`: `{ C: 0.85, B: 1.0, V: 1.2, P: 1.4 }`.
* `xpForNextLevel(level)`: `Math.round(100 * Math.pow(Math.max(1, Number(level) || 1), 1.35))`.
* `computeHeroStats(baseStats, level, rarity, rankStars, gearSetCount)`:
  * `mult = RARITY_MULTIPLIERS[rarity] || 1.0`
  * `lvFactor = 1 + (Math.max(1, level) - 1) * 0.08`
  * `rankFactor = 1 + (Math.max(1, rankStars) - 1) * 0.12`
  * `gearBonus = (gearSetCount || 0) >= 4 ? 1.15 : 1.0`
  * `scale = mult * lvFactor * rankFactor * gearBonus`
  * `hp = Math.round((baseStats.hp || 500) * scale)`
  * `atk = Math.round((baseStats.atk || 60) * scale)`
  * `def = Math.round((baseStats.def || 50) * scale)`
  * `spd = Math.round((baseStats.spd || 100) * (1 + (Math.max(1, rankStars) - 1) * 0.03))`

### 4.6 Onglets et mise en page
1. **Déploiement (`deploy`) :**
   * Escouade active (`1` à `4` unités max), boutons de verrouillage de faction (`Libre`, `Lock GI`, `Lock SM`, `Lock OR`, `Lock CH`).
   * Bouton `Lancer une escarmouche (-12 ⚡)` : consomme `12` réserves, incrémente `battleCount`, ajoute `+25` Adamantium et `+55` EXP aux membres de l'escouade avec montée de niveau automatique.
   * Liste des effectifs recrutés (`Déployer` / `Retirer` / `Verrouillé`) et journal tactique (15 entrées max).
2. **Arsenal (`arsenal`) :**
   * Achat de pièces d'équipement (`+1 Pièce (30)` Adamantium, jusqu'à `4/4`, bonus `+15%` stats à 4 pièces).
3. **Instruction (`instruction`) :**
   * Progression des paliers de compétence (`SKILL_TIERS = ["Base", "Amélioré", "Maîtrisé", "Absolu"]`) via `Livre +1` (consomme `books[1]`).
4. **Réquisitions (`requisitions`) :**
   * Grille 2 colonnes des 4 éclats avec illustration (`img`), libellé complet, stock et bouton `Invoquer (1 éclat)`.
   * Catalogue des personnages en **grille carrée 3 par ligne** (`.hero-square-grid` avec `grid-template-columns: repeat(3, 1fr)`), avec **double filtre Faction + Clan** (réinitialiser `clanFilter = "ALL"` quand `factionFilter` change).
   * Personnages recrutés : **en lumière** (`.is-recruited`), **sans badge ni compteur `xN`** ; personnages non recrutés : **assombris** (`.is-unrecruited`).
   * Clic sur un personnage : ouvre la fiche détaillée modale (`#hero-modal-backdrop`) affichant sigle, nom, rareté, statut recruté/non recruté, gain doublon en Adamantium, faction, clan, race, niveau, rang, équipement, PV/ATQ/DEF/VIT et compétence.

---

## 5. État initial (`createInitialState`)

```js
{
  cmdRank: 1,
  tacticalReserves: 100,
  maxReserves: 100,
  adamantium: 120,
  books: { 1: 2, 2: 1, 3: 1 },
  shards: { C: 3, B: 2, V: 1, P: 1 },
  lockedFaction: null,
  ownedHeroes: {
    conscrit_gi: { level: 1, xp: 0, rankStars: 1, skillTier: 0, gearPieces: 0 }
  },
  squad: ["conscrit_gi"],
  battleCount: 0,
  lastSummon: null,
  lastLog: ["Prêt pour le déploiement v0.1.5 (Réquisitions 3xN, Clans & Éclats)."]
}
```

---

## 6. Critères de validation (8 tests unitaires)

`runAllTests()` dans `js/unitTests.js` doit valider les 8 assertions suivantes :
1. Réserves initiales = `100` et catalogue `>= 12` personnages avec `clan` et `race`.
2. Escarmouche consomme `12` réserves (`100 -> 88`).
3. Amélioration d'équipement `+1` pièce sur `conscrit_gi` (`gearPieces === 1`).
4. Application d'un `Livre +1` sur `conscrit_gi` (`skillTier === 1`).
5. Invocation avec éclat `P` (`rng = () => 0`) consomme l'éclat `P` et recrute `capitaine_sm`.
6. Invocation d'un doublon de type `C` ajoute `+20` Adamantium.
7. Ajout de `capitaine_sm` à l'escouade (`squad.includes("capitaine_sm")`).
8. Verrouillage de faction `"SM"` (`lockedFaction === "SM"`).

## Portraits de l'Imperium (`assets/imperium/`)

* `assets/imperium/conscrit_gi.png` — Conscrit Cadien (`conscrit_gi`)
* `assets/imperium/kasrkin_gi.png` — Kasrkin d'Élite (`kasrkin_gi`)
* `assets/imperium/commissaire_gi.png` — Lord Commissaire (`commissaire_gi`)
* `assets/imperium/intercessor_sm.png` — Intercessor Tactique (`intercessor_sm`)
* `assets/imperium/chapelain_sm.png` — Chapelain Interragis (`chapelain_sm`)
* `assets/imperium/capitaine_sm.png` — Capitaine Primaris (`capitaine_sm`)


---

## 7. Spécifications v0.3.2 — Compétences & Données tactiques

* **Catalogue des compétences (`hero.skills`) :** chaque personnage dispose d'une compétence **Active** (multiplicateur de base, cooldown en tours, description) et d'une compétence **Passive** (bonus de soutien / résilience, niveau 1 à 8).
* **Données tactiques (`state.tacticalData`) :** ressource dédiée à l'instruction (initialisée à `120`), affichée dans la sous-barre supérieure et convertible depuis l'Adamantium (`30 Adamantium -> +60 Données tactiques` via `synthesizeTacticalData`).
* **Amélioration des compétences (`upgradeHeroSkill`) :** consomme des Données tactiques (`lv * 35`) et un Livre d'instruction (`+1` jusqu'au niveau 4, `+2` à partir du niveau 5), avec montée du multiplicateur (`+14%` par niveau) et journalisation dans `lastLog`.
* **Clés v0.3.2 :** cache `codex-40k-v0.3.2`, stockage `codex_40k_state_v032`.


---

## 8. Corrections v0.3.2 — Compétences à 3 paliers, Maîtrise & Synthèse lourde

* **3 compétences par unité (`active`, `passive`, `ultimate`) :** plafonds dédiés (`8`, `6`, `5`), coûts gradués par type et bonus de synergie de maîtrise (`+2%` par niveau au-delà du socle `3`).
* **Synthèse de Données tactiques :** standard (`30 Adamantium -> +60`) et lourde (`90 Adamantium -> +200`).
