(function (root) {
  const APP_VERSION = "v0.2.2";
  const CACHE_VERSION = "codex-40k-v0.2.2";
  const STORAGE_KEY = "codex_40k_state_v022";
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
    getHeroEffectiveStats
  } = root.GameEngine;
  const { runAllTests } = root.UnitTests;

  let activeTab = "deploy";
  let factionFilter = "ALL";
  let clanFilter = "ALL";
  let inspectedHeroId = null;
  let summonPopup = null;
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
          squad: Array.isArray(parsed.squad) ? parsed.squad : base.squad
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
          <span class="mini-tag">Livres +1(${state.books[1] || 0}) +2(${state.books[2] || 0}) +3(${state.books[3] || 0})</span>
          <span class="mini-tag">Cendre(${state.shards.C || 0}) Blindé(${state.shards.B || 0}) Vétéran(${state.shards.V || 0}) Primordial(${state.shards.P || 0})</span>
        </div>
        <button type="button" id="btn-reset" class="reset-btn">Reset</button>
      </div>
    `;
    const resetBtn = document.getElementById("btn-reset");
    if (resetBtn) resetBtn.addEventListener("click", resetState);
  }

  function renderTestBanner() {
    const banner = document.getElementById("test-banner");
    if (!banner) return;
    if (testResult.ok) {
      banner.className = "test-banner ok";
      banner.textContent = `Tests unitaires : ${testResult.passed}/${testResult.total} validés (v0.2.2)`;
    } else {
      banner.className = "test-banner fail";
      banner.textContent = `Tests en échec : ${testResult.error || "erreur inconnue"}`;
    }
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

  function renderArsenalTab(container) {
    const ownedIds = Object.keys(state.ownedHeroes || {});
    const totalPieces = ownedIds.reduce((sum, id) => sum + (state.ownedHeroes[id].gearPieces || 0), 0);
    const fullSets = ownedIds.filter((id) => (state.ownedHeroes[id].gearPieces || 0) >= 4).length;

    const rows = ownedIds.map((heroId) => {
      const def = findHeroDef(heroId);
      const inst = state.ownedHeroes[heroId];
      const baseStats = getHeroEffectiveStats(heroId, Object.assign({}, inst, { gearPieces: 0 }));
      const curStats = getHeroEffectiveStats(heroId, inst);
      const pieces = inst.gearPieces || 0;
      const isComplete = pieces >= 4;
      const setLabel = isComplete ? "Set 4/4 actif (+15%)" : `${4 - pieces} pièce(s) restante(s)`;

      const slotsHtml = [
        { idx: 1, name: "Arme" },
        { idx: 2, name: "Torse" },
        { idx: 3, name: "Casque" },
        { idx: 4, name: "Sceau" }
      ].map((slot) => {
        const equipped = pieces >= slot.idx;
        return `<span class="badge ${equipped ? "badge-faction" : ""}">${equipped ? "■" : "□"} ${slot.name}</span>`;
      }).join("");

      return `
        <div class="hero-row ${isComplete ? "in-squad" : ""}">
          <div class="hero-left">
            <div class="portrait-box rarity-${def ? def.rarity : "C"}">${renderHeroArt(def, "EQ")}</div>
            <div class="hero-meta">
              <div class="hero-name-line">
                <strong>${def ? def.name : heroId}</strong>
                <span class="badge badge-faction">${def ? def.faction : "?"}</span>
                <span class="badge">${def ? def.rarity : "C"}</span>
              </div>
              <div class="muted">${pieces}/4 · ${setLabel}</div>
              <div class="hero-name-line">${slotsHtml}</div>
              <div class="muted">PV ${baseStats.hp}→<strong>${curStats.hp}</strong> · ATQ ${baseStats.atk}→<strong>${curStats.atk}</strong> · DEF ${baseStats.def}→<strong>${curStats.def}</strong></div>
            </div>
          </div>
          <div class="row-actions">
            <button type="button" class="btn btn-sm ${!isComplete && state.adamantium >= 30 ? "btn-primary" : ""}" data-gear="${heroId}" ${state.adamantium < 30 || isComplete ? "disabled" : ""}>
              ${isComplete ? "Set complet" : "+1 Pièce (30)"}
            </button>
            ${pieces > 0 ? `<button type="button" class="btn btn-sm" data-salvage="${heroId}">Démonter (+15)</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <h2>Arsenal &amp; Équipements</h2>
          <span class="badge badge-faction">${fullSets} set(s) 4/4</span>
        </div>
        <p class="muted">Adamantium : <strong>${state.adamantium}</strong> · Pièces montées : <strong>${totalPieces}</strong> · Bonus set 4/4 : <strong>+15% stats</strong>.</p>
        <div class="faction-filter-bar">
          <button type="button" class="btn btn-sm btn-primary" id="btn-forge-adam">+60 Adamantium (Test Forge)</button>
          <button type="button" class="btn btn-sm" id="btn-equip-all">Compléter 1 Set (si possible)</button>
        </div>
        ${rows || '<p class="muted">Aucune unité recrutée.</p>'}
      </div>
    `;

    container.querySelectorAll("[data-gear]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const out = upgradeGearPiece(state, btn.getAttribute("data-gear"), 30);
        if (out.ok) {
          state = out.state;
          state.lastLog = [`[Arsenal] ${btn.getAttribute("data-gear")} : +1 pièce équipée.`].concat((state.lastLog || []).slice(0, 9));
          saveState();
          render();
        }
      });
    });

    container.querySelectorAll("[data-salvage]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hid = btn.getAttribute("data-salvage");
        const inst = state.ownedHeroes[hid];
        if (!inst || (inst.gearPieces || 0) <= 0) return;
        inst.gearPieces -= 1;
        state.adamantium = (state.adamantium || 0) + 15;
        state.lastLog = [`[Arsenal] Pièce démontée sur ${hid} (+15 Adamantium).`].concat((state.lastLog || []).slice(0, 9));
        saveState();
        render();
      });
    });

    const forgeBtn = document.getElementById("btn-forge-adam");
    if (forgeBtn) {
      forgeBtn.addEventListener("click", () => {
        state.adamantium = (state.adamantium || 0) + 60;
        state.lastLog = ["[Forge] +60 Adamantium alloués à l'Arsenal."].concat((state.lastLog || []).slice(0, 9));
        saveState();
        render();
      });
    }

    const equipAllBtn = document.getElementById("btn-equip-all");
    if (equipAllBtn) {
      equipAllBtn.addEventListener("click", () => {
        const targetId = ownedIds.find((id) => (state.ownedHeroes[id].gearPieces || 0) < 4);
        if (!targetId) return;
        let upgraded = 0;
        while ((state.ownedHeroes[targetId].gearPieces || 0) < 4 && (state.adamantium || 0) >= 30) {
          const out = upgradeGearPiece(state, targetId, 30);
          if (!out.ok) break;
          state = out.state;
          upgraded++;
        }
        if (upgraded > 0) {
          state.lastLog = [`[Arsenal] +${upgraded} pièce(s) installée(s) sur ${targetId}.`].concat((state.lastLog || []).slice(0, 9));
          saveState();
          render();
        }
      });
    }
  }

  function renderInstructionTab(container) {
    const rows = Object.keys(state.ownedHeroes).map((heroId) => {
      const def = findHeroDef(heroId);
      const inst = state.ownedHeroes[heroId];
      const tierLabel = SKILL_TIERS[inst.skillTier] || SKILL_TIERS[0];
      return `
        <div class="hero-row">
          <div class="hero-left">
            <div class="portrait-box rarity-${def ? def.rarity : "C"}">${renderHeroArt(def, "IN")}</div>
            <div class="hero-meta">
              <strong>${def ? def.name : heroId}</strong>
              <div class="muted">Palier actuel : ${tierLabel}</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm" data-book="${heroId}" ${(state.books[1] || 0) <= 0 || inst.skillTier >= SKILL_TIERS.length - 1 ? "disabled" : ""}>
            Livre +1
          </button>
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <div class="card">
        <h2>Instruction &amp; Données tactiques</h2>
        <p class="muted">Faites progresser les compétences de Base vers Absolu.</p>
        ${rows}
      </div>
    `;

    container.querySelectorAll("[data-book]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const out = applyBook(state, btn.getAttribute("data-book"), 1);
        state = out.state;
        saveState();
        render();
      });
    });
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
              <strong>Compétence : ${def.skill ? def.skill.name : "Technique"}</strong>
              <span class="badge badge-faction">${tierLabel}</span>
            </div>
            <div class="muted">${def.skill ? def.skill.desc : ""}</div>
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

    const factionBtnsHtml = ["ALL", "GI", "SM", "OR", "CH"].map((code) => {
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

  function renderHeroArt(heroDef, fallbackSigil) {
    if (heroDef && heroDef.portrait) {
      return `<img class="hero-portrait-img" src="${heroDef.portrait.startsWith('./') || heroDef.portrait.startsWith('assets/') ? (heroDef.portrait.startsWith('./') ? heroDef.portrait : './' + heroDef.portrait) : heroDef.portrait}" alt="${heroDef.name || ""}" loading="lazy">`;
    }
    return heroDef ? heroDef.sigil : (fallbackSigil || "UN");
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
