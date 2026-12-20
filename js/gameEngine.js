(function (root) {
  const {
    HEROES,
    SKILL_TIERS,
    SHARD_POOL,
    DUPLICATE_ADAMANTIUM_BY_RARITY,
    MAX_SQUAD_SIZE,
    FACTIONS
  } = root.GameData;
  const { xpForNextLevel, computeHeroStats } = root.StatsCurves;

  function cloneState(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function pushLog(state, message) {
    state.lastLog = [message].concat(state.lastLog || []).slice(0, 15);
  }

  function findHeroDef(heroId) {
    return HEROES.find((h) => h.id === heroId) || null;
  }

  function createHeroInstance() {
    return { level: 1, xp: 0, rankStars: 1, skillTier: 0, gearPieces: 0 };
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
      const bonusAdam = DUPLICATE_ADAMANTIUM_BY_RARITY[picked.rarity] || 20;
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


  const GEAR_SLOTS = [
    { key: "arme1", label: "Arme 1", stat: "ATQ", slotClass: "slot-top-l" },
    { key: "arme2", label: "Arme 2", stat: "CRIT", slotClass: "slot-mid-l" },
    { key: "armure", label: "Armure", stat: "PV/DEF", slotClass: "slot-bot-l" },
    { key: "relique1", label: "Relique 1", stat: "VIT", slotClass: "slot-top-r" },
    { key: "relique2", label: "Relique 2", stat: "SET", slotClass: "slot-bot-r" }
  ];

  function ensureGearInventory(state) {
    if (!state.gearInventory || !Array.isArray(state.gearInventory) || state.gearInventory.length === 0) {
      state.gearInventory = [
        { id: "g-a1-1", name: "Bolter Sanctifié", slot: "arme1", rarity: "B", level: 1, mainStat: "ATQ", mainVal: 42, subStat: "Taux Crit. +3.5%" },
        { id: "g-a1-2", name: "Carabine Plasma", slot: "arme1", rarity: "V", level: 1, mainStat: "ATQ", mainVal: 68, subStat: "Dégâts Crit. +7.0%" },
        { id: "g-a2-1", name: "Épée Tronçonneuse", slot: "arme2", rarity: "C", level: 1, mainStat: "CRIT", mainVal: 6, subStat: "ATQ +18" },
        { id: "g-a2-2", name: "Gantelet Énergétique", slot: "arme2", rarity: "P", level: 1, mainStat: "CRIT", mainVal: 14, subStat: "Dégâts Crit. +12%" },
        { id: "g-ar-1", name: "Armure Céramite", slot: "armure", rarity: "B", level: 1, mainStat: "PV/DEF", mainVal: 140, subStat: "DEF +16" },
        { id: "g-ar-2", name: "Cuirasse d'Égide", slot: "armure", rarity: "V", level: 1, mainStat: "PV/DEF", mainVal: 235, subStat: "PV +180" },
        { id: "g-r1-1", name: "Sceau de Pureté", slot: "relique1", rarity: "C", level: 1, mainStat: "VIT", mainVal: 4, subStat: "Résistance +4%" },
        { id: "g-r1-2", name: "Boussole du Warp", slot: "relique1", rarity: "V", level: 1, mainStat: "VIT", mainVal: 9, subStat: "Précision +6%" },
        { id: "g-r2-1", name: "Codex Relique", slot: "relique2", rarity: "B", level: 1, mainStat: "SET", mainVal: 5, subStat: "DEF % +4.5%" },
        { id: "g-r2-2", name: "Cœur d'Adamantium", slot: "relique2", rarity: "P", level: 1, mainStat: "SET", mainVal: 12, subStat: "ATQ % +9.5%" }
      ];
    }
    return state.gearInventory;
  }

  function ensureHeroSlots(inst) {
    if (!inst.equippedGear || typeof inst.equippedGear !== "object") {
      inst.equippedGear = {
        arme1: null,
        arme2: null,
        armure: null,
        relique1: null,
        relique2: null
      };
    }
    return inst.equippedGear;
  }

  function equipGearItem(state, heroId, slotKey, gearId) {
    const next = cloneState(state);
    ensureGearInventory(next);
    const inst = next.ownedHeroes[heroId];
    if (!inst) return { ok: false, state: next, reason: "Unité introuvable" };
    const slots = ensureHeroSlots(inst);
    const item = next.gearInventory.find((g) => g.id === gearId);
    if (!item) return { ok: false, state: next, reason: "Équipement introuvable" };
    if (item.slot !== slotKey) return { ok: false, state: next, reason: "Slot incompatible" };

    // Unequip if already on another hero
    Object.keys(next.ownedHeroes).forEach((hid) => {
      const hSlots = ensureHeroSlots(next.ownedHeroes[hid]);
      Object.keys(hSlots).forEach((sk) => {
        if (hSlots[sk] === gearId) hSlots[sk] = null;
      });
    });

    slots[slotKey] = gearId;
    const equippedCount = Object.values(slots).filter(Boolean).length;
    inst.gearPieces = Math.min(4, equippedCount);
    const def = findHeroDef(heroId);
    next.lastLog = [`[Arsenal] ${item.name} équipé sur ${def ? def.name : heroId} (${slotKey}).`].concat((next.lastLog || []).slice(0, 14));
    return { ok: true, state: next };
  }

  function unequipGearItem(state, heroId, slotKey) {
    const next = cloneState(state);
    const inst = next.ownedHeroes[heroId];
    if (!inst) return { ok: false, state: next };
    const slots = ensureHeroSlots(inst);
    const prevId = slots[slotKey];
    slots[slotKey] = null;
    const equippedCount = Object.values(slots).filter(Boolean).length;
    inst.gearPieces = Math.min(4, equippedCount);
    const item = (next.gearInventory || []).find((g) => g.id === prevId);
    const def = findHeroDef(heroId);
    if (item) {
      next.lastLog = [`[Arsenal] ${item.name} retiré de ${def ? def.name : heroId} (${slotKey}).`].concat((next.lastLog || []).slice(0, 14));
    }
    return { ok: true, state: next };
  }

  function upgradeInventoryGear(state, gearId, cost = 30) {
    const next = cloneState(state);
    ensureGearInventory(next);
    const item = next.gearInventory.find((g) => g.id === gearId);
    if (!item) return { ok: false, state: next, reason: "Équipement introuvable" };
    if ((next.adamantium || 0) < cost) return { ok: false, state: next, reason: "Adamantium insuffisant" };
    if ((item.level || 1) >= 16) return { ok: false, state: next, reason: "Niveau max 16 atteint" };

    next.adamantium -= cost;
    item.level = (item.level || 1) + 1;
    if (item.level > 16) item.level = 16;
    const gainFactor = 1.12;
    item.mainVal = Math.round((item.mainVal || 10) * gainFactor);
    next.lastLog = [`[Forge] ${item.name} amélioré au niveau ${item.level} (-${cost} Adamantium).`].concat((next.lastLog || []).slice(0, 14));
    return { ok: true, state: next };
  }


  function getHeroEffectiveStatsWithInventory(heroId, inst, inventory) {
    const def = findHeroDef(heroId);
    if (!def) return { hp: 0, atk: 0, def: 0, spd: 0 };
    const safeInst = inst || createHeroInstance();
    const base = computeHeroStats(def.base, safeInst.level, def.rarity, safeInst.rankStars, safeInst.gearPieces);
    let slotHp = 0, slotAtk = 0, slotDef = 0, slotSpd = 0;
    if (safeInst.equippedGear && Array.isArray(inventory)) {
      Object.values(safeInst.equippedGear).forEach((gid) => {
        const it = inventory.find((x) => x.id === gid);
        if (!it) return;
        if (it.mainStat === "ATQ") slotAtk += it.mainVal || 0;
        else if (it.mainStat === "CRIT") slotAtk += (it.mainVal || 0) * 3;
        else if (it.mainStat === "PV/DEF") { slotHp += it.mainVal || 0; slotDef += Math.round((it.mainVal || 0) * 0.15); }
        else if (it.mainStat === "VIT") slotSpd += it.mainVal || 0;
        else if (it.mainStat === "SET") { slotAtk += (it.mainVal || 0) * 2; slotDef += (it.mainVal || 0) * 2; }
      });
    }
    return {
      hp: base.hp + slotHp,
      atk: base.atk + slotAtk,
      def: base.def + slotDef,
      spd: base.spd + slotSpd
    };
  }


  function ensureHeroSkillLevels(state, heroId) {
    if (!state.skillLevels || typeof state.skillLevels !== "object") {
      state.skillLevels = {};
    }
    if (!state.skillLevels[heroId]) {
      state.skillLevels[heroId] = { active: 1, passive: 1, ultimate: 1 };
    } else if (typeof state.skillLevels[heroId].ultimate !== "number") {
      state.skillLevels[heroId].ultimate = 1;
    }
    return state.skillLevels[heroId];
  }

  function getSkillMaxLevel(heroId, skillId) {
    const def = findHeroDef(heroId);
    const sk = (def && Array.isArray(def.skills)) ? def.skills.find((s) => s.id === skillId) : null;
    if (sk && sk.maxLv) return sk.maxLv;
    if (skillId === "ultimate") return 5;
    if (skillId === "passive") return 6;
    return 8;
  }

  function getSkillUpgradeCost(currentLv, skillId = "active") {
    const lv = Math.max(1, Number(currentLv) || 1);
    const factor = skillId === "ultimate" ? 1.45 : (skillId === "passive" ? 1.15 : 1.0);
    const tdCost = Math.round(lv * 30 * factor);
    const bookTier = skillId === "ultimate" ? (lv >= 3 ? 3 : 2) : (lv >= 5 ? 2 : 1);
    const bookCount = skillId === "ultimate" && lv >= 4 ? 2 : 1;
    return {
      tacticalData: tdCost,
      bookTier,
      bookCount
    };
  }

  function computeSkillEffect(heroId, skillId, lv) {
    const def = findHeroDef(heroId);
    const skills = (def && Array.isArray(def.skills)) ? def.skills : [];
    const sk = skills.find((s) => s.id === skillId) || skills[0] || { baseMult: 120, cd: 3, kind: "Active", name: "Compétence", maxLv: 8 };
    const maxLv = sk.maxLv || getSkillMaxLevel(heroId, skillId);
    const safeLv = Math.max(1, Math.min(maxLv, Number(lv) || 1));
    const stepGain = skillId === "ultimate" ? 0.18 : (skillId === "passive" ? 0.12 : 0.14);
    const mult = Math.round((sk.baseMult || 120) * (1 + (safeLv - 1) * stepGain));
    const cd = sk.cd > 0 ? Math.max(1, sk.cd - Math.floor((safeLv - 1) / 3)) : 0;
    return {
      id: sk.id,
      kind: sk.kind,
      name: sk.name,
      level: safeLv,
      maxLv,
      mult,
      cd,
      desc: sk.desc
    };
  }

  function getHeroSkillMasteryBonus(state, heroId) {
    const map = ensureHeroSkillLevels(state, heroId);
    const totalLv = (map.active || 1) + (map.passive || 1) + (map.ultimate || 1);
    const bonusPct = Math.max(0, (totalLv - 3) * 2);
    return { totalLv, bonusPct };
  }

  function upgradeHeroSkill(state, heroId, skillId) {
    const next = cloneState(state);
    if (!next.ownedHeroes || !next.ownedHeroes[heroId]) {
      return { ok: false, state: next, message: "Unité non recrutée." };
    }
    const skKey = (skillId === "passive" || skillId === "ultimate") ? skillId : "active";
    const map = ensureHeroSkillLevels(next, heroId);
    const curLv = map[skKey] || 1;
    const maxLv = getSkillMaxLevel(heroId, skKey);
    if (curLv >= maxLv) {
      return { ok: false, state: next, message: `Compétence au niveau maximum (${maxLv}/${maxLv}).` };
    }
    const cost = getSkillUpgradeCost(curLv, skKey);
    const td = next.tacticalData || 0;
    const books = next.books || {};
    const bookCnt = books[cost.bookTier] || 0;
    if (td < cost.tacticalData) {
      return { ok: false, state: next, message: `Données tactiques insuffisantes (${cost.tacticalData} requis).` };
    }
    if (bookCnt < cost.bookCount) {
      return { ok: false, state: next, message: `Livre +${cost.bookTier} manquant.` };
    }
    next.tacticalData = td - cost.tacticalData;
    next.books[cost.bookTier] = bookCnt - cost.bookCount;
    map[skKey] = curLv + 1;
    const def = findHeroDef(heroId);
    const eff = computeSkillEffect(heroId, skKey, map[skKey]);
    const mastery = getHeroSkillMasteryBonus(next, heroId);
    const msg = `[Instruction] ${def ? def.name : heroId} — ${eff.name} (${eff.kind}) Niv.${eff.level}/${eff.maxLv} (${eff.mult}% · Maîtrise +${mastery.bonusPct}%).`;
    pushLog(next, msg);
    return { ok: true, state: next, message: msg };
  }

  function synthesizeTacticalData(state, amount = 60, adamCost = 30) {
    const next = cloneState(state);
    if ((next.adamantium || 0) < adamCost) {
      return { ok: false, state: next, message: `Adamantium insuffisant (${adamCost} requis).` };
    }
    next.adamantium -= adamCost;
    next.tacticalData = (next.tacticalData || 0) + amount;
    const msg = `[Codex] +${amount} Données tactiques synthétisées (-${adamCost} Adamantium).`;
    pushLog(next, msg);
    return { ok: true, state: next, message: msg };
  }

  function getHeroEffectiveStats(heroId, inst) {
    const def = findHeroDef(heroId);
    if (!def) return { hp: 0, atk: 0, def: 0, spd: 0 };
    const safeInst = inst || createHeroInstance();
    return computeHeroStats(def.base, safeInst.level, def.rarity, safeInst.rankStars, safeInst.gearPieces);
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
    getHeroEffectiveStats,
    getHeroEffectiveStatsWithInventory,
    GEAR_SLOTS,
    ensureGearInventory,
    ensureHeroSlots,
    equipGearItem,
    unequipGearItem,
    upgradeInventoryGear,
    ensureHeroSkillLevels,
    getSkillUpgradeCost,
    computeSkillEffect,
    upgradeHeroSkill,
    synthesizeTacticalData,
    getSkillMaxLevel,
    getHeroSkillMasteryBonus
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
