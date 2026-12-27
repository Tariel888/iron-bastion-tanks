// Playable Tank Computation, Permanent Global Upgrades, Enemy Archetypes & Tank CS Buy Menu
import { getNation, getVehicleDef, ALL_VEHICLES } from './nations.js';
import { ALL_CHASSIS_MODULES, getRankInfo } from './progression.js';

export const TANK_CLASSES = ALL_VEHICLES;
export const TANK_CLASS_LIST = Object.values(ALL_VEHICLES);

// Player-Selectable Combat Difficulty Presets (4 tiers including Hardcore Marshal!)
export const DIFFICULTIES = {
  recruit: {
    id: 'recruit',
    name: { ru: 'НОВОБРАНЕЦ', tr: 'ACEMİ', az: 'ƏSGƏR', en: 'RECRUIT' },
    desc: {
      ru: 'Спокойный темп, макс. 3 врага сразу, +1 союзный танк на старте, +225 CP',
      tr: 'Sakin tempo, aynı anda maks. 3 düşman, başlangıçta +1 müttefik tank, +225 CP',
      az: 'Sakit temp, eyni vaxtda maks. 3 düşmən, başlanğıcda +1 müttəfiq tank, +225 CP',
      en: 'Calm pace, max 3 active enemies, +1 allied escort tank at start, +225 CP'
    },
    maxActiveCap: 3,
    maxActiveOffset: -2,
    spawnMult: 1.42,
    enemyHpMult: 0.80,
    enemyDmgMult: 0.72,
    airThreatMult: 1.4,
    startCp: 225,
    rewardMult: 0.90,
    startEscort: 1,
    aiAggro: 0.82
  },
  officer: {
    id: 'officer',
    name: { ru: 'ОФИЦЕР', tr: 'SUBAY', az: 'ZABİT', en: 'OFFICER' },
    desc: {
      ru: 'Реалистичный тактический бой: крепкая броня врага, до 5 целей сразу, +5% наград',
      tr: 'Gerçekçi taktik savaş: güçlü düşman zırhı, 5 hedefe kadar, +%5 ödül',
      az: 'Real taktiki döyüş: möhkəm düşmən zirehi, 5 hədəfə qədər, +5% mükafat',
      en: 'Realistic tactical combat: tougher enemy armor, up to 5 active, +5% rewards'
    },
    maxActiveCap: 5,
    maxActiveOffset: -1,
    spawnMult: 1.05,
    enemyHpMult: 1.18,
    enemyDmgMult: 1.06,
    airThreatMult: 1.0,
    startCp: 165,
    rewardMult: 1.05,
    startEscort: 0,
    aiAggro: 1.02
  },
  general: {
    id: 'general',
    name: { ru: 'ГЕНЕРАЛ', tr: 'GENERAL', az: 'GENERAL', en: 'GENERAL' },
    desc: {
      ru: 'Жёсткий штурм: +60% брони врагов, до 7 танков, частые БПЛА, +45% к золоту и XP!',
      tr: 'Sert taarruz: +%60 düşman zırhı, 7 tank, sık İHA saldırısı, +%45 altın ve XP!',
      az: 'Sərt hücum: +60% düşmən zirehi, 7 tank, tez-tez PUA hücumu, +45% büdcə və XP!',
      en: 'Heavy assault: +60% enemy armor, up to 7 active, frequent UAVs, +45% gold & XP!'
    },
    maxActiveCap: 7,
    maxActiveOffset: 0,
    spawnMult: 0.80,
    enemyHpMult: 1.60,
    enemyDmgMult: 1.38,
    airThreatMult: 0.72,
    startCp: 140,
    rewardMult: 1.45,
    startEscort: 0,
    aiAggro: 1.24
  },
  marshal: {
    id: 'marshal',
    name: { ru: 'МАРШАЛ', tr: 'MAREŞAL', az: 'MARŞAL', en: 'MARSHAL' },
    desc: {
      ru: 'ХАРДКОР: 2.15× броня, 1.68× урон врагов, до 9 танков, яростные налёты, +85% наград!',
      tr: 'AŞIRI ZOR: 2.15× zırh, 1.68× düşman hasarı, 9 tank, yoğun hava saldırısı, +%85 ödül!',
      az: 'HARDKOR: 2.15× zireh, 1.68× düşmən gücü, 9 tank, güclü hava hücumu, +85% mükafat!',
      en: 'HARDCORE: 2.15x armor, 1.68x enemy dmg, up to 9 tanks, relentless strikes, +85% rewards!'
    },
    maxActiveCap: 9,
    maxActiveOffset: 1,
    spawnMult: 0.66,
    enemyHpMult: 2.15,
    enemyDmgMult: 1.68,
    airThreatMult: 0.56,
    startCp: 125,
    rewardMult: 1.85,
    startEscort: 0,
    aiAggro: 1.44
  }
};

