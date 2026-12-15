(function (global) {
  "use strict";

  const SKILL_TIERS = ["Base", "Améliorée", "Efficace", "Absolu"];

  const TACTICAL_BOOKS = {
    frag: { id: "frag", label: "Données tactiques fragmentaires", gain: 1 },
    coded: { id: "coded", label: "Données tactiques codifiées", gain: 2 },
    sanctified: { id: "sanctified", label: "Données tactiques sanctifiées", gain: 3 }
  };

  const TACTICAL_RESERVES_CONFIG = {
    max: 100,
    regenIntervalMs: 3 * 60 * 1000,
    modeCosts: {
      croisade: 6,
      forteresse: 10,
      theatre: 10,
      incursion: 12
    }
  };

  const HERO_TEMPLATES = [
    {
      id: "conscrit_gi",
      name: "Conscrit du Munitorum",
      faction: "Impérium",
      race: "Garde impériale",
      rarity: "commun",
      isNamedMythic: false,
      baseStats: { hp: 700, atk: 85, def: 75, spd: 92, critRate: 15, critDmg: 150, acc: 10, res: 10 },
      skills: {
        a1: { name: "Tir au fusil laser", cd: 0, mult: 1.0, effect: "dmg" },
        a2: { name: "Salve disciplinée", cd: 2, mult: 1.25, buff: { id: "atk_up", turns: 2 }, effect: "dmg_buff" },
        a3: { name: "Ordre : Tenez la ligne !", cd: 3, mult: 0.9, buff: { id: "def_up", turns: 2 }, effect: "def_buff" }
      }
    },
    {
      id: "sergent_cadien",
      name: "Sergent d'Infanterie Cadien",
      faction: "Impérium",
      race: "Garde impériale",
      rarity: "rare",
      isNamedMythic: false,
      baseStats: { hp: 820, atk: 105, def: 95, spd: 96, critRate: 18, critDmg: 150, acc: 25, res: 20 },
      skills: {
        a1: { name: "Pistolet-bolter & baïonnette", cd: 0, mult: 1.05, effect: "dmg" },
        a2: { name: "Grenade incendiaire", cd: 3, mult: 1.1, debuff: { id: "flame", turns: 2 }, effect: "debuff" },
        a3: { name: "Vox-relais de ralliement", cd: 4, mult: 0.8, buff: { id: "heal_hot", turns: 2 }, effect: "heal" }
      }
    },
    {
      id: "intercessor_vet",
      name: "Sergent Vétéran Intercessor",
      faction: "Impérium",
      race: "Space Marines",
      rarity: "epique",
      isNamedMythic: false,
      baseStats: { hp: 960, atk: 125, def: 120, spd: 100, critRate: 20, critDmg: 155, acc: 35, res: 30 },
      skills: {
        a1: { name: "Tir de fusil bolter", cd: 0, mult: 1.1, effect: "dmg" },
        a2: { name: "Frappe tronçonneuse", cd: 2, mult: 1.25, debuff: { id: "bleed", turns: 99 }, effect: "debuff" },
        a3: { name: "Bouclier de la Foi", cd: 3, mult: 1.0, buff: { id: "def_up", turns: 2 }, effect: "def_buff" }
      }
    },
    {
      id: "maitre_chapitre",
      name: "Maître de Chapitre",
      faction: "Impérium",
      race: "Space Marines",
      rarity: "legendaire",
      isNamedMythic: false,
      baseStats: { hp: 1120, atk: 145, def: 135, spd: 104, critRate: 25, critDmg: 165, acc: 50, res: 45 },
      skills: {
        a1: { name: "Lame énergétique du Chapitre", cd: 0, mult: 1.15, effect: "dmg" },
        a2: { name: "Litanie de Fureur", cd: 3, mult: 1.2, buff: { id: "atk_up", turns: 2 }, effect: "dmg_buff" },
        a3: { name: "Jugement d'Acier", cd: 4, mult: 1.65, debuff: { id: "bleed", turns: 99 }, effect: "debuff" }
      }
    },
    {
      id: "marneus_calgar",
      name: "Marneus Calgar",
      faction: "Impérium",
      race: "Space Marines",
      rarity: "mythique",
      isNamedMythic: true,
      passive: "Bouclier d'Ultramar : +10 % DÉF et immunité aux debuffs au tour 1.",
      baseStats: { hp: 1300, atk: 165, def: 160, spd: 108, critRate: 28, critDmg: 175, acc: 65, res: 60 },
      skills: {
        a1: { name: "Gantelets d'Ultramar", cd: 0, mult: 1.25, effect: "dmg" },
        a2: { name: "Tempête de Bolters", cd: 3, mult: 1.35, debuff: { id: "buff_block", turns: 2 }, effect: "debuff" },
        a3: { name: "Poing de l'Empereur", cd: 4, mult: 1.85, buff: { id: "def_up", turns: 2 }, effect: "def_buff" }
      }
    },
    {
      id: "aspirant_smc",
      name: "Aspirant Champion du Chaos",
      faction: "Chaos",
      race: "Space Marines du Chaos",
      rarity: "epique",
      isNamedMythic: false,
      baseStats: { hp: 940, atk: 132, def: 112, spd: 101, critRate: 22, critDmg: 160, acc: 40, res: 25 },
      skills: {
        a1: { name: "Bolter corrompu", cd: 0, mult: 1.1, effect: "dmg" },
        a2: { name: "Lame souillée", cd: 2, mult: 1.25, debuff: { id: "bleed", turns: 99 }, effect: "debuff" },
        a3: { name: "Fureur des Dieux Sombres", cd: 3, mult: 1.55, buff: { id: "atk_up", turns: 2 }, effect: "dmg_buff" }
      }
    },
    {
      id: "guerrier_tyranide",
      name: "Guerrier Tyranide",
      faction: "Xénos",
      race: "Tyranides",
      rarity: "rare",
      isNamedMythic: false,
      baseStats: { hp: 860, atk: 110, def: 92, spd: 103, critRate: 20, critDmg: 155, acc: 30, res: 20 },
      skills: {
        a1: { name: "Griffes tranchantes", cd: 0, mult: 1.05, effect: "dmg" },
        a2: { name: "Dard à venin / Épine", cd: 2, mult: 1.15, debuff: { id: "bleed", turns: 99 }, effect: "debuff" },
        a3: { name: "Synapse de Ruche", cd: 3, mult: 1.1, buff: { id: "atk_up", turns: 2 }, effect: "dmg_buff" }
      }
    }
  ];

  const STARTER_GEAR = [
    {
      uid: "gear_helm_1",
      name: "Casque Mk X d'assaut",
      slot: "Casque",
      rarity: "rare",
      stars: 3,
      level: 0,
      specialized: true,
      allowedRaces: ["Space Marines"],
      mainStat: "hp",
      mainBase: 140,
      initialSubCount: 1,
      setId: "hp",
      substats: [{ stat: "def", base: 12, step: 6 }]
    },
    {
      uid: "gear_armor_1",
      name: "Armure énergétique Mk X",
      slot: "Armure",
      rarity: "rare",
      stars: 3,
      level: 0,
      specialized: true,
      allowedRaces: ["Space Marines"],
      mainStat: "def",
      mainBase: 45,
      initialSubCount: 1,
      setId: "def",
      substats: [{ stat: "hp", base: 110, step: 55 }]
    },
    {
      uid: "gear_shield_1",
      name: "Bouclier tempête",
      slot: "Arme 1",
      rarity: "epique",
      stars: 4,
      level: 0,
      specialized: true,
      allowedRaces: ["Space Marines", "Garde impériale"],
      mainStat: "def",
      mainBase: 85,
      initialSubCount: 2,
      setId: "def",
      substats: [
        { stat: "res", base: 10, step: 5 },
        { stat: "hp", base: 120, step: 60 }
      ]
    },
    {
      uid: "gear_shield_2",
      name: "Bouclier d'assaut renforcé",
      slot: "Arme 2",
      rarity: "rare",
      stars: 3,
      level: 0,
      specialized: false,
      allowedRaces: [],
      mainStat: "def",
      mainBase: 70,
      initialSubCount: 1,
      setId: "def",
      substats: [{ stat: "res", base: 8, step: 4 }]
    },
    {
      uid: "gear_2h_1",
      name: "Bolter lourd d'assaut (2 mains)",
      slot: "Arme 1",
      rarity: "epique",
      stars: 4,
      level: 0,
      isTwoHanded: true,
      specialized: true,
      allowedRaces: ["Space Marines", "Space Marines du Chaos"],
      mainStat: "atk",
      mainBase: 75,
      initialSubCount: 2,
      setId: "atk",
      twoHandBonus: { atkPct: 12, critRatePct: 5, critDmgPct: 10, defPenaltyPct: 15 },
      substats: [
        { stat: "critRate", base: 3, step: 1.5 },
        { stat: "critDmg", base: 8, step: 4 }
      ]
    },
    {
      uid: "gear_relic_1",
      name: "Sceau de pureté",
      slot: "Relique 1",
      rarity: "rare",
      stars: 3,
      level: 0,
      specialized: true,
      allowedFaction: "Impérium",
      mainStat: "res",
      mainBase: 18,
      initialSubCount: 1,
      setId: "res",
      substats: [{ stat: "acc", base: 8, step: 4 }]
    }
  ];

  const DEPLOYMENT_MODES = [
    {
      id: "croisade",
      title: "Croisade",
      subtitle: "Ligne de quête unique — toute faction/race autorisée",
      maxSquad: 4,
      restrictionText: "Aucune restriction"
    },
    {
      id: "forteresse",
      title: "Forteresse",
      subtitle: "Récompenses ciblées : Adamantium & Données tactiques",
      maxSquad: 4,
      restrictionText: "Aucune restriction"
    },
    {
      id: "theatre",
      title: "Théâtre d'opérations",
      subtitle: "Contrainte de faction : Impérium uniquement",
      maxSquad: 4,
      requiredFaction: "Impérium",
      restrictionText: "Faction : Impérium"
    },
    {
      id: "incursion",
      title: "Incursion",
      subtitle: "1 seul combattant déployé — gros butin de palier",
      maxSquad: 1,
      restrictionText: "1 seul personnage"
    }
  ];

  global.GameData = {
    SKILL_TIERS,
    TACTICAL_BOOKS,
    TACTICAL_RESERVES_CONFIG,
    HERO_TEMPLATES,
    STARTER_GEAR,
    DEPLOYMENT_MODES
  };
})(window);
