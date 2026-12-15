(function (root) {
  const { HEROES, SKILL_TIERS, SHARD_POOL, SHARD_CONFIG, MAX_SQUAD_SIZE, FACTIONS } = root.GameData;
  const { xpForNextLevel, computeHeroStats } = root.StatsCurves;

  function pushLog(state, message) {
    state.lastLog = [message].concat(state.lastLog || []).slice(0, 15);
  }

  function findHeroDef(heroId) {
    return HEROES.find((h) => h.id === heroId) || null;
  }

  function createHeroInstance() {
    return { level: 1, xp: 0, rankStars: 1, skillTier: 0, gearPieces: 0, copies: 1 };
  }

  function getSquadValidation(state, squadIds = null, lockedFaction = null) {
    const list = Array.isArray(squadIds) ? squadIds : (state.squad || []);
    const reqFaction = lockedFaction !== undefined ? lockedFaction : (state.lockedFaction || null);

    if (list.length === 0) {
      return { valid: false, reason: "Escouade vide : ajoutez au moins 1 unité." };
    }
    if (list.length > MAX_SQUAD_SIZE) {
      return { valid: false, reason: `Escouade limitée à ${MAX_SQUAD_SIZE} unités.` };
    }
    for (const id of list) {
      if (!state.ownedHeroes || !state.ownedHeroes[id]) {
        return { valid: false, reason: `Unité ${id} absente des effectifs.` };
      }
      if (reqFaction) {
        const def = findHeroDef(id);
        if (!def || def.faction !== reqFaction) {
          const fName = FACTIONS[reqFaction] || reqFaction;
          return { valid: false, reason: `Déploiement verrouillé : faction ${fName} requise.` };
        }
      }
    }
    return { valid: true, reason: "Escouade valide." };
  }

  function setLockedFaction(state, factionCode) {
    const next = JSON.parse(JSON.stringify(state));
    const target = factionCode && FACTIONS[factionCode] ? factionCode : null;

    if (!target) {
      next.lockedFaction = null;
      const msg = "Verrouillage de faction retiré (toutes factions autorisées).";
      pushLog(next, msg);
      return { ok: true, state: next, message: msg };
    }

    const filteredSquad = (next.squad || []).filter((id) => {
      const def = findHeroDef(id);
      return def && def.faction === target;
    });

    if (filteredSquad.length === 0) {
      const compatible = Object.keys(next.ownedHeroes || {}).find((id) => {
        const def = findHeroDef(id);
        return def && def.faction === target;
      });
      if (compatible) {
        filteredSquad.push(compatible);
      }
    }

    next.lockedFaction = target;
    next.squad = filteredSquad;
    const fName = FACTIONS[target] || target;
    const msg = `Faction verrouillée sur ${fName} (${next.squad.length}/${MAX_SQUAD_SIZE} déployés).`;
    pushLog(next, msg);
    return { ok: true, state: next, message: msg };
  }

  function toggleHeroInSquad(state, heroId) {
    const next = JSON.parse(JSON.stringify(state));
    const def = findHeroDef(heroId);
    const inst = next.ownedHeroes[heroId];
    if (!def || !inst) {
      return { ok: false, state: next, message: "Héros introuvable dans vos effectifs." };
    }

    next.squad = next.squad || [];
    const idx = next.squad.indexOf(heroId);

    if (idx !== -1) {
      if (next.squad.length <= 1) {
        return { ok: false, state: next, message: "Au moins 1 unité doit rester dans l'escouade." };
      }
      next.squad.splice(idx, 1);
      const msg = `${def.name} retiré de l'escouade.`;
      pushLog(next, msg);
      return { ok: true, state: next, message: msg };
    }

    if (next.squad.length >= MAX_SQUAD_SIZE) {
      return { ok: false, state: next, message: `Escouade complète (${MAX_SQUAD_SIZE}/${MAX_SQUAD_SIZE} max).` };
    }

    if (next.lockedFaction && def.faction !== next.lockedFaction) {
      const fName = FACTIONS[next.lockedFaction] || next.lockedFaction;
      return { ok: false, state: next, message: `Verrouillage actif : ${def.name} n'est pas de la faction ${fName}.` };
    }

    next.squad.push(heroId);
    const msg = `${def.name} déployé dans l'escouade (${next.squad.length}/${MAX_SQUAD_SIZE}).`;
    pushLog(next, msg);
    return { ok: true, state: next, message: msg };
  }

  function runSkirmish(state, reserveCost = 12) {
    const next = JSON.parse(JSON.stringify(state));
    const check = getSquadValidation(next);
    if (!check.valid) {
      return { ok: false, state: next, message: check.reason };
    }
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

    next.lastLog = logs.concat(next.lastLog || []).slice(0, 15);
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
    pushLog(next, msg);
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
    pushLog(next, msg);
    return { ok: true, state: next, message: msg };
  }

  function resolveRarityForShard(shardType, roll) {
    const r = Math.max(0, Math.min(0.999999, Number(roll)));
    if (shardType === "P") {
      if (r < 0.75) return "P";
      if (r < 0.95) return "V";
      return "B";
    }
    if (shardType === "V") {
      if (r < 0.25) return "P";
      if (r < 0.85) return "V";
      return "B";
    }
    if (shardType === "B") {
      if (r < 0.12) return "V";
      if (r < 0.85) return "B";
      return "C";
    }
    if (r < 0.82) return "C";
    return "B";
  }

  function summonHero(state, shardType, rngFn = Math.random) {
    const next = JSON.parse(JSON.stringify(state));
    const safeType = SHARD_POOL.includes(shardType) ? shardType : "C";
    const cfg = SHARD_CONFIG[safeType] || SHARD_CONFIG.C;
    const available = next.shards[safeType] || 0;

    if (available <= 0) {
      return { ok: false, state: next, message: `Aucun éclat ${safeType} disponible.` };
    }

    next.shards[safeType] = available - 1;

    const rRarity = Math.max(0, Math.min(0.999999, rngFn()));
    const rPick = Math.max(0, Math.min(0.999999, rngFn()));
    const targetRarity = resolveRarityForShard(safeType, rRarity);

    let candidates = HEROES.filter((h) => h.rarity === targetRarity);
    if (candidates.length === 0) {
      candidates = HEROES;
    }
    const idx = Math.floor(rPick * candidates.length);
    const picked = candidates[idx];

    const alreadyOwned = Boolean(next.ownedHeroes[picked.id]);
    let autoDeployed = false;
    let msg = "";

    if (!alreadyOwned) {
      next.ownedHeroes[picked.id] = createHeroInstance();
      const canDeployByFaction = !next.lockedFaction || picked.faction === next.lockedFaction;
      if (next.squad.length < MAX_SQUAD_SIZE && canDeployByFaction) {
        next.squad.push(picked.id);
        autoDeployed = true;
      }
      msg = `Nouvelle recrue [${picked.rarity}] : ${picked.name}${autoDeployed ? " (déployé)" : ""} !`;
    } else {
      const inst = next.ownedHeroes[picked.id];
      inst.copies = (inst.copies || 1) + 1;
      const bonusAdam = cfg.duplicateAdamantium;
      next.adamantium += bonusAdam;
      msg = `Doublon ${picked.name} [${picked.rarity}] → +${bonusAdam} Adamantium.`;
    }

    next.lastSummon = {
      shardType: safeType,
      heroId: picked.id,
      name: picked.name,
      faction: picked.faction,
      rarity: picked.rarity,
      isNew: !alreadyOwned,
      autoDeployed,
      message: msg
    };

    pushLog(next, msg);
    return {
      ok: true,
      state: next,
      message: msg,
      hero: picked,
      isNew: !alreadyOwned
    };
  }

  function getHeroEffectiveStats(heroId, inst) {
    const def = findHeroDef(heroId);
    if (!def || !inst) return { hp: 0, atk: 0, def: 0, spd: 0 };
    return computeHeroStats(def.base, inst.level, def.rarity, inst.rankStars, inst.gearPieces);
  }

  root.GameEngine = {
    findHeroDef,
    getSquadValidation,
    setLockedFaction,
    toggleHeroInSquad,
    runSkirmish,
    upgradeGearPiece,
    applyBook,
    resolveRarityForShard,
    summonHero,
    getHeroEffectiveStats
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