export const DIFFICULTY_LIST = [
  DIFFICULTIES.recruit,
  DIFFICULTIES.officer,
  DIFFICULTIES.general,
  DIFFICULTIES.marshal
];

export function getDifficultyDef(diffId) {
  return DIFFICULTIES[diffId] || DIFFICULTIES.officer;
}

// Manual 3-Speed Mechanical Tank Transmission Gears
export const TANK_GEARS = {
  1: { id: 1, mult: 0.52, code: 'I · ХОД', codeTr: 'I · YAVAŞ', codeAz: 'I · YAVAŞ', codeEn: 'I · LOW', kmhScale: 0.38 },
  2: { id: 2, mult: 1.0, code: 'II · БОЙ', codeTr: 'II · SAVAŞ', codeAz: 'II · DÖYÜŞ', codeEn: 'II · CMB', kmhScale: 0.64 },
  3: { id: 3, mult: 1.36, code: 'III · ФОРС', codeTr: 'III · TURBO', codeAz: 'III · TURBO', codeEn: 'III · OVD', kmhScale: 0.88 }
};

export const PERMANENT_UPGRADES = [
  { id: 'armor', maxLevel: 5, baseCost: 350, costScale: 1.75, code: 'ERA' },
  { id: 'firepower', maxLevel: 5, baseCost: 400, costScale: 1.8, code: 'APFSDS' },
  { id: 'reload', maxLevel: 5, baseCost: 380, costScale: 1.75, code: 'AUTO' },
  { id: 'engine', maxLevel: 5, baseCost: 320, costScale: 1.7, code: 'V12' },
  { id: 'fortress', maxLevel: 5, baseCost: 420, costScale: 1.8, code: 'HQ' },
  { id: 'roof_aa', maxLevel: 3, baseCost: 460, costScale: 1.85, code: 'C-UAS' }
];

export function getUpgradeCost(upgId, currentLevel) {
  const def = PERMANENT_UPGRADES.find((u) => u.id === upgId);
  if (!def || currentLevel >= def.maxLevel) return null;
  return Math.round((def.baseCost * Math.pow(def.costScale, currentLevel)) / 10) * 10;
}

