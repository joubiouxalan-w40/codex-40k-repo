(function (root) {
  const { createInitialState } = root.GameData;
  const { runSkirmish, upgradeGearPiece, applyBook, summonHero } = root.GameEngine;

  function assert(cond, msg) {
    if (!cond) {
      throw new Error(msg || "Assertion échouée");
    }
  }

  function runAllTests() {
    const t0 = createInitialState();
    assert(t0.tacticalReserves === 100, "Réserves initiales = 100");

    const t1 = runSkirmish(t0, 12);
    assert(t1.ok === true && t1.state.tacticalReserves === 88, "Escarmouche consomme 12 réserves");

    const t2 = upgradeGearPiece(t1.state, "conscrit_gi", 30);
    assert(t2.ok === true && t2.state.ownedHeroes.conscrit_gi.gearPieces === 1, "Équipement +1 pièce");

    const t3 = applyBook(t2.state, "conscrit_gi", 1);
    assert(t3.ok === true && t3.state.ownedHeroes.conscrit_gi.skillTier === 1, "Livre +1 augmente le palier");

    const t4 = summonHero(t3.state, "C", () => 0);
    assert(t4.ok === true && t4.state.shards.C === 1, "Invocation consomme un éclat C");

    return { passed: 5, total: 5, ok: true };
  }

  root.UnitTests = { runAllTests };
})(typeof globalThis !== "undefined" ? globalThis : window);
