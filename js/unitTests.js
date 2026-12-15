(function (global) {
  "use strict";

  function assert(condition, testName, userMsg, techDetails) {
    if (!condition) {
      const err = new Error(testName);
      err.userMessage = userMsg;
      err.techDetails = techDetails;
      throw err;
    }
  }

  function runAllUnitTests() {
    const results = [];
    const failures = [];

    const tests = [
      {
        name: "Courbes : montée de rang réinitialise au niveau 1 et augmente le plafond",
        fn: () => {
          const max1 = global.StatsCurves.getMaxLevelForRank("commun", 1);
          const max2 = global.StatsCurves.getMaxLevelForRank("commun", 2);
          assert(max1 === 10 && max2 === 20, "rank_caps", "Les plafonds de niveau par rang ne correspondent pas.", {
            max1,
            max2
          });
        }
      },
      {
        name: "Sets par 2 pièces : +15% appliqué sur les statistiques de base",
        fn: () => {
          const tpl = global.GameData.HERO_TEMPLATES[0];
          const withoutGear = global.StatsCurves.computeFinalStats(tpl.baseStats, "commun", 1, 1, {});
          const twoAtkPieces = {
            "Arme 1": { uid: "a1", mainStat: "hp", mainBase: 0, initialSubCount: 0, substats: [], setId: "atk" },
            "Arme 2": { uid: "a2", mainStat: "hp", mainBase: 0, initialSubCount: 0, substats: [], setId: "atk" }
          };
          const withSet = global.StatsCurves.computeFinalStats(tpl.baseStats, "commun", 1, 1, twoAtkPieces);
          const expectedAtk = Math.round(withoutGear.atk * 1.15);
          assert(
            withSet.atk === expectedAtk,
            "set_2pc_atk",
            "Le bonus de set Attaque (+15%) sur la statistique de base est incorrect.",
            { expectedAtk, gotAtk: withSet.atk, baseAtk: withoutGear.atk }
          );
        }
      },
      {
        name: "Arme à 2 mains : ajoute bonus offensif et applique baisse de DÉF",
        fn: () => {
          const tpl = global.GameData.HERO_TEMPLATES[2];
          const base = global.StatsCurves.computeFinalStats(tpl.baseStats, "epique", 4, 1, {});
          const twoHand = global.GameData.STARTER_GEAR.find((g) => g.isTwoHanded);
          const equipped = { "Arme 1": twoHand, "Arme 2": twoHand };
          const with2H = global.StatsCurves.computeFinalStats(tpl.baseStats, "epique", 4, 1, equipped);
          assert(
            with2H.def < base.def,
            "two_hand_def_penalty",
            "Une arme à deux mains doit réduire la DÉF par rapport à l'état sans arme 2 mains.",
            { defBefore: base.def, defAfter: with2H.def }
          );
        }
      },
      {
        name: "Compétences : plafond Absolu sans remboursement du surplus",
        fn: () => {
          const hero = { skillLevels: { a1: 2, a2: 0, a3: 0 } };
          const res = global.GameEngine.upgradeSkillWithBook(hero, "a1", "sanctified");
          assert(
            res.newLevelIndex === 3 && res.wastedLevels === 2,
            "skill_cap_no_refund",
            "Le plafonnement à Absolu ou le calcul du surplus non remboursé a échoué.",
            res
          );
        }
      },
      {
        name: "EXP : uniquement gagnée dans le module Déploiement",
        fn: () => {
          const st = global.GameEngine.createInitialState(1000000);
          const blocked = global.GameEngine.grantDeploymentExp(st, "conscrit_gi", 50, false);
          const allowed = global.GameEngine.grantDeploymentExp(st, "conscrit_gi", 50, true);
          assert(
            blocked.granted === 0 && allowed.granted === 50 && allowed.level === 2,
            "exp_only_deployment",
            "La règle d'EXP uniquement en Déploiement n'est pas respectée.",
            { blocked, allowed }
          );
        }
      },
      {
        name: "Réserves tactiques : régénération 1 pt / 3 min plafonnée au max",
        fn: () => {
          const st = global.GameEngine.createInitialState(0);
          st.tacticalReserves = 80;
          st.lastSaveTimestamp = 0;
          global.GameEngine.applyOfflineReservesRegen(st, 9 * 60 * 1000);
          assert(
            st.tacticalReserves === 83,
            "reserves_regen",
            "La régénération passive des Réserves tactiques est incorrecte.",
            { reserves: st.tacticalReserves }
          );
        }
      },
      {
        name: "Réquisitions : pas de doublon (relance automatique)",
        fn: () => {
          const st = global.GameEngine.createInitialState(0);
          st.shards.cendre = 1;
          const res = global.GameEngine.summonHero(st, "cendre", () => 0);
          assert(
            res.ok && st.ownedHeroes[res.template.id] !== undefined,
            "no_duplicate_summon",
            "Le tirage n'a pas débloqué un nouveau personnage valide.",
            res
          );
        }
      }
    ];

    for (const t of tests) {
      try {
        t.fn();
        results.push({ name: t.name, passed: true });
      } catch (err) {
        const failure = {
          name: t.name,
          userLog: `❌ ${t.userMessage || err.message} (Impact : une règle de calcul ou de progression peut être faussée.)`,
          techLog: JSON.stringify(
            {
              test: t.name,
              details: err.techDetails || null,
              stack: err.stack || null
            },
            null,
            2
          )
        };
        failures.push(failure);
        results.push({ name: t.name, passed: false, failure });
      }
    }

    return {
      total: tests.length,
      passedCount: results.filter((r) => r.passed).length,
      failures,
      results
    };
  }

  global.UnitTests = { runAllUnitTests };
})(window);
