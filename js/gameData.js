(function (root) {
  const FACTIONS = {
    GI: "Garde Impériale",
    SM: "Space Marines",
    OR: "Orks",
    CH: "Chaos",
    TY: "Tyranides",
    NE: "Nécrons",
    EL: "Eldars (Aeldari)",
    DE: "Eldars Noirs (Drukhari)"
  };

  const CLANS = {
    CADIA: "Régiments Cadiens",
    ULTRAMAR: "Ultramarines",
    DARK_ANGELS: "Dark Angels",
    GOFFS: "Clan Goff",
    BAD_MOONS: "Clan Bad Moons",
    DEATH_GUARD: "Death Guard",
    THOUSAND_SONS: "Thousand Sons",
    BEHEMOTH: "Ruche Behemoth",
    LEVIATHAN: "Ruche Leviathan",
    SAUTEKH: "Dynastie Sautekh",
    NIHILAKH: "Dynastie Nihilakh",
    BIEL_TAN: "Vaisseau-Monde Biel-Tan",
    ULTHWE: "Vaisseau-Monde Ulthwé",
    KABAL_BLACK_HEART: "Cabale du Cœur Noir",
    WYCH_STRIFE: "Culte de la Discorde"
  };

  const RARITY_LABELS = {
    C: "Commun (Troupes)",
    B: "Rare (Soutien)",
    V: "Épique (Élite)",
    P: "Légendaire (QG)",
    M: "Mythique (Champion nommé)"
  };

  const DUPLICATE_ADAMANTIUM_BY_RARITY = {
    C: 20,
    B: 45,
    V: 90,
    P: 160,
    M: 320
  };

  // Taux officiels demandés : 1% Mythique / 9% Légendaire / 10% Épique / 20% Rare / 60% Commun
  const SUMMON_RATES_V040 = [
    { rarity: "M", pct: 1 },
    { rarity: "P", pct: 9 },
    { rarity: "V", pct: 10 },
    { rarity: "B", pct: 20 },
    { rarity: "C", pct: 60 }
  ];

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
      skills: [{"id": "active", "kind": "Active", "name": "Salve de Fusil Laser", "baseMult": 125, "cd": 2, "maxLv": 8, "desc": "Tir groupé (125% ATQ) sur une cible."}, {"id": "passive", "kind": "Passive", "name": "Ligne de Mire", "baseMult": 8, "cd": 0, "maxLv": 6, "desc": "+8% ATQ en formation et précision accrue."}, {"id": "ultimate", "kind": "Ultime", "name": "Barrage de Cadia", "baseMult": 210, "cd": 4, "maxLv": 5, "desc": "Frappe d'escouade (210% ATQ) et marquage tactique."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Tir de Saturation Radiante", "baseMult": 150, "cd": 3, "maxLv": 8, "desc": "Perce 25% DEF et inflige 150% ATQ."}, {"id": "passive", "kind": "Passive", "name": "Visée Optique", "baseMult": 10, "cd": 0, "maxLv": 6, "desc": "+10% taux critique et pénétration d'armure."}, {"id": "ultimate", "kind": "Ultime", "name": "Protocole Hellgun", "baseMult": 240, "cd": 4, "maxLv": 5, "desc": "Salve perforante (240% ATQ) sur cible prioritaire."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Discipline de Fer", "baseMult": 140, "cd": 3, "maxLv": 8, "desc": "+20% ATQ d'escouade (2 tours) + frappe 140%."}, {"id": "passive", "kind": "Passive", "name": "Exécution Sommaire", "baseMult": 12, "cd": 0, "maxLv": 6, "desc": "Moral d'acier : +12% dégâts alliés."}, {"id": "ultimate", "kind": "Ultime", "name": "Jugement de l'Imperium", "baseMult": 230, "cd": 4, "maxLv": 5, "desc": "Ordre absolu (230% ATQ) et purge d'affaiblissement."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Doctrine Bolter", "baseMult": 145, "cd": 2, "maxLv": 8, "desc": "Double frappe précise à 145% ATQ."}, {"id": "passive", "kind": "Passive", "name": "Céramite Tactique", "baseMult": 10, "cd": 0, "maxLv": 6, "desc": "-10% dégâts subis sur le flanc."}, {"id": "ultimate", "kind": "Ultime", "name": "Assaut Primaris", "baseMult": 235, "cd": 4, "maxLv": 5, "desc": "Déferlante (235% ATQ) et bouclier léger."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Litanie de Haine", "baseMult": 155, "cd": 3, "maxLv": 8, "desc": "Renforce DEF et VIT d'escouade + frappe 155%."}, {"id": "passive", "kind": "Passive", "name": "Croisade Zélée", "baseMult": 12, "cd": 0, "maxLv": 6, "desc": "+12% dégâts critiques de l'escouade."}, {"id": "ultimate", "kind": "Ultime", "name": "Verdict du Crozius", "baseMult": 255, "cd": 4, "maxLv": 5, "desc": "Impact sacré (255% ATQ) et bénédiction."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Frappe Orbitale Codex", "baseMult": 185, "cd": 4, "maxLv": 8, "desc": "Dégâts lourds de zone (185% ATQ) et bouclier."}, {"id": "passive", "kind": "Passive", "name": "Aura du Chapitre", "baseMult": 15, "cd": 0, "maxLv": 6, "desc": "Bouclier tactique et +15% résilience."}, {"id": "ultimate", "kind": "Ultime", "name": "Décret du Seigneur", "baseMult": 290, "cd": 5, "maxLv": 5, "desc": "Bombardement (290% ATQ) + boost escouade."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Charge Brutale", "baseMult": 130, "cd": 2, "maxLv": 8, "desc": "Assaut mêlée (130% ATQ) + élan."}, {"id": "passive", "kind": "Passive", "name": "Têtu Kom Un Ork", "baseMult": 9, "cd": 0, "maxLv": 6, "desc": "Réduit les dégâts reçus sous 50% PV."}, {"id": "ultimate", "kind": "Ultime", "name": "Déluge de Kikoups", "baseMult": 220, "cd": 4, "maxLv": 5, "desc": "Frénésie (220% ATQ) multi-coups."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Hachoir Énergétique", "baseMult": 160, "cd": 3, "maxLv": 8, "desc": "Coup massif (160% ATQ) brisant la DEF."}, {"id": "passive", "kind": "Passive", "name": "Kikoup Affûté", "baseMult": 11, "cd": 0, "maxLv": 6, "desc": "+11% ATQ de mêlée par escarmouche."}, {"id": "ultimate", "kind": "Ultime", "name": "Baston Générale", "baseMult": 260, "cd": 4, "maxLv": 5, "desc": "Choc brutal (260% ATQ) sur ligne avant."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Hurlement WAAAGH!", "baseMult": 190, "cd": 4, "maxLv": 8, "desc": "190% ATQ et galvanise l'escouade."}, {"id": "passive", "kind": "Passive", "name": "Méga-Blindage", "baseMult": 16, "cd": 0, "maxLv": 6, "desc": "Absorption lourde et riposte."}, {"id": "ultimate", "kind": "Ultime", "name": "Écrasement Gorkamorka", "baseMult": 310, "cd": 5, "maxLv": 5, "desc": "Cataclysme (310% ATQ) + terreur."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Miasme Putride", "baseMult": 120, "cd": 2, "maxLv": 8, "desc": "120% ATQ et affaiblit l'ATQ ennemie."}, {"id": "passive", "kind": "Passive", "name": "Ferveur Corrompue", "baseMult": 8, "cd": 0, "maxLv": 6, "desc": "Drain léger sur les frappes."}, {"id": "ultimate", "kind": "Ultime", "name": "Marée de Nurgle", "baseMult": 205, "cd": 4, "maxLv": 5, "desc": "Infection (205% ATQ) et ralentissement."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Lame Hérétique", "baseMult": 155, "cd": 3, "maxLv": 8, "desc": "Frappe corruptrice à 155% ATQ."}, {"id": "passive", "kind": "Passive", "name": "Don des Dieux Sombres", "baseMult": 11, "cd": 0, "maxLv": 6, "desc": "+11% ATQ et résistance aux effets."}, {"id": "ultimate", "kind": "Ultime", "name": "Pacte Noir", "baseMult": 250, "cd": 4, "maxLv": 5, "desc": "Déchaînement (250% ATQ) et furie."}]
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
      skills: [{"id": "active", "kind": "Active", "name": "Éclair Warp", "baseMult": 175, "cd": 3, "maxLv": 8, "desc": "Décharge psychique ignorant 35% DEF."}, {"id": "passive", "kind": "Passive", "name": "Voile d'Ahriman", "baseMult": 12, "cd": 0, "maxLv": 6, "desc": "Réduit les dégâts subis et booste VIT."}, {"id": "ultimate", "kind": "Ultime", "name": "Tempête de Prospero", "baseMult": 285, "cd": 5, "maxLv": 5, "desc": "Onde astrale (285% ATQ) sur toute l'escouade."}]
    }
,
    {"id": "guilliman_sm", "portrait": "./assets/imperium/capitaine_sm.png", "name": "Roboute Guilliman", "sigil": "RG", "faction": "SM", "clan": "ULTRAMAR", "race": "Primarque", "unitType": "Champion nommé", "rarity": "M", "skill": {"name": "Épée de l'Empereur", "desc": "Frappe solaire mythique à 240% ATQ."}, "base": {"hp": 1680, "atk": 205, "def": 165, "spd": 124}, "skills": [{"id": "active", "kind": "Active", "name": "Épée de l'Empereur", "baseMult": 210, "cd": 2, "maxLv": 8, "desc": "Frappe solaire infligeant 210% ATQ."}, {"id": "passive", "kind": "Passive", "name": "Auteur du Codex", "baseMult": 18, "cd": 0, "maxLv": 6, "desc": "+18% ATQ & DEF à l'escouade."}, {"id": "ultimate", "kind": "Ultime", "name": "Armure du Destin", "baseMult": 340, "cd": 4, "maxLv": 5, "desc": "Jugement impérial (340% ATQ) + bouclier."}]},
    {"id": "ghazghkull_ork", "portrait": "./assets/imperium/bigboss_ork.png", "name": "Ghazghkull Thraka", "sigil": "GT", "faction": "OR", "clan": "GOFFS", "race": "Ork", "unitType": "Champion nommé", "rarity": "M", "skill": {"name": "Pince de Gork", "desc": "Impact titanesque à 230% ATQ."}, "base": {"hp": 1820, "atk": 215, "def": 152, "spd": 116}, "skills": [{"id": "active", "kind": "Active", "name": "Pince de Gork", "baseMult": 220, "cd": 2, "maxLv": 8, "desc": "Broie la cible (220% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Prophète de la WAAAGH!", "baseMult": 18, "cd": 0, "maxLv": 6, "desc": "Furie croissante en mêlée."}, {"id": "ultimate", "kind": "Ultime", "name": "Grande WAAAGH!", "baseMult": 350, "cd": 4, "maxLv": 5, "desc": "Cataclysme vert (350% ATQ)."}]},
    {"id": "abaddon_ch", "portrait": "./assets/imperium/sorcier_ch.png", "name": "Abaddon le Fléau", "sigil": "AF", "faction": "CH", "clan": "DEATH_GUARD", "race": "Astartes Renégat", "unitType": "Champion nommé", "rarity": "M", "skill": {"name": "Drach'nyen", "desc": "Déchirure du Warp à 235% ATQ."}, "base": {"hp": 1720, "atk": 218, "def": 158, "spd": 120}, "skills": [{"id": "active", "kind": "Active", "name": "Drach'nyen", "baseMult": 215, "cd": 2, "maxLv": 8, "desc": "Entaille démoniaque (215% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Marque du Chaos Universel", "baseMult": 17, "cd": 0, "maxLv": 6, "desc": "Résilience impie et drain."}, {"id": "ultimate", "kind": "Ultime", "name": "Croisade Noire", "baseMult": 345, "cd": 4, "maxLv": 5, "desc": "Exécution Warp (345% ATQ)."}]},
    {"id": "leman_russ_gi", "portrait": "./assets/imperium/kasrkin_gi.png", "name": "Char Leman Russ", "sigil": "LR", "faction": "GI", "clan": "CADIA", "race": "Véhicule", "unitType": "Soutien", "rarity": "B", "skill": {"name": "Obusier de Bataille", "desc": "Tir lourd d'artillerie à 165% ATQ."}, "base": {"hp": 960, "atk": 112, "def": 102, "spd": 90}, "skills": [{"id": "active", "kind": "Active", "name": "Obusier de Bataille", "baseMult": 165, "cd": 2, "maxLv": 8, "desc": "Impact blindé (165% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Blindage Frontal", "baseMult": 12, "cd": 0, "maxLv": 6, "desc": "-12% dégâts reçus."}, {"id": "ultimate", "kind": "Ultime", "name": "Barrage Demolisher", "baseMult": 255, "cd": 4, "maxLv": 5, "desc": "Salve de siège (255% ATQ)."}]},
    {"id": "dreadnought_sm", "portrait": "./assets/imperium/intercessor_sm.png", "name": "Dreadnought Redemptor", "sigil": "DR", "faction": "SM", "clan": "ULTRAMAR", "race": "Véhicule", "unitType": "Élite", "rarity": "V", "skill": {"name": "Canon Plasma Lourd", "desc": "Tir surchargé à 185% ATQ."}, "base": {"hp": 1180, "atk": 138, "def": 118, "spd": 95}, "skills": [{"id": "active", "kind": "Active", "name": "Canon Plasma Lourd", "baseMult": 185, "cd": 2, "maxLv": 8, "desc": "Surcharge plasma (185% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Sarcophage de Céramite", "baseMult": 14, "cd": 0, "maxLv": 6, "desc": "Réduit les coups critiques subis."}, {"id": "ultimate", "kind": "Ultime", "name": "Poing Redemptor", "baseMult": 275, "cd": 4, "maxLv": 5, "desc": "Écrasement lourd (275% ATQ)."}]},
    {"id": "deff_dread_ork", "portrait": "./assets/imperium/nob_ork.png", "name": "Boît'kitu / Deff Dread", "sigil": "DD", "faction": "OR", "clan": "GOFFS", "race": "Véhicule", "unitType": "Soutien", "rarity": "B", "skill": {"name": "Pinces & Karbonizator", "desc": "Assaut mécanisé à 158% ATQ."}, "base": {"hp": 940, "atk": 108, "def": 88, "spd": 94}, "skills": [{"id": "active", "kind": "Active", "name": "Pinces & Karbonizator", "baseMult": 158, "cd": 2, "maxLv": 8, "desc": "Mêlée incendiaire (158% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Plaques Rivetées", "baseMult": 10, "cd": 0, "maxLv": 6, "desc": "Robustesse ork accrue."}, {"id": "ultimate", "kind": "Ultime", "name": "Broyage Brutal", "baseMult": 245, "cd": 4, "maxLv": 5, "desc": "Double coup massif (245% ATQ)."}]},
    {"id": "helbrute_ch", "portrait": "./assets/imperium/marine_ch.png", "name": "Métabrutus du Chaos", "sigil": "MB", "faction": "CH", "clan": "DEATH_GUARD", "race": "Véhicule", "unitType": "Élite", "rarity": "V", "skill": {"name": "Fléau Énergétique", "desc": "Frappe folle à 180% ATQ."}, "base": {"hp": 1120, "atk": 140, "def": 102, "spd": 97}, "skills": [{"id": "active", "kind": "Active", "name": "Fléau Énergétique", "baseMult": 180, "cd": 2, "maxLv": 8, "desc": "Tourbillon de chaos (180% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Frénésie Folle", "baseMult": 13, "cd": 0, "maxLv": 6, "desc": "Riposte en cas de coup critique."}, {"id": "ultimate", "kind": "Ultime", "name": "Hurlement du Sarcophage", "baseMult": 270, "cd": 4, "maxLv": 5, "desc": "Déflagration (270% ATQ)."}]}
,
    {"id": "termagant_ty", "portrait": "./assets/xenos/termagant_ty.jpg", "name": "Essaim de Termagants", "sigil": "ET", "faction": "TY", "clan": "BEHEMOTH", "race": "Tyranide", "unitType": "Troupes", "rarity": "C", "skill": {"name": "Dévorateur Bio", "desc": "Salve organique (125% ATQ)."}, "base": {"hp": 540, "atk": 72, "def": 50, "spd": 103}, "skills": [{"id": "active", "kind": "Active", "name": "Dévorateur Bio", "baseMult": 125, "cd": 2, "maxLv": 8, "desc": "Salve de spores infligeant 125% ATQ."}, {"id": "passive", "kind": "Passive", "name": "Essaim Synaptique", "baseMult": 9, "cd": 0, "maxLv": 6, "desc": "Renforce la cohésion d'essaim (+9%)."}, {"id": "ultimate", "kind": "Ultime", "name": "Marée Chimérique", "baseMult": 215, "cd": 4, "maxLv": 5, "desc": "Déferlante organique (215% ATQ)."}]},
    {"id": "carnifex_ty", "portrait": "./assets/xenos/carnifex_ty.jpg", "name": "Carnifex Tueur-Hurlant", "sigil": "CT", "faction": "TY", "clan": "LEVIATHAN", "race": "Bio-Titan", "unitType": "Soutien", "rarity": "B", "skill": {"name": "Charge Chitineuse", "desc": "Percute la cible (165% ATQ)."}, "base": {"hp": 1020, "atk": 120, "def": 98, "spd": 93}, "skills": [{"id": "active", "kind": "Active", "name": "Charge Chitineuse", "baseMult": 165, "cd": 2, "maxLv": 8, "desc": "Impact blindé (165% ATQ) brisant la garde."}, {"id": "passive", "kind": "Passive", "name": "Carapace Régénérante", "baseMult": 12, "cd": 0, "maxLv": 6, "desc": "Réduit les dégâts reçus de 12%."}, {"id": "ultimate", "kind": "Ultime", "name": "Hurlement Bio-Plasma", "baseMult": 265, "cd": 4, "maxLv": 5, "desc": "Décharge organique (265% ATQ)."}]},
    {"id": "swarmlord_ty", "portrait": "./assets/xenos/swarmlord_ty.jpg", "name": "Le Maître des Essaims", "sigil": "ME", "faction": "TY", "clan": "LEVIATHAN", "race": "Tyranide", "unitType": "Champion nommé", "rarity": "M", "skill": {"name": "Lames Osseuses", "desc": "Quadruple frappe létale (235% ATQ)."}, "base": {"hp": 1760, "atk": 220, "def": 156, "spd": 126}, "skills": [{"id": "active", "kind": "Active", "name": "Lames Osseuses", "baseMult": 220, "cd": 2, "maxLv": 8, "desc": "Frappe chirurgicale (220% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Volonté de la Ruche", "baseMult": 18, "cd": 0, "maxLv": 6, "desc": "Synchronisation absolue de l'essaim."}, {"id": "ultimate", "kind": "Ultime", "name": "Tempête Synaptique", "baseMult": 355, "cd": 4, "maxLv": 5, "desc": "Onde psychique (355% ATQ)."}]},
    {"id": "warrior_ne", "portrait": "./assets/xenos/warrior_ne.jpg", "name": "Guerrier Nécron", "sigil": "GN", "faction": "NE", "clan": "SAUTEKH", "race": "Nécron", "unitType": "Troupes", "rarity": "C", "skill": {"name": "Fauchard à Gauss", "desc": "Désintègre la cible (130% ATQ)."}, "base": {"hp": 580, "atk": 76, "def": 64, "spd": 95}, "skills": [{"id": "active", "kind": "Active", "name": "Fauchard à Gauss", "baseMult": 130, "cd": 2, "maxLv": 8, "desc": "Tir de Gauss (130% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Protocoles de Réanimation", "baseMult": 10, "cd": 0, "maxLv": 6, "desc": "Résilience métallique accrue."}, {"id": "ultimate", "kind": "Ultime", "name": "Salve de Phalange", "baseMult": 220, "cd": 4, "maxLv": 5, "desc": "Décharge coordonnée (220% ATQ)."}]},
    {"id": "doomstalker_ne", "portrait": "", "name": "Traqueur du Jugement", "sigil": "TJ", "faction": "NE", "clan": "NIHILAKH", "race": "Véhicule", "unitType": "Soutien", "rarity": "B", "skill": {"name": "Rayon Mortuaire", "desc": "Tir lourd (170% ATQ)."}, "base": {"hp": 990, "atk": 124, "def": 106, "spd": 91}, "skills": [{"id": "active", "kind": "Active", "name": "Rayon Mortuaire", "baseMult": 170, "cd": 2, "maxLv": 8, "desc": "Faisceau de destruction (170% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Champ de Stase", "baseMult": 13, "cd": 0, "maxLv": 6, "desc": "Réduit les impacts critiques."}, {"id": "ultimate", "kind": "Ultime", "name": "Éclipse de Métal Vivant", "baseMult": 260, "cd": 4, "maxLv": 5, "desc": "Barrage canoptek (260% ATQ)."}]},
    {"id": "szarekh_ne", "portrait": "", "name": "Szarekh, Roi Silencieux", "sigil": "RS", "faction": "NE", "clan": "SAUTEKH", "race": "Nécron", "unitType": "Champion nommé", "rarity": "M", "skill": {"name": "Sceptre d'Éternité", "desc": "Surcharge stellaire (240% ATQ)."}, "base": {"hp": 1800, "atk": 212, "def": 172, "spd": 118}, "skills": [{"id": "active", "kind": "Active", "name": "Sceptre d'Éternité", "baseMult": 218, "cd": 2, "maxLv": 8, "desc": "Foudre triarchique (218% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Souveraineté des Dynasties", "baseMult": 18, "cd": 0, "maxLv": 6, "desc": "Aura de commandement suprême."}, {"id": "ultimate", "kind": "Ultime", "name": "Jugement des C'tan", "baseMult": 350, "cd": 4, "maxLv": 5, "desc": "Cataclysme astral (350% ATQ)."}]},
    {"id": "guardian_el", "portrait": "", "name": "Gardien d'Ulthwé", "sigil": "GU", "faction": "EL", "clan": "ULTHWE", "race": "Aeldari", "unitType": "Troupes", "rarity": "C", "skill": {"name": "Carabine Shuriken", "desc": "Rafale tranchante (128% ATQ)."}, "base": {"hp": 510, "atk": 78, "def": 48, "spd": 114}, "skills": [{"id": "active", "kind": "Active", "name": "Carabine Shuriken", "baseMult": 128, "cd": 2, "maxLv": 8, "desc": "Disques monomoléculaires (128% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Grâce Vaisseau-Monde", "baseMult": 10, "cd": 0, "maxLv": 6, "desc": "Agilité et esquive accrues."}, {"id": "ultimate", "kind": "Ultime", "name": "Tempête de Lames", "baseMult": 225, "cd": 4, "maxLv": 5, "desc": "Rafale concentrée (225% ATQ)."}]},
    {"id": "wraithlord_el", "portrait": "", "name": "Seigneur Fantôme", "sigil": "SF", "faction": "EL", "clan": "BIEL_TAN", "race": "Véhicule", "unitType": "Élite", "rarity": "V", "skill": {"name": "Glaive Spectral", "desc": "Frappe runique (190% ATQ)."}, "base": {"hp": 1190, "atk": 148, "def": 114, "spd": 108}, "skills": [{"id": "active", "kind": "Active", "name": "Glaive Spectral", "baseMult": 190, "cd": 2, "maxLv": 8, "desc": "Arc d'énergie spectrale (190% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Matrice de Moelle Spectrale", "baseMult": 14, "cd": 0, "maxLv": 6, "desc": "Résistance psychique et physique."}, {"id": "ultimate", "kind": "Ultime", "name": "Chant d'Isha", "baseMult": 285, "cd": 4, "maxLv": 5, "desc": "Déflagration runique (285% ATQ)."}]},
    {"id": "eldarad_el", "portrait": "", "name": "Eldrad Ulthran", "sigil": "EU", "faction": "EL", "clan": "ULTHWE", "race": "Prophète", "unitType": "Champion nommé", "rarity": "M", "skill": {"name": "Staff d'Ulthamar", "desc": "Tempête Warp (230% ATQ)."}, "base": {"hp": 1620, "atk": 224, "def": 148, "spd": 130}, "skills": [{"id": "active", "kind": "Active", "name": "Staff d'Ulthamar", "baseMult": 215, "cd": 2, "maxLv": 8, "desc": "Éclair de destin (215% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Voyance Majeure", "baseMult": 19, "cd": 0, "maxLv": 6, "desc": "Anticipation des frappes."}, {"id": "ultimate", "kind": "Ultime", "name": "Apocalypse d'Ynnead", "baseMult": 345, "cd": 4, "maxLv": 5, "desc": "Vague d'âmes (345% ATQ)."}]},
    {"id": "kabalite_de", "portrait": "", "name": "Guerrier Kabalite", "sigil": "GK", "faction": "DE", "clan": "KABAL_BLACK_HEART", "race": "Drukhari", "unitType": "Troupes", "rarity": "C", "skill": {"name": "Fusil Éclateur", "desc": "Tir toxique (132% ATQ)."}, "base": {"hp": 505, "atk": 82, "def": 46, "spd": 116}, "skills": [{"id": "active", "kind": "Active", "name": "Fusil Éclateur", "baseMult": 132, "cd": 2, "maxLv": 8, "desc": "Salve empoisonnée (132% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Cruauté de Commorragh", "baseMult": 10, "cd": 0, "maxLv": 6, "desc": "Vitesse d'exécution accrue."}, {"id": "ultimate", "kind": "Ultime", "name": "Pluie de Dards", "baseMult": 225, "cd": 4, "maxLv": 5, "desc": "Saturation létale (225% ATQ)."}]},
    {"id": "talos_de", "portrait": "", "name": "Chronos / Talos", "sigil": "CT", "faction": "DE", "clan": "WYCH_STRIFE", "race": "Véhicule", "unitType": "Élite", "rarity": "V", "skill": {"name": "Injecteur de Souffrance", "desc": "Frappe acide (188% ATQ)."}, "base": {"hp": 1150, "atk": 146, "def": 108, "spd": 110}, "skills": [{"id": "active", "kind": "Active", "name": "Injecteur de Souffrance", "baseMult": 188, "cd": 2, "maxLv": 8, "desc": "Assaut de chair & métal (188% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Récolte d'Âmes", "baseMult": 14, "cd": 0, "maxLv": 6, "desc": "Gain de vitalité sur cible affaiblie."}, {"id": "ultimate", "kind": "Ultime", "name": "Agonie Déchaînée", "baseMult": 280, "cd": 4, "maxLv": 5, "desc": "Vrilles de douleur (280% ATQ)."}]},
    {"id": "vect_de", "portrait": "", "name": "Asdrubael Vect", "sigil": "AV", "faction": "DE", "clan": "KABAL_BLACK_HEART", "race": "Drukhari", "unitType": "Champion nommé", "rarity": "M", "skill": {"name": "Sceptre de la Cabale", "desc": "Exécution sombre (238% ATQ)."}, "base": {"hp": 1660, "atk": 222, "def": 152, "spd": 132}, "skills": [{"id": "active", "kind": "Active", "name": "Sceptre de la Cabale", "baseMult": 220, "cd": 2, "maxLv": 8, "desc": "Frappe d'ombre (220% ATQ)."}, {"id": "passive", "kind": "Passive", "name": "Maître de Commorragh", "baseMult": 18, "cd": 0, "maxLv": 6, "desc": "Contre-mesures impitoyables."}, {"id": "ultimate", "kind": "Ultime", "name": "Dais de l'Obsidienne", "baseMult": 350, "cd": 4, "maxLv": 5, "desc": "Barrage de la Cité Noire (350% ATQ)."}]}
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
      lastLog: ["Prêt pour le déploiement v0.4.3.1 (Système de Combat 4v2, ATB Vitesse & Taux 1/9/10/20/60)."]
    };
  }

  root.GameData = {
    FACTIONS,
    CLANS,
    RARITY_LABELS,
    DUPLICATE_ADAMANTIUM_BY_RARITY,
    SHARD_CONFIG,
    SUMMON_RATES_V040,
    HEROES,
    SKILL_TIERS,
    SHARD_POOL,
    MAX_SQUAD_SIZE,
    createInitialState
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
