(function (root) {
  const STORAGE_KEY = "codex_40k_state_v012";
  const { FACTIONS, HEROES, SKILL_TIERS, createInitialState } = root.GameData;
  const { findHeroDef, runSkirmish, upgradeGearPiece, applyBook, summonHero, getHeroEffectiveStats } = root.GameEngine;
  const { runAllTests } = root.UnitTests;

  let activeTab = "deploy";
  let state = loadState();
  let testResult = { passed: 0, total: 0, ok: false, error: "" };

  function loadState() {
    try {
      const raw = root.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return Object.assign(createInitialState(), JSON.parse(raw));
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
      testResult = { passed: 0, total: 5, ok: false, error: err && err.message ? err.message : String(err) };
    }
  }

  function renderTopBar() {
    const topEl = document.getElementById("top-bar");
    if (!topEl) return;
    topEl.innerHTML = `
      <div class="top-pill">Rang Cmd ${state.cmdRank}</div>
      <div class="top-pill">⚡ ${state.tacticalReserves}/${state.maxReserves}</div>
      <div class="top-pill">⚙ ${state.adamantium} Adam.</div>
      <div class="top-subbar">
        <span>Livres: +1(${state.books[1] || 0}) +2(${state.books[2] || 0}) +3(${state.books[3] || 0})</span>
        <span>Éclats: C(${state.shards.C || 0}) B(${state.shards.B || 0}) V(${state.shards.V || 0}) P(${state.shards.P || 0})</span>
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
      banner.textContent = `Tests unitaires : ${testResult.passed}/${testResult.total} validés (v0.1.2)`;
    } else {
      banner.className = "test-banner fail";
      banner.textContent = `Tests en échec : ${testResult.error || "erreur inconnue"}`;
    }
  }

  function renderDeployTab(container) {
    const squadHtml = state.squad.map((heroId) => {
      const def = findHeroDef(heroId);
      const inst = state.ownedHeroes[heroId];
      const stats = getHeroEffectiveStats(heroId, inst);
      return `
        <div class="hero-row">
          <div>
            <strong>${def ? def.name : heroId}</strong>
            <div class="muted">${def ? FACTIONS[def.faction] || def.faction : ""} · Niv.${inst ? inst.level : 1} · ★${inst ? inst.rankStars : 1}</div>
          </div>
          <div class="muted">PV ${stats.hp} · ATQ ${stats.atk}</div>
        </div>
      `;
    }).join("");

    const logHtml = (state.lastLog || []).map((line) => `<div>${line}</div>`).join("");

    container.innerHTML = `
      <div class="card">
        <h2>Escouade active (4 max)</h2>
        ${squadHtml || '<p class="muted">Aucune unité déployée.</p>'}
        <button type="button" id="btn-skirmish" class="btn btn-primary" ${state.tacticalReserves < 12 ? "disabled" : ""}>
          Lancer une escarmouche (-12 ⚡)
        </button>
      </div>
      <div class="card">
        <h2>Journal tactique</h2>
        <div class="log-box">${logHtml}</div>
      </div>
    `;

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
          <div>
            <strong>${def ? def.name : heroId}</strong>
            <div class="muted">Équipement : ${inst.gearPieces}/4${bonusTxt}</div>
          </div>
          <button type="button" class="btn" style="width:auto;" data-gear="${heroId}" ${state.adamantium < 30 || inst.gearPieces >= 4 ? "disabled" : ""}>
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
          <div>
            <strong>${def ? def.name : heroId}</strong>
            <div class="muted">Palier actuel : ${tierLabel}</div>
          </div>
          <button type="button" class="btn" style="width:auto;" data-book="${heroId}" ${(state.books[1] || 0) <= 0 || inst.skillTier >= SKILL_TIERS.length - 1 ? "disabled" : ""}>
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
    const logHtml = (state.lastLog || []).slice(0, 5).map((line) => `<div>${line}</div>`).join("");
    container.innerHTML = `
      <div class="card">
        <h2>Réquisitions d'éclats</h2>
        <p class="muted">Invocation directe sans pitié à partir des éclats disponibles.</p>
        <button type="button" id="btn-summon-c" class="btn btn-primary" ${(state.shards.C || 0) <= 0 ? "disabled" : ""}>
          Invoquer avec 1 Éclat C (${state.shards.C || 0} dispo)
        </button>
      </div>
      <div class="card">
        <h2>Derniers rapports</h2>
        <div class="log-box">${logHtml}</div>
      </div>
    `;

    const btnC = document.getElementById("btn-summon-c");
    if (btnC) {
      btnC.addEventListener("click", () => {
        const out = summonHero(state, "C");
        state = out.state;
        saveState();
        render();
      });
    }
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
