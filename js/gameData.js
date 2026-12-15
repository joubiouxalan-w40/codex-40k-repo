(function (root) {
  const FACTIONS = {
    GI: "Garde Impériale",
    SM: "Space Marines",
    OR: "Orks",
    CH: "Chaos"
  };

  const RARITY_LABELS = {
    C: "Commun (C)",
    B: "Blindé / Rare (B)",
    V: "Vétéran / Épique (V)",
    P: "Primordial / Légendaire (P)"
  };

  const SHARD_CONFIG = {
    C: {
      code: "C",
      label: "Éclat C",
      color: "#8fa1b8",
      duplicateAdamantium: 20,
      description: "Recrues C (parfois B) sans pitié"
    },
    B: {
      code: "B",
      label: "Éclat B",
      color: "#4ea8de",
      duplicateAdamantium: 45,
      description: "Unités B (parfois V) sans pitié"
    },
    V: {
      code: "V",
      label: "Éclat V",
      color: "#b36bff",
      duplicateAdamantium: 90,
      description: "Vétérans V (parfois P) sans pitié"
    },
    P: {
      code: "P",
      label: "Éclat P",
      color: "#f2b830",
      duplicateAdamantium: 160,
      description: "Primordiaux P (parfois V) sans pitié"
    }
  };

  const HEROES = [
    {
      id: "conscrit_gi",
      name: "Conscrit Cadien",
      sigil: "GI",
      faction: "GI",
      rarity: "C",
      base: { hp: 520, atk: 65, def: 48, spd: 98 }
    },
    {
      id: "kasrkin_gi",
      name: "Kasrkin d'Élite",
      sigil: "KS",
      faction: "GI",
      rarity: "B",
      base: { hp: 710, atk: 92, def: 72, spd: 106 }
    },
    {
      id: "commissaire_gi",
      name: "Lord Commissaire",
      sigil: "LC",
      faction: "GI",
      rarity: "V",
      base: { hp: 920, atk: 118, def: 96, spd: 112 }
    },
    {
      id: "intercessor_sm",
      name: "Intercessor Tactique",
      sigil: "IT",
      faction: "SM",
      rarity: "B",
      base: { hp: 740, atk: 88, def: 76, spd: 104 }
    },
    {
      id: "chapelain_sm",
      name: "Chapelain Interragis",
      sigil: "CH",
      faction: "SM",
      rarity: "V",
      base: { hp: 980, atk: 124, def: 104, spd: 110 }
    },
    {
      id: "capitaine_sm",
      name: "Capitaine Primaris",
      sigil: "CP",
      faction: "SM",
      rarity: "P",
      base: { hp: 1240, atk: 155, def: 130, spd: 118 }
    },
    {
      id: "boy_ork",
      name: "Boy d'Assaut",
      sigil: "BA",
      faction: "OR",
      rarity: "C",
      base: { hp: 610, atk: 82, def: 45, spd: 102 }
    },
    {
      id: "nob_ork",
      name: "Nob Kikoup",
      sigil: "NK",
      faction: "OR",
      rarity: "B",
      base: { hp: 850, atk: 108, def: 64, spd: 105 }
    },
    {
      id: "bigboss_ork",
      name: "Big Boss Méga-Armure",
      sigil: "BB",
      faction: "OR",
      rarity: "P",
      base: { hp: 1360, atk: 162, def: 118, spd: 109 }
    },
    {
      id: "cultiste_ch",
      name: "Cultiste Pesteux",
      sigil: "CP",
      faction: "CH",
      rarity: "C",
      base: { hp: 540, atk: 70, def: 52, spd: 96 }
    },
    {
      id: "marine_ch",
      name: "Élu du Chaos",
      sigil: "EC",
      faction: "CH",
      rarity: "B",
      base: { hp: 760, atk: 95, def: 74, spd: 103 }
    },
    {
      id: "sorcier_ch",
      name: "Sorcier Exalté",
      sigil: "SE",
      faction: "CH",
      rarity: "V",
      base: { hp: 940, atk: 132, def: 90, spd: 114 }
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
      shards: { C: 3, B: 2, V: 1, P: 1 },
      lockedFaction: null,
      ownedHeroes: {
        conscrit_gi: { level: 1, xp: 0, rankStars: 1, skillTier: 0, gearPieces: 0, copies: 1 }
      },
      squad: ["conscrit_gi"],
      battleCount: 0,
      lastSummon: null,
      lastLog: ["Prêt pour le déploiement v0.1.3 (Direction artistique & Réquisitions)."]
    };
  }

  root.GameData = {
    FACTIONS,
    RARITY_LABELS,
    SHARD_CONFIG,
    HEROES,
    SKILL_TIERS,
    SHARD_POOL,
    MAX_SQUAD_SIZE,
    createInitialState
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
