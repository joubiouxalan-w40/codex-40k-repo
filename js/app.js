(function () {
  "use strict";

  const state = global.GameEngine.loadState();
  const testReport = global.UnitTests.runAllUnitTests();

  let activeTab = "deploiement";
  let selectedModeId = "croisade";
  let selectedSquadIds = Object.keys(state.ownedHeroes).slice(0, 4);
  let selectedArsenalHeroId = Object.keys(state.ownedHeroes)[0];
  let selectedInstructionHeroId = Object.keys(state.ownedHeroes)[0];
  let selectedBookId = "frag";
  let lastCombatReport = null;
  let lastSummonMessage = "";

  const viewContainer = document.getElementById("view-container");
  const testBanner = document.getElementById("test-banner");

  function renderTestBanner() {
    testBanner.classList.remove("hidden", "ok", "err");
    if (testReport.failures.length === 0) {
      testBanner.classList.add("ok");
      testBanner.textContent = `✔ Tests unitaires auto : ${testReport.passedCount}/${testReport.total} validés au lancement.`;
    } else {
      testBanner.classList.add("err");
      const first = testReport.failures[0];
      testBanner.innerHTML = `
        <div><strong>${first.userLog}</strong></div>
        <pre class="tech-log">${first.techLog}</pre>
      `;
    }
  }

  function renderTopBar() {
    global.GameEngine.applyOfflineReservesRegen(state);
    document.getElementById("cmd-rank").textContent = `Rang Cmd ${state.commandRank}`;
    document.getElementById("tactical-reserves").textContent = `⚡ ${state.tacticalReserves}/100`;
    document.getElementById("adamantium-count").textContent = `⚙ ${state.adamantium} Adam.`;
    document.getElementById("books-count").textContent =
      `Livres: +1(${state.books.frag}) +2(${state.books.coded}) +3(${state.books.sanctified})`;
    document.getElementById("shards-count").textContent =
      `Éclats: C(${state.shards.cendre}) B(${state.shards.cobalt}) V(${state.shards.warp}) P(${state.shards.prisme})`;
  }

  function renderDeploiement() {
    const mode = global.GameData.DEPLOYMENT_MODES.find((m) => m.id === selectedModeId);
    const ownedList = Object.values(state.ownedHeroes);

    const modesHtml = global.GameData.DEPLOYMENT_MODES.map((m) => {
      const cost = global.GameData.TACTICAL_RESERVES_CONFIG.modeCosts[m.id];
      return `
        <button class="hero-pill ${m.id === selectedModeId ? "selected" : ""}" data-mode="${m.id}" type="button">
          <div><strong>${m.title}</strong> (${cost} ⚡)</div>
          <div class="muted">${m.restrictionText}</div>
        </button>
      `;
    }).join("");

    const squadHtml = ownedList.map((h) => {
      const tpl = global.GameEngine.getHeroTemplate(h.templateId);
      const hid = h.templateId;
      const isSel = selectedSquadIds.includes(hid);
      return `
        <button class="hero-pill ${isSel ? "selected" : ""}" data-toggle-squad="${hid}" type="button">
          <div><strong>${tpl.name}</strong></div>
          <div class="muted">${"★".repeat(h.stars)} Niv.${h.level} (${tpl.faction})</div>
        </button>
      `;
    }).join("");

    let combatHtml = "";
    if (lastCombatReport) {
      combatHtml = `
        <div class="card combat-arena">
          <h3 class="card-title">${lastCombatReport.victory ? "Victoire !" : "Défaite"} — ${lastCombatReport.lootSummary}</h3>
          <div class="muted">EXP (Déploiement uniquement) : ${lastCombatReport.expReports
            .map((e) => `${e.name} +${e.granted} EXP${e.levelUps ? ` (+${e.levelUps} niv)` : ""}`)
            .join(" | ")}</div>
          <div class="log-box">${lastCombatReport.logs.map((l) => `<div>${l}</div>`).join("")}</div>
        </div>
      `;
    }

    viewContainer.innerHTML = `
      <div class="card">
        <h2 class="card-title">Déploiement (seul gain d'EXP)</h2>
        <div class="muted">Croisade actuelle : Étape ${state.croisadeStage} • ${mode.subtitle}</div>
        <div class="grid-2" style="margin-top:8px;">${modesHtml}</div>
      </div>
      <div class="card">
        <h3 class="card-title">Escouade (max ${mode.maxSquad})</h3>
        <div class="grid-2">${squadHtml}</div>
        <button id="btn-launch-combat" class="btn btn-primary" style="margin-top:10px;" type="button">
          Engager le combat
        </button>
      </div>
      ${combatHtml}
    `;

    viewContainer.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedModeId = btn.dataset.mode;
        const m = global.GameData.DEPLOYMENT_MODES.find((x) => x.id === selectedModeId);
        selectedSquadIds = selectedSquadIds.slice(0, m.maxSquad);
        render();
      });
    });

    viewContainer.querySelectorAll("[data-toggle-squad]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hid = btn.dataset.toggleSquad;
        const m = global.GameData.DEPLOYMENT_MODES.find((x) => x.id === selectedModeId);
        if (selectedSquadIds.includes(hid)) {
          selectedSquadIds = selectedSquadIds.filter((x) => x !== hid);
        } else if (selectedSquadIds.length < m.maxSquad) {
          selectedSquadIds.push(hid);
        } else {
          selectedSquadIds = [...selectedSquadIds.slice(1), hid];
        }
        render();
      });
    });

    document.getElementById("btn-launch-combat").addEventListener("click", () => {
      const res = global.GameEngine.runTurnCombat(state, selectedModeId, selectedSquadIds);
      if (!res.ok) {
        alert(res.reason);
        return;
      }
      lastCombatReport = res;
      render();
    });
  }

  function renderArsenal() {
    const owned = Object.values(state.ownedHeroes);
    const hero = state.ownedHeroes[selectedArsenalHeroId] || owned[0];
    const tpl = global.GameEngine.getHeroTemplate(hero.templateId);
    const stats = global.GameEngine.getComputedHeroStats(hero);

    const pillsHtml = owned.map((h) => {
      const t = global.GameEngine.getHeroTemplate(h.templateId);
      return `<button class="hero-pill ${h.templateId === hero.templateId ? "selected" : ""}" data-ars-hero="${h.templateId}" type="button">
        <strong>${t.name}</strong><div class="muted">${"★".repeat(h.stars)} Niv.${h.level}</div>
      </button>`;
    }).join("");

    const gearHtml = Object.values(state.inventoryGear).map((g) => {
      const isEquipped = hero.gear[g.slot] && hero.gear[g.slot].uid === g.uid;
      return `<div class="combatant-row">
        <div>
          <div><strong>${g.name}</strong> (+${g.level}) • ${g.slot}</div>
          <div class="muted">Stat: ${g.mainStat.toUpperCase()} (${g.mainBase}) ${g.isTwoHanded ? "• 2 Mains (-DÉF)" : ""}</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn-tiny" data-equip="${g.uid}" type="button">${isEquipped ? "Équipé" : "Équiper"}</button>
          <button class="btn-tiny" data-up-gear="${g.uid}" type="button">+1 Adam</button>
        </div>
      </div>`;
    }).join("");

    viewContainer.innerHTML = `
      <div class="card">
        <h2 class="card-title">Arsenal — ${tpl.name}</h2>
        <div class="grid-2">${pillsHtml}</div>
        <div class="stat-grid">
          <div class="stat-box">PV<br><strong>${stats.hp}</strong></div>
          <div class="stat-box">ATQ<br><strong>${stats.atk}</strong></div>
          <div class="stat-box">DÉF<br><strong>${stats.def}</strong></div>
          <div class="stat-box">VIT<br><strong>${stats.spd}</strong></div>
          <div class="stat-box">T.CRIT<br><strong>${stats.critRate}%</strong></div>
          <div class="stat-box">D.CRIT<br><strong>${stats.critDmg}%</strong></div>
          <div class="stat-box">PRÉC<br><strong>${stats.acc}</strong></div>
          <div class="stat-box">RÉS<br><strong>${stats.res}</strong></div>
        </div>
      </div>
      <div class="card">
        <h3 class="card-title">Équipements (Sets 2 pcs = +15% base)</h3>
        ${gearHtml}
      </div>
    `;

    viewContainer.querySelectorAll("[data-ars-hero]").forEach((b) => {
      b.addEventListener("click", () => {
        selectedArsenalHeroId = b.dataset.arsHero;
        render();
      });
    });

    viewContainer.querySelectorAll("[data-equip]").forEach((b) => {
      b.addEventListener("click", () => {
        const piece = state.inventoryGear[b.dataset.equip];
        if (!piece) return;
        if (piece.isTwoHanded) {
          hero.gear["Arme 1"] = piece;
          hero.gear["Arme 2"] = piece;
        } else {
          hero.gear[piece.slot] = piece;
        }
        global.GameEngine.saveState(state);
        render();
      });
    });

    viewContainer.querySelectorAll("[data-up-gear]").forEach((b) => {
      b.addEventListener("click", () => {
        const up = global.GameEngine.upgradeGearWithAdamantium(state, b.dataset.upGear);
        if (!up.ok) {
          alert(up.reason);
          return;
        }
        global.GameEngine.saveState(state);
        render();
      });
    });
  }

  function renderInstruction() {
    const owned = Object.values(state.ownedHeroes);
    const hero = state.ownedHeroes[selectedInstructionHeroId] || owned[0];
    const tpl = global.GameEngine.getHeroTemplate(hero.templateId);

    const heroBtns = owned.map((h) => {
      const t = global.GameEngine.getHeroTemplate(h.templateId);
      return `<button class="hero-pill ${h.templateId === hero.templateId ? "selected" : ""}" data-inst-hero="${h.templateId}" type="button">
        <strong>${t.name}</strong><div class="muted">${"★".repeat(h.stars)} Niv.${h.level}</div>
      </button>`;
    }).join("");

    const bookBtns = Object.values(global.GameData.TACTICAL_BOOKS).map((bk) => {
      const qty = state.books[bk.id] || 0;
      return `<button class="hero-pill ${selectedBookId === bk.id ? "selected" : ""}" data-book="${bk.id}" type="button">
        <strong>+${bk.gain} Niv.</strong> (${qty})<div class="muted">${bk.label}</div>
      </button>`;
    }).join("");

    const skillRows = ["a1", "a2", "a3"].map((sk) => {
      const idx = hero.skillLevels[sk] || 0;
      const tier = global.GameData.SKILL_TIERS[idx];
      return `<div class="combatant-row">
        <div>
          <strong>${sk.toUpperCase()} — ${tpl.skills[sk].name}</strong>
          <div class="muted">Palier actuel : ${tier}</div>
        </div>
        <button class="btn-tiny" data-up-skill="${sk}" type="button">Appliquer livre</button>
      </div>`;
    }).join("");

    viewContainer.innerHTML = `
      <div class="card">
        <h2 class="card-title">Salle d'instruction</h2>
        <div class="muted">EXP uniquement en Déploiement. Livres : surplus perdu au palier Absolu.</div>
        <div class="grid-2" style="margin-top:8px;">${heroBtns}</div>
      </div>
      <div class="card">
        <h3 class="card-title">Choisir un livre de Données tactiques</h3>
        <div class="grid-2">${bookBtns}</div>
      </div>
      <div class="card">
        <h3 class="card-title">Compétences actives</h3>
        ${skillRows}
      </div>
    `;

    viewContainer.querySelectorAll("[data-inst-hero]").forEach((b) => {
      b.addEventListener("click", () => {
        selectedInstructionHeroId = b.dataset.instHero;
        render();
      });
    });

    viewContainer.querySelectorAll("[data-book]").forEach((b) => {
      b.addEventListener("click", () => {
        selectedBookId = b.dataset.book;
        render();
      });
    });

    viewContainer.querySelectorAll("[data-up-skill]").forEach((b) => {
      b.addEventListener("click", () => {
        if ((state.books[selectedBookId] || 0) <= 0) {
          alert("Aucun livre de ce type disponible.");
          return;
        }
        state.books[selectedBookId] -= 1;
        const res = global.GameEngine.upgradeSkillWithBook(hero, b.dataset.upSkill, selectedBookId);
        global.GameEngine.saveState(state);
        alert(`Palier : ${res.tierName}${res.wastedLevels ? ` (${res.wastedLevels} niveau(x) excédentaires perdus)` : ""}`);
        render();
      });
    });
  }

  function renderRequisitions() {
    const codexCards = global.GameData.HERO_TEMPLATES.map((tpl) => {
      const owned = state.ownedHeroes[tpl.id];
      return `<div class="hero-pill ${owned ? "" : "unowned"}">
        <div><strong>${tpl.name}</strong></div>
        <div class="muted">${tpl.rarity.toUpperCase()} • ${tpl.race}</div>
        <div class="muted">${owned ? `${"★".repeat(owned.stars)} Niv.${owned.level}` : "Non acquis"}</div>
        ${tpl.passive ? `<div class="muted">Passif : ${tpl.passive}</div>` : ""}
      </div>`;
    }).join("");

    viewContainer.innerHTML = `
      <div class="card">
        <h2 class="card-title">Réquisitions (Sans pitié • Pas de doublon)</h2>
        <div class="grid-2">
          <button class="btn" data-summon="cendre" type="button">Éclat Cendre (${state.shards.cendre})</button>
          <button class="btn" data-summon="cobalt" type="button">Éclat Cobalt (${state.shards.cobalt})</button>
          <button class="btn" data-summon="warp" type="button">Éclat Warp (${state.shards.warp})</button>
          <button class="btn" data-summon="prisme" type="button">Éclat Prisme (${state.shards.prisme})</button>
        </div>
        ${lastSummonMessage ? `<div class="muted" style="margin-top:8px;color:var(--gold);">${lastSummonMessage}</div>` : ""}
      </div>
      <div class="card">
        <h3 class="card-title">Codex des personnages</h3>
        <div class="grid-2">${codexCards}</div>
      </div>
    `;

    viewContainer.querySelectorAll("[data-summon]").forEach((b) => {
      b.addEventListener("click", () => {
        const res = global.GameEngine.summonHero(state, b.dataset.summon);
        if (!res.ok) {
          lastSummonMessage = res.reason;
        } else {
          lastSummonMessage = `Nouveau héros : ${res.template.name} (${res.stars}★) !`;
          global.GameEngine.saveState(state);
        }
        render();
      });
    });
  }

  function render() {
    renderTopBar();
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === activeTab);
    });
    if (activeTab === "deploiement") renderDeploiement();
    else if (activeTab === "arsenal") renderArsenal();
    else if (activeTab === "instruction") renderInstruction();
    else renderRequisitions();
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      render();
    });
  });

  document.getElementById("btn-reset-save").addEventListener("click", () => {
    localStorage.removeItem(global.GameEngine.STORAGE_KEY);
    location.reload();
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  renderTestBanner();
  render();
})();
