(function (global) {
  "use strict";

  const STORAGE_KEY = "codex_40k_save_v0_1";

  function createInitialState(now = Date.now()) {
    const ownedHeroes = {
      conscrit_gi: { templateId: "conscrit_gi", stars: 1, level: 1, exp: 0, skillLevels: { a1: 0, a2: 0, a3: 0 }, gear: {} },
      sergent_cadien: { templateId: "sergent_cadien", stars: 3, level: 1, exp: 0, skillLevels: { a1: 0, a2: 0, a3: 0 }, gear: {} }
    };

    const inventoryGear = {};
    for (const g of global.GameData.STARTER_GEAR) {
      inventoryGear[g.uid] = { ...g };
    }

    return {
      commandRank: 1,
      tacticalReserves: 100,
      lastSaveTimestamp: now,
      adamantium: 150,
      books: { frag: 3, coded: 1, sanctified: 1 },
      shards: { cendre: 2, cobalt: 1, warp: 0, prisme: 0 },
      croisadeStage: 1,
      ownedHeroes,
      inventoryGear
    };
  }

  function applyOfflineReservesRegen(state, now = Date.now()) {
    const cfg = global.GameData.TACTICAL_RESERVES_CONFIG;
    const elapsed = Math.max(0, now - (state.lastSaveTimestamp || now));
    const gained = Math.floor(elapsed / cfg.regenIntervalMs);
    if (gained > 0 && state.tacticalReserves < cfg.max) {
      state.tacticalReserves = Math.min(cfg.max, state.tacticalReserves + gained);
    }
    state.lastSaveTimestamp = now;
    return state;
  }

  function saveState(state, now = Date.now()) {
    state.lastSaveTimestamp = now;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function loadState(now = Date.now()) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createInitialState(now);
        saveState(fresh, now);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const hydrated = applyOfflineReservesRegen(parsed, now);
      saveState(hydrated, now);
      return hydrated;
    } catch (_) {
      const fallback = createInitialState(now);
      return fallback;
    }
  }

  function getHeroTemplate(templateId) {
    return global.GameData.HERO_TEMPLATES.find((h) => h.id === templateId) || null;
  }

  function getComputedHeroStats(heroState) {
    const tpl = getHeroTemplate(heroState.templateId);
    if (!tpl) throw new Error(`Template héros introuvable: ${heroState.templateId}`);
    return global.StatsCurves.computeFinalStats(
      tpl.baseStats,
      tpl.rarity,
      heroState.stars,
      heroState.level,
      heroState.gear || {}
    );
  }

  function rollDebuffChance(attackerAcc, targetRes) {
    const raw = 0.5 + (attackerAcc - targetRes) * 0.005;
    return Math.max(0.1, Math.min(0.95, raw));
  }

  function canApplyBuff(target) {
    return !target.debuffs.some((d) => d.id === "buff_block" && d.turns > 0);
  }

  function canApplyDebuff(target) {
    return !target.buffs.some((b) => b.id === "debuff_immune" && b.turns > 0);
  }

  function upgradeSkillWithBook(heroState, skillKey, bookId) {
    const book = global.GameData.TACTICAL_BOOKS[bookId];
    if (!book) throw new Error(`Livre inconnu: ${bookId}`);
    const currentLvl = heroState.skillLevels[skillKey] || 0;
    const maxTierIndex = global.GameData.SKILL_TIERS.length - 1;
    const nextLvl = Math.min(maxTierIndex, currentLvl + book.gain);
    const wastedLevels = Math.max(0, currentLvl + book.gain - maxTierIndex);
    heroState.skillLevels[skillKey] = nextLvl;
    return { newLevelIndex: nextLvl, tierName: global.GameData.SKILL_TIERS[nextLvl], wastedLevels };
  }

  function grantDeploymentExp(state, heroId, expAmount, fromDeploymentModule = true) {
    if (!fromDeploymentModule) {
      return { granted: 0, reason: "EXP réservée au module Déploiement" };
    }
    const hero = state.ownedHeroes[heroId];
    if (!hero) return { granted: 0, reason: "Héros non possédé" };

    const tpl = getHeroTemplate(hero.templateId);
    const maxLvl = global.StatsCurves.getMaxLevelForRank(tpl.rarity, hero.stars);
    hero.exp = (hero.exp || 0) + expAmount;

    let levelUps = 0;
    const expPerLevel = 50;
    while (hero.exp >= expPerLevel && hero.level < maxLvl) {
      hero.exp -= expPerLevel;
      hero.level += 1;
      levelUps += 1;
    }
    if (hero.level >= maxLvl) {
      hero.exp = 0;
    }
    return { granted: expAmount, levelUps, level: hero.level, maxLvl };
  }

  function upgradeGearWithAdamantium(state, gearUid) {
    const piece = state.inventoryGear[gearUid];
    if (!piece) return { ok: false, reason: "Pièce introuvable" };
    if (piece.level >= global.StatsCurves.GEAR_MAX_LEVEL) {
      return { ok: false, reason: "Niveau maximum (+12) atteint" };
    }
    const cost = 20 + piece.level * 15 + (piece.stars || 1) * 10;
    if (state.adamantium < cost) {
      return { ok: false, reason: `Adamantium insuffisant (${cost} requis)` };
    }
    state.adamantium -= cost;
    piece.level += 1;
    return { ok: true, cost, newLevel: piece.level };
  }

  function summonHero(state, shardId, rngFn = Math.random) {
    if ((state.shards[shardId] || 0) <= 0) {
      return { ok: false, reason: "Éclat insuffisant" };
    }
    const unowned = global.GameData.HERO_TEMPLATES.filter((t) => !state.ownedHeroes[t.id]);
    if (unowned.length === 0) {
      return { ok: false, reason: "Tous les personnages du roster v0.1 sont déjà acquis !" };
    }

    state.shards[shardId] -= 1;

    const poolByRarity = (rar) => unowned.filter((t) => t.rarity === rar);
    let candidatePool = unowned;

    const roll = rngFn();
    if (shardId === "cendre") {
      candidatePool = poolByRarity("commun").length ? poolByRarity("commun") : unowned;
    } else if (shardId === "cobalt") {
      const r = roll < 0.75 ? poolByRarity("rare") : poolByRarity("epique");
      if (r.length) candidatePool = r;
    } else if (shardId === "warp") {
      const r = roll < 0.7 ? poolByRarity("epique") : poolByRarity("legendaire");
      if (r.length) candidatePool = r;
    } else if (shardId === "prisme") {
      const r = roll < 0.65 ? poolByRarity("legendaire") : poolByRarity("mythique");
      if (r.length) candidatePool = r;
    }

    const chosen = candidatePool[Math.floor(rngFn() * candidatePool.length)];
    const startStars = global.StatsCurves.RARITY_CONFIG[chosen.rarity].startStars;
    state.ownedHeroes[chosen.id] = {
      templateId: chosen.id,
      stars: startStars,
      level: 1,
      exp: 0,
      skillLevels: { a1: 0, a2: 0, a3: 0 },
      gear: {}
    };

    return { ok: true, template: chosen, stars: startStars };
  }

  function runTurnCombat(state, modeId, selectedHeroIds, rngFn = Math.random) {
    const mode = global.GameData.DEPLOYMENT_MODES.find((m) => m.id === modeId);
    if (!mode) return { ok: false, reason: "Mode inconnu" };

    const cost = global.GameData.TACTICAL_RESERVES_CONFIG.modeCosts[modeId] || 6;
    if (state.tacticalReserves < cost) {
      return { ok: false, reason: `Réserves tactiques insuffisantes (${cost} requis)` };
    }

    if (!selectedHeroIds.length || selectedHeroIds.length > mode.maxSquad) {
      return { ok: false, reason: `Sélection invalide (max ${mode.maxSquad})` };
    }

    const allies = selectedHeroIds.map((id, idx) => {
      const hState = state.ownedHeroes[id];
      const tpl = getHeroTemplate(hState.templateId);
      const stats = getComputedHeroStats(hState);
      const buffs = [];
      const debuffs = [];
      if (tpl.passive && tpl.passive.includes("debuffs")) {
        buffs.push({ id: "debuff_immune", turns: 1 });
      }
      return {
        uid: `ally_${idx}`,
        heroId: id,
        name: tpl.name,
        isEnemy: false,
        maxHp: stats.hp,
        hp: stats.hp,
        atk: stats.atk,
        def: stats.def,
        spd: stats.spd,
        critRate: stats.critRate,
        critDmg: stats.critDmg,
        acc: stats.acc,
        res: stats.res,
        buffs,
        debuffs
      };
    });

    const enemyCount = modeId === "incursion" ? 1 : 4;
    const stageScale = 0.65 + state.croisadeStage * 0.08;
    const enemies = Array.from({ length: enemyCount }, (_, i) => ({
      uid: `enemy_${i}`,
      name: modeId === "incursion" ? "Sentinelle d'Incursion" : `Cible hostile #${i + 1}`,
      isEnemy: true,
      maxHp: Math.round(620 * stageScale),
      hp: Math.round(620 * stageScale),
      atk: Math.round(80 * stageScale),
      def: Math.round(65 * stageScale),
      spd: 94 + i * 2,
      critRate: 15,
      critDmg: 150,
      acc: 20,
      res: 15,
      buffs: [],
      debuffs: []
    }));

    state.tacticalReserves -= cost;
    const logs = [];
    const allUnits = [...allies, ...enemies].sort((a, b) => b.spd - a.spd);

    for (let turn = 1; turn <= 12; turn++) {
      const aliveAllies = allies.filter((u) => u.hp > 0);
      const aliveEnemies = enemies.filter((u) => u.hp > 0);
      if (!aliveAllies.length || !aliveEnemies.length) break;

      for (const actor of allUnits) {
        if (actor.hp <= 0) continue;
        const targets = actor.isEnemy ? allies.filter((u) => u.hp > 0) : enemies.filter((u) => u.hp > 0);
        if (!targets.length) break;

        for (const d of actor.debuffs) {
          if (d.id === "flame" && d.turns > 0) {
            const burnDmg = Math.max(1, Math.round(actor.maxHp * 0.1));
            actor.hp = Math.max(0, actor.hp - burnDmg);
            logs.push(`T${turn} • ${actor.name} subit ${burnDmg} dégâts (Lance-flammes).`);
            d.turns -= 1;
          } else if (d.id === "bleed" && d.turns > 0) {
            const bleedDmg = Math.max(1, Math.round(actor.hp * 0.01));
            actor.hp = Math.max(0, actor.hp - bleedDmg);
            logs.push(`T${turn} • ${actor.name} perd ${bleedDmg} PV (Saignement).`);
          }
        }
        actor.debuffs = actor.debuffs.filter((d) => d.id === "bleed" || d.turns > 0);

        for (const b of actor.buffs) {
          if (b.id === "heal_hot" && b.turns > 0 && actor.hp > 0) {
            const healAmt = Math.max(1, Math.round(actor.maxHp * 0.1));
            actor.hp = Math.min(actor.maxHp, actor.hp + healAmt);
            logs.push(`T${turn} • ${actor.name} récupère ${healAmt} PV (Soin).`);
            b.turns -= 1;
          } else if (b.turns > 0) {
            b.turns -= 1;
          }
        }
        actor.buffs = actor.buffs.filter((b) => b.turns > 0);
        if (actor.hp <= 0) continue;

        const target = targets[0];
        const atkBonus = actor.buffs.some((b) => b.id === "atk_up") ? 1.05 : 1.0;
        const defBonus = target.buffs.some((b) => b.id === "def_up") ? 1.05 : 1.0;
        const effAtk = actor.atk * atkBonus;
        const effDef = target.def * defBonus;

        const isCrit = rngFn() * 100 < actor.critRate;
        const rawDmg = effAtk * 1.15 * (100 / (100 + effDef));
        const finalDmg = Math.max(1, Math.round(rawDmg * (isCrit ? actor.critDmg / 100 : 1)));
        target.hp = Math.max(0, target.hp - finalDmg);
        logs.push(
          `T${turn} • ${actor.name} inflige ${finalDmg} dégâts${isCrit ? " CRIT" : ""} à ${target.name}.`
        );

        if (isCrit && canApplyDebuff(target) && rngFn() < rollDebuffChance(actor.acc, target.res)) {
          if (!target.debuffs.some((d) => d.id === "bleed")) {
            target.debuffs.push({ id: "bleed", turns: 99 });
            logs.push(`T${turn} • ${target.name} est affecté par Saignement !`);
          }
        }
      }
    }

    const victory = enemies.every((e) => e.hp <= 0);
    const expGain = victory ? 35 : 15;
    const expReports = [];

    for (const ally of allies) {
      const rep = grantDeploymentExp(state, ally.heroId, expGain, true);
      expReports.push({ name: ally.name, ...rep });
    }

    let lootSummary = "Aucun butin majeur";
    if (victory) {
      if (modeId === "croisade") {
        state.croisadeStage += 1;
        state.adamantium += 25;
        lootSummary = "+25 Adamantium (Étape suivante débloquée)";
      } else if (modeId === "forteresse") {
        state.adamantium += 40;
        state.books.frag += 1;
        lootSummary = "+40 Adamantium & +1 Données tactiques (+1)";
      } else if (modeId === "theatre") {
        state.adamantium += 35;
        state.books.coded += 1;
        lootSummary = "+35 Adamantium & +1 Données tactiques (+2)";
      } else if (modeId === "incursion") {
        state.adamantium += 60;
        state.books.sanctified += 1;
        lootSummary = "+60 Adamantium & +1 Données tactiques (+3)";
      }
    }

    saveState(state);
    return { ok: true, victory, cost, logs, expReports, lootSummary };
  }

  global.GameEngine = {
    STORAGE_KEY,
    createInitialState,
    applyOfflineReservesRegen,
    saveState,
    loadState,
    getHeroTemplate,
    getComputedHeroStats,
    rollDebuffChance,
    canApplyBuff,
    canApplyDebuff,
    upgradeSkillWithBook,
    grantDeploymentExp,
    upgradeGearWithAdamantium,
    summonHero,
    runTurnCombat
  };
})(window);
