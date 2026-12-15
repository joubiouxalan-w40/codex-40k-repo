(function (root) {
  const STORAGE_KEY = "codex_40k_state_v013";
  const { FACTIONS, RARITY_LABELS, SHARD_CONFIG, HEROES, SKILL_TIERS, SHARD_POOL, MAX_SQUAD_SIZE, createInitialState } = root.GameData;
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
  let state = loadState();
  let testResult = { passed: 0, total: 0, ok: false, error: "" };

  function shardSvg(code, color) {
    return `
      <svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
        <polygon points="18,3 31,13 26,32 10,32 5,13" fill="${color}" fill-opacity="0.24" stroke="${color}" stroke-width="2" />
        <polygon points="18,8 26,15 22,27 14,27 10,15" fill="${color}" fill-opacity="0.55" />
        <text x="18" y="21" text-anchor="middle" fill="#ffffff" font-size="9" font-weight="800">${code}</text>
      </svg>
    `;
  }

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
    saveState();
    render();
  }

  function executeTests() {
    try {
      const res = runAllTests();
      testResult = { passed: res.passed, total: res.total, ok: res.ok, error: "" };
    } catch (err) {
      testResult = { passed: 0, total: 7, ok: false, error: err && err.message ? err.message : String(err) };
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
          <span class="mini-tag">Éclats C(${state.shards.C || 0}) B(${state.shards.B || 0}) V(${state.shards.V || 0}) P(${state.shards.P || 0})</span>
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
      banner.textContent = `Tests unitaires : ${testResult.passed}/${testResult.total} validés (v0.1.3)`;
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
            <div class="portrait-box rarity-${rarity}">${def ? def.sigil : "UN"}</div>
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
            <div class="portrait-box rarity-${def.rarity}">${def.sigil}</div>
            <div class="hero-meta">
              <div class="hero-name-line">
                <strong>${def.name}</strong>
                <span class="badge badge-faction">${def.faction}</span>
                <span class="badge">${def.rarity}</span>
              </div>
              <div class="muted">${FACTIONS[def.faction] || def.faction} · Niv.${inst.level} · Exemplaires: ${inst.copies || 1}</div>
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
    const rows = Object.keys(state.ownedHeroes).map((heroId) => {
      const def = findHeroDef(heroId);
      const inst = state.ownedHeroes[heroId];
      const bonusTxt = inst.gearPieces >= 4 ? " (+15% set actif)" : "";
      return `
        <div class="hero-row">
          <div class="hero-left">
            <div class="portrait-box rarity-${def ? def.rarity : "C"}">${def ? def.sigil : "EQ"}</div>
            <div class="hero-meta">
              <strong>${def ? def.name : heroId}</strong>
              <div class="muted">Équipement : ${inst.gearPieces}/4${bonusTxt}</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm" data-gear="${heroId}" ${state.adamantium < 30 || inst.gearPieces >= 4 ? "disabled" : ""}>
            +1 Pièce (30)
          </button>
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <div class="card">
        <h2>Arsenal &amp; Équipements</h2>
        <p class="muted">Un set complet de 4 pièces octroie +15% aux statistiques de base.</p>
        ${rows}
      </div>
    `;

    container.querySelectorAll("[data-gear]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const out = upgradeGearPiece(state, btn.getAttribute("data-gear"), 30);
        state = out.state;
        saveState();
        render();
      });
    });
  }

  function renderInstructionTab(container) {
    const rows = Object.keys(state.ownedHeroes).map((heroId) => {
      const def = findHeroDef(heroId);
      const inst = state.ownedHeroes[heroId];
      const tierLabel = SKILL_TIERS[inst.skillTier] || SKILL_TIERS[0];
      return `
        <div class="hero-row">
          <div class="hero-left">
            <div class="portrait-box rarity-${def ? def.rarity : "C"}">${def ? def.sigil : "IN"}</div>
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

  function renderRequisitionsTab(container) {
    const shardCardsHtml = SHARD_POOL.map((code) => {
      const cfg = SHARD_CONFIG[code];
      const qty = state.shards[code] || 0;
      return `
        <div class="shard-card shard-${code}">
          <div class="shard-emblem">${shardSvg(code, cfg.color)}</div>
          <div class="shard-title">${cfg.label}</div>
          <div class="shard-count">${qty} en stock</div>
          <div class="muted">${cfg.description}</div>
          <button type="button" class="btn ${code === "C" ? "btn-primary" : ""}" data-summon="${code}" ${qty <= 0 ? "disabled" : ""}>
            Invoquer (${code})
          </button>
        </div>
      `;
    }).join("");

    const lastSummonHtml = state.lastSummon
      ? `<div class="summon-banner">
           <div><strong>Dernier tirage :</strong> ${state.lastSummon.message}</div>
         </div>`
      : "";

    const filterBtnsHtml = ["ALL", "GI", "SM", "OR", "CH"].map((code) => {
      const label = code === "ALL" ? "Tous" : code;
      return `<button type="button" class="btn btn-sm ${factionFilter === code ? "btn-active" : ""}" data-filter="${code}">${label}</button>`;
    }).join("");

    const filteredHeroes = HEROES.filter((h) => factionFilter === "ALL" || h.faction === factionFilter);
    const ownedCount = Object.keys(state.ownedHeroes || {}).length;

    const codexListHtml = filteredHeroes.map((h) => {
      const owned = Boolean(state.ownedHeroes[h.id]);
      const copies = owned ? (state.ownedHeroes[h.id].copies || 1) : 0;
      const statusBadge = owned
        ? `<span class="status-chip status-owned">Recruté x${copies}</span>`
        : `<span class="status-chip status-locked">Disponible</span>`;

      return `
        <div class="hero-row">
          <div class="hero-left">
            <div class="portrait-box rarity-${h.rarity}">${h.sigil}</div>
            <div class="hero-meta">
              <div class="hero-name-line">
                <strong>${h.name}</strong>
                <span class="badge badge-faction">${h.faction}</span>
                <span class="badge">${h.rarity}</span>
              </div>
              <div class="muted">${FACTIONS[h.faction]} · ${RARITY_LABELS[h.rarity] || h.rarity}</div>
              <div class="muted">PV ${h.base.hp} · ATQ ${h.base.atk} · DEF ${h.base.def} · VIT ${h.base.spd}</div>
            </div>
          </div>
          ${statusBadge}
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <h2>Réquisitions d'éclats</h2>
          <span class="badge badge-faction">Sans pitié</span>
        </div>
        <p class="muted">Tirage direct : aucune pitié garantie, les doublons se convertissent en Adamantium.</p>
        ${lastSummonHtml}
        <div class="shard-grid">${shardCardsHtml}</div>
      </div>
      <div class="card">
        <div class="card-header-row">
          <h2>Liste des personnages</h2>
          <span class="muted">${ownedCount}/${HEROES.length} recrutés</span>
        </div>
        <div class="faction-filter-bar">${filterBtnsHtml}</div>
        ${codexListHtml}
      </div>
    `;

    container.querySelectorAll("[data-summon]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.getAttribute("data-summon");
        const out = summonHero(state, code);
        state = out.state;
        saveState();
        render();
      });
    });

    container.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        factionFilter = btn.getAttribute("data-filter") || "ALL";
        render();
      });
    });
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