// Compute effective player tank stats given national vehicle + doctrine + global upgrades + chassis modules + rank + CS gear
export function computePlayerStats(classId, upgrades = {}, weaponTier = 1, csGear = null, nationId = 'ru', loadout = null, rankXp = 0) {
  const base = getVehicleDef(classId, nationId);
  const nation = getNation(base.nationId || nationId);
  const doc = nation.doctrine?.bonuses || {};
  const rankInfo = getRankInfo(rankXp || 0);

  const uArmor = upgrades.armor || 0;
  const uFire = upgrades.firepower || 0;
  const uReload = upgrades.reload || 0;
  const uEngine = upgrades.engine || 0;

  // Apply chosen Hangar Chassis Modules (4 customizable build slots!)
  let modHpMult = 1;
  let modDmgMult = 1;
  let modSpeedMult = 1;
  let modReloadMult = 1;
  let modBulletSpeedMult = 1;
  let modSplash = 0;
  let modPierceSteel = false;
  let modShield = 0;
  let modAutoRepair = 0;
  let modIceGrip = 0;
  let modAaBonus = 0;

  if (loadout && !csGear) {
    for (const slot of ['ammo', 'defense', 'engine', 'optics']) {
      const m = ALL_CHASSIS_MODULES[loadout[slot]];
      if (!m || !m.mods) continue;
      const md = m.mods;
      if (md.hpMult) modHpMult *= md.hpMult;
      if (md.dmgMult) modDmgMult *= md.dmgMult;
      if (md.speedMult) modSpeedMult *= md.speedMult;
      if (md.reloadMult) modReloadMult *= md.reloadMult;
      if (md.bulletSpeedMult) modBulletSpeedMult *= md.bulletSpeedMult;
      if (md.splashBonus) modSplash += md.splashBonus;
      if (md.pierceSteel) modPierceSteel = true;
      if (md.shieldBonus) modShield += md.shieldBonus;
      if (md.autoRepair) modAutoRepair += md.autoRepair;
      if (md.iceGripBonus) modIceGrip += md.iceGripBonus;
      if (md.aaBonus) modAaBonus += md.aaBonus;
    }
  }

  let hp = Math.round(base.hp * (doc.armorMult || 1) * modHpMult * (1 + uArmor * 0.18));
  let damage = Math.round(base.damage * (doc.damageMult || 1) * modDmgMult * (1 + rankInfo.dmgBonus) * (1 + uFire * 0.16) * (1 + (weaponTier - 1) * 0.18));
  let reload = Math.max(
    0.13,
    base.reload * (doc.reloadMult || 1) * modReloadMult * Math.pow(0.91, uReload) * Math.pow(0.92, weaponTier - 1)
  );
  let speed = Math.round(base.speed * (doc.speedMult || 1) * modSpeedMult * (1 + uEngine * 0.08));
  let bulletSpeed = Math.round((base.bulletSpeed * (doc.damageMult > 1.1 ? 1.06 : 1) + (weaponTier - 1) * 45) * modBulletSpeedMult);
  let pierceSteel = base.pierceSteel || modPierceSteel || uFire >= 3 || weaponTier >= 3;
  let pierceTanks = base.pierceTanks || 0;
  let splashRadius = (base.splashRadius || 0) + modSplash;
  let weaponType = base.weaponType || 'standard';
  let vehicleType = base.vehicleType || 'tank';
  let hullStyle = base.hullStyle || 'ru_mbt';
  let barrels = base.barrels || 1;
  let salvoCount = base.salvoCount || 1;
  let iceGrip = Math.min(1, 0.25 + uEngine * 0.14 + modIceGrip);
  let shieldBonus = modShield;
  let autoRepair = modAutoRepair;
  let builtInAaLevel = base.builtInAaLevel || 0;
  let aaLevel = Math.min(3, Math.max(builtInAaLevel, (upgrades.roof_aa || 0) + modAaBonus));

  if (csGear) {
    if (csGear.kevlar) shieldBonus += 85;
    if (csGear.ap_shells) {
      damage = Math.round(damage * 1.35);
      pierceSteel = true;
    }
    if (csGear.he_rockets) {
      splashRadius = Math.max(splashRadius, 56);
      pierceSteel = true;
      weaponType = 'rocket';
    }
    if (csGear.turbo) {
      speed = Math.round(speed * 1.24);
      iceGrip = 0.96;
    }
    if (csGear.repair_kit) {
      autoRepair = 10;
    }
    if (csGear.cs_roof_aa) {
      aaLevel = Math.min(3, Math.max(aaLevel, 2));
    }
    if (csGear.awp_rail) {
      damage = Math.max(damage, 94);
      bulletSpeed = 800;
      pierceSteel = true;
      pierceTanks = Math.max(pierceTanks, 2);
      weaponType = 'rail';
      reload = Math.max(reload, 0.62);
    }
  }

  return {
    hp,
    damage,
    reload,
    speed,
    bulletSpeed,
    pierceSteel,
    pierceTanks,
    splashRadius,
    weaponType,
    vehicleType,
    hullStyle,
    barrels,
    salvoCount,
    radius: base.radius || 13,
    iceGrip,
    shieldBonus,
    autoRepair,
    aaLevel,
    builtInAaLevel,
    colors: base.colors
  };
}

