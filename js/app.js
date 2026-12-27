(function (root) {
  const APP_VERSION = "v0.4.1";
  const CACHE_VERSION = "codex-40k-v0.4.1";
  const STORAGE_KEY = "codex_40k_state_v041";
  const {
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
  } = root.GameData;
  const {
    findHeroDef,
    getSquadValidation,
    setLockedFaction,
    toggleHeroInSquad,
    runSkirmish,
    upgradeGearPiece,
    applyBook,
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
    getHeroSkillMasteryBonus,
    summonUnownedByRates,
    createCombatState,
    executeCombatAction
  } = root.GameEngine;
  const { runAllTests } = root.UnitTests;

  let activeTab = "deploy";
  let factionFilter = "ALL";
  let clanFilter = "ALL";
  let inspectedHeroId = null;
  let summonPopup = null;
  let arsenalSelectedHeroId = null;
  let arsenalSlotModal = null;
  let state = loadState();
  let testResult = { passed: 0, total: 0, ok: false, error: "" };

  function topBarIcons() {
    return {
      rank: `<svg class="pill-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9"/></svg>`,
      energy: `<svg class="pill-svg" viewBox="0 0 24 24" fill="none" stroke="#f2c45a" stroke-width="2.2"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>`,
      adam: `<svg class="pill-svg" viewBox="0 0 24 24" fill="none" stroke="#8fa1b8" stroke-width="2"><polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5"/><circle cx="12" cy="12" r="3"/></svg>`
    };
  }

  function loadState() {
    try {
      const raw = root.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const base = createInitialState();
        return Object.assign(base, parsed, {
          books: Object.assign({}, base.books, parsed.books || {}),
          shards: Object.assign({}, base.shards, parsed.shards || {}),
          ownedHeroes: Object.assign({}, base.ownedHeroes, parsed.ownedHeroes || {}),
          squad: Array.isArray(parsed.squad) ? parsed.squad : base.squad,
          gearInventory: Array.isArray(parsed.gearInventory) && parsed.gearInventory.length > 0 ? parsed.gearInventory : undefined,
          tacticalData: typeof parsed.tacticalData === "number" ? parsed.tacticalData : base.tacticalData,
          skillLevels: parsed.skillLevels && typeof parsed.skillLevels === "object" ? parsed.skillLevels : base.skillLevels
        });
      }
    } catch (_) {}
    return createInitialState();
  }

  function saveState() {
    try {
      root.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function resetState() {
    state = createInitialState();
    inspectedHeroId = null;
    saveState();
    render();
  }

  function executeTests() {
    try {
      const res = runAllTests();
      testResult = { passed: res.passed, total: res.total, ok: res.ok, error: "" };
    } catch (err) {
      testResult = { passed: 0, total: 8, ok: false, error: err && err.message ? err.message : String(err) };
    }
  }

  function renderTopBar() {
    const topEl = document.getElementById("top-bar");
    if (!topEl) return;
    const icons = topBarIcons();
    const lockTxt = state.lockedFaction ? ` · ${state.lockedFaction}` : "";

    topEl.innerHTML = `
      <div class="top-pill top-pill-gold">${icons.rank}<span>Rang ${state.cmdRank}${lockTxt}</span></div>
      <div class="top-pill">${icons.energy}<span>${state.tacticalReserves}/${state.maxReserves}</span></div>
      <div class="top-pill">${icons.adam}<span>${state.adamantium} Adam.</span></div>
      <div class="top-subbar">
        <div class="subbar-group">
          <span class="mini-tag">Données(${state.tacticalData || 0})</span>
          <span class="mini-tag">Livres +1(${state.books[1] || 0}) +2(${state.books[2] || 0})</span>
          <span class="mini-tag">Cendre(${state.shards.C || 0}) Blindé(${state.shards.B || 0}) Vétéran(${state.shards.V || 0}) Primordial(${state.shards.P || 0})</span>
        </div>
        <button type="button" id="btn-reset" class="reset-btn">Reset</button>
      </div>
    `;
    const badgeEl = document.getElementById("app-version-badge");
    if (badgeEl) badgeEl.textContent = APP_VERSION;
    const cacheEl = document.getElementById("app-cache-info");
    if (cacheEl) cacheEl.textContent = `cache: ${CACHE_VERSION}`;
    document.title = `Codex Tactics 40K — ${APP_VERSION}`;
    const resetBtn = document.getElementById("btn-reset");
    if (resetBtn) resetBtn.addEventListener("click", resetState);
  }

  function renderTestBanner() {
    const banner = document.getElementById("test-banner");
    if (!banner) return;
    if (testResult.ok) {
      banner.className = "test-banner ok";
      banner.textContent = `Tests unitaires : ${testResult.passed}/${testResult.total} validés (v0.4.1)`;
    } else {
      banner.className = "test-banner fail";
      banner.textContent = `Tests en échec : ${testResult.error || "erreur inconnue"}`;
    }
  }

  let activeCombat = null;
  let combatSelectedTargetUid = null;
  let combatSelectedSkillId = "active";

  function renderCombatCardHtml() {
    if (!activeCombat) {
      return `
        <div class="card">
          <div class="card-header-row">
            <h2>Combat Tactique 4v2 (ATB)</h2>
            <span class="badge badge-faction">v0.4.0</span>
          </div>
          <p class="muted">4 alliés vs 2 adversaires. Jauge de vitesse proportionnelle à VIT : ciblez et choisissez vos compétences à chaque tour allié.</p>
          <button type="button" id="btn-start-combat" class="btn btn-primary">Lancer un Combat 4v2</button>
        </div>
      `;
    }

    const activeUnit = activeCombat.units.find((u) => u.uid === activeCombat.activeUnitUid);
    const allies = activeCombat.units.filter((u) => u.side === "ally");
    const enemies = activeCombat.units.filter((u) => u.side === "enemy");

    if (!combatSelectedTargetUid || !enemies.some((e) => e.uid === combatSelectedTargetUid && e.alive)) {
      const firstAlive = enemies.find((e) => e.alive);
      combatSelectedTargetUid = firstAlive ? firstAlive.uid : null;
    }

    const unitCard = (u, selectable) => {
      const def = findHeroDef(u.heroId);
      const hpPct = Math.round((u.hp / Math.max(1, u.maxHp)) * 100);
      const gPct = Math.min(100, Math.round(u.gauge));
      const isAct = activeUnit && activeUnit.uid === u.uid;
      const isSel = selectable && combatSelectedTargetUid === u.uid;
      return `
        <div class="combat-unit ${u.alive ? "" : "is-ko"} ${isAct ? "is-active-turn" : ""} ${isSel ? "is-selected-target" : ""}" ${selectable && u.alive ? `data-combat-target="${u.uid}"` : ""}>
          <div class="combat-unit-top">
            <div class="combat-portrait rarity-${u.rarity}">${renderHeroArt(def, u.sigil)}</div>
            <div class="combat-unit-info">
              <div class="combat-unit-name">${u.name}</div>
              <div class="muted">${u.faction} · <span class="badge rarity-badge-${u.rarity}">${u.rarity}</span> · VIT ${u.spd}</div>
              <div class="combat-bar"><div class="combat-bar-hp" style="width:${hpPct}%"></div></div>
              <div class="combat-bar"><div class="combat-bar-atb" style="width:${gPct}%"></div></div>
              <div class="muted">PV ${u.hp}/${u.maxHp} ${u.alive ? "" : "· K.O."}</div>
            </div>
          </div>
        </div>
      `;
    };

    let controlsHtml = "";
    if (activeCombat.status === "ongoing" && activeUnit) {
      if (activeUnit.side === "ally") {
        const usableSkills = (activeUnit.skills || []).filter((s) => s.kind !== "Passive");
        const selectedSkillObj = usableSkills.find((s) => s.id === combatSelectedSkillId) || usableSkills[0];
        if (selectedSkillObj) combatSelectedSkillId = selectedSkillObj.id;

        const skBtns = usableSkills.map((s) => {
          const cd = activeUnit.skillCds[s.id] || 0;
          const isSel = combatSelectedSkillId === s.id;
          return `<button type="button" class="btn btn-sm ${isSel ? "btn-primary" : ""}" data-combat-skill="${s.id}" ${cd > 0 ? "disabled" : ""}>${s.name}${cd > 0 ? ` (CD ${cd})` : ""}</button>`;
        }).join("");

        const skillDescList = (activeUnit.skills || []).map((s) => {
          const cd = activeUnit.skillCds[s.id] || 0;
          return `<div class="combat-skill-desc-item"><strong>${s.name}</strong> <span class="badge">${s.kind}</span>${cd > 0 ? ` <span class="muted">(CD ${cd}t)</span>` : ""} : <span class="muted">${s.desc || ""}</span></div>`;
        }).join("");

        controlsHtml = `
          <div class="combat-controls">
            <div class="muted">Tour de <strong>${activeUnit.name}</strong> — sélectionnez une cible à droite et une compétence :</div>
            <div class="faction-filter-bar">${skBtns}</div>
            <div class="combat-skill-box">${skillDescList}</div>
            <button type="button" id="btn-combat-exec" class="btn btn-primary">Exécuter l'action</button>
          </div>
        `;
      } else {
        const lowestAlly = allies.filter((a) => a.alive).sort((a, b) => (a.hp - b.hp) || (a.maxHp - b.maxHp))[0];
        controlsHtml = `
          <div class="combat-controls">
            <div class="muted">Tour ennemi : <strong>${activeUnit.name}</strong> attaque automatiquement la cible la moins PV (${lowestAlly ? lowestAlly.name : "—"}).</div>
            <button type="button" id="btn-combat-exec" class="btn btn-primary">Résoudre le tour ennemi</button>
          </div>
        `;
      }
    } else {
      controlsHtml = `
        <div class="combat-controls">
          <strong>${activeCombat.status === "victory" ? "VICTOIRE !" : "DÉFAITE"}</strong>
          <button type="button" id="btn-start-combat" class="btn btn-primary">Nouveau Combat 4v2</button>
        </div>
      `;
    }

    const logHtml = (activeCombat.log || []).slice(0, 6).map((l) => `<div>${l}</div>`).join("");

    return `
      <div class="card">
        <div class="card-header-row">
          <h2>Combat Tactique 4v2 — Tour ${activeCombat.turn}</h2>
          <button type="button" id="btn-quit-combat" class="btn btn-sm">Quitter</button>
        </div>
        <div class="combat-arena">
          <div class="combat-col">
            <div class="muted combat-col-title">Alliés (Gauche)</div>
            ${allies.map((u) => unitCard(u, false)).join("")}
          </div>
          <div class="combat-col">
            <div class="muted combat-col-title">Adversaires (Droite · cibler)</div>
            ${enemies.map((u) => unitCard(u, true)).join("")}
          </div>
        </div>
        ${controlsHtml}
        <div class="log-box" style="margin-top:8px;">${logHtml}</div>
      </div>
    `;
  }

  function renderDeployTab(container) {
    const squadList = state.squad || [];
    const validation = getSquadValidation(state);

    const factionButtonsHtml = ["ALL", "GI", "SM", "OR", "CH"].map((code) => {
      const isSelected = (code === "ALL" && !state.lockedFaction) || state.lockedFaction === code;
      const label = code === "ALL" ? "Libre" : `Lock ${code}`;
      return `<button type="button" class="btn btn-sm ${isSelected ? "btn-active" : ""}" data-lock="${code}">${label}</button>`;
    }).join("");

    const squadHtml = squadList.map((heroId) => {
      const def = findHeroDef(heroId);
      const inst = state.ownedHeroes[heroId];
      const stats = getHeroEffectiveStats(heroId, inst);
      const rarity = def ? def.rarity : "C";
      return `
        <div class="hero-row in-squad">
          <div class="hero-left">
            <div class="portrait-box rarity-${rarity}">${renderHeroArt(def, "UN")}</div>
            <div class="hero-meta">
              <div class="hero-name-line">
                <strong>${def ? def.name : heroId}</strong>
                <span class="badge badge-faction">${def ? def.faction : "?"}</span>
                <span class="badge">${rarity}</span>
              </div>
              <div class="muted">Niv.${inst ? inst.level : 1} · ★${inst ? inst.rankStars : 1} · PV ${stats.hp} · ATQ ${stats.atk} · VIT ${stats.spd}</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm" data-toggle-squad="${heroId}" ${squadList.length <= 1 ? "disabled" : ""}>Retirer</button>
        </div>
      `;
    }).join("");

    const ownedIds = Object.keys(state.ownedHeroes || {});
    const reserveRosterHtml = ownedIds.map((heroId) => {
      const def = findHeroDef(heroId);
      const inst = state.ownedHeroes[heroId];
      if (!def || !inst) return "";
      const inSquad = squadList.includes(heroId);
      const factionBlocked = Boolean(state.lockedFaction && def.faction !== state.lockedFaction);
      const canAdd = !inSquad && !factionBlocked && squadList.length < MAX_SQUAD_SIZE;
      return `
        <div class="hero-row ${inSquad ? "in-squad" : ""}">
          <div class="hero-left">
            <div class="portrait-box rarity-${def.rarity}">${renderHeroArt(def, "UN")}</div>
            <div class="hero-meta">
              <div class="hero-name-line">
                <strong>${def.name}</strong>
                <span class="badge badge-faction">${def.faction}</span>
                <span class="badge">${def.rarity}</span>
              </div>
              <div class="muted">${FACTIONS[def.faction] || def.faction} · ${CLANS[def.clan] || def.clan} · Niv.${inst.level}</div>
            </div>
          </div>
          <div class="row-actions">
            ${inSquad
              ? `<button type="button" class="btn btn-sm" data-toggle-squad="${heroId}" ${squadList.length <= 1 ? "disabled" : ""}>Retirer</button>`
              : `<button type="button" class="btn btn-sm" data-toggle-squad="${heroId}" ${canAdd ? "" : "disabled"}>${factionBlocked ? "Verrouillé" : "Déployer"}</button>`
            }
          </div>
        </div>
      `;
    }).join("");

    const logHtml = (state.lastLog || []).map((line) => `<div>${line}</div>`).join("");

    container.innerHTML = `
      ${renderCombatCardHtml()}
      <div class="card">
        <div class="card-header-row">
          <h2>Escouade active (${squadList.length}/${MAX_SQUAD_SIZE})</h2>
          <span class="badge badge-faction">${state.lockedFaction ? `Faction ${state.lockedFaction}` : "Toutes factions"}</span>
        </div>
        <div class="faction-filter-bar">${factionButtonsHtml}</div>
        <p class="muted">${validation.reason}</p>
        ${squadHtml || '<p class="muted">Aucune unité déployée.</p>'}
        <button type="button" id="btn-skirmish" class="btn btn-primary" ${!validation.valid || state.tacticalReserves < 12 ? "disabled" : ""}>
          Lancer une escarmouche (-12 ⚡)
        </button>
      </div>
      <div class="card">
        <h2>Effectifs recrutés (${ownedIds.length}/${HEROES.length})</h2>
        ${reserveRosterHtml || '<p class="muted">Aucun personnage recruté.</p>'}
      </div>
      <div class="card">
        <h2>Journal tactique</h2>
        <div class="log-box">${logHtml}</div>
      </div>
    `;

    container.querySelectorAll("[data-lock]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.getAttribute("data-lock");
        const out = setLockedFaction(state, code === "ALL" ? null : code);
        state = out.state;
        saveState();
        render();
      });
    });

    container.querySelectorAll("[data-toggle-squad]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-squad");
        const out = toggleHeroInSquad(state, id);
        state = out.state;
        saveState();
        render();
      });
    });


    const startCombatBtn = document.getElementById("btn-start-combat");
    if (startCombatBtn) {
      startCombatBtn.addEventListener("click", () => {
        activeCombat = createCombatState(state);
        combatSelectedTargetUid = null;
        combatSelectedSkillId = "active";
        render();
      });
    }
    const quitCombatBtn = document.getElementById("btn-quit-combat");
    if (quitCombatBtn) {
      quitCombatBtn.addEventListener("click", () => {
        activeCombat = null;
        render();
      });
    }
    container.querySelectorAll("[data-combat-target]").forEach((el) => {
      el.addEventListener("click", () => {
        combatSelectedTargetUid = el.getAttribute("data-combat-target");
        render();
      });
    });
    container.querySelectorAll("[data-combat-skill]").forEach((el) => {
      el.addEventListener("click", () => {
        combatSelectedSkillId = el.getAttribute("data-combat-skill");
        render();
      });
    });
    const execBtn = document.getElementById("btn-combat-exec");
    if (execBtn) {
      execBtn.addEventListener("click", () => {
        activeCombat = executeCombatAction(activeCombat, state, combatSelectedTargetUid, combatSelectedSkillId);
        // Si l'adversaire suivant est prêt, enchaîner automatiquement l'IA (cible la moins PV)
        let guard = 0;
        while (activeCombat && activeCombat.status === "ongoing" && guard < 4) {
          const cur = activeCombat.units.find((u) => u.uid === activeCombat.activeUnitUid);
          if (!cur || cur.side !== "enemy") break;
          activeCombat = executeCombatAction(activeCombat, state, null, null);
          guard++;
        }
        render();
      });
    }

    const btn = document.getElementById("btn-skirmish");
    if (btn) {
      btn.addEventListener("click", () => {
        const out = runSkirmish(state, 12);
        state = out.state;
        saveState();
        render();
      });
    }
  }

  let arsenalSelectedSlot = "arme1";
  let arsenalSelectedGearId = null;
  let arsenalBoundView = null;

  function bindArsenalDelegation(container) {
    if (arsenalBoundView === container) return;
    arsenalBoundView = container;

    container.addEventListener("click", (e) => {
      if (activeTab !== "arsenal") return;

      const heroBtn = e.target.closest("[data-arsenal-hero]");
      if (heroBtn) {
        arsenalSelectedHeroId = heroBtn.getAttribute("data-arsenal-hero");
        render();
        return;
      }

      const slotBtn = e.target.closest("[data-select-slot]");
      if (slotBtn) {
        arsenalSelectedSlot = slotBtn.getAttribute("data-select-slot");
        const activeId = arsenalSelectedHeroId || Object.keys(state.ownedHeroes || {})[0];
        const inv = ensureGearInventory(state);
        const eqId = activeId && state.ownedHeroes[activeId] ? ensureHeroSlots(state.ownedHeroes[activeId])[arsenalSelectedSlot] : null;
        const firstForSlot = inv.find((g) => g.slot === arsenalSelectedSlot);
        arsenalSelectedGearId = eqId || (firstForSlot ? firstForSlot.id : arsenalSelectedGearId);
        render();
        return;
      }

      const equipBtn = e.target.closest("[data-equip-gear]");
      if (equipBtn) {
        const gid = equipBtn.getAttribute("data-equip-gear");
        const sk = equipBtn.getAttribute("data-equip-slot");
        const activeId = arsenalSelectedHeroId || (state.squad && state.squad[0]) || Object.keys(state.ownedHeroes || {})[0];
        if (!activeId) return;
        const out = equipGearItem(state, activeId, sk, gid);
        if (out.ok) {
          state = out.state;
          arsenalSelectedGearId = gid;
          saveState();
          render();
        }
        return;
      }

      const unequipBtn = e.target.closest("[data-unequip-slot]");
      if (unequipBtn) {
        const sk = unequipBtn.getAttribute("data-unequip-slot");
        const activeId = arsenalSelectedHeroId || (state.squad && state.squad[0]) || Object.keys(state.ownedHeroes || {})[0];
        if (!activeId) return;
        const out = unequipGearItem(state, activeId, sk);
        if (out.ok) {
          state = out.state;
          saveState();
          render();
        }
        return;
      }

      const upBtn = e.target.closest("#btn-upgrade-selected-gear");
      if (upBtn && !upBtn.disabled) {
        const inv = ensureGearInventory(state);
        const targetId = arsenalSelectedGearId || (inv[0] && inv[0].id);
        if (!targetId) return;
        const out = upgradeInventoryGear(state, targetId, 30);
        if (out.ok) {
          state = out.state;
          saveState();
          render();
        }
        return;
      }

      const forgeBtn = e.target.closest("#btn-rsl-forge");
      if (forgeBtn) {
        state.adamantium = (state.adamantium || 0) + 60;
        state.lastLog = ["[Forge] +60 Adamantium alloués à l'Arsenal."].concat((state.lastLog || []).slice(0, 14));
        saveState();
        render();
        return;
      }

      const pickRow = e.target.closest("[data-pick-gear]");
      if (pickRow) {
        arsenalSelectedGearId = pickRow.getAttribute("data-pick-gear");
        render();
      }
    });
  }

  function renderArsenalTab(container) {
    bindArsenalDelegation(container);

    const ownedIds = Object.keys(state.ownedHeroes || {});
    if (ownedIds.length === 0) {
      container.innerHTML = `<div class="card"><h2>Arsenal — Champions</h2><p class="muted">Aucune unité recrutée.</p></div>`;
      return;
    }

    const inventory = ensureGearInventory(state);
    state.gearInventory = inventory;

    if (!arsenalSelectedHeroId || !state.ownedHeroes[arsenalSelectedHeroId]) {
      arsenalSelectedHeroId = (state.squad && state.squad[0] && state.ownedHeroes[state.squad[0]])
        ? state.squad[0]
        : ownedIds[0];
    }

    const activeId = arsenalSelectedHeroId;
    const def = findHeroDef(activeId);
    const inst = state.ownedHeroes[activeId];
    const slotsMap = ensureHeroSlots(inst);

    const validSlots = GEAR_SLOTS.map((s) => s.key);
    if (!validSlots.includes(arsenalSelectedSlot)) arsenalSelectedSlot = "arme1";

    const equippedItemId = slotsMap[arsenalSelectedSlot];
    if (!arsenalSelectedGearId || !inventory.some((g) => g.id === arsenalSelectedGearId)) {
      arsenalSelectedGearId = equippedItemId || (inventory.find((g) => g.slot === arsenalSelectedSlot) || inventory[0]).id;
    }
    const selectedGear = inventory.find((g) => g.id === arsenalSelectedGearId) || inventory[0];

    const baseStats = getHeroEffectiveStatsWithInventory(activeId, Object.assign({}, inst, { equippedGear: {} }), []);
    const curStats = getHeroEffectiveStatsWithInventory(activeId, inst, inventory);
    const xpNeeded = root.StatsCurves ? root.StatsCurves.xpForNextLevel(inst.level) : 100;
    const xpPct = Math.min(100, Math.round(((inst.xp || 0) / Math.max(1, xpNeeded)) * 100));

    const rosterStripHtml = ownedIds.map((hid) => {
      const hDef = findHeroDef(hid);
      const hInst = state.ownedHeroes[hid];
      const hSlots = ensureHeroSlots(hInst);
      const eqCount = Object.values(hSlots).filter(Boolean).length;
      const isSel = hid === activeId;
      return `
        <button type="button" class="rsl-roster-item rarity-${hDef ? hDef.rarity : "C"} ${isSel ? "is-selected" : ""}" data-arsenal-hero="${hid}">
          <div class="rsl-roster-art">${renderHeroArt(hDef, "UN")}</div>
          <div class="rsl-roster-meta">
            <span class="rsl-roster-name">${hDef ? hDef.name.split(" ")[0] : hid}</span>
            <span class="rsl-roster-sub">★${hInst.rankStars || 1} · ${eqCount}/5</span>
          </div>
        </button>
      `;
    }).join("");

    const ringSlotsHtml = GEAR_SLOTS.map((sl) => {
      const gid = slotsMap[sl.key];
      const item = gid ? inventory.find((g) => g.id === gid) : null;
      const isSelected = arsenalSelectedSlot === sl.key;
      const rarityClass = item ? `rarity-${item.rarity || "C"}` : "";
      return `
        <button type="button" class="rsl-slot ${sl.slotClass} ${rarityClass} ${item ? "is-equipped" : "is-empty"} ${isSelected ? "is-selected-slot" : ""}" data-select-slot="${sl.key}">
          <div class="rsl-slot-title">${sl.label}</div>
          <div class="rsl-slot-stat">${item ? item.name.split(" ")[0] : "Vide"}</div>
          <div class="rsl-slot-lvl">${item ? `Nv.${item.level} · +${item.mainVal}` : sl.stat}</div>
        </button>
      `;
    }).join("");

    const slotStock = inventory.filter((g) => g.slot === arsenalSelectedSlot);
    const stockHtml = slotStock.map((g) => {
      const isEquippedHere = slotsMap[arsenalSelectedSlot] === g.id;
      const isSelected = selectedGear && selectedGear.id === g.id;
      const ownerHeroId = Object.keys(state.ownedHeroes).find((hid) => (state.ownedHeroes[hid].equippedGear || {})[g.slot] === g.id);
      const ownerDef = ownerHeroId ? findHeroDef(ownerHeroId) : null;
      const rCode = g.rarity || "C";
      return `
        <div class="gear-stock-row rarity-${rCode} ${isSelected ? "is-selected" : ""}" data-pick-gear="${g.id}">
          <div>
            <strong>${g.name}</strong> <span class="badge rarity-badge-${rCode}">${rCode}</span> <span class="badge badge-faction">Nv.${g.level || 1}</span>
            <div class="muted">${g.mainStat} +${g.mainVal} · ${g.subStat}${ownerDef ? ` · Sur ${ownerDef.name}` : " · Stock libre"}</div>
          </div>
          <div class="gear-stock-actions">
            ${isEquippedHere
              ? `<button type="button" class="btn btn-sm" data-unequip-slot="${g.slot}">Retirer</button>`
              : `<button type="button" class="btn btn-sm btn-primary" data-equip-gear="${g.id}" data-equip-slot="${g.slot}">Équiper</button>`
            }
          </div>
        </div>
      `;
    }).join("");

    const equippedCount = Object.values(slotsMap).filter(Boolean).length;
    const selRarity = selectedGear ? (selectedGear.rarity || "C") : "C";

    container.innerHTML = `
      <div class="card rsl-arsenal-card">
        <div class="card-header-row">
          <h2>Arsenal — Stock &amp; Équipements</h2>
          <span class="badge badge-faction">${equippedCount}/5 Slots</span>
        </div>

        <div class="rsl-roster-strip" role="tablist" aria-label="Sélection du champion">
          ${rosterStripHtml}
        </div>

        <div class="rsl-champion-stage">
          <div class="rsl-set-pill ${equippedCount === 5 ? "is-active" : ""}">
            SLOT ACTIF : ${arsenalSelectedSlot.toUpperCase()} · ${equippedCount}/5 ÉQUIPÉS
          </div>

          <div class="rsl-wheel">
            ${ringSlotsHtml}
            <div class="rsl-center-portrait rarity-${def ? def.rarity : "C"}">
              ${renderHeroArt(def, "UN")}
              <div class="rsl-center-overlay">
                <strong>${def ? def.name : activeId}</strong>
                <span>★${inst.rankStars || 1} · Niv.${inst.level || 1}</span>
              </div>
            </div>
          </div>

          <div class="rsl-xp-wrap">
            <div class="rsl-xp-head">
              <span class="muted">EXP Niveau ${inst.level || 1}</span>
              <span class="muted">${inst.xp || 0} / ${xpNeeded}</span>
            </div>
            <div class="rsl-xp-bar"><div class="rsl-xp-fill" style="width:${xpPct}%"></div></div>
          </div>
        </div>

        <div class="rsl-stats-panel">
          <div class="rsl-stat-box"><span class="muted">PV</span><strong>${curStats.hp}</strong><span class="rsl-delta">+${Math.max(0, curStats.hp - baseStats.hp)}</span></div>
          <div class="rsl-stat-box"><span class="muted">ATQ</span><strong>${curStats.atk}</strong><span class="rsl-delta">+${Math.max(0, curStats.atk - baseStats.atk)}</span></div>
          <div class="rsl-stat-box"><span class="muted">DEF</span><strong>${curStats.def}</strong><span class="rsl-delta">+${Math.max(0, curStats.def - baseStats.def)}</span></div>
          <div class="rsl-stat-box"><span class="muted">VIT</span><strong>${curStats.spd}</strong><span class="rsl-delta">+${Math.max(0, curStats.spd - baseStats.spd)}</span></div>
        </div>

        <div class="gear-upgrade-box rarity-${selRarity}">
          <div>
            <strong>Forge sélectionnée : ${selectedGear ? selectedGear.name : "—"}</strong> <span class="badge rarity-badge-${selRarity}">${selRarity}</span>
            <div class="muted">${selectedGear ? `${selectedGear.slot} · Nv.${selectedGear.level || 1}/16 · ${selectedGear.mainStat} +${selectedGear.mainVal}` : ""}</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-upgrade-selected-gear" ${(state.adamantium || 0) < 30 || !selectedGear || (selectedGear.level || 1) >= 16 ? "disabled" : ""}>
            Améliorer (30 Adam.)
          </button>
        </div>

        <div class="gear-stock-section">
          <div class="card-header-row">
            <h3>Stock (${arsenalSelectedSlot})</h3>
            <button type="button" class="btn btn-sm" id="btn-rsl-forge">+60 Adamantium</button>
          </div>
          ${stockHtml || '<p class="muted">Aucun équipement en stock pour ce slot.</p>'}
        </div>
      </div>
    `;
  }

  let instructionSelectedHeroId = null;

  function renderInstructionTab(container) {
    const ownedIds = Object.keys(state.ownedHeroes || {});
    if (ownedIds.length === 0) {
      container.innerHTML = `<div class="card"><h2>Instruction</h2><p class="muted">Aucune unité recrutée.</p></div>`;
      return;
    }

    if (!instructionSelectedHeroId || !state.ownedHeroes[instructionSelectedHeroId]) {
      instructionSelectedHeroId = (state.squad && state.squad[0] && state.ownedHeroes[state.squad[0]])
        ? state.squad[0]
        : ownedIds[0];
    }

    const activeId = instructionSelectedHeroId;
    const def = findHeroDef(activeId);
    const skMap = ensureHeroSkillLevels(state, activeId);
    const mastery = getHeroSkillMasteryBonus(state, activeId);
    const td = state.tacticalData || 0;

    const stripHtml = ownedIds.map((hid) => {
      const hDef = findHeroDef(hid);
      const isSel = hid === activeId;
      const m = getHeroSkillMasteryBonus(state, hid);
      return `
        <button type="button" class="rsl-roster-item rarity-${hDef ? hDef.rarity : "C"} ${isSel ? "is-selected" : ""}" data-inst-hero="${hid}">
          <div class="rsl-roster-art">${renderHeroArt(hDef, "IN")}</div>
          <div class="rsl-roster-meta">
            <span class="rsl-roster-name">${hDef ? hDef.name.split(" ")[0] : hid}</span>
            <span class="rsl-roster-sub">Σ${m.totalLv} · +${m.bonusPct}%</span>
          </div>
        </button>
      `;
    }).join("");

    const skillSpecs = [
      { key: "active", badgeClass: "badge-faction", tag: "ACTIVE", metricLabel: "CD" },
      { key: "passive", badgeClass: "", tag: "PASSIVE", metricLabel: "Bonus" },
      { key: "ultimate", badgeClass: "rarity-badge-P", tag: "ULTIME", metricLabel: "CD" }
    ];

    const skillsHtml = skillSpecs.map((sp) => {
      const curLv = skMap[sp.key] || 1;
      const eff = computeSkillEffect(activeId, sp.key, curLv);
      const cost = getSkillUpgradeCost(curLv, sp.key);
      const isMax = curLv >= eff.maxLv;
      const bookStock = (state.books && state.books[cost.bookTier]) || 0;
      const canUp = !isMax && td >= cost.tacticalData && bookStock >= cost.bookCount;
      const metricText = sp.key === "passive" ? `Bonus ${eff.mult}%` : `CD ${eff.cd}t · ${eff.mult}%`;
      const costText = isMax ? "Maîtrise maximale" : `${cost.tacticalData} Données + ${cost.bookCount} Livre +${cost.bookTier} (stock ${bookStock})`;

      return `
        <div class="skill-card">
          <div class="card-header-row">
            <div>
              <span class="badge ${sp.badgeClass}">${sp.tag}</span>
              <strong>${eff.name}</strong>
              <span class="badge">Niv. ${eff.level}/${eff.maxLv}</span>
            </div>
            <span class="muted">${metricText}</span>
          </div>
          <p class="muted">${eff.desc}</p>
          <div class="skill-card-footer">
            <span class="muted">${costText}</span>
            <button type="button" class="btn btn-sm btn-primary" data-up-skill="${sp.key}" ${canUp ? "" : "disabled"}>${isMax ? "Max" : "Améliorer"}</button>
          </div>
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <h2>Instruction &amp; Données tactiques</h2>
          <span class="badge badge-faction">${td} Données</span>
        </div>

        <div class="rsl-roster-strip" role="tablist" aria-label="Champion à instruire">
          ${stripHtml}
        </div>

        <div class="inst-hero-header">
          <div class="portrait-box rarity-${def ? def.rarity : "C"}">${renderHeroArt(def, "IN")}</div>
          <div>
            <strong>${def ? def.name : activeId}</strong> <span class="badge rarity-badge-${def ? def.rarity : "C"}">${def ? def.rarity : "C"}</span>
            <div class="muted">Maîtrise totale : Niv.${mastery.totalLv} (+${mastery.bonusPct}% synergie) · Adamantium: ${state.adamantium || 0}</div>
            <div class="muted">Livres +1: ${state.books[1] || 0} · +2: ${state.books[2] || 0} · +3: ${state.books[3] || 0}</div>
          </div>
        </div>

        ${skillsHtml}

        <div class="gear-upgrade-box">
          <div>
            <strong>Synthèse standard</strong>
            <div class="muted">30 Adamantium → +60 Données tactiques</div>
          </div>
          <button type="button" class="btn btn-sm" id="btn-synth-td-1" ${(state.adamantium || 0) < 30 ? "disabled" : ""}>Synthétiser</button>
        </div>

        <div class="gear-upgrade-box" style="margin-top:6px;">
          <div>
            <strong>Synthèse lourde (x3)</strong>
            <div class="muted">90 Adamantium → +200 Données tactiques</div>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-synth-td-3" ${(state.adamantium || 0) < 90 ? "disabled" : ""}>x3 Synthèse</button>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-inst-hero]").forEach((btn) => {
      btn.addEventListener("click", () => {
        instructionSelectedHeroId = btn.getAttribute("data-inst-hero");
        render();
      });
    });

    container.querySelectorAll("[data-up-skill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const skId = btn.getAttribute("data-up-skill");
        const out = upgradeHeroSkill(state, activeId, skId);
        if (out.ok) {
          state = out.state;
          saveState();
          render();
        }
      });
    });

    const synth1 = document.getElementById("btn-synth-td-1");
    if (synth1) {
      synth1.addEventListener("click", () => {
        const out = synthesizeTacticalData(state, 60, 30);
        if (out.ok) {
          state = out.state;
          saveState();
          render();
        }
      });
    }

    const synth3 = document.getElementById("btn-synth-td-3");
    if (synth3) {
      synth3.addEventListener("click", () => {
        const out = synthesizeTacticalData(state, 200, 90);
        if (out.ok) {
          state = out.state;
          saveState();
          render();
        }
      });
    }
  }

  function renderSummonResultModal() {
    if (!summonPopup) return "";

    if (summonPopup.isNew && summonPopup.hero) {
      const h = summonPopup.hero;
      return `
        <div class="modal-backdrop summon-card-overlay" id="summon-result-backdrop" role="dialog" aria-modal="true" aria-label="Nouveau personnage : ${h.name}">
          <div class="summon-card-box rarity-${h.rarity}" id="summon-card-dismiss">
            <span class="badge badge-faction">Nouvelle recrue</span>
            <div class="summon-card-portrait rarity-${h.rarity}">${renderHeroArt(h, "UN")}</div>
            <h3 class="summon-card-title">${h.name}</h3>
            <div class="modal-tags">
              <span class="badge">${h.rarity}</span>
              <span class="badge badge-faction">${FACTIONS[h.faction] || h.faction}</span>
              <span class="badge">${CLANS[h.clan] || h.clan}</span>
              <span class="badge">${h.race}</span>
            </div>
            <div class="muted">${h.skill ? h.skill.name : ""}</div>
            <span class="muted">Cliquez sur la carte pour fermer</span>
          </div>
        </div>
      `;
    }

    const gain = summonPopup.adamantiumGain || 0;
    const heroName = summonPopup.hero ? summonPopup.hero.name : "Unité";
    const heroRarity = summonPopup.hero ? summonPopup.hero.rarity : "";
    return `
      <div class="modal-backdrop" id="summon-result-backdrop" role="dialog" aria-modal="true" aria-label="Doublon obtenu">
        <div class="summon-dup-box">
          <h3>Doublon obtenu</h3>
          <div class="muted">${heroName}${heroRarity ? ` [${heroRarity}]` : ""}</div>
          <div class="summon-dup-amount">+${gain} Adamantium</div>
          <button type="button" id="btn-close-dup-modal" class="btn btn-primary">OK</button>
        </div>
      </div>
    `;
  }

  function renderHeroDetailModal() {
    if (!inspectedHeroId) return "";
    const def = findHeroDef(inspectedHeroId);
    if (!def) return "";

    const owned = Boolean(state.ownedHeroes[def.id]);
    const inst = state.ownedHeroes[def.id] || { level: 1, rankStars: 1, skillTier: 0, gearPieces: 0 };
    const stats = getHeroEffectiveStats(def.id, inst);
    const tierLabel = SKILL_TIERS[inst.skillTier] || SKILL_TIERS[0];
    const dupGain = DUPLICATE_ADAMANTIUM_BY_RARITY[def.rarity] || 20;

    return `
      <div class="modal-backdrop" id="hero-modal-backdrop" role="dialog" aria-modal="true" aria-label="${def.name}">
        <div class="modal-card rarity-border-${def.rarity}">
          <div class="modal-top">
            <div class="modal-portrait rarity-${def.rarity} ${owned ? "is-recruited" : "is-unrecruited"}">
              <span class="modal-sigil">${renderHeroArt(def, "UN")}</span>
            </div>
            <div class="modal-title-block">
              <div class="hero-name-line">
                <h3>${def.name}</h3>
                <span class="badge">${def.rarity}</span>
              </div>
              <div class="muted">${owned ? "Recruté" : "Non recruté"} · Doublon : +${dupGain} Adam.</div>
              <div class="modal-tags">
                <span class="badge badge-faction">${FACTIONS[def.faction] || def.faction}</span>
                <span class="badge">${CLANS[def.clan] || def.clan}</span>
                <span class="badge">${def.race}</span>
              </div>
            </div>
          </div>

          <div class="modal-progress-bar">
            <span>Niveau <strong>${inst.level}</strong></span>
            <span>Rang <strong>★${inst.rankStars}</strong></span>
            <span>Équipement <strong>${inst.gearPieces}/4</strong></span>
          </div>

          <div class="modal-stats-grid">
            <div class="stat-cell"><span class="muted">PV</span><strong>${stats.hp}</strong></div>
            <div class="stat-cell"><span class="muted">ATQ</span><strong>${stats.atk}</strong></div>
            <div class="stat-cell"><span class="muted">DEF</span><strong>${stats.def}</strong></div>
            <div class="stat-cell"><span class="muted">VIT</span><strong>${stats.spd}</strong></div>
          </div>

          <div class="modal-skill-box">
            <div class="card-header-row">
              <strong>Active : ${computeSkillEffect(def.id, "active", (state.skillLevels && state.skillLevels[def.id] && state.skillLevels[def.id].active) || 1).name}</strong>
              <span class="badge badge-faction">Niv. ${(state.skillLevels && state.skillLevels[def.id] && state.skillLevels[def.id].active) || 1}/${getSkillMaxLevel(def.id, "active")}</span>
            </div>
            <div class="card-header-row" style="margin-top:6px;">
              <strong>Passive : ${computeSkillEffect(def.id, "passive", (state.skillLevels && state.skillLevels[def.id] && state.skillLevels[def.id].passive) || 1).name}</strong>
              <span class="badge">Niv. ${(state.skillLevels && state.skillLevels[def.id] && state.skillLevels[def.id].passive) || 1}/${getSkillMaxLevel(def.id, "passive")}</span>
            </div>
            <div class="card-header-row" style="margin-top:6px;">
              <strong>Ultime : ${computeSkillEffect(def.id, "ultimate", (state.skillLevels && state.skillLevels[def.id] && state.skillLevels[def.id].ultimate) || 1).name}</strong>
              <span class="badge rarity-badge-P">Niv. ${(state.skillLevels && state.skillLevels[def.id] && state.skillLevels[def.id].ultimate) || 1}/${getSkillMaxLevel(def.id, "ultimate")}</span>
            </div>
          </div>

          <button type="button" id="btn-close-modal" class="btn btn-primary">Fermer la fiche</button>
        </div>
      </div>
    `;
  }

  function renderRequisitionsTab(container) {
    const shardCardsHtml = SHARD_POOL.map((code) => {
      const cfg = SHARD_CONFIG[code];
      const qty = state.shards[code] || 0;
      const hasShard = qty > 0;
      return `
        <div class="shard-card shard-${code}">
          <div class="shard-artwork-box">
            <img src="${cfg.artwork}" alt="${cfg.label}" />
          </div>
          <div class="shard-title">${cfg.label}</div>
          <div class="shard-count">${qty} en stock</div>
          <button type="button" class="btn ${hasShard ? "btn-ready" : "btn-empty"}" data-summon="${code}" ${hasShard ? "" : "disabled"}>
            Invoquer (1 éclat)
          </button>
        </div>
      `;
    }).join("");

    const lastSummonHtml = state.lastSummon
      ? `<div class="summon-banner">
           <div><strong>Dernier tirage :</strong> ${state.lastSummon.message}</div>
         </div>`
      : "";

    const factionBtnsHtml = ["ALL", "GI", "SM", "OR", "CH", "TY", "NE", "EL", "DE"].map((code) => {
      const label = code === "ALL" ? "Toutes factions" : code;
      return `<button type="button" class="btn btn-sm ${factionFilter === code ? "btn-active" : ""}" data-filter-faction="${code}">${label}</button>`;
    }).join("");

    const availableClans = Object.keys(CLANS).filter((cKey) =>
      HEROES.some((h) => (factionFilter === "ALL" || h.faction === factionFilter) && h.clan === cKey)
    );
    if (clanFilter !== "ALL" && !availableClans.includes(clanFilter)) {
      clanFilter = "ALL";
    }

    const clanBtnsHtml = ["ALL"].concat(availableClans).map((cKey) => {
      const label = cKey === "ALL" ? "Tous clans" : CLANS[cKey];
      return `<button type="button" class="btn btn-sm ${clanFilter === cKey ? "btn-active" : ""}" data-filter-clan="${cKey}">${label}</button>`;
    }).join("");

    const filteredHeroes = HEROES.filter((h) => {
      const matchFaction = factionFilter === "ALL" || h.faction === factionFilter;
      const matchClan = clanFilter === "ALL" || h.clan === clanFilter;
      return matchFaction && matchClan;
    });

    const ownedCount = Object.keys(state.ownedHeroes || {}).length;

    const squareGridHtml = filteredHeroes.map((h) => {
      const owned = Boolean(state.ownedHeroes[h.id]);
      return `
        <button
          type="button"
          class="hero-square rarity-${h.rarity} ${owned ? "is-recruited" : "is-unrecruited"}"
          data-inspect-hero="${h.id}"
          aria-label="${h.name} — ${owned ? "Recruté" : "Non recruté"}"
        >
          <div class="hero-square-art">${renderHeroArt(h, "UN")}</div>
          <div class="hero-square-footer">
            <span class="hero-square-name">${h.name}</span>
            <span class="hero-square-sub">${h.faction} · ${h.rarity}</span>
          </div>
        </button>
      `;
    }).join("");

    container.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <h2>Réquisitions d'éclats</h2>
          <span class="badge badge-faction">1 tirage / clic</span>
        </div>
        
        ${lastSummonHtml}
        <div style="margin-bottom:8px;"><button type="button" id="btn-summon-rates-v040" class="btn btn-primary">Tirage non obtenu (1% M / 9% P / 10% V / 20% B / 60% C)</button></div>
        <div class="shard-grid">${shardCardsHtml}</div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <h2>Personnages</h2>
          <span class="muted">${ownedCount}/${HEROES.length} recrutés</span>
        </div>
        <div class="filter-section">
          <div class="muted filter-label">Faction</div>
          <div class="faction-filter-bar">${factionBtnsHtml}</div>
          <div class="muted filter-label">Clan</div>
          <div class="faction-filter-bar">${clanBtnsHtml}</div>
        </div>
        <div class="hero-square-grid">
          ${squareGridHtml || '<p class="muted">Aucun personnage pour ce filtre.</p>'}
        </div>
      </div>
      ${renderHeroDetailModal()}
      ${renderSummonResultModal()}
    `;

    const ratesBtn = document.getElementById("btn-summon-rates-v040");
    if (ratesBtn) {
      ratesBtn.addEventListener("click", () => {
        const out = summonUnownedByRates(state);
        state = out.state;
        if (out.ok && out.hero) {
          summonPopup = { isNew: true, hero: out.hero, adamantiumGain: 0 };
        }
        saveState();
        render();
      });
    }
    container.querySelectorAll("[data-summon]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.getAttribute("data-summon");
        const prevAdam = state.adamantium || 0;
        const out = summonHero(state, code);
        state = out.state;
        if (out.ok) {
          const gained = Math.max(0, (state.adamantium || 0) - prevAdam);
          summonPopup = {
            isNew: Boolean(out.isNew),
            hero: out.hero || null,
            adamantiumGain: gained
          };
        }
        saveState();
        render();
      });
    });

    const summonCardDismiss = document.getElementById("summon-card-dismiss");
    if (summonCardDismiss) {
      summonCardDismiss.addEventListener("click", () => {
        summonPopup = null;
        render();
      });
    }

    const summonBackdrop = document.getElementById("summon-result-backdrop");
    if (summonBackdrop) {
      summonBackdrop.addEventListener("click", (e) => {
        if (e.target === summonBackdrop) {
          summonPopup = null;
          render();
        }
      });
    }

    const closeDupBtn = document.getElementById("btn-close-dup-modal");
    if (closeDupBtn) {
      closeDupBtn.addEventListener("click", () => {
        summonPopup = null;
        render();
      });
    }

    container.querySelectorAll("[data-filter-faction]").forEach((btn) => {
      btn.addEventListener("click", () => {
        factionFilter = btn.getAttribute("data-filter-faction") || "ALL";
        clanFilter = "ALL";
        render();
      });
    });

    container.querySelectorAll("[data-filter-clan]").forEach((btn) => {
      btn.addEventListener("click", () => {
        clanFilter = btn.getAttribute("data-filter-clan") || "ALL";
        render();
      });
    });

    container.querySelectorAll("[data-inspect-hero]").forEach((btn) => {
      btn.addEventListener("click", () => {
        inspectedHeroId = btn.getAttribute("data-inspect-hero");
        render();
      });
    });

    const closeBtn = document.getElementById("btn-close-modal");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        inspectedHeroId = null;
        render();
      });
    }

    const backdrop = document.getElementById("hero-modal-backdrop");
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) {
          inspectedHeroId = null;
          render();
        }
      });
    }
  }

  function getHeroInitials(heroDef, fallbackSigil) {
    if (heroDef && heroDef.name) {
      const parts = heroDef.name.replace(/[^\p{L}\s-]/gu, " ").trim().split(/[\s-]+/).filter(Boolean);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    }
    return (heroDef && heroDef.sigil) ? heroDef.sigil.slice(0, 2).toUpperCase() : (fallbackSigil || "UN");
  }

  function renderHeroArt(heroDef, fallbackSigil) {
    if (heroDef && heroDef.portrait && String(heroDef.portrait).trim() !== "") {
      const src = heroDef.portrait.startsWith("./") || heroDef.portrait.startsWith("assets/")
        ? (heroDef.portrait.startsWith("./") ? heroDef.portrait : "./" + heroDef.portrait)
        : heroDef.portrait;
      return `<img class="hero-portrait-img" src="${src}" alt="${heroDef.name || ""}" loading="lazy" onerror="this.outerHTML='<span class=\'hero-initials\'>${getHeroInitials(heroDef, fallbackSigil)}</span>'">`;
    }
    return `<span class="hero-initials">${getHeroInitials(heroDef, fallbackSigil)}</span>`;
  }

  function render() {
    renderTopBar();
    renderTestBanner();

    const mainView = document.getElementById("main-view");
    if (!mainView) return;

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === activeTab);
    });

    if (activeTab === "deploy") renderDeployTab(mainView);
    else if (activeTab === "arsenal") renderArsenalTab(mainView);
    else if (activeTab === "instruction") renderInstructionTab(mainView);
    else renderRequisitionsTab(mainView);
  }

  function bindNav() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.getAttribute("data-tab") || "deploy";
        inspectedHeroId = null;
        render();
      });
    });
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  executeTests();
  bindNav();
  render();
  registerServiceWorker();
})(typeof globalThis !== "undefined" ? globalThis : window);
