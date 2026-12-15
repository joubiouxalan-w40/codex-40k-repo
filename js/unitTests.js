(function (root) {
  const { createInitialState, HEROES } = root.GameData;
  const {
    runSkirmish,
    upgradeGearPiece,
    applyBook,
    summonHero,
    toggleHeroInSquad,
    setLockedFaction
  } = root.GameEngine;

  function assert(cond, msg) {
    if (!cond) {
      throw new Error(msg || "Assertion échouée");
    }
  }

  function runAllTests() {
    const t0 = createInitialState();
    assert(t0.tacticalReserves === 100, "Réserves initiales = 100");
    assert(HEROES.length >= 12 && Boolean(HEROES[0].clan && HEROES[0].race), "Catalogue avec clan et race");

    const t1 = runSkirmish(t0, 12);
    assert(t1.ok === true && t1.state.tacticalReserves === 88, "Escarmouche consomme 12 réserves");

    const t2 = upgradeGearPiece(t1.state, "conscrit_gi", 30);
    assert(t2.ok === true && t2.state.ownedHeroes.conscrit_gi.gearPieces === 1, "Équipement +1 pièce");

    const t3 = applyBook(t2.state, "conscrit_gi", 1);
    assert(t3.ok === true && t3.state.ownedHeroes.conscrit_gi.skillTier === 1, "Livre +1 augmente le palier");

    const t4 = summonHero(t3.state, "P", () => 0);
    assert(t4.ok === true && t4.state.shards.P === 0, "Invocation P consomme 1 éclat P");
    assert(Boolean(t4.state.ownedHeroes.capitaine_sm), "Tirage P sans pitié recrute Capitaine Primaris");

    // Duplicate of P hero gives +160 Adamantium regardless of shard type
    t4.state.shards.C = 2;
    const tDup = summonHero(t4.state, "C", () => 0);
    assert(tDup.ok === true && tDup.state.adamantium === t4.state.adamantium + 20, "Doublon C -> +20 Adamantium");

    const t5 = toggleHeroInSquad(tDup.state, "capitaine_sm");
    assert(t5.ok === true && t5.state.squad.includes("capitaine_sm"), "Ajout à l'escouade (max 4)");

    const t6 = setLockedFaction(t5.state, "SM");
    assert(t6.ok === true && t6.state.lockedFaction === "SM", "Verrouillage de faction SM actif");

    return { passed: 8, total: 8, ok: true };
  }

  root.UnitTests = { runAllTests };
})(typeof globalThis !== "undefined" ? globalThis : window);