// Compute live Combat Power Index of the player's current tank + upgrades + modules + perks (1.0 = starter MBT)
export function computePlayerPowerRating(stats, activePerksCount = 0) {
  if (!stats) return 1.0;
  const effHp = (stats.hp || 155) + (stats.shieldBonus || 0) * 0.85 + (stats.autoRepair || 0) * 6;
  const barrelsMult = (stats.barrels || 1) >= 2 ? 1.68 : (stats.salvoCount || 1) > 1 ? 1.88 : 1.0;
  const dps = ((stats.damage || 40) * barrelsMult) / Math.max(0.13, stats.reload || 0.56);
  const splashMult = 1 + Math.min(0.45, (stats.splashRadius || 0) / 135);
  const pierceMult = (stats.pierceSteel ? 1.14 : 1.0) * (1 + Math.min(0.32, (stats.pierceTanks || 0) * 0.14));
  const raw = Math.sqrt((effHp / 155) * ((dps * splashMult * pierceMult) / 72));
  const perkBoost = 1 + Math.min(10, activePerksCount || 0) * 0.12;
  return Math.max(1.0, Math.min(5.0, Math.round(raw * perkBoost * 100) / 100));
}

// Dynamic Enemy Counter-Scaling: when player deploys a super-tank or heavy build, enemies adapt into elite divisions!
export function computeAdaptiveEnemyProfile(powerRating = 1.0) {
  const excess = Math.max(0, (powerRating || 1) - 1.08);
  return {
    powerRating: Math.round((powerRating || 1) * 100) / 100,
    hpMult: 1 + excess * 0.72,
    dmgMult: 1 + excess * 0.48,
    reloadDiv: 1 + Math.min(0.58, excess * 0.22),
    eliteShield: excess >= 0.65 ? Math.round(28 + excess * 36) : 0,
    promoteChance: Math.min(0.78, excess * 0.36),
    airPaceMult: Math.max(0.56, 1 - excess * 0.14),
    bountyMult: 1 + Math.min(0.75, excess * 0.26)
  };
}

