(function (root) {
  const FACTIONS = {
    GI: "Garde Impériale",
    SM: "Space Marines",
    OR: "Orks",
    CH: "Chaos"
  };

  const HEROES = [
    {
      id: "conscrit_gi",
      name: "Conscrit Cadien",
      faction: "GI",
      rarity: "C",
      base: { hp: 520, atk: 65, def: 48, spd: 98 }
    },
    {
      id: "intercessor_sm",
      name: "Intercessor Tactique",
      faction: "SM",
      rarity: "B",
      base: { hp: 740, atk: 88, def: 76, spd: 104 }
    },
    {
      id: "boy_ork",
      name: "Boy d'Assaut",
      faction: "OR",
      rarity: "C",
      base: { hp: 610, atk: 82, def: 45, spd: 102 }
    },
    {
      id: "cultiste_ch",
      name: "Cultiste Pesteux",
      faction: "CH",
      rarity: "C",
      base: { hp: 540, atk: 70, def: 52, spd: 96 }
    }
  ];

  const SKILL_TIERS = ["Base", "Amélioré", "Maîtrisé", "Absolu"];

  const SHARD_POOL = ["C", "B", "V", "P"];

  function createInitialState() {
    return {
      cmdRank: 1,
      tacticalReserves: 100,
      maxReserves: 100,
      adamantium: 120,
      books: { 1: 2, 2: 1, 3: 1 },
      shards: { C: 2, B: 1, V: 0, P: 0 },
      ownedHeroes: {
        conscrit_gi: { level: 1, xp: 0, rankStars: 1, skillTier: 0, gearPieces: 0 }
      },
      squad: ["conscrit_gi"],
      battleCount: 0,
      lastLog: ["Prêt pour le déploiement v0.1.2."]
    };
  }

  root.GameData = {
    FACTIONS,
    HEROES,
    SKILL_TIERS,
    SHARD_POOL,
    createInitialState
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
