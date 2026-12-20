(function (root) {
  const FACTIONS = {
    GI: "Garde Impériale",
    SM: "Space Marines",
    OR: "Orks",
    CH: "Chaos"
  };

  const CLANS = {
    CADIA: "Régiments Cadiens",
    ULTRAMAR: "Ultramarines",
    DARK_ANGELS: "Dark Angels",
    GOFFS: "Clan Goff",
    BAD_MOONS: "Clan Bad Moons",
    DEATH_GUARD: "Death Guard",
    THOUSAND_SONS: "Thousand Sons"
  };

  const RARITY_LABELS = {
    C: "Commun (C)",
    B: "Blindé / Rare (B)",
    V: "Vétéran / Épique (V)",
    P: "Primordial / Légendaire (P)"
  };

  const DUPLICATE_ADAMANTIUM_BY_RARITY = {
    C: 20,
    B: 45,
    V: 90,
    P: 160
  };

  const SHARD_CONFIG = {
    C: {
      code: "C",
      label: "Éclat Cendre",
      color: "#8fa1b8",
      artwork: "./assets/shard-C.jpg",
      description: "Recrues C (parfois B) sans pitié"
    },
    B: {
      code: "B",
      label: "Éclat Blindé",
      color: "#4ea8de",
      artwork: "./assets/shard-B.jpg",
      description: "Unités B (parfois V) sans pitié"
    },
    V: {
      code: "V",
      label: "Éclat Vétéran",
      color: "#b36bff",
      artwork: "./assets/shard-V.jpg",
      description: "Vétérans V (parfois P) sans pitié"
    },
    P: {
      code: "P",
      label: "Éclat Primordial",
      color: "#f2b830",
      artwork: "./assets/shard-P.jpg",
      description: "Primordiaux P (parfois V) sans pitié"
    }
  };

  const HEROES = [
    {
      id: "conscrit_gi",
      portrait: "./assets/imperium/conscrit_gi.png",
      name: "Conscrit Cadien",
      sigil: "GI",
      faction: "GI",
      clan: "CADIA",
      race: "Humain",
      rarity: "C",
      skill: { name: "Salve de Fusil Laser", desc: "Tir groupé infligeant 125% ATQ à une cible." },
      base: { hp: 520, atk: 65, def: 48, spd: 98 },
      skills: [{"id": "active", "kind": "Active", "name": "Salve de Fusil Laser", "baseMult": 125, "cd": 2, "desc": "Tir groupé infligeant 125% ATQ à une cible."}, {"id": "passive", "kind": "Passive", "name": "Ligne de Mire", "baseMult": 8, "cd": 0, "desc": "Bonus de précision et +8% ATQ en formation."}]
    },
    {
      id: "kasrkin_gi",
      portrait: "./assets/imperium/kasrkin_gi.png",
      name: "Kasrkin d'Élite",
      sigil: "KS",
      faction: "GI",
      clan: "CADIA",
      race: "Humain",
      rarity: "B",
      skill: { name: "Tir de Saturation Radiante", desc: "Perce 25% de DEF ennemie et inflige 150% ATQ." },
      base: { hp: 710, atk: 92, def: 72, spd: 106 },
      skills: [{"id": "active", "kind": "Active", "name": "Tir de Saturation Radiante", "baseMult": 150, "cd": 3, "desc": "Perce 25% de DEF ennemie et inflige 150% ATQ."}, {"id": "passive", "kind": "Passive", "name": "Visée Optique", "baseMult": 10, "cd": 0, "desc": "Augmente le taux critique et la pénétration d'armure."}]
    },
    {
      id: "commissaire_gi",
      portrait: "./assets/imperium/commissaire_gi.png",
      name: "Lord Commissaire",
      sigil: "LC",
      faction: "GI",
      clan: "CADIA",
      race: "Humain",
      rarity: "V",
      skill: { name: "Discipline de Fer", desc: "Augmente l'ATQ de l'escouade de 20% pendant 2 tours." },
      base: { hp: 920, atk: 118, def: 96, spd: 112 },
      skills: [{"id": "active", "kind": "Active", "name": "Discipline de Fer", "baseMult": 140, "cd": 3, "desc": "Augmente l'ATQ de l'escouade de 20% pendant 2 tours."}, {"id": "passive", "kind": "Passive", "name": "Exécution Sommaire", "baseMult": 12, "cd": 0, "desc": "Stabilise le moral et booste les dégâts alliés."}]
    },
    {
      id: "intercessor_sm",
      portrait: "./assets/imperium/intercessor_sm.png",
      name: "Intercessor Tactique",
      sigil: "IT",
      faction: "SM",
      clan: "ULTRAMAR",
      race: "Astartes",
      rarity: "B",
      skill: { name: "Doctrine Bolter", desc: "Double frappe précise à 145% ATQ." },
      base: { hp: 740, atk: 88, def: 76, spd: 104 },
      skills: [{"id": "active", "kind": "Active", "name": "Doctrine Bolter", "baseMult": 145, "cd": 2, "desc": "Double frappe précise à 145% ATQ."}, {"id": "passive", "kind": "Passive", "name": "Céramite Tactique", "baseMult": 10, "cd": 0, "desc": "Réduit les dégâts subis sur le flanc."}]
    },
    {
      id: "chapelain_sm",
      portrait: "./assets/imperium/chapelain_sm.png",
      name: "Chapelain Interragis",
      sigil: "CH",
      faction: "SM",
      clan: "DARK_ANGELS",
      race: "Astartes",
      rarity: "V",
      skill: { name: "Litanie de Haine", desc: "Renforce la DEF et la vitesse d'action des alliés." },
      base: { hp: 980, atk: 124, def: 104, spd: 110 },
      skills: [{"id": "active", "kind": "Active", "name": "Litanie de Haine", "baseMult": 155, "cd": 3, "desc": "Renforce la DEF et la vitesse d'action des alliés."}, {"id": "passive", "kind": "Passive", "name": "Croisade Zélée", "baseMult": 12, "cd": 0, "desc": "Augmente les dégâts critiques de l'escouade."}]
    },
    {
      id: "capitaine_sm",
      portrait: "./assets/imperium/capitaine_sm.png",
      name: "Capitaine Primaris",
      sigil: "CP",
      faction: "SM",
      clan: "ULTRAMAR",
      race: "Astartes",
      rarity: "P",
      skill: { name: "Frappe Orbitale Codex", desc: "Dégâts lourds de zone (185% ATQ) et bouclier tactique." },
      base: { hp: 1240, atk: 155, def: 130, spd: 118 },
      skills: [{"id": "active", "kind": "Active", "name": "Frappe Orbitale Codex", "baseMult": 185, "cd": 4, "desc": "Dégâts lourds de zone (185% ATQ) et bouclier tactique."}, {"id": "passive", "kind": "Passive", "name": "Aura du Chapitre", "baseMult": 15, "cd": 0, "desc": "Confère un bouclier et +15% de résilience."}]
    },
    {
      id: "boy_ork",
      portrait: "./assets/imperium/boy_ork.png",
      name: "Boy d'Assaut",
      sigil: "BA",
      faction: "OR",
      clan: "GOFFS",
      race: "Ork",
      rarity: "C",
      skill: { name: "Charge Brutale", desc: "Assaut mêlée à 130% ATQ avec bonus de vitesse." },
      base: { hp: 610, atk: 82, def: 45, spd: 102 },
      skills: [{"id": "active", "kind": "Active", "name": "Charge Brutale", "baseMult": 130, "cd": 2, "desc": "Assaut mêlée à 130% ATQ avec bonus de vitesse."}, {"id": "passive", "kind": "Passive", "name": "Têtu Kom Un Ork", "baseMult": 9, "cd": 0, "desc": "Réduit les dégâts reçus sous 50% PV."}]
    },
    {
      id: "nob_ork",
      portrait: "./assets/imperium/nob_ork.png",
      name: "Nob Kikoup",
      sigil: "NK",
      faction: "OR",
      clan: "GOFFS",
      race: "Ork",
      rarity: "B",
      skill: { name: "Hachoir Énergétique", desc: "Coup massif à 160% ATQ qui réduit la DEF cible." },
      base: { hp: 850, atk: 108, def: 64, spd: 105 },
      skills: [{"id": "active", "kind": "Active", "name": "Hachoir Énergétique", "baseMult": 160, "cd": 3, "desc": "Coup massif à 160% ATQ qui réduit la DEF cible."}, {"id": "passive", "kind": "Passive", "name": "Kikoup Affûté", "baseMult": 11, "cd": 0, "desc": "Augmente l'ATQ de mêlée à chaque escarmouche."}]
    },
    {
      id: "bigboss_ork",
      portrait: "./assets/imperium/bigboss_ork.png",
      name: "Big Boss Méga-Armure",
      sigil: "BB",
      faction: "OR",
      clan: "BAD_MOONS",
      race: "Ork",
      rarity: "P",
      skill: { name: "Hurlement WAAAGH!", desc: "Déchaîne 190% ATQ et galvanise l'escouade." },
      base: { hp: 1360, atk: 162, def: 118, spd: 109 },
      skills: [{"id": "active", "kind": "Active", "name": "Hurlement WAAAGH!", "baseMult": 190, "cd": 4, "desc": "Déchaîne 190% ATQ et galvanise l'escouade."}, {"id": "passive", "kind": "Passive", "name": "Méga-Blindage", "baseMult": 16, "cd": 0, "desc": "Absorption lourde et contre-attaque de zone."}]
    },
    {
      id: "cultiste_ch",
      portrait: "./assets/imperium/cultiste_ch.png",
      name: "Cultiste Pesteux",
      sigil: "CP",
      faction: "CH",
      clan: "DEATH_GUARD",
      race: "Humain Corrompu",
      rarity: "C",
      skill: { name: "Miasme Putride", desc: "Inflige 120% ATQ et affaiblit l'attaque ennemie." },
      base: { hp: 540, atk: 70, def: 52, spd: 96 },
      skills: [{"id": "active", "kind": "Active", "name": "Miasme Putride", "baseMult": 120, "cd": 2, "desc": "Inflige 120% ATQ et affaiblit l'attaque ennemie."}, {"id": "passive", "kind": "Passive", "name": "Ferveur Corrompue", "baseMult": 8, "cd": 0, "desc": "Convertit une fraction des dégâts en régénération."}]
    },
    {
      id: "marine_ch",
      portrait: "./assets/imperium/marine_ch.png",
      name: "Élu du Chaos",
      sigil: "EC",
      faction: "CH",
      clan: "DEATH_GUARD",
      race: "Astartes Renégat",
      rarity: "B",
      skill: { name: "Lame Hérétique", desc: "Frappe corruptrice à 155% ATQ." },
      base: { hp: 760, atk: 95, def: 74, spd: 103 },
      skills: [{"id": "active", "kind": "Active", "name": "Lame Hérétique", "baseMult": 155, "cd": 3, "desc": "Frappe corruptrice à 155% ATQ."}, {"id": "passive", "kind": "Passive", "name": "Don des Dieux Sombres", "baseMult": 11, "cd": 0, "desc": "Augmente l'ATQ et la résistance aux effets."}]
    },
    {
      id: "sorcier_ch",
      portrait: "./assets/imperium/sorcier_ch.png",
      name: "Sorcier Exalté",
      sigil: "SE",
      faction: "CH",
      clan: "THOUSAND_SONS",
      race: "Psyker Renégat",
      rarity: "V",
      skill: { name: "Éclair Warp", desc: "Décharge psychique ignorant 35% de DEF (175% ATQ)." },
      base: { hp: 940, atk: 132, def: 90, spd: 114 },
      skills: [{"id": "active", "kind": "Active", "name": "Éclair Warp", "baseMult": 175, "cd": 3, "desc": "Décharge psychique ignorant 35% de DEF."}, {"id": "passive", "kind": "Passive", "name": "Voile d'Ahriman", "baseMult": 12, "cd": 0, "desc": "Réduit les dégâts subis et renforce la VIT d'escouade."}]
    }
  ];

  const SKILL_TIERS = ["Base", "Amélioré", "Maîtrisé", "Absolu"];
  const SHARD_POOL = ["C", "B", "V", "P"];
  const MAX_SQUAD_SIZE = 4;

  function createInitialState() {
    return {
      cmdRank: 1,
      tacticalReserves: 100,
      maxReserves: 100,
      adamantium: 120,
      books: { 1: 2, 2: 1, 3: 1 },
      tacticalData: 120,
      skillLevels: {},
      shards: { C: 3, B: 2, V: 1, P: 1 },
      lockedFaction: null,
      ownedHeroes: {
        conscrit_gi: { level: 1, xp: 0, rankStars: 1, skillTier: 0, gearPieces: 0 }
      },
      squad: ["conscrit_gi"],
      battleCount: 0,
      lastSummon: null,
      lastLog: ["Prêt pour le déploiement v0.3.0 (Compétences, Données tactiques & Arsenal)."]
    };
  }

  root.GameData = {
    FACTIONS,
    CLANS,
    RARITY_LABELS,
    DUPLICATE_ADAMANTIUM_BY_RARITY,
    SHARD_CONFIG,
    HEROES,
    SKILL_TIERS,
    SHARD_POOL,
    MAX_SQUAD_SIZE,
    createInitialState
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