// Compute effective Nation Strategic Weapon Specs (scaled by per-nation tech tree 0..5 + doctrine)
export function computeNationArsenal(nationId, nationTech = {}) {
  const nat = getNation(nationId);
  const doc = nat.doctrine?.bonuses || {};
  const tSam = nationTech.sam || 0;
  const tUav = nationTech.uav || 0;
  const tMissile = nationTech.missile || 0;
  const tTurret = nationTech.turret || 0;
  const cpMult = doc.cpCostMult || 1;

  return {
    nation: nat,
    sam: {
      ...nat.sam,
      cost: Math.max(70, Math.round(nat.sam.cost * cpMult * (1 - tSam * 0.04))),
      maxActive: nat.sam.maxActive + (tSam >= 3 ? 1 : 0) + (tSam >= 5 ? 1 : 0),
      range: Math.round(nat.sam.range * (doc.samRangeMult || 1) * (1 + tSam * 0.08)),
      cooldown: Math.max(0.45, nat.sam.cooldown * Math.pow(0.91, tSam)),
      missileSpeed: Math.round(nat.sam.missileSpeed * (1 + tSam * 0.06)),
      hp: Math.round(nat.sam.hp * (1 + tSam * 0.22)),
      groundDamage: Math.round(nat.sam.groundDamage * (1 + tSam * 0.16))
    },
    uav: {
      ...nat.uav,
      cost: Math.max(55, Math.round(nat.uav.cost * cpMult * (doc.uavCostMult || 1) * (1 - tUav * 0.04))),
      count: nat.uav.count + (tUav >= 3 ? 1 : 0),
      loiterShots: nat.uav.loiterShots > 0 ? nat.uav.loiterShots + Math.floor(tUav / 2) : 0,
      speed: Math.round(nat.uav.speed * (1 + tUav * 0.06)),
      damage: Math.round(nat.uav.damage * (doc.uavDamageMult || 1) * (1 + tUav * 0.18)),
      splash: Math.round(nat.uav.splash * (1 + tUav * 0.07))
    },
    missile: {
      ...nat.missile,
      cost: Math.max(135, Math.round(nat.missile.cost * cpMult * (1 - tMissile * 0.05))),
      radius: Math.round(nat.missile.radius * (1 + tMissile * 0.07)),
      damage: Math.round(nat.missile.damage * (doc.missileDamageMult || 1) * (1 + tMissile * 0.20)),
      subStrikes: nat.missile.subStrikes + (nat.missile.profile === 'cluster3' && tMissile >= 4 ? 1 : 0)
    },
    turret: {
      ...nat.turret,
      cost: Math.max(60, Math.round(nat.turret.cost * cpMult * (1 - tTurret * 0.04))),
      maxActive: nat.turret.maxActive + (tTurret >= 3 ? 1 : 0),
      range: Math.round(nat.turret.range * (1 + tTurret * 0.07)),
      cooldown: Math.max(0.12, nat.turret.cooldown * Math.pow(0.92, tTurret)),
      damage: Math.round(nat.turret.damage * (1 + tTurret * 0.18)),
      hp: Math.round(nat.turret.hp * (1 + tTurret * 0.22))
    },
    reinforcement: {
      ...nat.reinforcement,
      cost: Math.max(95, Math.round(nat.reinforcement.cost * cpMult * (1 - tTurret * 0.04))),
      maxActive: nat.reinforcement.maxActive + (tTurret >= 4 ? 1 : 0)
    },
    roofAa: {
      cost: Math.max(55, Math.round(85 * cpMult)),
      maxLevel: 3
    },
    hqRepair: {
      cost: Math.max(80, Math.round(115 * cpMult))
    }
  };
}

