(function (global) {
  "use strict";

  const RARITY_CONFIG = {
    commun: { label: "Commun", startStars: 1, maxStars: 3, maxLevelByStar: { 1: 10, 2: 20, 3: 30 } },
    rare: { label: "Rare", startStars: 3, maxStars: 4, maxLevelByStar: { 3: 30, 4: 40 } },
    epique: { label: "Épique", startStars: 4, maxStars: 5, maxLevelByStar: { 4: 40, 5: 50 } },
    legendaire: { label: "Légendaire", startStars: 5, maxStars: 6, maxLevelByStar: { 5: 50, 6: 60 } },
    mythique: { label: "Mythique", startStars: 6, maxStars: 6, maxLevelByStar: { 6: 60 } }
  };

  const RANK_MULTIPLIER = {
    1: 1.0,
    2: 1.45,
    3: 2.1,
    4: 3.0,
    5: 4.2,
    6: 5.8
  };

  const LEVEL_SLOPE = {
    hp: 0.45,
    atk: 0.42,
    def: 0.42,
    spd: 0.06,
    critRate: 0.0,
    critDmg: 0.0,
    acc: 0.15,
    res: 0.15
  };

  const SET_2PC_BONUS = 0.15;
  const GEAR_MAX_LEVEL = 12;
  const GEAR_SUBSTAT_STEP = 3;

  function getMaxLevelForRank(rarity, stars) {
    const cfg = RARITY_CONFIG[rarity];
    if (!cfg) throw new Error(`Rareté inconnue: ${rarity}`);
    return cfg.maxLevelByStar[stars] || 10;
  }

  function computeBaseStats(templateBaseStats, rarity, stars, level) {
    const maxLvl = getMaxLevelForRank(rarity, stars);
    const clampedLvl = Math.max(1, Math.min(level, maxLvl));
    const rankMult = RANK_MULTIPLIER[stars] || 1.0;
    const progress = maxLvl <= 1 ? 0 : (clampedLvl - 1) / (maxLvl - 1);
    const curveFactor = Math.pow(progress, 1.15);

    const calcMain = (baseVal, slope) =>
      Math.max(1, Math.round(baseVal * rankMult * (1 + slope * curveFactor)));

    return {
      hp: calcMain(templateBaseStats.hp, LEVEL_SLOPE.hp),
      atk: calcMain(templateBaseStats.atk, LEVEL_SLOPE.atk),
      def: calcMain(templateBaseStats.def, LEVEL_SLOPE.def),
      spd: Math.max(1, Math.round(templateBaseStats.spd + LEVEL_SLOPE.spd * curveFactor * 10)),
      critRate: Number((templateBaseStats.critRate || 15).toFixed(1)),
      critDmg: Number((templateBaseStats.critDmg || 150).toFixed(1)),
      acc: Math.max(0, Math.round((templateBaseStats.acc || 0) + LEVEL_SLOPE.acc * curveFactor * 40)),
      res: Math.max(0, Math.round((templateBaseStats.res || 0) + LEVEL_SLOPE.res * curveFactor * 40))
    };
  }

  function computeGearPieceValues(piece) {
    const lvl = Math.max(0, Math.min(piece.level || 0, GEAR_MAX_LEVEL));
    const rankFactor = 1 + ((piece.stars || 1) - 1) * 0.25;
    const levelMult = 1 + lvl * 0.12;
    const mainValue = Math.round((piece.mainBase || 10) * rankFactor * levelMult);

    const unlockedSubCount = Math.min(
      4,
      (piece.initialSubCount || 0) + Math.floor(lvl / GEAR_SUBSTAT_STEP)
    );
    const activeSubstats = (piece.substats || []).slice(0, unlockedSubCount).map((sub) => {
      const upgrades = Math.floor(lvl / GEAR_SUBSTAT_STEP);
      const val = Number((sub.base + upgrades * sub.step).toFixed(1));
      return { stat: sub.stat, value: val };
    });

    return {
      mainStat: piece.mainStat,
      mainValue,
      activeSubstats,
      twoHandBonus: piece.twoHandBonus || null,
      setId: piece.setId || null
    };
  }

  function computeFinalStats(templateBaseStats, rarity, stars, level, equippedPiecesMap = {}) {
    const baseStats = computeBaseStats(templateBaseStats, rarity, stars, level);

    const setCounts = {};
    const slotOrder = ["Casque", "Armure", "Arme 1", "Arme 2", "Relique 1", "Relique 2"];
    const seenTwoHandIds = new Set();
    const evaluatedPieces = [];

    for (const slot of slotOrder) {
      const piece = equippedPiecesMap[slot];
      if (!piece) continue;
      if (piece.isTwoHanded) {
        if (seenTwoHandIds.has(piece.uid)) continue;
        seenTwoHandIds.add(piece.uid);
      }
      evaluatedPieces.push(computeGearPieceValues(piece));
      if (piece.setId) {
        setCounts[piece.setId] = (setCounts[piece.setId] || 0) + 1;
      }
    }

    const setBonusPctByStat = {
      hp: 0,
      atk: 0,
      def: 0,
      spd: 0,
      critRate: 0,
      critDmg: 0,
      acc: 0,
      res: 0
    };

    for (const [setId, count] of Object.entries(setCounts)) {
      const pairs = Math.floor(count / 2);
      if (pairs > 0 && setId in setBonusPctByStat) {
        setBonusPctByStat[setId] += pairs * SET_2PC_BONUS * 100;
      }
    }

    const gearFlatByStat = {
      hp: 0,
      atk: 0,
      def: 0,
      spd: 0,
      critRate: 0,
      critDmg: 0,
      acc: 0,
      res: 0
    };

    let twoHandAtkPct = 0;
    let twoHandCritRatePct = 0;
    let twoHandCritDmgPct = 0;
    let twoHandDefPenaltyPct = 0;

    for (const ev of evaluatedPieces) {
      if (ev.mainStat && ev.mainStat in gearFlatByStat) {
        gearFlatByStat[ev.mainStat] += ev.mainValue;
      }
      for (const s of ev.activeSubstats) {
        if (s.stat in gearFlatByStat) {
          gearFlatByStat[s.stat] += s.value;
        }
      }
      if (ev.twoHandBonus) {
        twoHandAtkPct += ev.twoHandBonus.atkPct || 0;
        twoHandCritRatePct += ev.twoHandBonus.critRatePct || 0;
        twoHandCritDmgPct += ev.twoHandBonus.critDmgPct || 0;
        twoHandDefPenaltyPct += ev.twoHandBonus.defPenaltyPct || 0;
      }
    }

    const hpAfterSet = baseStats.hp * (1 + setBonusPctByStat.hp / 100);
    const atkAfterSet = baseStats.atk * (1 + setBonusPctByStat.atk / 100);
    const defAfterSet = baseStats.def * (1 + setBonusPctByStat.def / 100);
    const spdAfterSet = baseStats.spd * (1 + setBonusPctByStat.spd / 100);

    const finalAtk = Math.max(
      1,
      Math.round((atkAfterSet + gearFlatByStat.atk) * (1 + twoHandAtkPct / 100))
    );
    const finalDef = Math.max(
      0,
      Math.round(
        (defAfterSet + gearFlatByStat.def) * (1 - Math.min(0.9, twoHandDefPenaltyPct / 100))
      )
    );

    return {
      hp: Math.max(1, Math.round(hpAfterSet + gearFlatByStat.hp)),
      atk: finalAtk,
      def: finalDef,
      spd: Math.max(1, Math.round(spdAfterSet + gearFlatByStat.spd)),
      critRate: Number(
        Math.min(100, baseStats.critRate + gearFlatByStat.critRate + setBonusPctByStat.critRate + twoHandCritRatePct).toFixed(1)
      ),
      critDmg: Number(
        (baseStats.critDmg + gearFlatByStat.critDmg + setBonusPctByStat.critDmg + twoHandCritDmgPct).toFixed(1)
      ),
      acc: Math.max(0, Math.round(baseStats.acc + gearFlatByStat.acc + setBonusPctByStat.acc)),
      res: Math.max(0, Math.round(baseStats.res + gearFlatByStat.res + setBonusPctByStat.res))
    };
  }

  global.StatsCurves = {
    RARITY_CONFIG,
    RANK_MULTIPLIER,
    SET_2PC_BONUS,
    GEAR_MAX_LEVEL,
    GEAR_SUBSTAT_STEP,
    getMaxLevelForRank,
    computeBaseStats,
    computeGearPieceValues,
    computeFinalStats
  };
})(window);
