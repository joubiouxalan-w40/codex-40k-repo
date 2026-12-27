(function (root) {
  const RARITY_MULTIPLIERS = {
    C: 0.85,
    B: 1.0,
    V: 1.2,
    P: 1.4,
    M: 1.75
  };

  function xpForNextLevel(level) {
    const safeLv = Math.max(1, Number(level) || 1);
    return Math.round(100 * Math.pow(safeLv, 1.35));
  }

  function computeHeroStats(baseStats, level, rarity, rankStars, gearSetCount) {
    const mult = RARITY_MULTIPLIERS[rarity] || 1.0;
    const lvFactor = 1 + (Math.max(1, level) - 1) * 0.08;
    const rankFactor = 1 + (Math.max(1, rankStars) - 1) * 0.12;
    const gearBonus = (gearSetCount || 0) >= 4 ? 1.15 : 1.0;
    const scale = mult * lvFactor * rankFactor * gearBonus;

    return {
      hp: Math.round((baseStats.hp || 500) * scale),
      atk: Math.round((baseStats.atk || 60) * scale),
      def: Math.round((baseStats.def || 50) * scale),
      spd: Math.round((baseStats.spd || 100) * (1 + (Math.max(1, rankStars) - 1) * 0.03))
    };
  }

  root.StatsCurves = {
    RARITY_MULTIPLIERS,
    xpForNextLevel,
    computeHeroStats
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
