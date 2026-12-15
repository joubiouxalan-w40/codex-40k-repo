(function (root) {
  const { HEROES, SKILL_TIERS, SHARD_POOL } = root.GameData;
  const { xpForNextLevel, computeHeroStats } = root.StatsCurves;

  function findHeroDef(heroId) {
    return HEROES.find((h) => h.id === heroId) || null;
  }

  function runSkirmish(state, reserveCost = 12) {
    const next = JSON.parse(JSON.stringify(state));
    if (next.tacticalReserves < reserveCost) {
      return { ok: false, state: next, message: "Réserves tactiques insuffisantes." };
    }

    next.tacticalReserves -= reserveCost;
    next.battleCount += 1;
    next.adamantium += 25;

    const xpGain = 55;
    const logs = [`Escarmouche #${next.battleCount} remportée (+25 Adamantium, +${xpGain} EXP).`];

    for (const heroId of next.squad) {
      const inst = next.ownedHeroes[heroId];
      const def = findHeroDef(heroId);
      if (!inst || !def) continue;

      inst.xp += xpGain;
      while (inst.xp >= xpForNextLevel(inst.level)) {
        inst.xp -= xpForNextLevel(inst.level);
        inst.level += 1;
        logs.push(`${def.name} passe niveau ${inst.level} !`);
      }
    }

    next.lastLog = logs.concat(next.lastLog).slice(0, 12);
    return { ok: true, state: next, message: logs[0] };
  }

  function upgradeGearPiece(state, heroId, cost = 30) {
    const next = JSON.parse(JSON.stringify(state));
    const inst = next.ownedHeroes[heroId];
    if (!inst) {
      return { ok: false, state: next, message: "Héros non possédé." };
    }
    if (inst.gearPieces >= 4) {
      return { ok: false, state: next, message: "Set complet (4/4 pièces, +15% stats actif)." };
    }
    if (next.adamantium < cost) {
      return { ok: false, state: next, message: "Adamantium insuffisant." };
    }

    next.adamantium -= cost;
    inst.gearPieces += 1;
    const msg = `Pièce d'équipement installée (${inst.gearPieces}/4).`;
    next.lastLog = [msg].concat(next.lastLog).slice(0, 12);
    return { ok: true, state: next, message: msg };
  }

  function applyBook(state, heroId, bookTier) {
    const next = JSON.parse(JSON.stringify(state));
    const inst = next.ownedHeroes[heroId];
    const count = next.books[bookTier] || 0;
    if (!inst) {
      return { ok: false, state: next, message: "Héros non possédé." };
    }
    if (count <= 0) {
      return { ok: false, state: next, message: `Aucun livre +${bookTier} disponible.` };
    }
    if (inst.skillTier >= SKILL_TIERS.length - 1) {
      return { ok: false, state: next, message: "Compétence déjà au palier Absolu." };
    }

    next.books[bookTier] = count - 1;
    inst.skillTier += 1;
    const msg = `Instruction +${bookTier} appliquée → ${SKILL_TIERS[inst.skillTier]}.`;
    next.lastLog = [msg].concat(next.lastLog).slice(0, 12);
    return { ok: true, state: next, message: msg };
  }

  function summonHero(state, shardType, rngFn = Math.random) {
    const next = JSON.parse(JSON.stringify(state));
    const safeType = SHARD_POOL.includes(shardType) ? shardType : "C";
    const available = next.shards[safeType] || 0;
    if (available <= 0) {
      return { ok: false, state: next, message: `Aucun éclat ${safeType} disponible.` };
    }

    next.shards[safeType] = available - 1;
    const candidates = HEROES.filter((h) => h.rarity === safeType);
    const pool = candidates.length > 0 ? candidates : HEROES;
    const idx = Math.floor(Math.max(0, Math.min(0.999999, rngFn())) * pool.length);
    const picked = pool[idx];

    if (!next.ownedHeroes[picked.id]) {
      next.ownedHeroes[picked.id] = { level: 1, xp: 0, rankStars: 1, skillTier: 0, gearPieces: 0 };
      if (next.squad.length < 4) {
        next.squad.push(picked.id);
      }
      const msg = `Nouvelle recrue : ${picked.name} (${picked.rarity}) !`;
      next.lastLog = [msg].concat(next.lastLog).slice(0, 12);
      return { ok: true, state: next, message: msg, hero: picked };
    }

    next.adamantium += 20;
    const msg = `Doublon ${picked.name} converti en +20 Adamantium.`;
    next.lastLog = [msg].concat(next.lastLog).slice(0, 12);
    return { ok: true, state: next, message: msg, hero: picked };
  }

  function getHeroEffectiveStats(heroId, inst) {
    const def = findHeroDef(heroId);
    if (!def || !inst) return { hp: 0, atk: 0, def: 0, spd: 0 };
    return computeHeroStats(def.base, inst.level, def.rarity, inst.rankStars, inst.gearPieces);
  }

  root.GameEngine = {
    findHeroDef,
    runSkirmish,
    upgradeGearPiece,
    applyBook,
    summonHero,
    getHeroEffectiveStats
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