// Enemy Combined-Arms Hardware Archetypes (Campaign, World War Regions, Endless Strategy & Bosses)
export const ENEMY_TYPES = {
  scout: {
    id: 'scout',
    vehicleType: 'tank',
    hullStyle: 'ru_mbt',
    hp: 56,
    speed: 62,
    damage: 18,
    reload: 1.32,
    bulletSpeed: 315,
    barrels: 1,
    weaponType: 'standard',
    pierceSteel: false,
    splashRadius: 0,
    radius: 12.5,
    score: 100,
    gold: 28,
    cp: 22,
    colors: { hull: '#4e5457', hullDark: '#2c3033', turret: '#5f676b', accent: '#dc2626', barrel: '#2e3336' }
  },
  bmp: {
    id: 'bmp',
    vehicleType: 'ifv',
    hullStyle: 'ifv',
    hp: 86,
    speed: 76,
    damage: 13,
    reload: 0.56,
    bulletSpeed: 395,
    barrels: 1,
    weaponType: 'auto',
    pierceSteel: false,
    splashRadius: 0,
    radius: 12.5,
    score: 155,
    gold: 38,
    cp: 28,
    colors: { hull: '#4c5243', hullDark: '#2b3026', turret: '#5c6352', accent: '#dc2626', barrel: '#2a2e26' }
  },
  fast: {
    id: 'fast',
    vehicleType: 'ifv',
    hullStyle: 'wheeled',
    hp: 74,
    speed: 84,
    damage: 20,
    reload: 1.08,
    bulletSpeed: 365,
    barrels: 1,
    weaponType: 'auto',
    pierceSteel: false,
    splashRadius: 0,
    radius: 12,
    score: 160,
    gold: 40,
    cp: 28,
    colors: { hull: '#63533d', hullDark: '#3b3022', turret: '#756249', accent: '#d97706', barrel: '#362c20' }
  },
  assault: {
    id: 'assault',
    vehicleType: 'tank',
    hullStyle: 'west_mbt',
    hp: 132,
    speed: 58,
    damage: 30,
    reload: 1.06,
    bulletSpeed: 375,
    barrels: 1,
    weaponType: 'standard',
    pierceSteel: false,
    splashRadius: 0,
    radius: 13,
    score: 220,
    gold: 54,
    cp: 38,
    colors: { hull: '#593634', hullDark: '#331d1c', turret: '#6b423f', accent: '#dc2626', barrel: '#2e1b1a' }
  },
  heavy: {
    id: 'heavy',
    vehicleType: 'tank',
    hullStyle: 'cn_mbt',
    hp: 255,
    speed: 46,
    damage: 40,
    reload: 1.22,
    bulletSpeed: 360,
    barrels: 2,
    weaponType: 'heavy',
    pierceSteel: true,
    splashRadius: 18,
    radius: 14,
    score: 360,
    gold: 90,
    cp: 56,
    colors: { hull: '#34393e', hullDark: '#1b1e21', turret: '#454c52', accent: '#dc2626', barrel: '#22262a' }
  },
  rocket: {
    id: 'rocket',
    vehicleType: 'mlrs',
    hullStyle: 'mlrs',
    hp: 158,
    speed: 52,
    damage: 38,
    reload: 1.78,
    bulletSpeed: 335,
    barrels: 1,
    weaponType: 'rocket',
    salvoCount: 3,
    pierceSteel: true,
    splashRadius: 46,
    radius: 13.5,
    score: 340,
    gold: 84,
    cp: 52,
    colors: { hull: '#4a433d', hullDark: '#292420', turret: '#5c3c35', accent: '#ea580c', barrel: '#2b221e' }
  },
  boss: {
    id: 'boss',
    vehicleType: 'tank',
    hullStyle: 'heavy_rail',
    hp: 1450,
    speed: 38,
    damage: 50,
    reload: 1.12,
    bulletSpeed: 390,
    barrels: 2,
    weaponType: 'heavy',
    pierceSteel: true,
    splashRadius: 44,
    radius: 22,
    isBoss: true,
    score: 1600,
    gold: 460,
    cp: 175,
    colors: { hull: '#261e21', hullDark: '#120d0f', turret: '#3e242a', accent: '#ef4444', barrel: '#1c1518' }
  }
};

// Strategic Command Abilities (Costs & labels dynamically customized per chosen nation!)
export const TACTICAL_COMMANDS = [
  { id: 'sam', key: 'Q', digit: '1', placeable: true },
  { id: 'uav', key: 'R', digit: '2', placeable: false },
  { id: 'missile', key: 'F', digit: '3', placeable: true },
  { id: 'turret', key: 'T', digit: '4', placeable: true },
  { id: 'reinforce', key: 'E', digit: '5', placeable: false },
  { id: 'roof_aa', key: 'G', digit: '6', placeable: false },
  { id: 'hq_repair', key: 'H', digit: '7', placeable: false }
];

// Tank CS Round Buy Menu Items (Equipment + Tactical Support + Vehicle Upgrades between rounds!)
export const CS_BUY_ITEMS = [
  { id: 'kevlar', key: '1', cost: 400, cat: 'gear', code: 'ERA' },
  { id: 'ap_shells', key: '2', cost: 650, cat: 'gear', code: 'AP' },
  { id: 'he_rockets', key: '3', cost: 850, cat: 'gear', code: 'HE' },
  { id: 'turbo', key: '4', cost: 500, cat: 'gear', code: 'TURBO' },
  { id: 'repair_kit', key: '5', cost: 450, cat: 'gear', code: 'REP' },
  { id: 'awp_rail', key: '6', cost: 1400, cat: 'gear', code: 'RAIL' },
  { id: 'cs_uav', key: '7', cost: 750, cat: 'support', code: 'UAV' },
  { id: 'cs_sam', key: '8', cost: 900, cat: 'support', code: 'SAM' },
  { id: 'cs_roof_aa', key: '9', cost: 650, cat: 'support', code: 'C-UAS' }
];
