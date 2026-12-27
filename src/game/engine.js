import {
  GRID_W, GRID_H, TILE_SIZE, TILE,
  CAMPAIGN_LEVELS, CS_MAPS,
  BLUE_HQ_RING,
  ENDLESS_DEPOT_COORDS,
  createMapRuntime, customMapToGrid, buildEndlessStrategyGrid, getEndlessMapDef, buildBreakthroughSector
} from '../config/maps.js';
import {
  ENEMY_TYPES, CS_BUY_ITEMS, TACTICAL_COMMANDS, DIFFICULTIES, TANK_GEARS,
  getDifficultyDef, computePlayerStats, computePlayerPowerRating, computeAdaptiveEnemyProfile, computeNationArsenal
} from '../config/tanks.js';
import { getNation, getVehicleDef } from '../config/nations.js';
import { ALL_CHASSIS_MODULES, getRankInfo, pickRandomPowerCards } from '../config/progression.js';
import { buildRegionMission, WORLD_REGIONS } from '../config/worldMap.js';
import { GameRenderer, WORLD_W, WORLD_H } from './renderer.js';
import { sound } from '../audio/sound.js';
import { t } from '../i18n.js';

const PLAYER_SPAWNS_COOP = [
  [9, 18], [16, 18], [5, 18], [20, 18],
  [3, 18], [22, 18], [7, 18], [18, 18]
];
const ENEMY_SPAWNS_CAMPAIGN = [
  [1.5, 1], [12.5, 1], [24.5, 1]
];
const CS_SPAWNS_BLUE = [
  [6, 17.5], [10, 17.5], [15.5, 17.5], [19.5, 17.5]
];
const CS_SPAWNS_RED = [
  [6, 2.5], [10, 2.5], [15.5, 2.5], [19.5, 2.5]
];
const BLUE_HQ_RING_SET = new Set(BLUE_HQ_RING.map(([c, r]) => `${c},${r}`));

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerpAngle(a, b, tVal) {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * Math.min(1, tVal);
}

function tileCenter(col, row) {
  return { x: (col + 0.5) * TILE_SIZE, y: (row + 0.5) * TILE_SIZE };
}

export class GameEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.renderer = new GameRenderer(canvas);
    this.cb = callbacks; // onHudUpdate, onMatchEnd, onKillfeed, onBanner, onBuyPhaseChange

    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastTs = 0;
    this.time = 0;

    // Mode: 'demo' | 'campaign' | 'coop2p' | 'endless' | 'cs_local' | 'lan_coop' | 'lan_cs'
    this.mode = 'demo';
    this.isLan = false;
    this.isLanHost = true;
    this.lanClient = null;
    this.localNetId = 'p1';

    // Match runtime state
    this.map = createMapRuntime(CAMPAIGN_LEVELS[0].buildGrid(), 'city');
    this.tanks = [];
    this.bullets = [];
    this.particles = [];
    this.wrecks = [];
    this.powerups = [];
    this.popups = [];
    this.hqs = [];
    this.spawnTelegraphs = [];
    this.killfeed = [];

    // Modern Combined-Arms Strategic Entities
    this.depots = [];          // Capturable oil/supply depots generating CP
    this.structures = [];      // Deployed National SAM Batteries & Fortified Turrets
    this.drones = [];          // High-altitude FPV/Lancet/Bayraktar/Reaper UAVs
    this.airMissiles = [];     // SAM interceptors, UCAV AGMs & Hostile Cruise Missiles
    this.ballisticStrikes = []; // National Tactical/Ballistic Missile Strikes
    this.aaTracers = [];       // Roof Anti-Drone AA gun tracers & sky flak bursts
    this.flashes = [];         // Dynamic additive muzzle/explosion/intercept light flashes
    this.smokeScreens = [];    // Tactical thermal-smoke concealment clouds [Tab / RMB]
    this.smokeCooldown = 0;    // 14s smoke discharger cooldown
    this.comboCount = 0;       // Rolling kill-streak combo counter
    this.comboTimer = 0;       // 6.5s rolling combo window
    this.bestCombo = 0;
    this.killStreak = 0;       // Unbroken kills without losing a life (5x UAV / 10x Missile!)
    this.cp = 165;             // Tactical Command Points
    this.targetingMode = null; // null | 'missile' | 'sam' | 'turret'
    this.activeNation = 'ru';
    this.activeRegionId = null;
    this.escalationCycle = 1;
    this.difficulty = 'officer';

    // Tactical driving transmission, Optics & True Fullscreen Dynamic Camera
    this.playerGear = 2;       // 1 = Low (52%), 2 = Combat (100%), 3 = Overdrive (136%)
    this.thermalMode = false;  // FLIR White-Hot Thermal Optics toggle [V]
    this.viewCssW = WORLD_W;
    this.viewCssH = WORLD_H;
    this.cameraX = 0;
    this.cameraY = 0;
    this.cameraScale = 1.0;
    this.mobileZoomEnabled = false;
    this.touchDevice = false;

    // Forward Breakthrough (Infinite Land Conquest) & Roguelite Power Draft State
    this.breakthroughSector = 1;
    this.activePerks = [];
    this.cpIncomeMult = 1;
    this.autoDroneCount = 0;
    this.autoDroneTimer = 18;
    this.draftOpen = false;
    this.draftCards = [];
    this.trialVehicleId = null;
    this.forwardSpawnY = 18 * TILE_SIZE;
    this.activeBlueHqRing = BLUE_HQ_RING;
    this.activeBlueHqRingSet = BLUE_HQ_RING_SET;
    this.matchStats = { kills: 0, airKills: 0, repairs: 0, barrels: 0, sectors: 0 };

    // Multi-echelon World Operation & Endless Strategy state
    this.missionEchelons = [];
    this.currentEchelon = 1;
    this.totalEchelons = 1;
    this.echelonBreakTimer = 0;
    this.endlessWave = 1;
    this.endlessBreakTimer = 0;
    this.droneWaveTimer = 99;
    this.cruiseWaveTimer = 99;

    this.nextId = 1;
    this.shake = 0;
    this.damageFlash = 0;

    this.saveData = { nation: 'ru', selectedTank: 'ru_t72b3', upgrades: {}, nationTech: {} };
    this.levelConfig = CAMPAIGN_LEVELS[0];
    this.customMapDef = null;

    // Campaign wave state
    this.enemyQueue = [];
    this.enemiesKilled = 0;
    this.totalEnemies = 0;
    this.spawnTimer = 1.2;
    this.empFreezeTimer = 0;
    this.hqFortifyTimer = 0;
    this.matchGoldEarned = 0;
    this.matchEnded = false;
    this.reviveAvailable = true;

    // Tank CS round state
    this.cs = {
      round: 1,
      roundsToWin: 3,
      scoreBlue: 0,
      scoreRed: 0,
      phase: 'buy',
      phaseTimer: 6,
      roundTimer: 90,
      mapIndex: 0,
      cash: new Map(),
      gear: new Map(),
      roster: []
    };

    // Input state
    this.keys = new Set();
    this.mouse = { x: WORLD_W / 2, y: WORLD_H / 2, down: false, lastMove: -10 };
    this.touchP1 = { dx: 0, dy: 0, fire: false };
    this.touchP2 = { dx: 0, dy: 0, fire: false };
    this.peerInputs = new Map();

    // Network & HUD timers
    this._netStateAccum = 0;
    this._netInputAccum = 0;
    this._hudAccum = 0;
    this._tileChanges = [];
    this._pendingEvents = [];

    this._bindInputs();
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) {
        if (this.mode !== 'demo' && !this.paused && document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
        }
      }
      const isRepeat = this.keys.has(e.code);
      this.keys.add(e.code);
      if (e.code === 'Escape' && this.mode !== 'demo' && !this.matchEnded) {
        if (this.targetingMode) {
          this.targetingMode = null;
          return;
        }
        this.cb.onTogglePause?.();
      }
      if (document.activeElement?.tagName === 'INPUT' || this.paused || this.matchEnded || this.mode === 'demo') {
        return;
      }

      // Transmission Speed Control (Z / X / Left Shift) & FLIR Thermal Optics (V)
      if (!isRepeat) {
        if (e.code === 'KeyZ' || e.code === 'BracketLeft') {
          this.cycleGear(-1);
          return;
        }
        if (e.code === 'KeyX' || e.code === 'BracketRight') {
          this.cycleGear(1);
          return;
        }
        if (e.code === 'ShiftLeft') {
          this.setGear((this.playerGear % 3) + 1);
          return;
        }
        if (e.code === 'KeyV') {
          this.toggleThermalMode();
          return;
        }
        if (e.code === 'Tab') {
          e.preventDefault();
          this.triggerSmokeScreen();
          return;
        }
      }

      // Tank CS hotkeys
      if (this.isCsMode) {
        if (e.code === 'KeyB') {
          this.cb.onToggleBuyMenu?.();
        }
        if (e.code.startsWith('Digit')) {
          const num = e.code.slice(5);
          const item = CS_BUY_ITEMS.find((it) => it.key === num);
          if (item && this.cs.phase === 'buy') {
            this.requestBuyItem(item.id);
          }
        }
        return;
      }

      // Modern Strategic Command Bar hotkeys (Q/R/F/T/E/G/H or 1..7)
      if (this.hasTacticalCommands && !isRepeat) {
        if (e.code === 'KeyQ' || e.code === 'Digit1') this.triggerCommand('sam');
        else if (e.code === 'KeyR' || e.code === 'Digit2') this.triggerCommand('uav');
        else if (e.code === 'KeyF' || e.code === 'Digit3') this.triggerCommand('missile');
        else if (e.code === 'KeyT' || e.code === 'Digit4') this.triggerCommand('turret');
        else if (e.code === 'KeyE' || e.code === 'Digit5') this.triggerCommand('reinforce');
        else if (e.code === 'KeyG' || e.code === 'Digit6') this.triggerCommand('roof_aa');
        else if (e.code === 'KeyH' || e.code === 'Digit7') this.triggerCommand('hq_repair');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
    });

    const updatePointerPos = (ev) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const sc = this.cameraScale || 1;
      const sx = ((ev.clientX - rect.left) / rect.width) * this.viewCssW;
      const sy = ((ev.clientY - rect.top) / rect.height) * this.viewCssH;
      this.mouse.x = (sx / sc) + this.cameraX;
      this.mouse.y = (sy / sc) + this.cameraY;
      this.mouse.lastMove = this.time;
      this.mouse.lastType = ev.pointerType || 'mouse';
    };

    this.canvas.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch' && !this.targetingMode) return;
      updatePointerPos(ev);
    });
    this.canvas.addEventListener('pointerdown', (ev) => {
      if (ev.button === 2) {
        if (this.targetingMode) {
          this.targetingMode = null;
        } else if (this.mode !== 'demo' && !this.paused && !this.matchEnded) {
          this.triggerSmokeScreen();
        }
        return;
      }
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      sound.unlock();
      // On touchscreens outside tactical placement mode, twin-sticks control driving & aiming cleanly
      // so accidental edge touches on the canvas NEVER hijack the turret or jam shooting!
      if (ev.pointerType === 'touch' && !this.targetingMode) {
        return;
      }
      updatePointerPos(ev);

      // Click/Tap-to-execute when tactical targeting / deployment cursor is active!
      if (this.targetingMode && !this.paused && !this.matchEnded) {
        if (ev.pointerType === 'touch') ev.preventDefault();
        const mode = this.targetingMode;
        if (mode === 'missile') {
          this.executeCommandAt('missile', this.mouse.x, this.mouse.y);
          return;
        }
        if (mode === 'sam' || mode === 'turret') {
          if (this._isValidDeployPoint(this.mouse.x, this.mouse.y)) {
            this.executeCommandAt(mode, this.mouse.x, this.mouse.y);
          } else {
            this.cb.onBanner?.(t('deployBlocked'), '#ef4444');
          }
          return;
        }
      }
      if (ev.pointerType !== 'touch') {
        this.mouse.down = true;
      } else {
        // Quick tap on battlefield on mobile aims directly at tapped enemy/point!
        this.mouse.down = false;
      }
    });
    this.canvas.addEventListener('contextmenu', (ev) => {
      if (this.mode !== 'demo') {
        ev.preventDefault();
        if (this.targetingMode) this.targetingMode = null;
      }
    });
    const endPointer = () => { this.mouse.down = false; };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);

    // Mouse wheel shifts tank transmission gears smoothly
    this.canvas.addEventListener('wheel', (ev) => {
      if (this.mode === 'demo' || this.paused || this.matchEnded) return;
      ev.preventDefault();
      this.cycleGear(ev.deltaY < 0 ? 1 : -1);
    }, { passive: false });
  }

  setGear(gearNum) {
    const next = clamp(Math.round(gearNum), 1, 3);
    if (next === this.playerGear) return;
    this.playerGear = next;
    sound.gearShift?.(next);
    this._pushHud(true);
  }

  cycleGear(delta = 1) {
    this.setGear(this.playerGear + delta);
  }

  toggleThermalMode() {
    this.thermalMode = !this.thermalMode;
    sound.radarLock?.();
    this.cb.onBanner?.(this.thermalMode ? t('flirOn') : t('flirOff'), this.thermalMode ? '#e2e8f0' : '#38bdf8');
    this._pushHud(true);
  }

  // Tactical Thermal-Smoke Countermeasure Discharger [Tab / Right-Click / HUD Button]
  triggerSmokeScreen() {
    if (this.paused || this.matchEnded || this.mode === 'demo') return false;
    if (this.smokeCooldown > 0) return false;
    const p1 = this.tanks.find((tk) => tk.id === this.localNetId && tk.alive)
      || this.tanks.find((tk) => tk.isPlayer && tk.alive);
    if (!p1) return false;

    this.smokeCooldown = 14.0;
    p1.smokeBoost = 2.2;
    this.smokeScreens.push({
      id: this.nextId++,
      x: p1.x,
      y: p1.y,
      radius: 78,
      life: 4.8,
      maxLife: 4.8,
      team: p1.team
    });
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
      const spd = 24 + Math.random() * 44;
      this.particles.push({
        kind: 'smoke',
        x: p1.x + Math.cos(a) * 10,
        y: p1.y + Math.sin(a) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 8 + Math.random() * 6,
        grow: 1.5,
        color: 'rgba(215, 224, 232, 0.56)',
        life: 0.95,
        maxLife: 0.95
      });
    }
    sound.smokeDeploy?.();
    this._addPopup(p1.x, p1.y - 18, t('smokeDeployed'), '#e2e8f0', 12);
    this._pushHud(true);
    return true;
  }

  _isInFriendlySmoke(tank) {
    if (!tank || !this.smokeScreens.length) return false;
    for (const s of this.smokeScreens) {
      if (s.life > 0 && s.team === tank.team && Math.hypot(tank.x - s.x, tank.y - s.y) <= s.radius) {
        return true;
      }
    }
    return false;
  }

  get gridW() { return this.map?.gridW || GRID_W; }
  get gridH() { return this.map?.gridH || GRID_H; }
  get worldW() { return this.map?.worldW || WORLD_W; }
  get worldH() { return this.map?.worldH || WORLD_H; }

  get isCsMode() {
    return this.mode === 'cs_local' || this.mode === 'lan_cs';
  }

  get isBreakthroughMode() {
    return this.mode === 'breakthrough' || this.mode === 'breakthrough_coop';
  }

  get hasTacticalCommands() {
    return this.mode === 'endless' || this.mode === 'campaign' || this.mode === 'coop2p'
      || this.mode === 'world' || this.mode === 'world_coop'
      || this.mode === 'breakthrough' || this.mode === 'breakthrough_coop'
      || this.mode === 'lan_coop' || this.mode === 'lan_endless';
  }

  get isEndlessMode() {
    return this.mode === 'endless' || this.mode === 'lan_endless';
  }

  setSaveData(save) {
    this.saveData = save;
    this.activeNation = save.nation || 'ru';
    this.difficulty = save.difficulty || 'officer';
  }

  getArsenal(nationId = null) {
    const nid = nationId || this.activeNation || this.saveData?.nation || 'ru';
    const tech = this.saveData?.nationTech?.[nid] || {};
    return computeNationArsenal(nid, tech);
  }

  getSelectedVehicleId(nationId = null) {
    if (this.trialVehicleId) return this.trialVehicleId;
    const nid = nationId || this.activeNation || this.saveData?.nation || 'ru';
    const byNat = this.saveData?.selectedTankByNation?.[nid];
    if (byNat) return byNat;
    const v = getVehicleDef(this.saveData?.selectedTank, nid);
    return v.nationId === nid ? v.id : getNation(nid).vehicles[0].id;
  }

  _getLoadoutCpBonuses() {
    const rankInfo = getRankInfo(this.saveData?.rankXp || 0);
    let startBonus = rankInfo.startCpBonus || 0;
    let incomeMult = 1;
    const loadout = this.saveData?.loadout;
    if (loadout) {
      for (const slot of ['ammo', 'defense', 'engine', 'optics']) {
        const m = ALL_CHASSIS_MODULES[loadout[slot]];
        if (m?.mods?.startCpBonus) startBonus += m.mods.startCpBonus;
        if (m?.mods?.cpIncomeMult) incomeMult *= m.mods.cpIncomeMult;
      }
    }
    return { startBonus, incomeMult };
  }

  // Dynamic Adaptive Threat Rating: strong player tank/upgrades -> stronger enemy counter-divisions!
  _getLiveAdaptiveProfile() {
    if (this.mode === 'demo' || this.isCsMode) {
      return computeAdaptiveEnemyProfile(1.0);
    }
    const p1 = this.tanks.find((tk) => tk.id === this.localNetId && tk.alive)
      || this.tanks.find((tk) => tk.isPlayer && tk.alive);
    if (p1) {
      const rating = computePlayerPowerRating(p1, 0); // p1 already has active perks applied to its stats!
      return computeAdaptiveEnemyProfile(rating);
    }
    const vId = this.getSelectedVehicleId(this.activeNation);
    const stats = computePlayerStats(vId, this.saveData.upgrades, 1, null, this.activeNation, this.saveData.loadout, this.saveData.rankXp);
    const rating = computePlayerPowerRating(stats, this.activePerks.length);
    return computeAdaptiveEnemyProfile(rating);
  }

  _promoteEnemyType(rawType, promoteChance = 0) {
    if (rawType === 'boss' || promoteChance <= 0.05) return rawType;
    if (Math.random() > promoteChance) return rawType;
    if (rawType === 'scout') return Math.random() < 0.55 ? 'bmp' : 'fast';
    if (rawType === 'bmp' || rawType === 'fast') return Math.random() < 0.6 ? 'assault' : 'heavy';
    if (rawType === 'assault') return Math.random() < 0.65 ? 'heavy' : 'rocket';
    return rawType;
  }

  // ---------------- FORWARD BREAKTHROUGH MODE (Infinite Scrolling Northward Land Conquest!) ----------------
  startBreakthrough({ sectorNum = 1, coop2p = false, difficulty = null, keepPerks = false, trialVehicleId = null }) {
    this.mode = coop2p ? 'breakthrough_coop' : 'breakthrough';
    this.isLan = false;
    this.isLanHost = true;
    this.paused = false;
    this.matchEnded = false;
    this.reviveAvailable = true;
    this.targetingMode = null;
    this.customMapDef = null;
    this.localNetId = 'p1';
    this.activeNation = this.saveData?.nation || 'ru';
    this.activeRegionId = null;
    this.difficulty = difficulty || this.saveData?.difficulty || 'officer';
    this.breakthroughSector = sectorNum;
    this.trialVehicleId = trialVehicleId || null;
    if (!keepPerks) {
      this.activePerks = [];
      this.autoDroneCount = 0;
    }
    this.playerGear = 2;
    this.thermalMode = false;
    sound.demoSilent = false;

    const diffDef = getDifficultyDef(this.difficulty);
    const cpBonus = this._getLoadoutCpBonuses();
    this.cpIncomeMult = cpBonus.incomeMult * (1 + this.activePerks.filter((p) => p === 'cp_logistics').length * 0.45);

    const sec = buildBreakthroughSector(sectorNum);
    const adapt = this._getLiveAdaptiveProfile();
    const mutGuardMult = sec.mutator?.id === 'iron_guard' ? 1.24 : 1.0;
    this.levelConfig = {
      id: sectorNum,
      name: sec.name,
      biome: sec.biomeId,
      mutator: sec.mutator,
      baseReward: Math.round((380 + sectorNum * 115) * adapt.bountyMult),
      enemyScale: 1 + (sectorNum - 1) * 0.14,
      maxActiveEnemies: Math.min(8, 3 + Math.floor(sectorNum / 2) + (adapt.powerRating >= 2.2 ? 1 : 0)),
      spawnInterval: Math.max(2.3, 4.3 - sectorNum * 0.12)
    };

    const uFort = this.saveData.upgrades?.fortress || 0;
    const hqMult = getNation(this.activeNation).doctrine?.bonuses?.hqMult || 1;
    const blueHqHp = Math.round(340 * hqMult * (1 + uFort * 0.35));
    const redHqHp = Math.round((420 + sectorNum * 115) * (diffDef.enemyHpMult || 1) * adapt.hpMult * mutGuardMult);

    this._resetArena(sec.grid, sec.biomeId, false, {
      blueHqRing: sec.blueHqRing,
      hqs: [
        { team: 'blue', x: sec.blueHqPos.x, y: sec.blueHqPos.y, hp: blueHqHp, maxHp: blueHqHp, alive: true, hitFlash: 0 },
        { team: 'red', x: sec.redHqPos.x, y: sec.redHqPos.y, hp: redHqHp, maxHp: redHqHp, alive: true, hitFlash: 0 }
      ]
    });

    this.forwardSpawnY = 51 * TILE_SIZE;
    this.cameraY = Math.max(0, this.worldH - WORLD_H);

    // Capturable Frontline Checkpoints (LINE I & LINE II) -> capturing shifts front forward & triggers Power Draft!
    this.depots = sec.checkpoints.map((cp) => ({
      id: cp.id,
      label: cp.label,
      labelEn: cp.labelEn,
      x: cp.col * TILE_SIZE,
      y: cp.row * TILE_SIZE,
      radius: 44,
      owner: 'red',
      capturingTeam: null,
      progress: 0,
      isCheckpoint: true,
      checkpointClaimed: false,
      tier: cp.tier
    }));

    // Enemy Static Bunker Turrets defending all 3 lines (also adapt to player power!)
    for (const et of sec.enemyTurrets) {
      this._deployStructure('turret', et.col * TILE_SIZE, et.row * TILE_SIZE, 'ru', 'red');
      const st = this.structures[this.structures.length - 1];
      if (st) {
        st.maxHp = Math.round(st.maxHp * adapt.hpMult * mutGuardMult);
        st.hp = st.maxHp;
        st.damage = Math.round(st.damage * adapt.dmgMult);
      }
    }

    // Spawn line-by-line enemy defensive garrisons scaled dynamically to player tank power!
    const scale = this.levelConfig.enemyScale;
    const hpMult = (diffDef.enemyHpMult || 1) * adapt.hpMult * mutGuardMult;
    const dmgMult = (diffDef.enemyDmgMult || 1) * adapt.dmgMult;
    const aggro = Math.sqrt(diffDef.aiAggro || 1) * adapt.reloadDiv;
    for (const g of sec.garrisons) {
      const eType = this._promoteEnemyType(g.type, adapt.promoteChance);
      const base = ENEMY_TYPES[eType] || ENEMY_TYPES.scout;
      const stats = {
        ...base,
        hp: Math.round(base.hp * scale * hpMult),
        damage: Math.round(base.damage * (0.9 + scale * 0.1) * dmgMult),
        reload: Math.max(0.38, base.reload / aggro),
        gold: Math.round((base.gold || 35) * adapt.bountyMult)
      };
      const tk = this._spawnTank({
        x: g.col * TILE_SIZE,
        y: g.row * TILE_SIZE,
        bodyAngle: Math.PI / 2,
        turretAngle: Math.PI / 2,
        team: 'red',
        isPlayer: false,
        isBot: true,
        isGarrison: true,
        guardY: g.row * TILE_SIZE,
        isBoss: Boolean(base.isBoss),
        isPowerCarrier: eType === 'heavy' || eType === 'rocket',
        enemyType: eType,
        stats,
        label: base.isBoss ? `BOSS · S${sectorNum}` : (adapt.eliteShield > 0 && (eType === 'heavy' || eType === 'rocket') ? 'ELITE' : '')
      });
      if (adapt.eliteShield > 0 && (base.isBoss || eType === 'heavy' || eType === 'assault' || eType === 'rocket')) {
        tk.shieldHp = base.isBoss ? adapt.eliteShield * 2 : adapt.eliteShield;
      }
    }

    // Spawn flanking Gold Loot Crates along side corridors to reward aggressive flank raids!
    if (Array.isArray(sec.lootSpots)) {
      for (const ls of sec.lootSpots) {
        this.powerups.push({
          id: this.nextId++,
          x: ls.col * TILE_SIZE,
          y: ls.row * TILE_SIZE,
          kind: 'loot_gold',
          dropZ: 0,
          swayPhase: 0,
          life: 9999
        });
      }
    }

    // Periodic northern citadel counter-attack reinforcements
    const resCount = 6 + Math.min(10, sectorNum * 2);
    this.enemyQueue = [];
    for (let i = 0; i < resCount; i++) {
      this.enemyQueue.push(i % 3 === 0 ? 'bmp' : i % 3 === 1 ? 'assault' : (sectorNum >= 2 ? 'heavy' : 'fast'));
    }
    this.totalEnemies = this.enemyQueue.length + sec.garrisons.length;
    this.enemiesKilled = 0;
    this.matchGoldEarned = 0;
    this.cp = Math.min(999, diffDef.startCp + cpBonus.startBonus + 30);
    this.spawnTimer = 6.0;

    const airMult = (diffDef.airThreatMult || 1) * adapt.airPaceMult * (sec.mutator?.id === 'drone_storm' ? 0.62 : 1.0);
    this.droneWaveTimer = Math.round(22 * airMult);
    this.cruiseWaveTimer = (sectorNum >= 2 || adapt.powerRating >= 2.0) ? Math.round(30 * airMult) : 999;

    const vId = this.getSelectedVehicleId(this.activeNation);
    const nat = getNation(this.activeNation);
    const p1 = this._spawnBreakthroughPlayer('p1', 0, `${nat.code}-1`, vId, this.activeNation);
    this._reapplyActivePerks(p1);
    if (coop2p) {
      const p2 = this._spawnBreakthroughPlayer('p2', 1, `${nat.code}-2`, vId, this.activeNation);
      this._reapplyActivePerks(p2);
    }

    // Recruit difficulty or existing allied perk starts with an escort tank!
    if (diffDef.startEscort > 0) {
      const escortDef = getVehicleDef(nat.reinforcement.vehicleId, this.activeNation);
      this._spawnTank({
        id: `ally_${this.nextId++}`,
        x: 13 * TILE_SIZE,
        y: 47.5 * TILE_SIZE,
        bodyAngle: -Math.PI / 2,
        turretAngle: -Math.PI / 2,
        team: 'blue',
        isPlayer: false,
        isBot: true,
        isAlliedReinforce: true,
        tankClass: escortDef.id,
        nationId: this.activeNation,
        stats: computePlayerStats(escortDef.id, this.saveData.upgrades, 1, null, this.activeNation, this.saveData.loadout, this.saveData.rankXp),
        label: escortDef.name.en.split(' ')[0],
        spawnInvuln: 2.0
      });
    }

    const adaptTag = adapt.hpMult >= 1.32 ? ` • ${t('adaptiveThreatTag')} ×${adapt.hpMult.toFixed(1)}` : '';
    const mutTag = sec.mutator && sec.mutator.id !== 'standard' ? ` • ${sec.mutator[document.documentElement.lang === 'en' ? 'en' : 'ru']}` : '';
    this.cb.onBanner?.(`${t('breakthroughStart')} ${sectorNum}${mutTag}${adaptTag}`, adapt.hpMult >= 1.6 ? '#ef4444' : '#f59e0b');
    this._pushHud(true);
  }

  _spawnBreakthroughPlayer(id, slotIdx, label, classId, nationId) {
    const nid = nationId || this.activeNation || 'ru';
    const xCols = [9.5, 16.5, 6, 20];
    const stats = computePlayerStats(classId, this.saveData.upgrades, 1, null, nid, this.saveData.loadout, this.saveData.rankXp);
    const tk = this._spawnTank({
      id,
      x: xCols[slotIdx % xCols.length] * TILE_SIZE,
      y: this.forwardSpawnY,
      bodyAngle: -Math.PI / 2,
      turretAngle: -Math.PI / 2,
      team: 'blue',
      isPlayer: true,
      isBot: false,
      playerSlot: slotIdx,
      tankClass: classId,
      nationId: nid,
      stats,
      label,
      lives: 3,
      weaponTier: 1,
      spawnInvuln: 2.5
    });
    tk.shieldHp = stats.shieldBonus || 0;
    return tk;
  }

  // ---------------- IN-BATTLE ROGUELITE POWER DRAFT (1-of-3 Card Choice) ----------------
  openPowerDraft() {
    if (this.isLan || this.isCsMode || this.matchEnded || this.mode === 'demo' || this.draftOpen) return;
    this.draftCards = pickRandomPowerCards(3);
    this.draftOpen = true;
    this.paused = true;
    sound.setEngineThrottle(0);
    sound.cardPick?.();
    this.cb.onPowerDraft?.(this.draftCards);
  }

  applyPowerCard(cardId, closeDraft = true) {
    const players = this.tanks.filter((tk) => tk.alive && tk.isPlayer);
    this.activePerks.push(cardId);
    for (const tk of players) {
      this._applySinglePerkToTank(tk, cardId, true);
    }
    if (cardId === 'cp_logistics') {
      this.cpIncomeMult *= 1.45;
      this.cp = Math.min(999, this.cp + 110);
    } else if (cardId === 'cuas_boost') {
      this.cp = Math.min(999, this.cp + 70);
    } else if (cardId === 'drone_escort') {
      this.autoDroneCount += 1;
      this.autoDroneTimer = Math.min(this.autoDroneTimer, 4);
    } else if (cardId === 'field_repair') {
      const hq = this.hqs.find((h) => h.team === 'blue' && h.alive);
      if (hq) hq.hp = Math.min(hq.maxHp, hq.hp + Math.round(hq.maxHp * 0.30));
    } else if (cardId === 'allied_squad') {
      this.cp = Math.min(999, this.cp + 90);
      const p1 = players[0] || this.hqs[0];
      const nat = getNation(this.activeNation);
      const vDef = getVehicleDef(nat.reinforcement.vehicleId, this.activeNation);
      const spot = this._findClearDeploySpot(p1.x, p1.y - 36);
      this._spawnTank({
        id: `ally_${this.nextId++}`,
        x: spot.x,
        y: spot.y,
        bodyAngle: -Math.PI / 2,
        turretAngle: -Math.PI / 2,
        team: 'blue',
        isPlayer: false,
        isBot: true,
        isAlliedReinforce: true,
        tankClass: vDef.id,
        nationId: this.activeNation,
        stats: computePlayerStats(vDef.id, this.saveData.upgrades, 1, null, this.activeNation, this.saveData.loadout, this.saveData.rankXp),
        label: vDef.name.en.split(' ')[0],
        spawnInvuln: 2.0
      });
    }

    if (closeDraft) {
      this.draftOpen = false;
      this.draftCards = [];
      this.paused = false;
      sound.cardPick?.();
      this._pushHud(true);
    }
  }

  applyAllDraftCards() {
    if (!this.draftCards || this.draftCards.length === 0) return;
    const list = [...this.draftCards];
    for (const c of list) {
      this.applyPowerCard(c.id, false);
    }
    this.draftOpen = false;
    this.draftCards = [];
    this.paused = false;
    sound.rankUp?.();
    this.cb.onBanner?.(t('allCardsApplied'), '#facc15');
    this._pushHud(true);
  }

  _reapplyActivePerks(tank) {
    for (const cardId of this.activePerks) {
      this._applySinglePerkToTank(tank, cardId, false);
    }
  }

  _applySinglePerkToTank(tk, cardId, showVfx = false) {
    if (cardId === 'twin_barrel') {
      if ((tk.barrels || 1) < 2) tk.barrels = 2;
      else tk.damage = Math.round(tk.damage * 1.28);
    } else if (cardId === 'he_splash') {
      tk.splashRadius = Math.max(38, (tk.splashRadius || 0) + 32);
    } else if (cardId === 'apfsds_core') {
      tk.damage = Math.round(tk.damage * 1.32);
      tk.pierceSteel = true;
    } else if (cardId === 'autoloader_oc') {
      tk.reload = Math.max(0.11, tk.reload * 0.78);
    } else if (cardId === 'era_plate') {
      tk.maxHp += 75;
      tk.hp = Math.min(tk.maxHp, tk.hp + Math.round(tk.maxHp * 0.6));
    } else if (cardId === 'field_repair') {
      tk.autoRepair = (tk.autoRepair || 0) + 10;
    } else if (cardId === 'cuas_boost') {
      tk.aaLevel = Math.min(3, (tk.aaLevel || 0) + 1);
    } else if (cardId === 'rail_pierce') {
      tk.pierceTanks = (tk.pierceTanks || 0) + 1;
      tk.bulletSpeed = Math.round(tk.bulletSpeed * 1.25);
    } else if (cardId === 'turbo_drive') {
      tk.speed = Math.round(tk.speed * 1.16);
      tk.shieldHp = Math.min(150, (tk.shieldHp || 0) + 50);
    }
    if (showVfx) {
      this._spawnImpactSparks(tk.x, tk.y, '#facc15', 16);
      this._addPopup(tk.x, tk.y - 18, '+POWER UP!', '#fde047', 13);
    }
  }

  grantEmergencyCp(amount = 150) {
    if (!this.hasTacticalCommands) return;
    this.cp = Math.min(999, this.cp + amount);
    sound.powerup();
    this.cb.onBanner?.(`+${amount} CP!`, '#4ade80');
    this._pushHud(true);
  }

  setTouchInput(slot, dx, dy, fire, aimDx = 0, aimDy = 0, aimActive = false) {
    if (slot === 2) {
      this.touchP2 = { dx, dy, fire };
    } else {
      this.touchP1 = { dx, dy, fire, aimDx, aimDy, aimActive };
    }
  }

  setViewport(cssW, cssH, dpr = 1, isTouch = false) {
    this.viewCssW = Math.max(260, Math.round(cssW || WORLD_W));
    this.viewCssH = Math.max(180, Math.round(cssH || WORLD_H));
    this.touchDevice = Boolean(isTouch);
    this.renderer.setViewport(this.viewCssW, this.viewCssH, dpr);
    const sc = this._computeTargetCameraScale();
    if (!this.cameraScale || Math.abs(this.cameraScale - sc) > 0.35) {
      this.cameraScale = sc;
    }
  }

  _computeTargetCameraScale() {
    const vw = this.viewCssW || WORLD_W;
    const vh = this.viewCssH || WORLD_H;
    // Full-bleed edge-to-edge live demo backdrop behind Main Menu
    if (this.mode === 'demo') {
      return Math.max(vw / WORLD_W, vh / WORLD_H);
    }
    const isLandscapeMobile = vw > vh && (vh <= 560 || (this.touchDevice && vw <= 1024));
    const isPortraitMobile = vh >= vw && (vw <= 680 || this.touchDevice);

    if (isLandscapeMobile) {
      // Horizontal Phone: Fill 100% WIDTH edge-to-edge with wide tactical battlefield visibility + big tanks!
      const baseFillW = Math.max(vw / WORLD_W, vh / 460);
      return this.mobileZoomEnabled ? Math.max(baseFillW * 1.12, vw / 740) : baseFillW;
    }
    if (isPortraitMobile) {
      // Vertical Phone: Fill 100% screen top-to-bottom & edge-to-edge with large detailed tanks!
      return this.mobileZoomEnabled
        ? Math.max(vw / 460, 0.80)
        : Math.max(vw / 680, 0.56);
    }
    // Desktop / Tablet Widescreen: Full crisp viewport fill + optional 1.35x close-up zoom
    const fit = Math.min(vw / WORLD_W, vh / WORLD_H);
    return this.mobileZoomEnabled ? fit * 1.35 : fit;
  }

  setMobileZoom(enabled) {
    this.mobileZoomEnabled = Boolean(enabled);
  }

  toggleCameraZoom() {
    this.mobileZoomEnabled = !this.mobileZoomEnabled;
    sound.mapSelect();
    this._pushHud(true);
    return this.mobileZoomEnabled;
  }

  startLoop() {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    this._loop(this.lastTs);
  }

  stopLoop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    sound.setEngineThrottle(0);
  }

  setPaused(val) {
    this.paused = Boolean(val);
    if (this.paused) sound.setEngineThrottle(0);
  }

  // ---------------- Mode Launchers ----------------
  startDemo() {
    this.mode = 'demo';
    this.isLan = false;
    this.isLanHost = true;
    this.paused = false;
    this.matchEnded = false;
    this.targetingMode = null;
    this.activeNation = this.saveData?.nation || 'ru';
    this.activeRegionId = null;
    sound.demoSilent = true;
    sound.setEngineThrottle(0);

    const biomes = ['city', 'steppe', 'winter', 'desert', 'jungle', 'citadel'];
    const biome = biomes[Math.floor(Math.random() * biomes.length)];
    this._resetArena(buildEndlessStrategyGrid(biome), biome, false);
    this._setupDepots(true);

    // Deploy chosen nation's real SAM & turret so menu backdrop reflects selected country!
    this._deployStructure('sam', 8.5 * TILE_SIZE, 16.5 * TILE_SIZE, this.activeNation);
    this._deployStructure('turret', 17.5 * TILE_SIZE, 16.5 * TILE_SIZE, this.activeNation);

    const nat = getNation(this.activeNation);
    for (let i = 0; i < 3; i++) {
      const sp = tileCenter(PLAYER_SPAWNS_COOP[i][0], PLAYER_SPAWNS_COOP[i][1]);
      const vDef = nat.vehicles[i % nat.vehicles.length];
      this._spawnTank({
        id: `demo_b_${i}`,
        x: sp.x,
        y: sp.y,
        team: 'blue',
        isPlayer: false,
        isBot: true,
        tankClass: vDef.id,
        nationId: nat.id,
        stats: computePlayerStats(vDef.id, {}, 2, null, nat.id),
        label: ''
      });
    }
    this.enemyQueue = ['bmp', 'assault', 'rocket', 'heavy', 'bmp', 'assault', 'rocket', 'fast'];
    this.totalEnemies = this.enemyQueue.length;
    this.spawnTimer = 0.2;
    this.droneWaveTimer = 3.5;
    this.cruiseWaveTimer = 8.0;
  }

  // Launch a Global Strategic World Map Operation (36 Regions + 3 Tactical Echelons + Player Difficulty!)
  startWorldRegion({ regionId = 'belarus', coop2p = false, escalationCycle = 1, difficulty = null }) {
    this.mode = coop2p ? 'world_coop' : 'world';
    this.isLan = false;
    this.isLanHost = true;
    this.paused = false;
    this.matchEnded = false;
    this.reviveAvailable = true;
    this.targetingMode = null;
    this.customMapDef = null;
    this.localNetId = 'p1';
    this.activeNation = this.saveData?.nation || 'ru';
    this.activeRegionId = regionId;
    this.escalationCycle = escalationCycle;
    this.difficulty = difficulty || this.saveData?.difficulty || 'officer';
    this.playerGear = 2;
    this.thermalMode = false;
    sound.demoSilent = false;

    const diffDef = getDifficultyDef(this.difficulty);
    const cpBonus = this._getLoadoutCpBonuses();
    this.activePerks = [];
    this.autoDroneCount = 0;
    this.cpIncomeMult = cpBonus.incomeMult;
    const mission = buildRegionMission(regionId, escalationCycle);
    this.levelConfig = mission;
    this._resetArena(mission.buildGrid(), mission.biome, false);

    // Add 2 tactical forward supply depots on mid-to-hard world map operations
    if (mission.difficulty >= 2) {
      this._setupDepots(false, [ENDLESS_DEPOT_COORDS[0], ENDLESS_DEPOT_COORDS[2]]);
    }

    // Build 3 structured echelons so operations are rich multi-phase battles instead of 30s skirmishes
    const echelons = (mission.echelons || [mission.waves]).map((w) => [...w]);
    if (coop2p && echelons.length >= 2) {
      echelons[1].push('bmp', 'assault');
      echelons[echelons.length - 1].push('assault', 'heavy');
    }
    this.totalEchelons = echelons.length;
    this.currentEchelon = 1;
    this.echelonBreakTimer = 0;
    this.enemyQueue = echelons.shift() || [];
    this.missionEchelons = echelons;

    this.totalEnemies = this.enemyQueue.length + this.missionEchelons.reduce((acc, e) => acc + e.length, 0);
    this.enemiesKilled = 0;
    this.matchGoldEarned = 0;
    this.cp = Math.min(999, diffDef.startCp + cpBonus.startBonus);
    this.spawnTimer = 1.5;

    // Region air threat schedule (scales with difficulty & player super-tank power!)
    const adapt = this._getLiveAdaptiveProfile();
    const airMult = (diffDef.airThreatMult || 1) * adapt.airPaceMult;
    if (mission.airThreat === 'heavy') {
      this.droneWaveTimer = Math.round(16 * airMult);
      this.cruiseWaveTimer = Math.round(24 * airMult);
    } else if (mission.airThreat === 'cruise') {
      this.droneWaveTimer = Math.round(18 * airMult);
      this.cruiseWaveTimer = Math.round(28 * airMult);
    } else if (mission.airThreat === 'drones' || adapt.powerRating >= 1.8) {
      this.droneWaveTimer = Math.round(20 * airMult);
      this.cruiseWaveTimer = adapt.powerRating >= 2.5 ? Math.round(30 * airMult) : 999;
    }

    const vId = this.getSelectedVehicleId(this.activeNation);
    const nat = getNation(this.activeNation);
    this._spawnCampaignPlayer('p1', 0, `${nat.code}-1`, vId, this.activeNation);
    if (coop2p) {
      this._spawnCampaignPlayer('p2', 1, `${nat.code}-2`, vId, this.activeNation);
    }

    // On Recruit difficulty, deploy an allied forward escort tank at start!
    if (diffDef.startEscort > 0) {
      const escortDef = getVehicleDef(nat.reinforcement.vehicleId, this.activeNation);
      const escortPos = tileCenter(12.5, 14.5);
      this._spawnTank({
        id: `ally_${this.nextId++}`,
        x: escortPos.x,
        y: escortPos.y,
        team: 'blue',
        isPlayer: false,
        isBot: true,
        isAlliedReinforce: true,
        tankClass: escortDef.id,
        nationId: this.activeNation,
        stats: computePlayerStats(escortDef.id, this.saveData.upgrades, 1, null, this.activeNation),
        label: escortDef.name.en.split(' ')[0],
        spawnInvuln: 2.0
      });
    }

    const adaptNote = adapt.hpMult >= 1.32 ? ` • ${t('adaptiveThreatTag')} ×${adapt.hpMult.toFixed(1)}` : '';
    this.cb.onBanner?.(`${t('echelonLabel')} 1/${this.totalEchelons}${adaptNote}`, adapt.hpMult >= 1.6 ? '#ef4444' : '#e5a024');
    this._pushHud(true);
  }

  startEndlessStrategy({ biomeId = 'steppe_outpost', mapId = null, difficulty = null }) {
    this.mode = 'endless';
    this.isLan = false;
    this.isLanHost = true;
    this.paused = false;
    this.matchEnded = false;
    this.reviveAvailable = true;
    this.targetingMode = null;
    this.customMapDef = null;
    this.localNetId = 'p1';
    this.activeNation = this.saveData?.nation || 'ru';
    this.activeRegionId = null;
    this.difficulty = difficulty || this.saveData?.difficulty || 'officer';
    this.playerGear = 2;
    this.thermalMode = false;
    sound.demoSilent = false;

    const diffDef = getDifficultyDef(this.difficulty);
    const cpBonus = this._getLoadoutCpBonuses();
    this.activePerks = [];
    this.autoDroneCount = 0;
    this.cpIncomeMult = cpBonus.incomeMult;
    const mapDef = getEndlessMapDef(mapId || biomeId);
    this.levelConfig = { id: 1, name: mapDef.name, biome: mapDef.biome };
    this._resetArena(buildEndlessStrategyGrid(mapDef.id), mapDef.biome, false);
    this._setupDepots(false);

    this.endlessWave = 1;
    this.endlessBreakTimer = 0;
    this.enemiesKilled = 0;
    this.matchGoldEarned = 0;
    this.cp = Math.min(999, diffDef.startCp + cpBonus.startBonus + 20);

    const vId = this.getSelectedVehicleId(this.activeNation);
    const nat = getNation(this.activeNation);
    this._spawnCampaignPlayer('p1', 0, `${nat.code}-1`, vId, this.activeNation);
    if (diffDef.startEscort > 0) {
      const escortDef = getVehicleDef(nat.reinforcement.vehicleId, this.activeNation);
      const escortPos = tileCenter(12.5, 14.5);
      this._spawnTank({
        id: `ally_${this.nextId++}`,
        x: escortPos.x,
        y: escortPos.y,
        team: 'blue',
        isPlayer: false,
        isBot: true,
        isAlliedReinforce: true,
        tankClass: escortDef.id,
        nationId: this.activeNation,
        stats: computePlayerStats(escortDef.id, this.saveData.upgrades, 1, null, this.activeNation),
        label: escortDef.name.en.split(' ')[0],
        spawnInvuln: 2.0
      });
    }
    this._queueEndlessWave(1);
    this._pushHud(true);
  }

  _setupDepots(demoOwned = false, subset = null) {
    const src = subset || ENDLESS_DEPOT_COORDS;
    this.depots = src.map((d) => {
      const pos = tileCenter(d.col, d.row);
      return {
        id: d.id,
        label: d.label,
        x: pos.x,
        y: pos.y,
        radius: 38,
        owner: demoOwned ? (d.id === 'mid' ? 'blue' : 'neutral') : 'neutral',
        capturingTeam: null,
        progress: demoOwned && d.id === 'mid' ? 1 : 0
      };
    });
  }

  _queueEndlessWave(waveNum) {
    this.endlessWave = waveNum;
    const count = Math.min(32, 6 + waveNum * 2);
    const list = [];
    for (let i = 0; i < count; i++) {
      const r = Math.random();
      if (waveNum <= 2) list.push(r < 0.45 ? 'bmp' : r < 0.78 ? 'scout' : 'assault');
      else if (waveNum <= 4) list.push(r < 0.30 ? 'bmp' : r < 0.62 ? 'assault' : r < 0.84 ? 'rocket' : 'heavy');
      else list.push(r < 0.22 ? 'bmp' : r < 0.46 ? 'assault' : r < 0.74 ? 'rocket' : 'heavy');
    }
    if (waveNum % 4 === 0) list.push('boss');
    this.enemyQueue = list;
    this.totalEnemies = list.length;
    this.spawnTimer = 1.0;

    this.droneWaveTimer = waveNum >= 2 ? Math.max(6, 13 - waveNum * 0.5) : 999;
    this.cruiseWaveTimer = waveNum >= 4 ? Math.max(9, 18 - waveNum * 0.6) : 999;
    this.cb.onBanner?.(`${t('wave')} ${waveNum}`, '#e5a024');
  }

  startCampaign({ levelId = 1, coop2p = false, customMap = null, difficulty = null }) {
    this.mode = coop2p ? 'coop2p' : 'campaign';
    this.isLan = false;
    this.isLanHost = true;
    this.paused = false;
    this.matchEnded = false;
    this.reviveAvailable = true;
    this.targetingMode = null;
    this.customMapDef = customMap;
    this.localNetId = 'p1';
    this.activeNation = this.saveData?.nation || 'ru';
    this.activeRegionId = null;
    this.difficulty = difficulty || this.saveData?.difficulty || 'officer';
    this.playerGear = 2;
    this.thermalMode = false;
    sound.demoSilent = false;

    const diffDef = getDifficultyDef(this.difficulty);
    const lvl = CAMPAIGN_LEVELS[clamp(levelId - 1, 0, CAMPAIGN_LEVELS.length - 1)];
    this.levelConfig = lvl;

    const grid = customMap ? customMapToGrid(customMap) : lvl.buildGrid();
    const biome = customMap ? customMap.biome : lvl.biome;
    this._resetArena(grid, biome, false);

    this.missionEchelons = [];
    this.currentEchelon = 1;
    this.totalEchelons = 1;
    this.echelonBreakTimer = 0;
    this.enemyQueue = [...lvl.waves];
    if (coop2p) {
      this.enemyQueue.splice(2, 0, 'bmp', 'assault', 'heavy');
    }
    this.totalEnemies = this.enemyQueue.length;
    this.enemiesKilled = 0;
    this.matchGoldEarned = 0;
    this.cp = diffDef.startCp;
    this.spawnTimer = 1.4;

    const airMult = diffDef.airThreatMult || 1;
    this.droneWaveTimer = lvl.id >= 5 ? Math.round(16 * airMult) : 999;
    this.cruiseWaveTimer = (lvl.id >= 10 && lvl.isBoss) ? Math.round(22 * airMult) : 999;

    const vId = this.getSelectedVehicleId(this.activeNation);
    this._spawnCampaignPlayer('p1', 0, 'P1', vId, this.activeNation);
    if (coop2p) {
      this._spawnCampaignPlayer('p2', 1, 'P2', vId, this.activeNation);
    }

    this._pushHud(true);
  }

  startCsLocal({ mapIndex = 0, withP2 = false, customMap = null }) {
    this.mode = 'cs_local';
    this.isLan = false;
    this.isLanHost = true;
    this.paused = false;
    this.matchEnded = false;
    this.targetingMode = null;
    this.customMapDef = customMap;
    this.localNetId = 'p1';
    this.activeNation = this.saveData?.nation || 'ru';
    this.activeRegionId = null;
    sound.demoSilent = false;

    this.cs.mapIndex = clamp(mapIndex, 0, CS_MAPS.length - 1);
    this.cs.round = 1;
    this.cs.roundsToWin = 3;
    this.cs.scoreBlue = 0;
    this.cs.scoreRed = 0;
    this.cs.cash.clear();
    this.cs.gear.clear();

    const nat = getNation(this.activeNation);
    const enemyNatId = this.activeNation === 'us' ? 'ru' : 'us';
    const enemyNat = getNation(enemyNatId);
    const pClass = this.getSelectedVehicleId(this.activeNation);

    this.cs.roster = [
      { id: 'p1', name: 'P1', team: 'blue', isPlayer: true, isBot: false, playerSlot: 0, tankClass: pClass, nation: nat.id },
      withP2
        ? { id: 'p2', name: 'P2', team: 'blue', isPlayer: true, isBot: false, playerSlot: 1, tankClass: pClass, nation: nat.id }
        : { id: 'bot_b1', name: `${nat.code}-ALPHA`, team: 'blue', isPlayer: false, isBot: true, playerSlot: 1, tankClass: nat.vehicles[1].id, nation: nat.id },
      { id: 'bot_b2', name: `${nat.code}-BRAVO`, team: 'blue', isPlayer: false, isBot: true, playerSlot: 2, tankClass: nat.vehicles[2].id, nation: nat.id },
      { id: 'bot_r0', name: `${enemyNat.code}-1`, team: 'red', isPlayer: false, isBot: true, playerSlot: 0, tankClass: enemyNat.vehicles[0].id, nation: enemyNat.id },
      { id: 'bot_r1', name: `${enemyNat.code}-2`, team: 'red', isPlayer: false, isBot: true, playerSlot: 1, tankClass: enemyNat.vehicles[1].id, nation: enemyNat.id },
      { id: 'bot_r2', name: `${enemyNat.code}-3`, team: 'red', isPlayer: false, isBot: true, playerSlot: 2, tankClass: enemyNat.vehicles[3].id, nation: enemyNat.id }
    ];

    for (const r of this.cs.roster) {
      this.cs.cash.set(r.id, 900);
      this.cs.gear.set(r.id, {});
    }

    this._startCsRound();
  }

  startLanMatch({ lanClient, room }) {
    this.lanClient = lanClient;
    this.isLan = true;
    this.isLanHost = room.hostId === lanClient.id;
    this.localNetId = lanClient.id;
    this.mode = room.mode === 'lan_cs' ? 'lan_cs' : room.mode === 'lan_endless' ? 'lan_endless' : 'lan_coop';
    this.paused = false;
    this.matchEnded = false;
    this.targetingMode = null;
    this.customMapDef = null;
    this.activeNation = this.saveData?.nation || 'ru';
    this.activeRegionId = null;
    this.peerInputs.clear();
    sound.demoSilent = false;

    if (this.mode === 'lan_endless') {
      const biomes = ['city', 'steppe', 'winter', 'desert', 'jungle', 'citadel'];
      const biomeId = biomes[(room.mapIndex || 0) % biomes.length];
      this._resetArena(buildEndlessStrategyGrid(biomeId), biomeId, false);
      this._setupDepots(false);
      this.endlessWave = 1;
      this.endlessBreakTimer = 0;
      this.enemiesKilled = 0;
      this.matchGoldEarned = 0;
      this.cp = 180;
      if (this.isLanHost) {
        room.players.forEach((p, idx) => {
          const nid = p.nation || 'ru';
          this._spawnCampaignPlayer(p.id, idx, p.name, p.tankClass || getNation(nid).vehicles[0].id, nid);
        });
        this._queueEndlessWave(1);
      }
    } else if (this.mode === 'lan_coop') {
      const reg = WORLD_REGIONS[clamp(room.mapIndex || 0, 0, WORLD_REGIONS.length - 1)];
      const mission = buildRegionMission(reg.id, 1);
      this.levelConfig = mission;
      this._resetArena(mission.buildGrid(), mission.biome, false);
      if (mission.difficulty >= 3) {
        this._setupDepots(false, [ENDLESS_DEPOT_COORDS[0], ENDLESS_DEPOT_COORDS[2]]);
      }
      this.enemyQueue = [...mission.waves];
      const extraCount = Math.max(0, (room.players.length - 1) * 4);
      const pool = ['bmp', 'assault', 'heavy', 'rocket'];
      for (let i = 0; i < extraCount; i++) {
        this.enemyQueue.splice(2, 0, pool[i % pool.length]);
      }
      this.totalEnemies = this.enemyQueue.length;
      this.enemiesKilled = 0;
      this.matchGoldEarned = 0;
      this.cp = 150;
      this.spawnTimer = 1.0;
      if (mission.airThreat === 'heavy' || mission.airThreat === 'cruise') {
        this.droneWaveTimer = 11;
        this.cruiseWaveTimer = 16;
      } else if (mission.airThreat === 'drones') {
        this.droneWaveTimer = 12;
      }

      if (this.isLanHost) {
        room.players.forEach((p, idx) => {
          const nid = p.nation || 'ru';
          this._spawnCampaignPlayer(p.id, idx, p.name, p.tankClass || getNation(nid).vehicles[0].id, nid);
        });
      }
    } else {
      this.cs.mapIndex = clamp(room.mapIndex || 0, 0, CS_MAPS.length - 1);
      this.cs.round = 1;
      this.cs.roundsToWin = room.roundsToWin || 3;
      this.cs.scoreBlue = 0;
      this.cs.scoreRed = 0;
      this.cs.cash.clear();
      this.cs.gear.clear();

      const roster = room.players.map((p, idx) => {
        const nid = p.nation || 'ru';
        return {
          id: p.id,
          name: p.name,
          team: p.team === 'red' ? 'red' : 'blue',
          isPlayer: true,
          isBot: false,
          playerSlot: idx,
          nation: nid,
          tankClass: p.tankClass || getNation(nid).vehicles[0].id
        };
      });

      if (room.fillBots) {
        const blueCount = roster.filter((r) => r.team === 'blue').length;
        const redCount = roster.filter((r) => r.team === 'red').length;
        const targetPerSide = Math.max(3, blueCount, redCount);
        const blueNat = getNation(roster.find((r) => r.team === 'blue')?.nation || 'ru');
        const redNat = getNation(roster.find((r) => r.team === 'red')?.nation || 'us');
        for (let i = blueCount; i < targetPerSide && i < 4; i++) {
          roster.push({
            id: `lan_bot_b_${i}`,
            name: `${blueNat.code}-AI-${i + 1}`,
            team: 'blue',
            isPlayer: false,
            isBot: true,
            playerSlot: i,
            nation: blueNat.id,
            tankClass: blueNat.vehicles[i % 4].id
          });
        }
        for (let i = redCount; i < targetPerSide && i < 4; i++) {
          roster.push({
            id: `lan_bot_r_${i}`,
            name: `${redNat.code}-AI-${i + 1}`,
            team: 'red',
            isPlayer: false,
            isBot: true,
            playerSlot: i,
            nation: redNat.id,
            tankClass: redNat.vehicles[(i + 1) % 4].id
          });
        }
      }

      this.cs.roster = roster;
      for (const r of roster) {
        this.cs.cash.set(r.id, 900);
        this.cs.gear.set(r.id, {});
      }

      if (this.isLanHost) {
        this._startCsRound();
      } else {
        const csMap = CS_MAPS[this.cs.mapIndex];
        this._resetArena(csMap.buildGrid(), csMap.biome, true);
      }
    }

    this._pushHud(true);
  }

  _resetArena(grid, biomeId, isCs, hqOverrides = null) {
    this.map = createMapRuntime(grid, biomeId);
    this.renderer.resizeWorld(this.worldW, this.worldH);
    this.renderer.clearDecals();
    this.cameraX = 0;
    this.cameraY = 0;
    this.tanks = [];
    this.bullets = [];
    this.particles = [];
    this.flashes = [];
    this.wrecks = [];
    this.powerups = [];
    this.popups = [];
    this.spawnTelegraphs = [];
    this.killfeed = [];
    this.depots = [];
    this.structures = [];
    this.drones = [];
    this.airMissiles = [];
    this.ballisticStrikes = [];
    this.aaTracers = [];
    this.smokeScreens = [];
    this.smokeCooldown = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.killStreak = 0;
    this.missionEchelons = [];
    this.currentEchelon = 1;
    this.totalEchelons = 1;
    this.echelonBreakTimer = 0;
    this.draftOpen = false;
    this.draftCards = [];
    this.autoDroneTimer = 18;
    this.matchStats = { kills: 0, airKills: 0, repairs: 0, barrels: 0, sectors: 0 };
    this.targetingMode = null;
    this.empFreezeTimer = 0;
    this.hqFortifyTimer = 0;
    this.droneWaveTimer = 999;
    this.cruiseWaveTimer = 999;
    this.shake = 0;
    this.damageFlash = 0;
    this._tileChanges = [];
    this._pendingEvents = [];

    this.activeBlueHqRing = hqOverrides?.blueHqRing || BLUE_HQ_RING;
    this.activeBlueHqRingSet = new Set(this.activeBlueHqRing.map(([c, r]) => `${c},${r}`));

    if (hqOverrides?.hqs) {
      this.hqs = hqOverrides.hqs;
      return;
    }

    const uFort = this.isCsMode ? 0 : (this.saveData.upgrades?.fortress || 0);
    const hqMult = this.isCsMode ? 1 : (getNation(this.activeNation).doctrine?.bonuses?.hqMult || 1);
    const blueHqHp = isCs ? 340 : Math.round(280 * hqMult * (1 + uFort * 0.35));

    this.hqs = [
      {
        team: 'blue',
        x: 13 * TILE_SIZE,
        y: 19 * TILE_SIZE,
        hp: blueHqHp,
        maxHp: blueHqHp,
        alive: true,
        hitFlash: 0
      }
    ];
    if (isCs) {
      this.hqs.push({
        team: 'red',
        x: 13 * TILE_SIZE,
        y: 1 * TILE_SIZE,
        hp: 340,
        maxHp: 340,
        alive: true,
        hitFlash: 0
      });
    }
  }

  // ---------------- Country-Specific Tactical Commands (SAM, UAV, Missile, Turret, Reinforcement) ----------------
  triggerCommand(cmdId) {
    if (!this.hasTacticalCommands || this.paused || this.matchEnded) return false;
    // Legacy command aliases
    if (cmdId === 's300') cmdId = 'sam';
    if (cmdId === 'drones') cmdId = 'uav';
    if (cmdId === 'ballistic') cmdId = 'missile';

    const arsenal = this.getArsenal(this.activeNation);

    // Double-press hotkey while in targeting/placement mode -> instant auto-execute!
    if (this.targetingMode === cmdId) {
      if (cmdId === 'missile') {
        const target = this._pickAutoBallisticTarget();
        return this.executeCommandAt('missile', target.x, target.y);
      }
      if (cmdId === 'sam' || cmdId === 'turret') {
        const p1 = this.tanks.find((tk) => tk.id === this.localNetId && tk.alive) || this.hqs[0];
        const spot = this._findClearDeploySpot(p1.x, p1.y);
        return this.executeCommandAt(cmdId, spot.x, spot.y);
      }
    }

    const cost = cmdId === 'sam' ? arsenal.sam.cost
      : cmdId === 'uav' ? arsenal.uav.cost
      : cmdId === 'missile' ? arsenal.missile.cost
      : cmdId === 'turret' ? arsenal.turret.cost
      : cmdId === 'reinforce' ? arsenal.reinforcement.cost
      : cmdId === 'roof_aa' ? arsenal.roofAa.cost
      : cmdId === 'hq_repair' ? (arsenal.hqRepair?.cost || 115) : 999;

    if (this.cp < cost) {
      this.cb.onBanner?.(t('notEnoughCp'), '#ef4444');
      return false;
    }

    if (cmdId === 'sam' || cmdId === 'turret') {
      const cap = cmdId === 'sam' ? arsenal.sam.maxActive : arsenal.turret.maxActive;
      const existingCount = this.structures.filter((s) => s.alive && s.team === 'blue' && s.kind === cmdId).length;
      if (existingCount >= cap) {
        this.cb.onBanner?.(t('maxUnitsReached'), '#f59e0b');
        return false;
      }
      this.targetingMode = cmdId;
      sound.radarLock();
      this.cb.onBanner?.(t(cmdId === 'sam' ? 'cmdPlaceSamHint' : 'cmdPlaceTurretHint'), cmdId === 'sam' ? arsenal.sam.radarColor : '#fbbf24');
      this._pushHud(true);
      return true;
    }

    if (cmdId === 'missile') {
      this.targetingMode = 'missile';
      sound.radarLock();
      this.cb.onBanner?.(t('cmdTargetHint'), '#ef4444');
      this._pushHud(true);
      return true;
    }

    if (cmdId === 'uav' || cmdId === 'reinforce' || cmdId === 'roof_aa' || cmdId === 'hq_repair') {
      return this.executeCommandAt(cmdId, 0, 0);
    }

    return false;
  }

  executeCommandAt(cmdId, tx, ty, forPlayerId = null, nationOverride = null) {
    this.targetingMode = null;
    if (this.isLan && !this.isLanHost && !forPlayerId) {
      this.lanClient?.sendCommand(cmdId, Math.round(tx), Math.round(ty), this.activeNation);
      return true;
    }

    const pid = forPlayerId || this.localNetId;
    const callerTank = this.tanks.find((tk) => tk.id === pid && tk.alive) || this.hqs[0];
    const nid = nationOverride || callerTank?.nationId || this.activeNation;
    const arsenal = this.getArsenal(nid);

    if (cmdId === 'sam' || cmdId === 'turret') {
      const spec = cmdId === 'sam' ? arsenal.sam : arsenal.turret;
      const existingCount = this.structures.filter((s) => s.alive && s.team === 'blue' && s.kind === cmdId).length;
      if (this.cp < spec.cost || existingCount >= spec.maxActive) return false;
      const spot = this._isValidDeployPoint(tx, ty) ? { x: tx, y: ty } : this._findClearDeploySpot(tx || callerTank.x, ty || callerTank.y);
      this.cp -= spec.cost;
      this._deployStructure(cmdId, spot.x, spot.y, nid);
      sound.buy();
      this._spawnImpactSparks(spot.x, spot.y, cmdId === 'sam' ? spec.radarColor : '#fbbf24', 16);
      this.cb.onBanner?.(`${spec.shortTag}: ${t('deployedUnit')}`, cmdId === 'sam' ? spec.radarColor : '#fbbf24');
      this._pushHud(true);
      return true;
    }

    if (cmdId === 'uav') {
      const spec = arsenal.uav;
      if (this.cp < spec.cost) return false;
      this.cp -= spec.cost;
      this._launchNationUav(callerTank.x, callerTank.y, 'blue', spec, pid);
      sound.droneBuzz();
      this.cb.onBanner?.(`${spec.shortTag}: ${t('alertDronesLaunched')}`, '#38bdf8');
      this._pushHud(true);
      return true;
    }

    if (cmdId === 'missile') {
      const spec = arsenal.missile;
      if (this.cp < spec.cost) return false;
      this.cp -= spec.cost;
      const cx = clamp(tx, 40, this.worldW - 40);
      const cy = clamp(ty, 40, this.worldH - 40);
      const strikes = spec.subStrikes || 1;
      for (let i = 0; i < strikes; i++) {
        const ox = strikes > 1 ? (i === 0 ? 0 : (i % 2 === 1 ? -46 : 46)) : 0;
        const oy = strikes > 1 ? (i === 0 ? -18 : 26) : 0;
        const d = spec.delay + i * 0.34;
        this.ballisticStrikes.push({
          id: this.nextId++,
          tx: clamp(cx + ox, 36, this.worldW - 36),
          ty: clamp(cy + oy, 36, this.worldH - 36),
          radius: spec.radius,
          damage: spec.damage,
          profile: spec.profile,
          label: spec.shortTag,
          timer: d,
          totalTime: d,
          whistlePlayed: false
        });
      }
      sound.samLaunch();
      this.cb.onBanner?.(`${spec.shortTag}: ${t('alertBallistic')}`, '#ef4444');
      this._pushHud(true);
      return true;
    }

    if (cmdId === 'reinforce') {
      const spec = arsenal.reinforcement;
      const activeAllies = this.tanks.filter((tk) => tk.alive && tk.isAlliedReinforce).length;
      if (this.cp < spec.cost) {
        this.cb.onBanner?.(t('notEnoughCp'), '#ef4444');
        return false;
      }
      if (activeAllies >= spec.maxActive) {
        this.cb.onBanner?.(t('maxUnitsReached'), '#f59e0b');
        return false;
      }
      this.cp -= spec.cost;
      const vDef = getVehicleDef(spec.vehicleId, nid);
      // Spawn allied reinforcements near forward line in Breakthrough or forward of HQ in defense modes!
      let sp;
      if (this.isBreakthroughMode) {
        const baseY = Math.max(4 * TILE_SIZE, Math.min(this.forwardSpawnY, callerTank.y));
        sp = this._findClearDeploySpot(callerTank.x, baseY - 36);
      } else {
        const forwardSpawns = [[9, 15], [16, 15], [5, 15], [20, 15]];
        const spCoords = forwardSpawns[activeAllies % forwardSpawns.length];
        sp = tileCenter(spCoords[0], spCoords[1]);
        if (this._collidesSolid(sp.x, sp.y, 14, '__probe__')) {
          sp = this._findClearDeploySpot(sp.x, sp.y);
        }
      }
      const stats = computePlayerStats(vDef.id, this.saveData.upgrades, 1, null, nid);
      const ally = this._spawnTank({
        id: `ally_${this.nextId++}`,
        x: sp.x,
        y: sp.y,
        bodyAngle: -Math.PI / 2,
        turretAngle: -Math.PI / 2,
        team: 'blue',
        isPlayer: false,
        isBot: true,
        isAlliedReinforce: true,
        tankClass: vDef.id,
        nationId: nid,
        stats,
        label: vDef.name.en.split(' ')[0],
        spawnInvuln: 2.0
      });
      this._spawnImpactSparks(ally.x, ally.y, '#4ade80', 16);
      sound.reinforceRadio();
      this.cb.onBanner?.(`${spec.shortTag}: ${t('alertReinforce')}`, '#4ade80');
      this._pushHud(true);
      return true;
    }

    if (cmdId === 'roof_aa') {
      const spec = arsenal.roofAa;
      const playerTanks = this.tanks.filter((tk) => tk.alive && tk.isPlayer && (tk.id === pid || this.mode === 'coop2p' || this.mode === 'world_coop'));
      const primary = playerTanks[0];
      if (!primary) return false;
      const curLv = primary.aaLevel || 0;
      if (curLv >= spec.maxLevel) {
        this.cb.onBanner?.(t('roofAaMax'), '#4ade80');
        return false;
      }
      if (this.cp < spec.cost) {
        this.cb.onBanner?.(t('notEnoughCp'), '#ef4444');
        return false;
      }
      this.cp -= spec.cost;
      const nextLv = Math.min(spec.maxLevel, curLv + 1);
      for (const tk of playerTanks) {
        tk.aaLevel = Math.max(tk.aaLevel || 0, nextLv);
        this._spawnImpactSparks(tk.x, tk.y, '#4ade80', 18);
        this._addPopup(tk.x, tk.y - 16, `C-UAS AA LV.${tk.aaLevel}`, '#4ade80', 13);
      }
      sound.buy();
      this.cb.onBanner?.(`${t('roofAaInstalled')} (${nextLv}/3)`, '#4ade80');
      this._pushHud(true);
      return true;
    }

    if (cmdId === 'hq_repair') {
      const cost = arsenal.hqRepair?.cost || 115;
      if (this.cp < cost) {
        this.cb.onBanner?.(t('notEnoughCp'), '#ef4444');
        return false;
      }
      this.cp -= cost;
      const blueHq = this.hqs.find((h) => h.team === 'blue' && h.alive);
      if (blueHq) {
        const healHq = Math.round(blueHq.maxHp * 0.34);
        blueHq.hp = Math.min(blueHq.maxHp, blueHq.hp + healHq);
        this._spawnImpactSparks(blueHq.x, blueHq.y, '#4ade80', 18);
        this._addPopup(blueHq.x, blueHq.y - 22, `+${healHq} HQ HP`, '#4ade80', 14);
      }
      // Rebuild destroyed HQ brick perimeter walls!
      for (const [c, r] of this.activeBlueHqRing) {
        if (r >= 0 && r < this.gridH && c >= 0 && c < this.gridW && this.map.tiles[r][c] === TILE.EMPTY) {
          this.map.tiles[r][c] = TILE.BRICK;
          this.map.brickMask[r][c] = 15;
          this._recordTileChange(c, r);
        }
      }
      // Also field-repair player tank(s) by +42% HP!
      for (const tk of this.tanks) {
        if (!tk.alive || !tk.isPlayer) continue;
        const healTk = Math.round(tk.maxHp * 0.42);
        tk.hp = Math.min(tk.maxHp, tk.hp + healTk);
        this._spawnImpactSparks(tk.x, tk.y, '#4ade80', 14);
        this._addPopup(tk.x, tk.y - 16, `+${healTk} HP`, '#4ade80', 13);
      }
      this.matchStats.repairs += 1;
      sound.hqRepair();
      this.cb.onBanner?.(t('hqRepairedBanner'), '#4ade80');
      this._pushHud(true);
      return true;
    }
    return false;
  }

  _launchNationUav(originX, originY, team, spec, ownerId = null) {
    // 1. If country has a circling MALE Strike UCAV (Bayraktar TB2 / MQ-9 Reaper), spawn it high overhead!
    if (spec.loiterShots > 0) {
      const entryX = team === 'blue' ? WORLD_W * 0.25 : WORLD_W * 0.75;
      const entryY = team === 'blue' ? WORLD_H + 18 : -18;
      this.drones.push({
        id: this.nextId++,
        team,
        ownerId: ownerId || this.localNetId,
        model: 'ucav',
        x: entryX,
        y: entryY,
        angle: team === 'blue' ? -Math.PI / 2 : Math.PI / 2,
        speed: 145,
        hp: 70,
        damage: Math.round(spec.damage * 1.15),
        splash: spec.splash,
        altitude: 38,
        loiterShots: spec.loiterShots,
        fireCooldown: 0.7,
        orbitAngle: 0,
        diving: false,
        life: 26
      });
    }

    // 2. Spawn escort / primary loitering strike munitions (Lancet-3, Switchblade, CH-901, HERO-120, Kargu-2, Nagastra)
    const count = spec.count || 3;
    const model = (spec.archetype === 'lancet' || spec.archetype === 'hero' || spec.archetype === 'tapas')
      ? 'lancet'
      : 'quad_fpv';
    for (let i = 0; i < count; i++) {
      const baseAng = team === 'blue' ? -Math.PI / 2 : Math.PI / 2;
      const ang = baseAng + (i - (count - 1) / 2) * 0.4;
      this.drones.push({
        id: this.nextId++,
        team,
        ownerId: ownerId || this.localNetId,
        model,
        x: clamp(originX + (i - 1) * 20, 30, WORLD_W - 30),
        y: clamp(originY + (team === 'blue' ? -12 : 12), 20, WORLD_H - 20),
        angle: ang,
        speed: spec.speed || 240,
        hp: 26,
        damage: spec.damage || 100,
        splash: spec.splash || 46,
        altitude: 22,
        loiterShots: 0,
        diving: false,
        life: 18
      });
    }
  }

  _pickAutoBallisticTarget() {
    const enemies = this.tanks.filter((tk) => tk.alive && tk.team === 'red');
    if (enemies.length === 0) return { x: WORLD_W / 2, y: WORLD_H * 0.35 };
    const boss = enemies.find((e) => e.isBoss);
    if (boss) return { x: boss.x, y: boss.y };
    let best = enemies[0];
    let bestCount = -1;
    for (const e of enemies) {
      let c = 0;
      for (const o of enemies) {
        if (Math.hypot(o.x - e.x, o.y - e.y) <= 115) c++;
      }
      if (c > bestCount) {
        bestCount = c;
        best = e;
      }
    }
    return { x: best.x, y: best.y };
  }

  _isValidDeployPoint(px, py) {
    if (px < 26 || px > this.worldW - 26 || py < 26 || py > this.worldH - 42) return false;
    const col = clamp(Math.floor(px / TILE_SIZE), 0, this.gridW - 1);
    const row = clamp(Math.floor(py / TILE_SIZE), 0, this.gridH - 1);
    const tile = this.map.tiles[row][col];
    if (tile !== TILE.EMPTY && tile !== TILE.ICE && tile !== TILE.BUSH) return false;
    if (this.structures.some((s) => s.alive && Math.hypot(s.x - px, s.y - py) < 34)) return false;
    return true;
  }

  _findClearDeploySpot(cx, cy) {
    const offsets = [
      [0, -36], [-36, 0], [36, 0], [0, 36],
      [-36, -36], [36, -36], [-36, 36], [36, 36], [0, 0]
    ];
    for (const [ox, oy] of offsets) {
      const px = clamp(cx + ox, 32, this.worldW - 32);
      const py = clamp(cy + oy, 32, this.worldH - 48);
      if (this._isValidDeployPoint(px, py)) return { x: px, y: py };
    }
    return { x: clamp(cx, 36, this.worldW - 36), y: clamp(cy, 36, this.worldH - 48) };
  }

  _deployStructure(kind, x, y, nationId = null, team = 'blue') {
    const arsenal = this.getArsenal(nationId || this.activeNation);
    const isSam = kind === 'sam' || kind === 's300';
    const spec = isSam ? arsenal.sam : arsenal.turret;
    this.structures.push({
      id: this.nextId++,
      kind: isSam ? 'sam' : 'turret',
      team,
      nationId: nationId || this.activeNation,
      shortTag: spec.shortTag,
      samStyle: spec.style || 'tel_vertical',
      radarColor: spec.radarColor || '#4ade80',
      hullColor: spec.hullColor || '#334230',
      x,
      y,
      radius: 15,
      hp: spec.hp,
      maxHp: spec.hp,
      range: spec.range,
      fireDelay: spec.cooldown,
      missileSpeed: spec.missileSpeed || 460,
      damage: isSam ? spec.groundDamage : spec.damage,
      splash: spec.splash || 0,
      barrels: spec.barrels || 2,
      weaponType: spec.weaponType || 'auto',
      angle: team === 'blue' ? -Math.PI / 2 : Math.PI / 2,
      cooldown: 0.35,
      recoil: 0,
      alive: true
    });
  }

  _spawnCampaignPlayer(id, slotIdx, label, classId, nationId = null) {
    const nid = nationId || this.activeNation || 'ru';
    const spCoords = PLAYER_SPAWNS_COOP[slotIdx % PLAYER_SPAWNS_COOP.length];
    const sp = tileCenter(spCoords[0], spCoords[1]);
    const stats = computePlayerStats(classId, this.saveData.upgrades, 1, null, nid, this.saveData.loadout, this.saveData.rankXp);
    const tk = this._spawnTank({
      id,
      x: sp.x,
      y: sp.y,
      team: 'blue',
      isPlayer: true,
      isBot: false,
      playerSlot: slotIdx,
      tankClass: classId,
      nationId: nid,
      stats,
      label,
      lives: 3,
      weaponTier: 1,
      spawnInvuln: 2.5
    });
    tk.shieldHp = stats.shieldBonus || 0;
    return tk;
  }

  _startCsRound() {
    const csMap = this.customMapDef
      ? { biome: this.customMapDef.biome, buildGrid: () => customMapToGrid(this.customMapDef) }
      : CS_MAPS[this.cs.mapIndex];
    this._resetArena(csMap.buildGrid(), csMap.biome, true);

    this.cs.phase = 'buy';
    this.cs.phaseTimer = 7.5;
    this.cs.roundTimer = 85;

    let blueIdx = 0;
    let redIdx = 0;

    for (const member of this.cs.roster) {
      const isBlue = member.team === 'blue';
      const spawns = isBlue ? CS_SPAWNS_BLUE : CS_SPAWNS_RED;
      const idx = isBlue ? blueIdx++ : redIdx++;
      const [sc, sr] = spawns[idx % spawns.length];
      const sp = tileCenter(sc, sr);

      if (member.isBot) {
        this._botAutoBuy(member.id);
      }
      const stats = computePlayerStats(member.tankClass, {}, 1, this.cs.gear.get(member.id), member.nation || 'ru');
      const tank = this._spawnTank({
        id: member.id,
        x: sp.x,
        y: sp.y,
        bodyAngle: isBlue ? -Math.PI / 2 : Math.PI / 2,
        turretAngle: isBlue ? -Math.PI / 2 : Math.PI / 2,
        team: member.team,
        isPlayer: member.isPlayer,
        isBot: member.isBot,
        playerSlot: member.playerSlot,
        tankClass: member.tankClass,
        nationId: member.nation || 'ru',
        stats,
        label: member.name,
        lives: 1,
        weaponTier: 1,
        spawnInvuln: 1.5
      });
      tank.shieldHp = stats.shieldBonus;
      tank.autoRepair = stats.autoRepair;
    }

    this._emitEvent({ type: 'cs_round_start', round: this.cs.round, scoreBlue: this.cs.scoreBlue, scoreRed: this.cs.scoreRed });
    this.cb.onBuyPhaseChange?.(true, this.cs.phaseTimer);
    this._pushHud(true);
  }

  _botAutoBuy(botId) {
    let cash = this.cs.cash.get(botId) || 0;
    const gear = this.cs.gear.get(botId) || {};
    const priorities = ['kevlar', 'ap_shells', 'turbo', 'he_rockets', 'repair_kit', 'awp_rail'];
    for (const itemId of priorities) {
      if (gear[itemId]) continue;
      const item = CS_BUY_ITEMS.find((i) => i.id === itemId);
      if (item && cash >= item.cost && Math.random() < 0.65) {
        cash -= item.cost;
        gear[itemId] = true;
      }
    }
    this.cs.cash.set(botId, cash);
    this.cs.gear.set(botId, gear);
  }

  requestBuyItem(itemId, forPlayerId = null) {
    if (!this.isCsMode || this.cs.phase !== 'buy') return false;
    const pid = forPlayerId || this.localNetId;
    if (this.isLan && !this.isLanHost && !forPlayerId) {
      this.lanClient?.sendBuyRequest(itemId);
      return true;
    }

    // Handle Tank CS vehicle class swap ("veh:<vehicleId>")
    if (String(itemId).startsWith('veh:')) {
      const vehId = String(itemId).slice(4);
      const vDef = getVehicleDef(vehId, this.activeNation);
      const csPrice = Math.min(1800, Math.max(450, Math.round(vDef.cost * 0.28 / 50) * 50));
      const cash = this.cs.cash.get(pid) || 0;
      const member = this.cs.roster.find((r) => r.id === pid);
      if (!member || member.tankClass === vDef.id || cash < csPrice) return false;
      this.cs.cash.set(pid, cash - csPrice);
      member.tankClass = vDef.id;
      const tank = this.tanks.find((tk) => tk.id === pid && tk.alive);
      if (tank) {
        const stats = computePlayerStats(vDef.id, {}, 1, this.cs.gear.get(pid), member.nation);
        Object.assign(tank, {
          tankClass: vDef.id,
          hp: stats.hp,
          maxHp: stats.hp,
          damage: stats.damage,
          reload: stats.reload,
          speed: stats.speed,
          bulletSpeed: stats.bulletSpeed,
          pierceSteel: stats.pierceSteel,
          pierceTanks: stats.pierceTanks,
          splashRadius: stats.splashRadius,
          weaponType: stats.weaponType,
          vehicleType: stats.vehicleType,
          hullStyle: stats.hullStyle,
          barrels: stats.barrels,
          salvoCount: stats.salvoCount,
          colors: stats.colors
        });
      }
      if (pid === this.localNetId) sound.buy();
      this._emitEvent({ type: 'buy_ok', pid, itemId, cash: this.cs.cash.get(pid) });
      this._pushHud(true);
      return true;
    }

    const item = CS_BUY_ITEMS.find((i) => i.id === itemId);
    if (!item) return false;
    const cash = this.cs.cash.get(pid) || 0;
    const gear = this.cs.gear.get(pid) || {};
    if (gear[itemId] || cash < item.cost) return false;

    this.cs.cash.set(pid, cash - item.cost);
    gear[itemId] = true;
    this.cs.gear.set(pid, gear);

    const tank = this.tanks.find((tk) => tk.id === pid && tk.alive);
    if (tank) {
      if (itemId === 'cs_sam') {
        const spot = this._findClearDeploySpot(tank.x, tank.team === 'blue' ? tank.y - 36 : tank.y + 36);
        this._deployStructure('sam', spot.x, spot.y, tank.nationId || 'ru', tank.team);
      } else if (itemId === 'cs_uav') {
        // Launches immediately when combat starts (stored on gear)
      } else {
        const stats = computePlayerStats(tank.tankClass, {}, 1, gear, tank.nationId || 'ru');
        tank.damage = stats.damage;
        tank.reload = stats.reload;
        tank.speed = stats.speed;
        tank.bulletSpeed = stats.bulletSpeed;
        tank.pierceSteel = stats.pierceSteel;
        tank.pierceTanks = stats.pierceTanks;
        tank.splashRadius = stats.splashRadius;
        tank.weaponType = stats.weaponType;
        tank.iceGrip = stats.iceGrip;
        tank.autoRepair = stats.autoRepair;
        tank.aaLevel = Math.max(tank.aaLevel || 0, stats.aaLevel || 0);
        if (itemId === 'kevlar') tank.shieldHp = Math.min(100, tank.shieldHp + 85);
        if (itemId === 'repair_kit') tank.hp = Math.min(tank.maxHp, tank.hp + 55);
      }
    }

    if (pid === this.localNetId) sound.buy();
    this._emitEvent({ type: 'buy_ok', pid, itemId, cash: this.cs.cash.get(pid) });
    this._pushHud(true);
    return true;
  }

  applyRevive() {
    if (!this.reviveAvailable || this.isLan) return;
    this.reviveAvailable = false;
    this.matchEnded = false;
    this.paused = false;

    const blueHq = this.hqs.find((h) => h.team === 'blue');
    if (blueHq) {
      blueHq.alive = true;
      blueHq.hp = Math.max(blueHq.hp, Math.round(blueHq.maxHp * 0.65));
    }
    const p1 = this.tanks.find((tk) => tk.id === 'p1');
    if (!p1 || !p1.alive) {
      const revived = this._spawnCampaignPlayer('p1', 0, 'P1', this.getSelectedVehicleId(this.activeNation), this.activeNation);
      revived.lives = 2;
      revived.shieldTimer = 10;
    } else {
      p1.hp = p1.maxHp;
      p1.shieldTimer = 10;
    }
    this.fortifyBlueHQ(20);
    sound.powerup();
    this._pushHud(true);
  }

  fortifyBlueHQ(duration = 25) {
    const uFort = this.saveData.upgrades?.fortress || 0;
    this.hqFortifyTimer = Math.max(this.hqFortifyTimer, duration + uFort * 5);
    for (const [c, r] of this.activeBlueHqRing) {
      if (r >= 0 && r < this.gridH && c >= 0 && c < this.gridW) {
        this.map.tiles[r][c] = TILE.STEEL;
        this.map.steelHp[r][c] = 2;
        this.map.brickMask[r][c] = 0;
        this._recordTileChange(c, r);
      }
    }
    this.cb.onBanner?.(t('baseFortified'), '#38bdf8');
    sound.powerup();
  }

  _spawnTank(cfg) {
    const stats = cfg.stats;
    const tank = {
      id: cfg.id || `t_${this.nextId++}`,
      x: cfg.x,
      y: cfg.y,
      vx: 0,
      vy: 0,
      bodyAngle: cfg.bodyAngle ?? -Math.PI / 2,
      turretAngle: cfg.turretAngle ?? -Math.PI / 2,
      radius: stats.radius || 13,
      hp: stats.hp,
      maxHp: stats.hp,
      shieldHp: 0,
      speed: stats.speed,
      damage: stats.damage,
      reload: stats.reload,
      cooldown: 0.25,
      bulletSpeed: stats.bulletSpeed,
      barrels: stats.barrels || 1,
      weaponType: stats.weaponType || 'standard',
      vehicleType: stats.vehicleType || 'tank',
      hullStyle: stats.hullStyle || 'ru_mbt',
      salvoCount: stats.salvoCount || 1,
      pierceSteel: Boolean(stats.pierceSteel),
      pierceTanks: stats.pierceTanks || 0,
      splashRadius: stats.splashRadius || 0,
      iceGrip: stats.iceGrip ?? 0.35,
      autoRepair: stats.autoRepair || 0,
      aaLevel: stats.aaLevel || 0,
      aaAngle: cfg.turretAngle ?? -Math.PI / 2,
      aaCooldown: 0.25,
      aaEwPulse: 0,
      colors: stats.colors,
      team: cfg.team || 'blue',
      isPlayer: Boolean(cfg.isPlayer),
      isBot: Boolean(cfg.isBot),
      isAlliedReinforce: Boolean(cfg.isAlliedReinforce),
      isGarrison: Boolean(cfg.isGarrison),
      guardY: cfg.guardY ?? cfg.y,
      isBoss: Boolean(cfg.isBoss || stats.isBoss),
      isPowerCarrier: Boolean(cfg.isPowerCarrier),
      enemyType: cfg.enemyType || null,
      playerSlot: cfg.playerSlot ?? 0,
      tankClass: cfg.tankClass || 'ru_t72b3',
      nationId: cfg.nationId || this.activeNation || 'ru',
      label: cfg.label || '',
      lives: cfg.lives ?? 1,
      weaponTier: cfg.weaponTier ?? 1,
      scoreVal: stats.score || 150,
      goldVal: stats.gold || 35,
      cpVal: stats.cp || 25,
      alive: true,
      trackPhase: 0,
      trackDist: 0,
      recoil: 0,
      shieldTimer: 0,
      frozenTimer: 0,
      spawnInvuln: cfg.spawnInvuln ?? 0,
      outOfCombatTimer: 0,
      smokeTimer: 0,
      aiDir: { x: 0, y: cfg.team === 'blue' ? -1 : 1 },
      aiDecisionTimer: 0,
      aiStuckTimer: 0,
      aiLastPos: { x: cfg.x, y: cfg.y },
      netX: cfg.x,
      netY: cfg.y,
      netBody: cfg.bodyAngle ?? -Math.PI / 2,
      netTurret: cfg.turretAngle ?? -Math.PI / 2
    };
    this.tanks.push(tank);
    return tank;
  }

  // ---------------- Crash-Proof Main Loop ----------------
  _loop = (ts) => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this._loop);

    try {
      const dt = Math.min(0.045, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      if (!this.paused) {
        this.time += dt;
        if (this.isLan && !this.isLanHost) {
          this._updateLanClient(dt);
        } else {
          this._updateSimulation(dt);
        }
      }

      const localIds = new Set([this.localNetId]);
      if (this.mode === 'coop2p' || this.mode === 'world_coop' || this.mode === 'cs_local') localIds.add('p2');

      let targetingMeta = null;
      if (this.targetingMode) {
        const ars = this.getArsenal(this.activeNation);
        if (this.targetingMode === 'sam') {
          targetingMeta = {
            range: ars.sam.range,
            color: ars.sam.radarColor,
            tag: ars.sam.shortTag,
            valid: this._isValidDeployPoint(this.mouse.x, this.mouse.y)
          };
        } else if (this.targetingMode === 'turret') {
          targetingMeta = {
            range: ars.turret.range,
            color: '#fbbf24',
            tag: ars.turret.shortTag,
            valid: this._isValidDeployPoint(this.mouse.x, this.mouse.y)
          };
        } else {
          targetingMeta = {
            radius: ars.missile.radius,
            tag: ars.missile.shortTag
          };
        }
      }

      this.renderer.render({
        map: this.map,
        tanks: this.tanks,
        bullets: this.bullets,
        particles: this.particles,
        flashes: this.flashes,
        wrecks: this.wrecks,
        powerups: this.powerups,
        popups: this.popups,
        hqs: this.hqs,
        depots: this.depots,
        structures: this.structures,
        drones: this.drones,
        airMissiles: this.airMissiles,
        ballisticStrikes: this.ballisticStrikes,
        aaTracers: this.aaTracers,
        smokeScreens: this.smokeScreens,
        thermalMode: this.thermalMode,
        playerGear: this.playerGear,
        cameraX: this.cameraX,
        cameraY: this.cameraY,
        cameraScale: this.cameraScale,
        touchAimActive: Boolean(this.touchP1?.aimActive && Math.hypot(this.touchP1.aimDx || 0, this.touchP1.aimDy || 0) > 0.14),
        isBreakthroughMode: this.isBreakthroughMode,
        time: this.time,
        shake: this.shake,
        damageFlash: this.damageFlash,
        spawnTelegraphs: this.spawnTelegraphs,
        isCsMode: this.isCsMode,
        showLabels: this.isLan || this.isCsMode || this.mode === 'coop2p' || this.mode === 'world_coop' || this.mode === 'endless' || this.mode === 'world',
        localPlayerIds: localIds,
        targetingMode: this.targetingMode,
        targetingMeta,
        mousePos: this.mouse
      });
    } catch (err) {
      console.error('[GameEngine tick error]', err);
    }
  };

  // ---------------- Authoritative Combined-Arms Simulation ----------------
  _updateSimulation(dt) {
    this.shake = Math.max(0, this.shake - dt * 28);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);

    for (const hq of this.hqs) {
      if (hq.hitFlash > 0) hq.hitFlash = Math.max(0, hq.hitFlash - dt * 2.5);
    }

    if (this.empFreezeTimer > 0) this.empFreezeTimer = Math.max(0, this.empFreezeTimer - dt);
    if (this.smokeCooldown > 0) this.smokeCooldown = Math.max(0, this.smokeCooldown - dt);
    if (this.smokeScreens.length > 0) {
      for (const s of this.smokeScreens) s.life -= dt;
      this.smokeScreens = this.smokeScreens.filter((s) => s.life > 0);
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboTimer = 0;
        this.comboCount = 0;
      }
    }

    if (this.hqFortifyTimer > 0) {
      this.hqFortifyTimer -= dt;
      this.map.hqFortifyFlash = this.hqFortifyTimer > 0 && this.hqFortifyTimer < 4.5;
      if (this.hqFortifyTimer <= 0) {
        this.hqFortifyTimer = 0;
        this.map.hqFortifyFlash = false;
        for (const [c, r] of this.activeBlueHqRing) {
          if (r >= 0 && r < this.gridH && c >= 0 && c < this.gridW && this.map.tiles[r][c] === TILE.STEEL) {
            this.map.tiles[r][c] = TILE.BRICK;
            this.map.brickMask[r][c] = 15;
            this.map.steelHp[r][c] = 0;
            this._recordTileChange(c, r);
          }
        }
      }
    }

    // Passive HQ logistics Command Points (+3.5 CP/s * loadout/perk multiplier)
    if (this.hasTacticalCommands && !this.matchEnded) {
      this.cp = Math.min(999, this.cp + 3.5 * (this.cpIncomeMult || 1) * dt);
    }

    // Passive Auto-UAV Escort Perk (from Power Draft!)
    if (this.autoDroneCount > 0 && !this.matchEnded && this.hasTacticalCommands) {
      this.autoDroneTimer -= dt;
      if (this.autoDroneTimer <= 0) {
        this.autoDroneTimer = Math.max(9, 21 - (this.autoDroneCount - 1) * 4);
        const p1 = this.tanks.find((tk) => tk.id === this.localNetId && tk.alive) || this.hqs[0];
        if (p1) {
          const ars = this.getArsenal(this.activeNation);
          this._launchNationUav(p1.x, p1.y, 'blue', { ...ars.uav, count: 1, loiterShots: 0 }, p1.id);
          sound.droneBuzz();
        }
      }
    }

    // Capturable Strategic Supply Depots
    if (this.depots.length > 0 && !this.matchEnded) {
      this._updateDepots(dt);
    }

    // Tank CS phase management
    if (this.isCsMode && !this.matchEnded) {
      this._updateCsPhases(dt);
    }

    // Campaign / Endless / Demo spawners + Enemy Air Threats (FPV Swarms & Cruise Missiles!)
    if (!this.isCsMode && !this.matchEnded) {
      this._updateCampaignSpawner(dt);
      this._updateAirThreatSpawner(dt);
    }

    // Deployed Strategic Structures (S-300 Air Defense & 30mm Bunkers)
    this._updateStructures(dt);

    // Update all ground vehicles
    let localEngineSpeed = 0;
    const combatBlocked = this.isCsMode && this.cs.phase !== 'combat';

    for (const tank of this.tanks) {
      if (!tank.alive) continue;
      if (tank.cooldown > 0) tank.cooldown -= dt;
      if (tank.recoil > 0) tank.recoil = Math.max(0, tank.recoil - dt * 5.2);
      if (tank.shieldTimer > 0) tank.shieldTimer = Math.max(0, tank.shieldTimer - dt);
      if (tank.spawnInvuln > 0) tank.spawnInvuln = Math.max(0, tank.spawnInvuln - dt);
      if (tank.smokeBoost > 0) tank.smokeBoost = Math.max(0, tank.smokeBoost - dt);
      tank.outOfCombatTimer += dt;

      if (tank.autoRepair > 0 && tank.outOfCombatTimer > 3 && tank.hp < tank.maxHp) {
        tank.hp = Math.min(tank.maxHp, tank.hp + tank.autoRepair * dt);
      }

      if (tank.hp < tank.maxHp * 0.5) {
        tank.smokeTimer -= dt;
        if (tank.smokeTimer <= 0) {
          tank.smokeTimer = 0.14;
          this.particles.push({
            kind: 'smoke',
            x: tank.x + (Math.random() - 0.5) * 8,
            y: tank.y + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 14,
            vy: -16 - Math.random() * 14,
            size: 4 + Math.random() * 4,
            grow: 1.4,
            color: tank.hp < tank.maxHp * 0.25 ? 'rgba(55,35,28,0.68)' : 'rgba(36,40,42,0.58)',
            life: 0.78,
            maxLife: 0.78
          });
        }
      }

      if (!this.isCsMode && tank.team === 'red' && this.empFreezeTimer > 0) {
        tank.frozenTimer = this.empFreezeTimer;
        continue;
      } else {
        tank.frozenTimer = 0;
      }

      let inp = { dx: 0, dy: 0, fire: false, aimAngle: null };
      if (!combatBlocked) {
        if (tank.isPlayer) inp = this._getPlayerInput(tank);
        else inp = this._computeBotInput(tank, dt);
      }

      this._moveTank(tank, inp, dt);

      if (tank.id === this.localNetId) {
        localEngineSpeed = Math.hypot(tank.vx, tank.vy) / Math.max(1, tank.speed);
      }

      if (inp.fire && tank.cooldown <= 0 && !combatBlocked) {
        this._fireTank(tank);
      }
    }

    // Mounted Roof Anti-Drone AA Turrets & SPAAG Radar Interception
    this._updateTankRoofAA(dt);

    // Smooth 100% Edge-to-Edge Dynamic Viewport Follow Camera (ZERO black bars on phones or desktop!)
    const targetScale = this._computeTargetCameraScale();
    this.cameraScale += (targetScale - this.cameraScale) * Math.min(1, dt * 8.5);
    if (Math.abs(this.cameraScale - targetScale) < 0.002) this.cameraScale = targetScale;

    const sc = Math.max(0.25, this.cameraScale);
    const visW = this.viewCssW / sc;
    const visH = this.viewCssH / sc;
    const p1 = this.tanks.find((tk) => tk.id === this.localNetId && tk.alive) || this.tanks.find((tk) => tk.isPlayer && tk.alive);

    const isPortraitMob = this.viewCssH >= this.viewCssW && (this.viewCssW <= 680 || this.touchDevice);
    const isLandMob = this.viewCssW > this.viewCssH && (this.viewCssH <= 560 || (this.touchDevice && this.viewCssW <= 1024));
    // HUD-Safe Camera Padding: ensures Enemy Citadel HQ (top) & Blue HQ (bottom) NEVER hide behind HUD or Tactical Bar!
    const topHudPx = this.mode === 'demo' ? 0 : (isPortraitMob ? 104 : isLandMob ? 56 : 58);
    const botDockPx = this.mode === 'demo' ? 0 : (isPortraitMob ? 128 : isLandMob ? 48 : 66);
    const topPad = topHudPx / sc;
    const botPad = botDockPx / sc;
    const minCamY = -topPad;
    const maxCamY = this.worldH - visH + botPad;

    let targetCamX = (this.worldW - visW) * 0.5;
    let targetCamY = (minCamY + maxCamY) * 0.5;
    if (this.mode !== 'demo' && p1) {
      // Keep tank cleanly centered in the open play zone between top HUD and bottom sticks/dock!
      const anchorY = isPortraitMob ? 0.44 : (this.isBreakthroughMode ? 0.56 : 0.50);
      if (this.worldW > visW + 1) {
        targetCamX = clamp(p1.x - visW * 0.5, 0, this.worldW - visW);
      }
      if (maxCamY > minCamY + 1) {
        targetCamY = clamp(p1.y - visH * anchorY, minCamY, maxCamY);
      }
    } else if (this.mode === 'demo') {
      targetCamX = (this.worldW - visW) * 0.5;
      targetCamY = (this.worldH - visH) * 0.5;
    }

    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 7.5);
    this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 7.5);

    sound.setEngineThrottle(this.mode === 'demo' || this.matchEnded ? 0 : Math.max(0.18, localEngineSpeed), this.playerGear);

    this._updateBullets(dt);
    this._updateDrones(dt);
    this._updateAirMissiles(dt);
    this._updateBallisticStrikes(dt);
    this._updatePowerups(dt);
    this._updateVfx(dt);
    this._handleRespawnsAndCleanup(dt);

    if (!this.matchEnded) {
      this._checkWinLoss();
    }

    if (this.isLan && this.isLanHost) {
      this._netStateAccum += dt;
      if (this._netStateAccum >= 0.05) {
        this._netStateAccum = 0;
        this._broadcastLanSnapshot();
      }
    }

    this._hudAccum += dt;
    if (this._hudAccum >= 0.08) {
      this._hudAccum = 0;
      this._pushHud(false);
    }
  }

  // ---- Supply Depots Simulation ----
  _updateDepots(dt) {
    for (const dep of this.depots) {
      let blueNear = false;
      let redNear = false;
      for (const tk of this.tanks) {
        if (!tk.alive) continue;
        if (Math.hypot(tk.x - dep.x, tk.y - dep.y) <= dep.radius + tk.radius) {
          if (tk.team === 'blue') {
            blueNear = true;
            // Friendly held depot slowly repairs tanks parked on it!
            if (dep.owner === 'blue' && tk.hp < tk.maxHp) {
              tk.hp = Math.min(tk.maxHp, tk.hp + 6 * dt);
            }
          } else {
            redNear = true;
          }
        }
      }

      if (blueNear && !redNear && dep.owner !== 'blue') {
        dep.capturingTeam = 'blue';
        dep.progress = Math.min(1, dep.progress + dt * 0.42);
        if (dep.progress >= 1) {
          dep.owner = 'blue';
          dep.capturingTeam = null;
          if (this.mode !== 'demo') {
            sound.depotCaptured();
            if (dep.isCheckpoint && !dep.checkpointClaimed) {
              dep.checkpointClaimed = true;
              this.forwardSpawnY = Math.min(this.forwardSpawnY, dep.y + 42);
              this.cp = Math.min(999, this.cp + 95);
              this.matchGoldEarned += 160;
              this.matchStats.sectors += 1;
              this.cb.onBanner?.(`${dep.label}: ${t('checkpointSecured')}`, '#4ade80');
              this._addPopup(dep.x, dep.y - 24, '+95 CP +160◈', '#fde047', 14);
              // Automatically trigger 1-of-3 Power Draft when pushing through a Frontline Checkpoint!
              setTimeout(() => {
                if (!this.matchEnded && this.isBreakthroughMode) this.openPowerDraft();
              }, 350);
            } else {
              this.cb.onBanner?.(t('alertDepotCaptured'), '#22c55e');
              this._addPopup(dep.x, dep.y - 20, '+CP/s SECURED!', '#4ade80', 12);
            }
          }
        }
      } else if (redNear && !blueNear && dep.owner !== 'red') {
        dep.capturingTeam = 'red';
        dep.progress = Math.min(1, dep.progress + dt * 0.34);
        if (dep.progress >= 1) {
          const wasBlue = dep.owner === 'blue';
          dep.owner = 'red';
          dep.capturingTeam = null;
          if (wasBlue && this.mode !== 'demo') {
            this.cb.onBanner?.(t('alertDepotLost'), '#ef4444');
          }
        }
      } else if (!blueNear && !redNear && dep.owner === 'neutral' && dep.progress > 0) {
        dep.progress = Math.max(0, dep.progress - dt * 0.25);
      }

      if (dep.owner === 'blue' && this.hasTacticalCommands) {
        this.cp = Math.min(999, this.cp + 7.5 * dt);
      }
    }
  }

  // ---- Enemy FPV Drone Swarms & Cruise Missiles ----
  _updateAirThreatSpawner(dt) {
    if (this.droneWaveTimer < 900) {
      this.droneWaveTimer -= dt;
      if (this.droneWaveTimer <= 0) {
        const count = this.mode === 'demo' ? 2 : Math.min(5, 2 + Math.floor(this.endlessWave / 3));
        for (let i = 0; i < count; i++) {
          const sx = 60 + Math.random() * (WORLD_W - 120);
          this.drones.push({
            id: this.nextId++,
            team: 'red',
            x: sx,
            y: -14 - i * 18,
            vx: 0,
            vy: 120,
            angle: Math.PI / 2,
            speed: 148 + Math.min(45, this.endlessWave * 4),
            hp: 20,
            damage: 56,
            splash: 38,
            altitude: 22,
            diving: false,
            life: 24
          });
        }
        if (this.mode !== 'demo') {
          sound.droneBuzz();
          this.cb.onBanner?.(t('alertDrones'), '#ef4444');
        }
        this.droneWaveTimer = this.mode === 'demo' ? 9 : Math.max(9, 17 - this.endlessWave * 0.5);
      }
    }

    if (this.cruiseWaveTimer < 900) {
      this.cruiseWaveTimer -= dt;
      if (this.cruiseWaveTimer <= 0) {
        const hq = this.hqs.find((h) => h.team === 'blue' && h.alive);
        if (hq) {
          const sx = Math.random() < 0.5 ? 60 + Math.random() * 200 : WORLD_W - 60 - Math.random() * 200;
          const ang = Math.atan2(hq.y - (-20), hq.x - sx);
          this.airMissiles.push({
            id: this.nextId++,
            kind: 'cruise',
            team: 'red',
            x: sx,
            y: -20,
            angle: ang,
            speed: 132 + Math.min(40, this.endlessWave * 3),
            hp: 42,
            tx: hq.x,
            ty: hq.y,
            damage: 115,
            trail: [],
            life: 15
          });
          if (this.mode !== 'demo') {
            sound.bossSiren();
            this.cb.onBanner?.(t('alertCruise'), '#ef4444');
          }
        }
        this.cruiseWaveTimer = this.mode === 'demo' ? 14 : Math.max(12, 22 - this.endlessWave * 0.6);
      }
    }
  }

  // ---- Deployed Country-Specific SAM Batteries & Fortified Turrets ----
  _updateStructures(dt) {
    for (const st of this.structures) {
      if (!st.alive) continue;
      if (st.cooldown > 0) st.cooldown -= dt;
      if (st.recoil > 0) st.recoil = Math.max(0, st.recoil - dt * 7);

      const enemyTeam = st.team === 'blue' ? 'red' : 'blue';

      if (st.kind === 'sam' || st.kind === 's300') {
        if (st.cooldown > 0) continue;

        // Priority 1: Incoming Hostile Cruise Missiles!
        let airTarget = null;
        let bestDist = st.range;
        for (const ms of this.airMissiles) {
          if (ms.kind !== 'cruise' || ms.team !== enemyTeam || ms.dead) continue;
          const d = Math.hypot(ms.x - st.x, ms.y - st.y);
          if (d < bestDist) {
            bestDist = d;
            airTarget = { ref: ms, type: 'cruise' };
          }
        }

        // Priority 2: Hostile UAVs / FPV Drones!
        if (!airTarget) {
          bestDist = st.range;
          for (const dr of this.drones) {
            if (dr.team !== enemyTeam || dr.dead) continue;
            const d = Math.hypot(dr.x - st.x, dr.y - st.y);
            if (d < bestDist) {
              bestDist = d;
              airTarget = { ref: dr, type: 'drone' };
            }
          }
        }

        if (airTarget) {
          st.cooldown = st.fireDelay || 1.0;
          const ang = Math.atan2(airTarget.ref.y - st.y, airTarget.ref.x - st.x);
          this.airMissiles.push({
            id: this.nextId++,
            kind: 'sam',
            team: st.team,
            shortTag: st.shortTag || 'SAM',
            color: st.radarColor || '#4ade80',
            x: st.x,
            y: st.y,
            angle: ang,
            speed: st.missileSpeed || 460,
            targetType: airTarget.type,
            targetRef: airTarget.ref,
            trail: [{ x: st.x, y: st.y }],
            life: 4.5
          });
          sound.samLaunch();
          this._spawnFlash(st.x, st.y, 44, st.radarColor || '#fef08a', 0.16);
          this._spawnImpactSparks(st.x, st.y, '#e2e8f0', 10);
          continue;
        }

        // Priority 3: Secondary surface-to-surface missile vs nearby enemy armor
        let groundTarget = null;
        bestDist = 220;
        for (const tk of this.tanks) {
          if (!tk.alive || tk.team !== enemyTeam) continue;
          const d = Math.hypot(tk.x - st.x, tk.y - st.y);
          if (d < bestDist) {
            bestDist = d;
            groundTarget = tk;
          }
        }
        if (groundTarget) {
          st.cooldown = Math.max(1.8, (st.fireDelay || 1.0) * 2.3);
          const ang = Math.atan2(groundTarget.y - st.y, groundTarget.x - st.x);
          this.bullets.push({
            id: this.nextId++,
            ownerId: `sam_${st.id}`,
            ownerLabel: st.shortTag || 'SAM',
            team: st.team,
            x: st.x + Math.cos(ang) * 12,
            y: st.y + Math.sin(ang) * 12,
            vx: Math.cos(ang) * 360,
            vy: Math.sin(ang) * 360,
            angle: ang,
            damage: st.damage || 44,
            weaponType: 'rocket',
            pierceSteel: false,
            pierceRemaining: 0,
            hitTankIds: new Set(),
            splashRadius: 34,
            life: 1.6,
            dead: false
          });
          sound.cannon('rocket', 0.45);
        }
      } else {
        // Country-Specific Fortified Autocannon / CIWS Bunker Turret
        let target = null;
        let bestDist = st.range;
        for (const tk of this.tanks) {
          if (!tk.alive || tk.team !== enemyTeam) continue;
          const d = Math.hypot(tk.x - st.x, tk.y - st.y);
          if (d < bestDist) {
            bestDist = d;
            target = tk;
          }
        }
        if (target) {
          const desired = Math.atan2(target.y - st.y, target.x - st.x);
          st.angle = lerpAngle(st.angle, desired, dt * 11);
          if (st.cooldown <= 0) {
            st.cooldown = st.fireDelay || 0.27;
            st.recoil = 1;
            const bx = st.x + Math.cos(st.angle) * 16;
            const by = st.y + Math.sin(st.angle) * 16;
            this.bullets.push({
              id: this.nextId++,
              ownerId: `turret_${st.id}`,
              ownerLabel: st.shortTag || '30MM',
              team: st.team,
              x: bx,
              y: by,
              vx: Math.cos(st.angle) * 475,
              vy: Math.sin(st.angle) * 475,
              angle: st.angle,
              damage: st.damage || 21,
              weaponType: st.weaponType || 'auto',
              pierceSteel: false,
              pierceRemaining: 0,
              hitTankIds: new Set(),
              splashRadius: st.splash || 0,
              life: 1.2,
              dead: false
            });
            this._spawnMuzzleFlash(bx, by, st.angle, 'auto');
            sound.cannon('auto', 0.32);
          }
        }
      }
    }
    this.structures = this.structures.filter((s) => s.alive);
  }

  // ---- Tank Roof Anti-Drone AA Turrets & SPAAG Mobile Air Defense ----
  _updateTankRoofAA(dt) {
    for (const tank of this.tanks) {
      if (!tank.alive || !(tank.aaLevel >= 1)) continue;
      if (tank.aaCooldown > 0) tank.aaCooldown -= dt;
      if (tank.aaEwPulse > 0) tank.aaEwPulse = Math.max(0, tank.aaEwPulse - dt);

      const enemyTeam = tank.team === 'blue' ? 'red' : 'blue';
      const range = 175 + tank.aaLevel * 48; // Lv1: 223, Lv2: 271, Lv3: 319

      // Priority 1: Hostile drones; Priority 2 (Lv2+): Hostile Cruise Missiles!
      let target = null;
      let bestDist = range;
      let targetKind = null;

      for (const dr of this.drones) {
        if (dr.dead || dr.team !== enemyTeam) continue;
        const d = Math.hypot(dr.x - tank.x, dr.y - tank.y);
        if (d < bestDist) {
          bestDist = d;
          target = dr;
          targetKind = 'drone';
        }
      }

      if (!target && tank.aaLevel >= 2) {
        for (const ms of this.airMissiles) {
          if (ms.dead || ms.kind !== 'cruise' || ms.team !== enemyTeam) continue;
          const d = Math.hypot(ms.x - tank.x, ms.y - tank.y);
          if (d < bestDist) {
            bestDist = d;
            target = ms;
            targetKind = 'cruise';
          }
        }
      }

      if (!target) {
        // Idle radar / pintle sweep
        tank.aaAngle = (tank.aaAngle || 0) + dt * (tank.vehicleType === 'spaag' ? 2.4 : 0.7);
        continue;
      }

      const desired = Math.atan2(target.y - tank.y, target.x - tank.x);
      tank.aaAngle = lerpAngle(tank.aaAngle || 0, desired, dt * 16);

      // Lv 3 Anti-Drone EW Jammer slows nearby enemy drones
      if (tank.aaLevel >= 3 && targetKind === 'drone') {
        target.speed = Math.max(85, target.speed * (1 - dt * 0.45));
      }

      if (tank.aaCooldown <= 0) {
        tank.aaCooldown = tank.aaLevel === 1 ? 0.34 : tank.aaLevel === 2 ? 0.21 : 0.13;
        if (tank.aaLevel >= 3) tank.aaEwPulse = 0.24;

        const aaDmg = tank.aaLevel === 1 ? 11 : tank.aaLevel === 2 ? 16 : 22;
        const jitterX = (Math.random() - 0.5) * 10;
        const jitterY = (Math.random() - 0.5) * 10;
        const muzzleX = tank.x + Math.cos(tank.aaAngle) * 10;
        const muzzleY = tank.y + Math.sin(tank.aaAngle) * 10;

        this.aaTracers.push({
          x0: muzzleX,
          y0: muzzleY,
          x1: target.x + jitterX,
          y1: target.y + jitterY,
          color: tank.aaLevel >= 3 ? '#4ade80' : '#fef08a',
          flak: tank.aaLevel >= 2,
          life: 0.15,
          maxLife: 0.15
        });

        this._spawnFlash(muzzleX, muzzleY, 18, '#fef08a', 0.06);
        sound.aaBurst?.(tank.isPlayer ? 0.5 : 0.28);

        target.hp = (target.hp ?? (targetKind === 'cruise' ? 42 : 22)) - aaDmg;
        if (target.hp <= 0) {
          target.dead = true;
          this._spawnAirInterceptExplosion(target.x, target.y);
          sound.airIntercept();
          if (tank.team === 'blue') {
            if (this.hasTacticalCommands) this.cp = Math.min(999, this.cp + 16);
            this.matchGoldEarned += 28;
            this.matchStats.airKills += 1;
            this._addPopup(target.x, target.y - 12, targetKind === 'cruise' ? 'C-UAS MISSILE KILL!' : 'AA DRONE KILL!', '#4ade80', 11);
          }
        }
      }
    }
  }

  // ---- High-Altitude UAVs (MALE UCAVs: Bayraktar/Reaper + Lancet/Switchblade/FPV Loitering Munitions) ----
  _updateDrones(dt) {
    for (const dr of this.drones) {
      if (dr.dead) continue;
      dr.life -= dt;
      if (dr.life <= 0) {
        dr.dead = true;
        continue;
      }

      const enemyTeam = dr.team === 'blue' ? 'red' : 'blue';

      // Find nearest priority target
      let target = null;
      let bestScore = Infinity;

      if (dr.team === 'blue' || this.isCsMode) {
        for (const tk of this.tanks) {
          if (!tk.alive || tk.team !== enemyTeam) continue;
          const d = Math.hypot(tk.x - dr.x, tk.y - dr.y) - (tk.isBoss ? 120 : tk.vehicleType === 'mlrs' ? 60 : 0);
          if (d < bestScore) {
            bestScore = d;
            target = { x: tk.x, y: tk.y, ref: tk, type: 'tank' };
          }
        }
      } else {
        for (const st of this.structures) {
          if (!st.alive || st.team !== enemyTeam) continue;
          const d = Math.hypot(st.x - dr.x, st.y - dr.y) - 35;
          if (d < bestScore) {
            bestScore = d;
            target = { x: st.x, y: st.y, ref: st, type: 'structure' };
          }
        }
        for (const tk of this.tanks) {
          if (!tk.alive || tk.team !== enemyTeam) continue;
          if (this._isInFriendlySmoke(tk)) continue; // Tactical thermal smoke breaks enemy drone lock!
          const d = Math.hypot(tk.x - dr.x, tk.y - dr.y);
          if (d < bestScore) {
            bestScore = d;
            target = { x: tk.x, y: tk.y, ref: tk, type: 'tank' };
          }
        }
        const hq = this.hqs.find((h) => h.team === enemyTeam && h.alive);
        if (hq) {
          const d = Math.hypot(hq.x - dr.x, hq.y - dr.y);
          if (!target || d < bestScore) {
            target = { x: hq.x, y: hq.y, ref: hq, type: 'hq' };
          }
        }
      }

      // Circling MALE Strike UCAV (Bayraktar TB2 / MQ-9 Reaper) fires guided AGM/MAM-L missiles from altitude!
      if (dr.model === 'ucav') {
        if (dr.loiterShots <= 0) {
          // Return to base exit climb
          const exitAng = dr.team === 'blue' ? Math.PI / 2 : -Math.PI / 2;
          dr.angle = lerpAngle(dr.angle, exitAng, dt * 3.5);
          dr.x += Math.cos(dr.angle) * dr.speed * 1.3 * dt;
          dr.y += Math.sin(dr.angle) * dr.speed * 1.3 * dt;
          if (dr.y > WORLD_H + 40 || dr.y < -40) dr.dead = true;
          continue;
        }
        dr.orbitAngle = (dr.orbitAngle || 0) + dt * 1.15;
        const cx = target ? clamp(target.x, 120, WORLD_W - 120) : WORLD_W * 0.5;
        const cy = target ? clamp(target.y, 110, WORLD_H - 140) : WORLD_H * 0.42;
        const destX = cx + Math.cos(dr.orbitAngle) * 115;
        const destY = cy + Math.sin(dr.orbitAngle) * 85;
        const desired = Math.atan2(destY - dr.y, destX - dr.x);
        dr.angle = lerpAngle(dr.angle, desired, dt * 3.8);
        dr.x += Math.cos(dr.angle) * dr.speed * dt;
        dr.y += Math.sin(dr.angle) * dr.speed * dt;

        if (target) {
          dr.targetX = target.x;
          dr.targetY = target.y;
          dr.fireCooldown = (dr.fireCooldown || 0) - dt;
          if (dr.fireCooldown <= 0 && Math.hypot(target.x - dr.x, target.y - dr.y) < 280) {
            dr.fireCooldown = 1.65;
            dr.loiterShots -= 1;
            const ang = Math.atan2(target.y - dr.y, target.x - dr.x);
            this.airMissiles.push({
              id: this.nextId++,
              kind: 'agm',
              team: dr.team,
              ownerId: dr.ownerId || this.localNetId,
              x: dr.x,
              y: dr.y,
              angle: ang,
              speed: 360,
              damage: dr.damage,
              splash: dr.splash || 48,
              targetRef: target.ref,
              tx: target.x,
              ty: target.y,
              trail: [{ x: dr.x, y: dr.y }],
              life: 3.5
            });
            sound.ucavStrike();
          }
        }
        continue;
      }

      if (target) {
        dr.targetX = target.x;
        dr.targetY = target.y;
        const dist = Math.hypot(target.x - dr.x, target.y - dr.y);
        dr.diving = dist < 130;
        const desired = Math.atan2(target.y - dr.y, target.x - dr.x);
        dr.angle = lerpAngle(dr.angle, desired, dt * 6.5);
        const curSpd = dr.diving ? dr.speed * 1.28 : dr.speed;
        dr.x += Math.cos(dr.angle) * curSpd * dt;
        dr.y += Math.sin(dr.angle) * curSpd * dt;
        if (dr.diving) dr.altitude = Math.max(4, dr.altitude - dt * 36);

        if (dist < 18) {
          dr.dead = true;
          this._spawnExplosion(dr.x, dr.y, 1.05);
          this.renderer.stampScorch(dr.x, dr.y, 20);
          sound.explosion(1.0);
          const lbl = dr.model === 'lancet' ? 'LANCET' : 'FPV';
          if (target.type === 'tank') {
            this._damageTank(target.ref, dr.damage, dr.team === 'blue' ? (dr.ownerId || this.localNetId) : 'drone', lbl, 'rocket');
          } else if (target.type === 'structure') {
            this._damageStructure(target.ref, dr.damage);
          } else if (target.type === 'hq') {
            this._damageHQ(target.ref, dr.damage, 'drone');
          }
          for (const tk of this.tanks) {
            if (!tk.alive || tk.team === dr.team || tk === target.ref) continue;
            if (Math.hypot(tk.x - dr.x, tk.y - dr.y) < dr.splash) {
              this._damageTank(tk, Math.round(dr.damage * 0.55), dr.team === 'blue' ? (dr.ownerId || this.localNetId) : 'drone', lbl, 'rocket');
            }
          }
        }
      } else {
        dr.diving = false;
        dr.x += Math.cos(dr.angle) * dr.speed * 0.7 * dt;
        dr.y += Math.sin(dr.angle) * dr.speed * 0.7 * dt;
        if (dr.x < 10 || dr.x > WORLD_W - 10 || dr.y < -30 || dr.y > WORLD_H + 10) dr.dead = true;
      }
    }
    this.drones = this.drones.filter((d) => !d.dead);
  }

  // ---- SAM Interceptors, UCAV Guided Missiles & Hostile Cruise Missiles ----
  _updateAirMissiles(dt) {
    for (const ms of this.airMissiles) {
      if (ms.dead) continue;
      ms.life -= dt;
      if (ms.life <= 0) {
        ms.dead = true;
        continue;
      }

      if (ms.kind === 'sam') {
        const enemyTeam = ms.team === 'blue' ? 'red' : 'blue';
        const tgt = ms.targetRef;
        if (!tgt || tgt.dead) {
          const alt = this.airMissiles.find((m) => m.kind === 'cruise' && m.team === enemyTeam && !m.dead)
            || this.drones.find((d) => d.team === enemyTeam && !d.dead);
          if (alt) {
            ms.targetRef = alt;
          } else {
            ms.dead = true;
            this._spawnImpactSparks(ms.x, ms.y, '#e2e8f0', 8);
            continue;
          }
        }
        const desired = Math.atan2(ms.targetRef.y - ms.y, ms.targetRef.x - ms.x);
        ms.angle = lerpAngle(ms.angle, desired, dt * 15);
        ms.x += Math.cos(ms.angle) * ms.speed * dt;
        ms.y += Math.sin(ms.angle) * ms.speed * dt;

        ms.trail.push({ x: ms.x, y: ms.y });
        if (ms.trail.length > 18) ms.trail.shift();

        if (Math.hypot(ms.targetRef.x - ms.x, ms.targetRef.y - ms.y) < 20) {
          ms.dead = true;
          ms.targetRef.dead = true;
          this._spawnAirInterceptExplosion(ms.x, ms.y);
          sound.airIntercept();
          if (this.hasTacticalCommands && ms.team === 'blue') {
            this.cp = Math.min(999, this.cp + 18);
            this.matchGoldEarned += 30;
            this.matchStats.airKills += 1;
          }
          const samTag = ms.shortTag || 'SAM';
          this._addPopup(ms.x, ms.y - 12, `${samTag} INTERCEPT!`, ms.color || '#4ade80', 12);
          if (ms.targetType === 'cruise' && this.mode !== 'demo') {
            this.cb.onBanner?.(`${samTag}: ${t('alertIntercept')}`, ms.color || '#4ade80');
          }
        }
      } else if (ms.kind === 'agm') {
        // Precision Air-to-Ground Missile fired by Bayraktar TB2 / MQ-9 Reaper
        if (ms.targetRef && ms.targetRef.alive) {
          ms.tx = ms.targetRef.x;
          ms.ty = ms.targetRef.y;
        }
        const desired = Math.atan2(ms.ty - ms.y, ms.tx - ms.x);
        ms.angle = lerpAngle(ms.angle, desired, dt * 10);
        ms.x += Math.cos(ms.angle) * ms.speed * dt;
        ms.y += Math.sin(ms.angle) * ms.speed * dt;
        ms.trail.push({ x: ms.x, y: ms.y });
        if (ms.trail.length > 14) ms.trail.shift();

        if (Math.hypot(ms.tx - ms.x, ms.ty - ms.y) < 18) {
          ms.dead = true;
          this._spawnExplosion(ms.x, ms.y, 1.25);
          this.renderer.stampScorch(ms.x, ms.y, 24);
          sound.explosion(1.1);
          for (const tk of this.tanks) {
            if (!tk.alive || tk.team === ms.team) continue;
            const d = Math.hypot(tk.x - ms.x, tk.y - ms.y);
            if (d <= (ms.splash || 50) + tk.radius) {
              const dmg = d < 24 ? ms.damage : Math.round(ms.damage * 0.6);
              this._damageTank(tk, dmg, ms.ownerId || this.localNetId, 'UCAV', 'rocket');
            }
          }
        }
      } else {
        const desired = Math.atan2(ms.ty - ms.y, ms.tx - ms.x);
        ms.angle = lerpAngle(ms.angle, desired, dt * 3.5);
        ms.x += Math.cos(ms.angle) * ms.speed * dt;
        ms.y += Math.sin(ms.angle) * ms.speed * dt;

        ms.trail.push({ x: ms.x, y: ms.y });
        if (ms.trail.length > 22) ms.trail.shift();

        if (Math.hypot(ms.tx - ms.x, ms.ty - ms.y) < 22) {
          ms.dead = true;
          this._spawnExplosion(ms.x, ms.y, 1.9);
          this.renderer.stampScorch(ms.x, ms.y, 38);
          sound.explosion(1.8);
          this.shake = Math.max(this.shake, 13);
          const hq = this.hqs.find((h) => h.team === 'blue' && h.alive);
          if (hq) this._damageHQ(hq, ms.damage, 'cruise');
        }
      }
    }
    this.airMissiles = this.airMissiles.filter((m) => !m.dead);
  }

  _spawnAirInterceptExplosion(x, y) {
    this._spawnFlash(x, y, 62, '#e0f2fe', 0.24);
    this.particles.push({
      kind: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      size: 6,
      expand: 38,
      color: '#e0f2fe',
      lineWidth: 3.5,
      life: 0.32,
      maxLife: 0.32
    });
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        kind: i % 2 === 0 ? 'spark' : 'fire',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: i % 2 === 0 ? 2.2 : 6,
        color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fde047' : '#fb923c',
        life: 0.28 + Math.random() * 0.2,
        maxLife: 0.48
      });
    }
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({
        kind: 'smoke',
        x,
        y,
        vx: Math.cos(a) * 28,
        vy: Math.sin(a) * 28,
        size: 7,
        grow: 1.5,
        color: 'rgba(215, 222, 228, 0.55)',
        life: 0.75,
        maxLife: 0.75
      });
    }
  }

  // ---- Allied National Tactical / Ballistic Missile Strikes ----
  _updateBallisticStrikes(dt) {
    for (const bs of this.ballisticStrikes) {
      bs.timer -= dt;
      if (bs.timer <= 0.85 && !bs.whistlePlayed) {
        bs.whistlePlayed = true;
        sound.ballisticInbound();
      }
      if (bs.timer <= 0) {
        bs.done = true;
        this._detonateBallistic(bs.tx, bs.ty, bs.radius, bs.damage || 400, bs.profile || 'thermobaric', bs.label || 'BALLISTIC');
      }
    }
    this.ballisticStrikes = this.ballisticStrikes.filter((b) => !b.done);
  }

  _detonateBallistic(x, y, radius, baseDamage = 400, profile = 'thermobaric', label = 'BALLISTIC') {
    if (profile === 'hypersonic') sound.hypersonicBoom();
    else sound.thermobaricBoom();
    this.shake = profile === 'cluster3' ? 15 : 22;
    this.renderer.stampScorch(x, y, Math.round(radius * 0.48));
    this._spawnFlash(x, y, radius * 1.4, profile === 'hypersonic' ? '#38bdf8' : '#fef08a', 0.38);

    this.particles.push({
      kind: 'ring', x, y, vx: 0, vy: 0, size: 12, expand: radius * 1.15,
      color: profile === 'hypersonic' ? '#38bdf8' : '#ffffff', lineWidth: 6, life: 0.45, maxLife: 0.45
    });
    this.particles.push({
      kind: 'ring', x, y, vx: 0, vy: 0, size: 8, expand: radius * 0.9,
      color: profile === 'hypersonic' ? '#ffffff' : '#f97316', lineWidth: 5, life: 0.55, maxLife: 0.55
    });

    const fireCols = profile === 'hypersonic'
      ? ['#ffffff', '#bae6fd', '#38bdf8', '#fb923c']
      : ['#ffffff', '#fef08a', '#fb923c', '#ef4444'];
    const pCount = profile === 'cluster3' ? 22 : 34;
    for (let i = 0; i < pCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 175;
      this.particles.push({
        kind: 'fire',
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 10 + Math.random() * 14,
        grow: 0.8,
        color: fireCols[i % fireCols.length],
        life: 0.42 + Math.random() * 0.35,
        maxLife: 0.77
      });
    }
    for (let i = 0; i < (profile === 'cluster3' ? 14 : 24); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 15 + Math.random() * 85;
      this.particles.push({
        kind: 'smoke',
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 28,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 24,
        size: 14 + Math.random() * 14,
        grow: 1.8,
        color: 'rgba(18, 17, 17, 0.74)',
        life: 1.4 + Math.random() * 0.9,
        maxLife: 2.3
      });
    }
    this._spawnImpactSparks(x, y, '#fde047', 28);

    for (const tk of this.tanks) {
      if (!tk.alive || tk.team !== 'red') continue;
      const d = Math.hypot(tk.x - x, tk.y - y);
      if (d <= radius + tk.radius) {
        const dmg = Math.round(baseDamage * (1 - (d / (radius + 45)) * 0.42));
        this._damageTank(tk, dmg, this.localNetId, label, 'heavy');
      }
    }
    for (const dr of this.drones) {
      if (dr.team === 'red' && Math.hypot(dr.x - x, dr.y - y) <= radius) {
        dr.dead = true;
      }
    }

    const c0 = clamp(Math.floor((x - radius * 0.78) / TILE_SIZE), 0, this.gridW - 1);
    const c1 = clamp(Math.floor((x + radius * 0.78) / TILE_SIZE), 0, this.gridW - 1);
    const r0 = clamp(Math.floor((y - radius * 0.78) / TILE_SIZE), 0, this.gridH - 1);
    const r1 = clamp(Math.floor((y + radius * 0.78) / TILE_SIZE), 0, this.gridH - 1);
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        if (this.activeBlueHqRingSet.has(`${col},${row}`)) continue;
        const tVal = this.map.tiles[row][col];
        if (tVal === TILE.FUEL) {
          this._detonateFuelBarrel(col, row, this.localNetId, label);
        } else if (tVal === TILE.BRICK || tVal === TILE.STEEL) {
          const cx = col * TILE_SIZE + 16;
          const cy = row * TILE_SIZE + 16;
          if (Math.hypot(cx - x, cy - y) <= radius * 0.85) {
            this.map.tiles[row][col] = TILE.EMPTY;
            this.map.brickMask[row][col] = 0;
            this.map.steelHp[row][col] = 0;
            this._recordTileChange(col, row);
          }
        }
      }
    }
  }

  _damageStructure(st, dmg) {
    if (!st.alive) return;
    st.hp -= dmg;
    this._spawnImpactSparks(st.x, st.y, '#fbbf24', 8);
    if (st.hp <= 0) {
      st.alive = false;
      this._spawnExplosion(st.x, st.y, 1.3);
      this.renderer.stampScorch(st.x, st.y, 26);
      sound.explosion(1.2);
    }
  }

  _getPlayerInput(tank) {
    if (this.isLan && tank.id !== this.localNetId) {
      const peer = this.peerInputs.get(tank.id);
      if (!peer) return { dx: 0, dy: 0, fire: false, aimAngle: null };
      return {
        dx: peer.dx || 0,
        dy: peer.dy || 0,
        fire: Boolean(peer.fire),
        aimAngle: peer.useAim ? peer.aimAngle : null
      };
    }

    if (tank.id === 'p2') {
      let dx = 0;
      let dy = 0;
      if (this.keys.has('ArrowLeft')) dx -= 1;
      if (this.keys.has('ArrowRight')) dx += 1;
      if (this.keys.has('ArrowUp')) dy -= 1;
      if (this.keys.has('ArrowDown')) dy += 1;
      if (Math.abs(this.touchP2.dx) > 0.1 || Math.abs(this.touchP2.dy) > 0.1) {
        dx = this.touchP2.dx;
        dy = this.touchP2.dy;
      }
      const fire = this.keys.has('Enter')
        || this.keys.has('NumpadEnter')
        || this.keys.has('Numpad0')
        || this.keys.has('ShiftRight')
        || this.keys.has('ControlRight')
        || this.keys.has('Slash')
        || this.keys.has('KeyK')
        || this.keys.has('KeyL')
        || this.touchP2.fire;
      return { dx, dy, fire, aimAngle: null };
    }

    let dx = 0;
    let dy = 0;
    const isTwoPlayerLocal = this.mode === 'coop2p' || this.mode === 'world_coop'
      || (this.mode === 'cs_local' && this.tanks.some((tk) => tk.id === 'p2'));
    const allowArrows = !isTwoPlayerLocal;
    if (this.keys.has('KeyA') || (allowArrows && this.keys.has('ArrowLeft'))) dx -= 1;
    if (this.keys.has('KeyD') || (allowArrows && this.keys.has('ArrowRight'))) dx += 1;
    if (this.keys.has('KeyW') || (allowArrows && this.keys.has('ArrowUp'))) dy -= 1;
    if (this.keys.has('KeyS') || (allowArrows && this.keys.has('ArrowDown'))) dy += 1;

    const usingTouchStick = Math.abs(this.touchP1.dx) > 0.1 || Math.abs(this.touchP1.dy) > 0.1;
    const usingAimStick = Boolean(this.touchP1.aimActive)
      && Math.hypot(this.touchP1.aimDx || 0, this.touchP1.aimDy || 0) > 0.14;
    if (usingTouchStick) {
      dx = this.touchP1.dx;
      dy = this.touchP1.dy;
    }

    const mouseRecentlyUsed = (this.time - this.mouse.lastMove < 2.2) || this.mouse.down;
    const useMouseAim = !usingAimStick && mouseRecentlyUsed && !isTwoPlayerLocal && !((usingTouchStick || this.touchP1.fire) && this.mouse.lastType === 'touch');
    let aimAngle = usingAimStick
      ? Math.atan2(this.touchP1.aimDy, this.touchP1.aimDx)
      : (useMouseAim ? Math.atan2(this.mouse.y - tank.y, this.mouse.x - tank.x) : null);

    // Smart Mobile Aim-Assist:
    // 1) When dragging right Aim+Fire Stick -> gentle +-13 deg snap onto visible enemy along your aim vector!
    // 2) When tapping center Fire without dragging -> auto-lock onto nearest visible hostile within 360px!
    if (usingAimStick && aimAngle !== null) {
      let bestTargetAngle = null;
      let bestScore = Infinity;
      for (const other of this.tanks) {
        if (!other.alive || other.team === tank.team) continue;
        const dist = Math.hypot(other.x - tank.x, other.y - tank.y);
        if (dist > 440) continue;
        const ang = Math.atan2(other.y - tank.y, other.x - tank.x);
        const diff = Math.abs(((ang - aimAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (diff <= 0.23 && dist < bestScore) {
          bestScore = dist;
          bestTargetAngle = ang;
        }
      }
      if (bestTargetAngle !== null) aimAngle = bestTargetAngle;
    } else if ((usingTouchStick || this.touchP1.fire) && aimAngle === null) {
      const baseHeading = usingTouchStick ? Math.atan2(dy, dx) : tank.turretAngle;
      const cone = this.touchP1.fire ? 0.65 : 0.34;
      let bestTargetAngle = null;
      let bestScore = Infinity;
      for (const other of this.tanks) {
        if (!other.alive || other.team === tank.team) continue;
        const dist = Math.hypot(other.x - tank.x, other.y - tank.y);
        if (dist > 400) continue;
        const ang = Math.atan2(other.y - tank.y, other.x - tank.x);
        const diff = Math.abs(((ang - baseHeading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (diff <= cone && dist < bestScore) {
          bestScore = dist;
          bestTargetAngle = ang;
        }
      }
      if (bestTargetAngle !== null) aimAngle = bestTargetAngle;
    }

    const fire = this.keys.has('Space')
      || this.keys.has('KeyC')
      || (!this.targetingMode && this.mouse.down)
      || this.touchP1.fire;
    return { dx, dy, fire, aimAngle };
  }

  _moveTank(tank, inp, dt) {
    let dx = inp.dx;
    let dy = inp.dy;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }

    const tc = clamp(Math.floor(tank.x / TILE_SIZE), 0, this.gridW - 1);
    const tr = clamp(Math.floor(tank.y / TILE_SIZE), 0, this.gridH - 1);
    const onIce = this.map.tiles[tr][tc] === TILE.ICE;

    // Apply manual 3-speed transmission gear + smoke evasive surge for local players!
    const gearMult = tank.isPlayer ? (TANK_GEARS[this.playerGear]?.mult || 1.0) : 1.0;
    const boostMult = tank.smokeBoost > 0 ? 1.26 : 1.0;
    const effSpeed = tank.speed * gearMult * boostMult;
    const targetVx = dx * effSpeed;
    const targetVy = dy * effSpeed;
    // Realistic heavy armored vehicle inertia & smooth braking
    const isAccelerating = mag > 0.1;
    const accel = onIce
      ? (1.6 + tank.iceGrip * 6.5)
      : (isAccelerating ? (tank.vehicleType === 'ifv' || tank.vehicleType === 'spaag' ? 7.2 : 5.4) : 7.8);
    tank.vx += (targetVx - tank.vx) * Math.min(1, accel * dt);
    tank.vy += (targetVy - tank.vy) * Math.min(1, accel * dt);

    if (Math.abs(tank.vx) < 0.8 && dx === 0) tank.vx = 0;
    if (Math.abs(tank.vy) < 0.8 && dy === 0) tank.vy = 0;

    // Anti-Stuck Safeguard: if tank somehow overlaps solid terrain (recoil/spawn), immediately free it!
    if (this._collidesTiles(tank.x, tank.y, tank.radius)) {
      let freed = false;
      for (let d = 2; d <= 16 && !freed; d += 2) {
        const dirs = [[0, -d], [0, d], [-d, 0], [d, 0], [-d, -d], [d, -d], [-d, d], [d, d]];
        for (const [ox, oy] of dirs) {
          const tx = clamp(tank.x + ox, tank.radius + 1, this.worldW - tank.radius - 1);
          const ty = clamp(tank.y + oy, tank.radius + 1, this.worldH - tank.radius - 1);
          if (!this._collidesTiles(tx, ty, tank.radius)) {
            tank.x = tx;
            tank.y = ty;
            freed = true;
            break;
          }
        }
      }
    }

    const stepX = tank.vx * dt;
    if (Math.abs(stepX) > 0.001) {
      const nextX = tank.x + stepX;
      if (!this._collidesSolid(nextX, tank.y, tank.radius, tank.id, tank.x, tank.y)) {
        tank.x = nextX;
      } else {
        // Universal smooth corner-sliding even during diagonal mobile joystick driving!
        const nudge = this._findCornerNudgeY(nextX, tank.y, tank.radius, tank.id, tank.x, tank.y);
        if (nudge !== 0) {
          tank.y += Math.sign(nudge) * Math.min(Math.abs(nudge), effSpeed * dt * 0.95);
        } else {
          tank.vx = 0;
        }
      }
    }

    const stepY = tank.vy * dt;
    if (Math.abs(stepY) > 0.001) {
      const nextY = tank.y + stepY;
      if (!this._collidesSolid(tank.x, nextY, tank.radius, tank.id, tank.x, tank.y)) {
        tank.y = nextY;
      } else {
        const nudge = this._findCornerNudgeX(tank.x, nextY, tank.radius, tank.id, tank.x, tank.y);
        if (nudge !== 0) {
          tank.x += Math.sign(nudge) * Math.min(Math.abs(nudge), effSpeed * dt * 0.95);
        } else {
          tank.vy = 0;
        }
      }
    }

    tank.x = clamp(tank.x, tank.radius + 1, this.worldW - tank.radius - 1);
    tank.y = clamp(tank.y, tank.radius + 1, this.worldH - tank.radius - 1);

    // Anti-Tank Mine pressure trigger (detonates under enemy tanks, or any tank in CS PvP!)
    const ntc = clamp(Math.floor(tank.x / TILE_SIZE), 0, this.gridW - 1);
    const ntr = clamp(Math.floor(tank.y / TILE_SIZE), 0, this.gridH - 1);
    if (this.map.tiles[ntr][ntc] === TILE.MINE && (tank.team === 'red' || this.isCsMode)) {
      this._detonateMine(ntc, ntr, this.localNetId, 'AT-MINE');
    }

    const moved = Math.hypot(stepX, stepY);
    if (mag > 0.15) {
      tank.bodyAngle = lerpAngle(tank.bodyAngle, Math.atan2(dy, dx), dt * (tank.isBoss ? 4.2 : 7.8));
    }

    const targetTurret = inp.aimAngle !== null && inp.aimAngle !== undefined
      ? inp.aimAngle
      : (mag > 0.15 ? Math.atan2(dy, dx) : tank.turretAngle);
    tank.turretAngle = lerpAngle(tank.turretAngle, targetTurret, dt * (tank.isBoss ? 4.5 : 10.5));

    if (moved > 0.05) {
      tank.trackPhase += moved * 0.85;
      tank.trackDist += moved;
      if (tank.trackDist >= 10) {
        tank.trackDist = 0;
        if (!onIce) {
          this.renderer.stampTrack(tank.x, tank.y, tank.bodyAngle, tank.radius);
        }
        // Realistic tread dust & Gear-3 diesel overdrive exhaust!
        const exhaustChance = (tank.isPlayer && this.playerGear === 3) ? 0.72 : 0.42;
        if (Math.random() < exhaustChance) {
          const overdrive = tank.isPlayer && this.playerGear === 3;
          this.particles.push({
            kind: 'smoke',
            x: tank.x - Math.cos(tank.bodyAngle) * 13 + (Math.random() - 0.5) * 9,
            y: tank.y - Math.sin(tank.bodyAngle) * 13 + (Math.random() - 0.5) * 9,
            vx: -Math.cos(tank.bodyAngle) * (overdrive ? 26 : 10) + (Math.random() - 0.5) * 12,
            vy: -Math.sin(tank.bodyAngle) * (overdrive ? 26 : 10) + (Math.random() - 0.5) * 12,
            size: overdrive ? (4.5 + Math.random() * 3) : (3 + Math.random() * 2.5),
            grow: 1.35,
            color: overdrive ? 'rgba(42, 44, 46, 0.42)' : 'rgba(135, 125, 110, 0.24)',
            life: overdrive ? 0.52 : 0.38,
            maxLife: overdrive ? 0.52 : 0.38
          });
        }
      }
    }
  }

  _findCornerNudgeY(x, y, r, selfId, curX = x, curY = y) {
    for (let d = 2; d <= 14; d += 2) {
      if (!this._collidesSolid(x, y - d, r, selfId, curX, curY)) return -d;
      if (!this._collidesSolid(x, y + d, r, selfId, curX, curY)) return d;
    }
    return 0;
  }

  _findCornerNudgeX(x, y, r, selfId, curX = x, curY = y) {
    for (let d = 2; d <= 14; d += 2) {
      if (!this._collidesSolid(x - d, y, r, selfId, curX, curY)) return -d;
      if (!this._collidesSolid(x + d, y, r, selfId, curX, curY)) return d;
    }
    return 0;
  }

  _collidesTiles(x, y, r) {
    if (x - r < 0 || x + r > this.worldW || y - r < 0 || y + r > this.worldH) return true;

    const minC = clamp(Math.floor((x - r) / TILE_SIZE), 0, this.gridW - 1);
    const maxC = clamp(Math.floor((x + r) / TILE_SIZE), 0, this.gridW - 1);
    const minR = clamp(Math.floor((y - r) / TILE_SIZE), 0, this.gridH - 1);
    const maxR = clamp(Math.floor((y + r) / TILE_SIZE), 0, this.gridH - 1);
    const half = TILE_SIZE / 2;

    for (let row = minR; row <= maxR; row++) {
      for (let col = minC; col <= maxC; col++) {
        const tile = this.map.tiles[row][col];
        if (tile === TILE.EMPTY || tile === TILE.BUSH || tile === TILE.ICE || tile === TILE.MINE) continue;
        const tx = col * TILE_SIZE;
        const ty = row * TILE_SIZE;

        if (tile === TILE.BRICK) {
          const mask = this.map.brickMask[row][col];
          if (!mask) continue;
          const quads = [
            [1, tx, ty],
            [2, tx + half, ty],
            [4, tx, ty + half],
            [8, tx + half, ty + half]
          ];
          for (const [bit, qx, qy] of quads) {
            if ((mask & bit) && x + r > qx + 1 && x - r < qx + half - 1 && y + r > qy + 1 && y - r < qy + half - 1) {
              return true;
            }
          }
        } else {
          if (x + r > tx + 1 && x - r < tx + TILE_SIZE - 1 && y + r > ty + 1 && y - r < ty + TILE_SIZE - 1) {
            return true;
          }
        }
      }
    }
    return false;
  }

  _collidesSolid(x, y, r, selfId, curX = null, curY = null) {
    if (this._collidesTiles(x, y, r)) return true;

    for (const other of this.tanks) {
      if (!other.alive || other.id === selfId) continue;
      const minDist = r + other.radius - 1.5;
      const dx = x - other.x;
      const dy = y - other.y;
      const newDistSq = dx * dx + dy * dy;
      if (newDistSq < minDist * minDist) {
        // Never trap two touching/overlapping tanks — always allow driving AWAY from each other!
        if (curX !== null && curY !== null) {
          const curDistSq = (curX - other.x) ** 2 + (curY - other.y) ** 2;
          if (newDistSq > curDistSq) continue;
        }
        return true;
      }
    }
    return false;
  }

  _fireTank(tank) {
    tank.cooldown = tank.reload;
    tank.recoil = 1;
    tank.outOfCombatTimer = 0;

    const ang = tank.turretAngle;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const perpX = -sin;
    const perpY = cos;
    const barrelLen = tank.radius + 8;

    // MLRS Rocket Truck fires a realistic 3-rocket salvo spread!
    if (tank.vehicleType === 'mlrs' && tank.salvoCount > 1) {
      for (const spread of [-0.14, 0, 0.14]) {
        const sa = ang + spread;
        const bx = tank.x + Math.cos(sa) * barrelLen;
        const by = tank.y + Math.sin(sa) * barrelLen;
        this.bullets.push({
          id: this.nextId++,
          ownerId: tank.id,
          ownerLabel: tank.label,
          team: tank.team,
          x: bx,
          y: by,
          vx: Math.cos(sa) * tank.bulletSpeed,
          vy: Math.sin(sa) * tank.bulletSpeed,
          angle: sa,
          damage: Math.round(tank.damage * 0.65),
          weaponType: 'rocket',
          pierceSteel: tank.pierceSteel,
          pierceRemaining: 0,
          hitTankIds: new Set(),
          splashRadius: tank.splashRadius,
          life: 2.2,
          dead: false
        });
        this._spawnMuzzleFlash(bx, by, sa, 'rocket');
      }
      sound.cannon('rocket', 0.55);
      return;
    }

    const offsets = tank.barrels === 2 ? [-3.8, 3.8] : [0];
    for (const off of offsets) {
      const bx = tank.x + cos * barrelLen + perpX * off;
      const by = tank.y + sin * barrelLen + perpY * off;
      this.bullets.push({
        id: this.nextId++,
        ownerId: tank.id,
        ownerLabel: tank.label,
        team: tank.team,
        x: bx,
        y: by,
        vx: cos * tank.bulletSpeed,
        vy: sin * tank.bulletSpeed,
        angle: ang,
        damage: tank.damage,
        weaponType: tank.weaponType,
        pierceSteel: tank.pierceSteel,
        pierceRemaining: tank.pierceTanks || 0,
        hitTankIds: new Set(),
        splashRadius: tank.splashRadius || 0,
        life: 2.2,
        dead: false
      });

      this._spawnMuzzleFlash(bx, by, ang, tank.weaponType);
    }

    if (tank.isBoss && Math.random() < 0.45) {
      for (const spread of [-0.26, 0.26]) {
        const sa = ang + spread;
        this.bullets.push({
          id: this.nextId++,
          ownerId: tank.id,
          ownerLabel: tank.label,
          team: tank.team,
          x: tank.x + Math.cos(sa) * barrelLen,
          y: tank.y + Math.sin(sa) * barrelLen,
          vx: Math.cos(sa) * 320,
          vy: Math.sin(sa) * 320,
          angle: sa,
          damage: 34,
          weaponType: 'rocket',
          pierceSteel: true,
          pierceRemaining: 0,
          hitTankIds: new Set(),
          splashRadius: 42,
          life: 2.2,
          dead: false
        });
      }
    }

    const vol = tank.isPlayer ? 0.95 : 0.45;
    sound.cannon(tank.weaponType, vol);
    // Physical gun recoil kickback on tank chassis!
    const kick = tank.weaponType === 'heavy' || tank.weaponType === 'rail' ? 22 : tank.weaponType === 'auto' ? 4 : 13;
    tank.vx -= cos * kick;
    tank.vy -= sin * kick;
    if (tank.id === this.localNetId) {
      this.shake = Math.max(this.shake, tank.weaponType === 'heavy' || tank.weaponType === 'rail' ? 4.5 : 2.2);
    }

    this._emitEvent({ type: 'shot', x: tank.x + cos * barrelLen, y: tank.y + sin * barrelLen, angle: ang, weaponType: tank.weaponType, ownerId: tank.id });
  }

  _spawnMuzzleFlash(x, y, angle, weaponType) {
    const color = weaponType === 'rail' ? '#38bdf8' : '#fde047';
    this._spawnFlash(x, y, weaponType === 'heavy' || weaponType === 'rail' ? 42 : 28, color, 0.09);
    this.particles.push({
      kind: 'fire',
      x,
      y,
      vx: Math.cos(angle) * 35,
      vy: Math.sin(angle) * 35,
      size: weaponType === 'heavy' ? 8 : 5.5,
      grow: 0.6,
      color,
      life: 0.09,
      maxLife: 0.09
    });
    for (let i = 0; i < 3; i++) {
      const a = angle + (Math.random() - 0.5) * 0.9;
      const spd = 25 + Math.random() * 45;
      this.particles.push({
        kind: 'smoke',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3.5 + Math.random() * 3,
        grow: 1.5,
        color: weaponType === 'rail' ? 'rgba(56,189,248,0.45)' : 'rgba(200,200,195,0.45)',
        life: 0.35,
        maxLife: 0.35
      });
    }
    const ejAngle = angle + Math.PI / 2 + (Math.random() - 0.5) * 0.4;
    this.particles.push({
      kind: 'chunk',
      x: x - Math.cos(angle) * 14,
      y: y - Math.sin(angle) * 14,
      vx: Math.cos(ejAngle) * (35 + Math.random() * 25),
      vy: Math.sin(ejAngle) * (35 + Math.random() * 25),
      size: 2.6,
      rot: Math.random() * 6,
      vrot: 10,
      color: '#eab308',
      life: 0.45,
      maxLife: 0.45
    });
  }

  // ---------------- Bullet Ballistics & Sub-Quadrant Destruction ----------------
  _updateBullets(dt) {
    for (const b of this.bullets) {
      if (b.dead) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.dead = true;
        continue;
      }

      const speed = Math.hypot(b.vx, b.vy);
      const steps = Math.max(1, Math.ceil((speed * dt) / 10));
      const sdt = dt / steps;

      for (let s = 0; s < steps && !b.dead; s++) {
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;

        if (b.weaponType === 'rocket' && s === 0 && Math.random() < 0.75) {
          this.particles.push({
            kind: 'smoke',
            x: b.x - Math.cos(b.angle) * 6,
            y: b.y - Math.sin(b.angle) * 6,
            vx: (Math.random() - 0.5) * 15,
            vy: (Math.random() - 0.5) * 15,
            size: 3.5,
            grow: 1.5,
            color: 'rgba(180,175,170,0.45)',
            life: 0.32,
            maxLife: 0.32
          });
        }

        if (b.x < 2 || b.x > this.worldW - 2 || b.y < 2 || b.y > this.worldH - 2) {
          this._spawnImpactSparks(b.x, b.y, '#e2e8f0', 6);
          if (b.splashRadius > 0) this._applySplash(b);
          b.dead = true;
          break;
        }

        const col = Math.floor(b.x / TILE_SIZE);
        const row = Math.floor(b.y / TILE_SIZE);
        if (row >= 0 && row < this.gridH && col >= 0 && col < this.gridW) {
          const tile = this.map.tiles[row][col];

          if (tile === TILE.FUEL) {
            this._detonateFuelBarrel(col, row, b.ownerId, b.ownerLabel);
            b.dead = true;
            break;
          } else if (tile === TILE.MINE) {
            this._detonateMine(col, row, b.ownerId, b.ownerLabel);
            b.dead = true;
            break;
          } else if (tile === TILE.BRICK) {
            // Friendly blue shells NEVER demolish their own HQ protective brick ring!
            if (b.team === 'blue' && !this.isCsMode && this.activeBlueHqRingSet.has(`${col},${row}`)) {
              this._spawnImpactSparks(b.x, b.y, '#94a3b8', 5);
              b.dead = true;
              break;
            }
            const mask = this.map.brickMask[row][col];
            const lx = b.x - col * TILE_SIZE;
            const ly = b.y - row * TILE_SIZE;
            const qx = lx >= TILE_SIZE / 2 ? 1 : 0;
            const qy = ly >= TILE_SIZE / 2 ? 1 : 0;
            const bit = 1 << (qy * 2 + qx);

            if (mask & bit) {
              let clearMask = bit;
              if (Math.abs(b.vx) > Math.abs(b.vy)) {
                clearMask |= (1 << ((1 - qy) * 2 + qx));
              } else {
                clearMask |= (1 << (qy * 2 + (1 - qx)));
              }
              if (b.weaponType === 'heavy' || b.weaponType === 'rocket' || b.weaponType === 'rail') {
                clearMask = 15;
              }

              this.map.brickMask[row][col] = mask & ~clearMask;
              if (this.map.brickMask[row][col] === 0) {
                this.map.tiles[row][col] = TILE.EMPTY;
              }
              this._recordTileChange(col, row);
              this._spawnBrickDebris(b.x, b.y, this.map.biome.brickTop);
              this.renderer.stampScorch(b.x, b.y, 13, this.map.biome.brickFace);
              sound.brickHit();

              if (b.splashRadius > 0) this._applySplash(b);
              if (b.weaponType !== 'rail') {
                b.dead = true;
                break;
              }
            }
          } else if (tile === TILE.STEEL) {
            // Friendly shells never breach own HQ fortified steel ring
            if (b.team === 'blue' && !this.isCsMode && this.activeBlueHqRingSet.has(`${col},${row}`)) {
              this._spawnImpactSparks(b.x, b.y, '#94a3b8', 5);
              b.dead = true;
              break;
            }
            if (b.pierceSteel) {
              this.map.steelHp[row][col] -= (b.weaponType === 'rail' ? 2 : 1);
              if (this.map.steelHp[row][col] <= 0) {
                this.map.tiles[row][col] = TILE.EMPTY;
                this.map.steelHp[row][col] = 0;
                this._spawnExplosion(col * TILE_SIZE + 16, row * TILE_SIZE + 16, 0.9);
                this._addPopup(b.x, b.y - 10, t('steelBreach'), '#38bdf8', 11);
              } else {
                this._spawnImpactSparks(b.x, b.y, '#fbbf24', 10);
                sound.steelRicochet();
              }
              this._recordTileChange(col, row);
            } else {
              this._spawnImpactSparks(b.x, b.y, '#e2e8f0', 9);
              sound.steelRicochet();
            }
            if (b.splashRadius > 0) this._applySplash(b);
            if (b.weaponType !== 'rail') {
              b.dead = true;
              break;
            }
          } else if (tile === TILE.HQ_BLUE || tile === TILE.HQ_RED) {
            const hqTeam = tile === TILE.HQ_BLUE ? 'blue' : 'red';
            const hq = this.hqs.find((h) => h.team === hqTeam && h.alive);
            if (hq && hq.team !== b.team) {
              this._damageHQ(hq, b.damage, b.ownerId);
              if (b.splashRadius > 0) this._applySplash(b);
              b.dead = true;
              break;
            } else if (hq && hq.team === b.team) {
              this._spawnImpactSparks(b.x, b.y, '#94a3b8', 4);
              b.dead = true;
              break;
            }
          }
        }

        // Deployed Structure hit check (enemy fire can destroy SAMs / Bunkers!)
        for (const st of this.structures) {
          if (!st.alive || st.team === b.team) continue;
          const dx = b.x - st.x;
          const dy = b.y - st.y;
          if (dx * dx + dy * dy <= (st.radius + 4) * (st.radius + 4)) {
            this._damageStructure(st, b.damage);
            if (b.splashRadius > 0) this._applySplash(b);
            b.dead = true;
            break;
          }
        }
        if (b.dead) break;

        // Tank hit check
        for (const tank of this.tanks) {
          if (!tank.alive || tank.team === b.team || b.hitTankIds.has(tank.id)) continue;
          const dx = b.x - tank.x;
          const dy = b.y - tank.y;
          const hitR = tank.radius + 4;
          if (dx * dx + dy * dy <= hitR * hitR) {
            b.hitTankIds.add(tank.id);
            this._damageTank(tank, b.damage, b.ownerId, b.ownerLabel, b.weaponType);
            if (b.splashRadius > 0) this._applySplash(b);
            if (b.pierceRemaining > 0) {
              b.pierceRemaining -= 1;
            } else {
              b.dead = true;
              break;
            }
          }
        }
      }
    }

    // Bullet-vs-Bullet interception
    for (let i = 0; i < this.bullets.length; i++) {
      const a = this.bullets[i];
      if (a.dead || a.weaponType === 'rail') continue;
      for (let j = i + 1; j < this.bullets.length; j++) {
        const b = this.bullets[j];
        if (b.dead || b.team === a.team || b.weaponType === 'rail') continue;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        if (dx * dx + dy * dy < 81) {
          a.dead = true;
          b.dead = true;
          this._spawnImpactSparks((a.x + b.x) / 2, (a.y + b.y) / 2, '#fde047', 10);
          sound.steelRicochet();
        }
      }
    }

    this.bullets = this.bullets.filter((b) => !b.dead);
  }

  _applySplash(bullet) {
    const r = bullet.splashRadius;
    this._spawnExplosion(bullet.x, bullet.y, 0.85);
    for (const tank of this.tanks) {
      if (!tank.alive || tank.team === bullet.team || bullet.hitTankIds.has(tank.id)) continue;
      const dist = Math.hypot(tank.x - bullet.x, tank.y - bullet.y);
      if (dist <= r + tank.radius) {
        const falloff = 1 - (dist / (r + tank.radius + 10)) * 0.55;
        this._damageTank(tank, Math.round(bullet.damage * falloff), bullet.ownerId, bullet.ownerLabel, 'rocket');
      }
    }
    const c0 = clamp(Math.floor((bullet.x - r * 0.55) / TILE_SIZE), 0, this.gridW - 1);
    const c1 = clamp(Math.floor((bullet.x + r * 0.55) / TILE_SIZE), 0, this.gridW - 1);
    const r0 = clamp(Math.floor((bullet.y - r * 0.55) / TILE_SIZE), 0, this.gridH - 1);
    const r1 = clamp(Math.floor((bullet.y + r * 0.55) / TILE_SIZE), 0, this.gridH - 1);
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        if (bullet.team === 'blue' && !this.isCsMode && this.activeBlueHqRingSet.has(`${col},${row}`)) continue;
        if (this.map.tiles[row][col] === TILE.FUEL) {
          this._detonateFuelBarrel(col, row, bullet.ownerId, bullet.ownerLabel);
        } else if (this.map.tiles[row][col] === TILE.MINE) {
          this._detonateMine(col, row, bullet.ownerId, bullet.ownerLabel);
        } else if (this.map.tiles[row][col] === TILE.BRICK) {
          this.map.tiles[row][col] = TILE.EMPTY;
          this.map.brickMask[row][col] = 0;
          this._recordTileChange(col, row);
        }
      }
    }
  }

  // Explosive Fuel Cistern Chain Detonation!
  _detonateFuelBarrel(col, row, ownerId = null, ownerLabel = 'FUEL') {
    if (row < 0 || row >= this.gridH || col < 0 || col >= this.gridW) return;
    if (this.map.tiles[row][col] !== TILE.FUEL) return;
    this.map.tiles[row][col] = TILE.EMPTY;
    this._recordTileChange(col, row);
    this.matchStats.barrels += 1;

    const x = col * TILE_SIZE + TILE_SIZE / 2;
    const y = row * TILE_SIZE + TILE_SIZE / 2;
    const blastR = 104;
    this._spawnExplosion(x, y, 2.0);
    this._spawnFlash(x, y, 125, '#fb923c', 0.34);
    this.renderer.stampScorch(x, y, 42);
    sound.fuelBarrelBoom();
    this.shake = Math.max(this.shake, 11);
    this._addPopup(x, y - 14, 'FUEL BLAST!', '#fb923c', 13);

    for (const tk of this.tanks) {
      if (!tk.alive) continue;
      const d = Math.hypot(tk.x - x, tk.y - y);
      if (d <= blastR + tk.radius) {
        const dmg = tk.team === 'red' ? 155 : 42;
        this._damageTank(tk, dmg, ownerId || this.localNetId, ownerLabel || 'FUEL', 'rocket');
      }
    }
    for (const st of this.structures) {
      if (!st.alive) continue;
      if (Math.hypot(st.x - x, st.y - y) <= blastR) {
        this._damageStructure(st, st.team === 'red' ? 140 : 40);
      }
    }
    const c0 = clamp(Math.floor((x - blastR * 0.72) / TILE_SIZE), 0, this.gridW - 1);
    const c1 = clamp(Math.floor((x + blastR * 0.72) / TILE_SIZE), 0, this.gridW - 1);
    const r0 = clamp(Math.floor((y - blastR * 0.72) / TILE_SIZE), 0, this.gridH - 1);
    const r1 = clamp(Math.floor((y + blastR * 0.72) / TILE_SIZE), 0, this.gridH - 1);
    for (let rr = r0; rr <= r1; rr++) {
      for (let cc = c0; cc <= c1; cc++) {
        if (this.activeBlueHqRingSet.has(`${cc},${rr}`)) continue;
        if (this.map.tiles[rr][cc] === TILE.BRICK) {
          this.map.tiles[rr][cc] = TILE.EMPTY;
          this.map.brickMask[rr][cc] = 0;
          this._recordTileChange(cc, rr);
        } else if (this.map.tiles[rr][cc] === TILE.FUEL) {
          this._detonateFuelBarrel(cc, rr, ownerId, ownerLabel);
        } else if (this.map.tiles[rr][cc] === TILE.MINE) {
          this._detonateMine(cc, rr, ownerId, ownerLabel);
        }
      }
    }
  }

  // Anti-Tank Mine (TM-62) Detonation!
  _detonateMine(col, row, ownerId = null, ownerLabel = 'AT-MINE') {
    if (row < 0 || row >= this.gridH || col < 0 || col >= this.gridW) return;
    if (this.map.tiles[row][col] !== TILE.MINE) return;
    this.map.tiles[row][col] = TILE.EMPTY;
    this._recordTileChange(col, row);
    this.matchStats.barrels += 1;

    const x = col * TILE_SIZE + TILE_SIZE / 2;
    const y = row * TILE_SIZE + TILE_SIZE / 2;
    const blastR = 86;
    this._spawnExplosion(x, y, 1.75);
    this._spawnFlash(x, y, 96, '#ef4444', 0.28);
    this.renderer.stampScorch(x, y, 34);
    sound.fuelBarrelBoom();
    this.shake = Math.max(this.shake, 9);
    this._addPopup(x, y - 14, 'AT-MINE!', '#f87171', 12);

    for (const tk of this.tanks) {
      if (!tk.alive) continue;
      const d = Math.hypot(tk.x - x, tk.y - y);
      if (d <= blastR + tk.radius) {
        const dmg = (tk.team === 'red' || this.isCsMode) ? 150 : 34;
        this._damageTank(tk, dmg, ownerId || this.localNetId, ownerLabel || 'AT-MINE', 'rocket');
      }
    }
    const c0 = clamp(Math.floor((x - blastR * 0.65) / TILE_SIZE), 0, this.gridW - 1);
    const c1 = clamp(Math.floor((x + blastR * 0.65) / TILE_SIZE), 0, this.gridW - 1);
    const r0 = clamp(Math.floor((y - blastR * 0.65) / TILE_SIZE), 0, this.gridH - 1);
    const r1 = clamp(Math.floor((y + blastR * 0.65) / TILE_SIZE), 0, this.gridH - 1);
    for (let rr = r0; rr <= r1; rr++) {
      for (let cc = c0; cc <= c1; cc++) {
        if (this.activeBlueHqRingSet.has(`${cc},${rr}`)) continue;
        if (this.map.tiles[rr][cc] === TILE.BRICK) {
          this.map.tiles[rr][cc] = TILE.EMPTY;
          this.map.brickMask[rr][cc] = 0;
          this._recordTileChange(cc, rr);
        } else if (this.map.tiles[rr][cc] === TILE.FUEL) {
          this._detonateFuelBarrel(cc, rr, ownerId, ownerLabel);
        } else if (this.map.tiles[rr][cc] === TILE.MINE) {
          this._detonateMine(cc, rr, ownerId, ownerLabel);
        }
      }
    }
  }

  _damageHQ(hq, amount, attackerId) {
    hq.hp = Math.max(0, hq.hp - amount);
    hq.hitFlash = 1;
    this.shake = Math.max(this.shake, 7);
    this._spawnExplosion(hq.x + (Math.random() - 0.5) * 20, hq.y + (Math.random() - 0.5) * 20, 0.9);

    if (hq.team === 'blue' && this.mode !== 'demo') {
      this.damageFlash = Math.max(this.damageFlash, 0.85);
      sound.hqAlarm();
      this.cb.onBanner?.(t('baseUnderAttack'), '#ef4444');
    }

    if (hq.hp <= 0 && hq.alive) {
      hq.alive = false;
      this.shake = 16;
      this._spawnExplosion(hq.x, hq.y, 2.2);
      sound.explosion(2.0);
      if (this.isCsMode && attackerId) {
        const cur = this.cs.cash.get(attackerId) || 0;
        this.cs.cash.set(attackerId, cur + 500);
      }
    }
  }

  _damageTank(tank, dmg, attackerId, attackerLabel, weaponType) {
    if (!tank.alive) return;
    if (tank.shieldTimer > 0 || tank.spawnInvuln > 0) {
      this._spawnImpactSparks(tank.x, tank.y, '#38bdf8', 8);
      sound.steelRicochet();
      return;
    }

    tank.outOfCombatTimer = 0;
    let remaining = dmg;
    if (tank.shieldHp > 0) {
      const absorbed = Math.min(tank.shieldHp, remaining);
      tank.shieldHp -= absorbed;
      remaining -= absorbed;
      this._spawnImpactSparks(tank.x, tank.y, '#38bdf8', 7);
    }

    tank.hp -= remaining;
    this._spawnImpactSparks(tank.x, tank.y, weaponType === 'rail' ? '#22d3ee' : '#fbbf24', 8);

    if (tank.id === this.localNetId) {
      this.damageFlash = Math.max(this.damageFlash, 0.65);
      this.shake = Math.max(this.shake, 5);
    }

    if (tank.hp <= 0) {
      this._killTank(tank, attackerId, attackerLabel);
    } else {
      sound.steelRicochet();
    }
  }

  _killTank(tank, attackerId, attackerLabel) {
    tank.alive = false;
    tank.hp = 0;
    const scale = tank.isBoss ? 2.4 : 1.25;
    this._spawnExplosion(tank.x, tank.y, scale);
    this.renderer.stampScorch(tank.x, tank.y, tank.isBoss ? 44 : 26);
    sound.explosion(scale);
    this.shake = Math.max(this.shake, tank.isBoss ? 15 : 7);

    this.wrecks.push({
      x: tank.x,
      y: tank.y,
      bodyAngle: tank.bodyAngle,
      turretAngle: tank.turretAngle,
      radius: tank.radius,
      vehicleType: tank.vehicleType,
      hullStyle: tank.hullStyle || 'ru_mbt',
      isBoss: tank.isBoss,
      life: 5.2,
      smokeTimer: 0.1
    });

    if (this.isCsMode) {
      if (attackerId) {
        const cur = this.cs.cash.get(attackerId) || 0;
        this.cs.cash.set(attackerId, cur + 300);
      }
      this._addPopup(tank.x, tank.y - 12, '+$300', '#4ade80', 13);
      const entry = {
        killer: attackerLabel || 'TANK',
        victim: tank.label || 'TANK',
        killerTeam: tank.team === 'blue' ? 'red' : 'blue',
        time: 5
      };
      this.killfeed.unshift(entry);
      this.killfeed = this.killfeed.slice(0, 4);
      this.cb.onKillfeed?.(this.killfeed);
    } else if (tank.team === 'red') {
      this.enemiesKilled += 1;
      this.matchStats.kills += 1;

      // Rolling Kill-Streak Combo System (x2..x5 multiplier + 5X FREE UAV / 10X FREE MISSILE!)
      let comboMult = 1;
      if (this.mode !== 'demo') {
        this.comboCount += 1;
        this.comboTimer = 6.5;
        this.killStreak += 1;
        if (this.comboCount > this.bestCombo) this.bestCombo = this.comboCount;
        comboMult = Math.min(2.5, 1 + (Math.min(5, this.comboCount) - 1) * 0.25);
        if (this.comboCount >= 2) {
          sound.comboChime?.(this.comboCount);
        }
      }

      const gold = Math.round((tank.goldVal || 35) * comboMult);
      const cpGain = Math.round((tank.cpVal || 25) * comboMult);
      this.matchGoldEarned += gold;
      if (this.hasTacticalCommands) {
        this.cp = Math.min(999, this.cp + cpGain);
        const comboPrefix = this.comboCount >= 2 ? `x${this.comboCount} ` : '';
        this._addPopup(tank.x, tank.y - 10, `${comboPrefix}+${cpGain}⚡ +${gold}◈`, this.comboCount >= 3 ? '#fb923c' : '#fde047', tank.isBoss ? 16 : (this.comboCount >= 3 ? 13 : 11));
      } else {
        this._addPopup(tank.x, tank.y - 10, `+${gold} G`, '#fde047', tank.isBoss ? 16 : 12);
      }

      // Auto-Reward Kill-Streak Support Strikes (5X -> Free Strike UAV, 10X -> Free Tactical Missile!)
      if (this.mode !== 'demo' && this.hasTacticalCommands && this.killStreak > 0 && this.killStreak % 5 === 0) {
        const p1 = this.tanks.find((tk) => tk.id === this.localNetId && tk.alive) || this.hqs[0];
        const ars = this.getArsenal(this.activeNation);
        if (this.killStreak % 10 === 0) {
          const tgt = this._pickAutoBallisticTarget();
          this.ballisticStrikes.push({
            id: this.nextId++,
            tx: clamp(tgt.x, 40, this.worldW - 40),
            ty: clamp(tgt.y, 40, this.worldH - 40),
            radius: ars.missile.radius,
            damage: ars.missile.damage,
            profile: ars.missile.profile,
            label: `${ars.missile.shortTag} 10X`,
            timer: Math.max(1.1, ars.missile.delay * 0.75),
            totalTime: Math.max(1.1, ars.missile.delay * 0.75),
            whistlePlayed: false
          });
          sound.samLaunch();
          this.cb.onBanner?.(`${this.killStreak}X ${t('streakMissile')}`, '#ef4444');
        } else if (p1) {
          this._launchNationUav(p1.x, p1.y, 'blue', { ...ars.uav, count: 2, loiterShots: 0 }, p1.id);
          sound.droneBuzz();
          this.cb.onBanner?.(`${this.killStreak}X ${t('streakUav')}`, '#38bdf8');
        }
      }

      if (tank.isPowerCarrier || tank.isBoss || Math.random() < 0.18) {
        this._spawnPowerup(tank.x, tank.y);
      }
    } else if (tank.id === this.localNetId) {
      this.killStreak = 0;
      this.comboCount = 0;
      this.comboTimer = 0;
    }

    this._emitEvent({
      type: 'kill',
      x: tank.x,
      y: tank.y,
      scale,
      victimId: tank.id,
      killerLabel: attackerLabel,
      victimLabel: tank.label,
      victimTeam: tank.team
    });
  }

  _spawnPowerup(x, y) {
    const kinds = ['star', 'shovel', 'clock', 'grenade', 'shield', 'repair', 'gold'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    this.powerups.push({
      id: this.nextId++,
      x: clamp(x, 48, this.worldW - 48),
      y: clamp(y, 48, this.worldH - 96),
      kind,
      dropZ: 92,
      swayPhase: Math.random() * Math.PI * 2,
      life: 17
    });
  }

  _updatePowerups(dt) {
    for (const p of this.powerups) {
      if (p.dropZ > 0) {
        p.dropZ = Math.max(0, p.dropZ - 54 * dt);
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) continue;

      for (const tank of this.tanks) {
        if (!tank.alive || !tank.isPlayer) continue;
        if (Math.hypot(tank.x - p.x, tank.y - p.y) < tank.radius + 16) {
          p.life = 0;
          this._applyPowerup(tank, p.kind);
          break;
        }
      }
    }
    this.powerups = this.powerups.filter((p) => p.life > 0);
  }

  _applyPowerup(tank, kind) {
    sound.powerup();
    if (kind === 'star') {
      tank.weaponTier = Math.min(4, (tank.weaponTier || 1) + 1);
      const stats = computePlayerStats(tank.tankClass, this.saveData.upgrades, tank.weaponTier, null, tank.nationId);
      tank.damage = stats.damage;
      tank.reload = stats.reload;
      tank.bulletSpeed = stats.bulletSpeed;
      tank.pierceSteel = stats.pierceSteel;
      this._addPopup(tank.x, tank.y - 16, `★ TIER ${tank.weaponTier}`, '#fde047', 14);
      this.cb.onBanner?.(t('weaponUp'), '#eab308');
    } else if (kind === 'shovel') {
      this.fortifyBlueHQ(25);
    } else if (kind === 'clock') {
      this.empFreezeTimer = 10;
      this.cb.onBanner?.(t('empFreeze'), '#38bdf8');
    } else if (kind === 'grenade') {
      this.cb.onBanner?.(t('airstrike'), '#ef4444');
      this.shake = 12;
      for (const e of this.tanks) {
        if (!e.alive || e.team !== 'red') continue;
        if (e.isBoss) this._damageTank(e, 260, tank.id, tank.label, 'rocket');
        else this._killTank(e, tank.id, tank.label);
      }
    } else if (kind === 'shield') {
      tank.shieldTimer = 12;
      this.cb.onBanner?.(t('shieldOn'), '#38bdf8');
    } else if (kind === 'repair') {
      tank.hp = Math.min(tank.maxHp, tank.hp + Math.round(tank.maxHp * 0.65));
      const hq = this.hqs.find((h) => h.team === 'blue' && h.alive);
      if (hq) hq.hp = Math.min(hq.maxHp, hq.hp + Math.round(hq.maxHp * 0.35));
      this._addPopup(tank.x, tank.y - 16, '+HP', '#4ade80', 14);
      this.cb.onBanner?.(t('repaired'), '#22c55e');
    } else if (kind === 'gold') {
      this.matchGoldEarned += 150;
      if (this.hasTacticalCommands) this.cp = Math.min(999, this.cp + 60);
      this._addPopup(tank.x, tank.y - 16, '+150◈ +60⚡', '#fde047', 13);
    } else if (kind === 'loot_gold') {
      this.matchGoldEarned += 180;
      if (this.hasTacticalCommands) this.cp = Math.min(999, this.cp + 85);
      this._addPopup(tank.x, tank.y - 18, '+180◈ +85⚡', '#fde047', 14);
      this.cb.onBanner?.(t('lootCrateFound'), '#f59e0b');
    }
  }

  // ---------------- Wave Spawner, Multi-Echelon Operations & Endless Escalation ----------------
  _updateCampaignSpawner(dt) {
    // Handle World Map multi-echelon tactical breather (time to repair, reposition, deploy SAM/AA!)
    if (this.echelonBreakTimer > 0) {
      this.echelonBreakTimer -= dt;
      if (this.echelonBreakTimer <= 0 && this.missionEchelons.length > 0) {
        this.currentEchelon += 1;
        this.enemyQueue = this.missionEchelons.shift();
        this.spawnTimer = 1.2;
        this.cb.onBanner?.(`${t('echelonLabel')} ${this.currentEchelon}/${this.totalEchelons}`, '#e5a024');
        this._pushHud(true);
      }
      return;
    }

    // Handle Endless Strategy inter-wave breather
    if (this.isEndlessMode && this.endlessBreakTimer > 0) {
      this.endlessBreakTimer -= dt;
      if (this.endlessBreakTimer <= 0) {
        this._queueEndlessWave(this.endlessWave + 1);
      }
      return;
    }

    const diffDef = getDifficultyDef(this.difficulty);
    const adapt = this._getLiveAdaptiveProfile();

    for (const sp of this.spawnTelegraphs) {
      sp.timer -= dt;
      if (sp.timer <= 0) {
        sp.done = true;
        const promotedType = this.mode === 'demo' ? sp.enemyType : this._promoteEnemyType(sp.enemyType, adapt.promoteChance);
        const base = ENEMY_TYPES[promotedType] || ENEMY_TYPES.scout;
        const scale = this.mode === 'demo'
          ? 1
          : this.isEndlessMode
            ? (1 + (this.endlessWave - 1) * 0.11)
            : (this.levelConfig?.enemyScale || 1);
        const hpMult = this.mode === 'demo' ? 1 : ((diffDef.enemyHpMult || 1) * adapt.hpMult);
        const dmgMult = this.mode === 'demo' ? 1 : ((diffDef.enemyDmgMult || 1) * adapt.dmgMult);
        const aggro = this.mode === 'demo' ? 1 : (Math.sqrt(diffDef.aiAggro || 1) * adapt.reloadDiv);
        const stats = {
          ...base,
          hp: Math.round(base.hp * scale * hpMult),
          damage: Math.round(base.damage * (0.9 + scale * 0.1) * dmgMult),
          reload: Math.max(0.38, base.reload / aggro),
          gold: Math.round((base.gold || 35) * (this.mode === 'demo' ? 1 : adapt.bountyMult))
        };
        const spawned = this._spawnTank({
          x: sp.x,
          y: sp.y,
          bodyAngle: Math.PI / 2,
          turretAngle: Math.PI / 2,
          team: 'red',
          isPlayer: false,
          isBot: true,
          isBoss: Boolean(base.isBoss),
          isPowerCarrier: sp.isPowerCarrier,
          enemyType: promotedType,
          stats,
          label: base.isBoss ? 'GOLIATH BOSS' : (adapt.eliteShield > 0 && (promotedType === 'heavy' || promotedType === 'rocket') ? 'ELITE' : (base.vehicleType === 'mlrs' ? 'MLRS' : ''))
        });
        if (this.mode !== 'demo' && adapt.eliteShield > 0 && (base.isBoss || promotedType === 'heavy' || promotedType === 'assault' || promotedType === 'rocket')) {
          spawned.shieldHp = base.isBoss ? adapt.eliteShield * 2 : adapt.eliteShield;
        }
        this._spawnImpactSparks(sp.x, sp.y, base.isBoss ? '#ef4444' : '#d99a2a', 14);
        if (base.isBoss) {
          sound.bossSiren();
          this.cb.onBanner?.(t('bossIncoming'), '#ef4444');
        }
      }
    }
    this.spawnTelegraphs = this.spawnTelegraphs.filter((sp) => !sp.done);

    if (this.enemyQueue.length === 0) {
      if (this.mode === 'demo') {
        this.enemyQueue = ['bmp', 'assault', 'rocket', 'heavy', 'fast', 'assault'];
      }
      return;
    }

    const activeEnemies = this.tanks.filter((tk) => tk.alive && tk.team === 'red').length + this.spawnTelegraphs.length;
    const rawCap = this.mode === 'demo'
      ? 4
      : this.isEndlessMode
        ? Math.min(7, 3 + Math.floor(this.endlessWave / 2))
        : (this.levelConfig?.maxActiveEnemies || 4);
    const cap = this.mode === 'demo'
      ? 4
      : Math.min(diffDef.maxActiveCap || 5, Math.max(2, rawCap + (diffDef.maxActiveOffset || 0)));
    if (activeEnemies >= cap) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const nextType = this.enemyQueue.shift();
      const idx = Math.floor(Math.random() * ENEMY_SPAWNS_CAMPAIGN.length);
      const [sc, sr] = nextType === 'boss' ? ENEMY_SPAWNS_CAMPAIGN[1] : ENEMY_SPAWNS_CAMPAIGN[idx];
      const pos = tileCenter(sc, sr);
      this.spawnTelegraphs.push({
        x: pos.x,
        y: pos.y,
        enemyType: nextType,
        isBoss: nextType === 'boss',
        isPowerCarrier: nextType !== 'boss' && (this.enemyQueue.length % 4 === 1),
        timer: nextType === 'boss' ? 1.8 : 1.05,
        done: false
      });
      const baseInterval = this.mode === 'demo'
        ? 2.6
        : this.isEndlessMode
          ? Math.max(1.5, 3.0 - this.endlessWave * 0.08)
          : (this.levelConfig?.spawnInterval || 2.8);
      this.spawnTimer = baseInterval * (this.mode === 'demo' ? 1 : (diffDef.spawnMult || 1));
    }
  }

  _updateCsPhases(dt) {
    if (this.cs.phase === 'buy') {
      this.cs.phaseTimer -= dt;
      if (this.cs.phaseTimer <= 0) {
        this.cs.phase = 'combat';
        // Launch any purchased tactical UAVs when combat starts!
        for (const member of this.cs.roster) {
          const gear = this.cs.gear.get(member.id);
          if (gear?.cs_uav) {
            delete gear.cs_uav;
            const tk = this.tanks.find((x) => x.id === member.id && x.alive);
            if (tk) {
              const ars = this.getArsenal(member.nation || 'ru');
              this._launchNationUav(tk.x, tk.y, tk.team, ars.uav, tk.id);
              sound.droneBuzz();
            }
          }
        }
        this.cb.onBuyPhaseChange?.(false, 0);
        this.cb.onBanner?.(`${t('round')} ${this.cs.round} — FIGHT!`, '#e5a024');
      }
    } else if (this.cs.phase === 'combat') {
      this.cs.roundTimer -= dt;
      const blueAlive = this.tanks.some((tk) => tk.alive && tk.team === 'blue');
      const redAlive = this.tanks.some((tk) => tk.alive && tk.team === 'red');
      const blueHq = this.hqs.find((h) => h.team === 'blue');
      const redHq = this.hqs.find((h) => h.team === 'red');

      let roundWinner = null;
      if (!redHq?.alive || !redAlive) roundWinner = 'blue';
      else if (!blueHq?.alive || !blueAlive) roundWinner = 'red';
      else if (this.cs.roundTimer <= 0) {
        const bScore = (blueHq?.hp || 0) + this.tanks.filter((tk) => tk.alive && tk.team === 'blue').length * 100;
        const rScore = (redHq?.hp || 0) + this.tanks.filter((tk) => tk.alive && tk.team === 'red').length * 100;
        roundWinner = bScore >= rScore ? 'blue' : 'red';
      }

      if (roundWinner) {
        this._finishCsRound(roundWinner);
      }
    } else if (this.cs.phase === 'round_end') {
      this.cs.phaseTimer -= dt;
      if (this.cs.phaseTimer <= 0) {
        if (this.cs.scoreBlue >= this.cs.roundsToWin || this.cs.scoreRed >= this.cs.roundsToWin) {
          this._finishMatch({
            victory: this.cs.scoreBlue >= this.cs.roundsToWin,
            reason: this.cs.scoreBlue >= this.cs.roundsToWin ? 'cs_blue' : 'cs_red',
            stars: this.cs.scoreBlue >= this.cs.roundsToWin ? 3 : 0,
            goldEarned: this.cs.scoreBlue >= this.cs.roundsToWin ? 450 : 180
          });
        } else {
          this.cs.round += 1;
          this._startCsRound();
        }
      }
    }
  }

  _finishCsRound(winner) {
    this.cs.phase = 'round_end';
    this.cs.phaseTimer = 3.2;
    if (winner === 'blue') this.cs.scoreBlue += 1;
    else this.cs.scoreRed += 1;

    for (const member of this.cs.roster) {
      const bonus = member.team === winner ? 1200 : 750;
      this.cs.cash.set(member.id, (this.cs.cash.get(member.id) || 0) + bonus);
      const aliveTank = this.tanks.find((tk) => tk.id === member.id && tk.alive);
      if (!aliveTank) {
        this.cs.gear.set(member.id, {});
      }
    }

    const msg = winner === 'blue' ? t('roundBlueWin') : t('roundRedWin');
    this.cb.onBanner?.(msg, winner === 'blue' ? '#38bdf8' : '#ef4444');
    sound.fanfare(winner === 'blue');
    this._emitEvent({ type: 'cs_round_end', winner, scoreBlue: this.cs.scoreBlue, scoreRed: this.cs.scoreRed });
    this._pushHud(true);
  }

  // ---------------- Smart Tactical Combined-Arms Bot AI ----------------
  _computeBotInput(tank, dt) {
    tank.aiDecisionTimer -= dt;
    tank.aiStuckTimer += dt;

    let target = null;
    let bestScore = Infinity;

    for (const other of this.tanks) {
      if (!other.alive || other.team === tank.team) continue;
      const d = Math.hypot(other.x - tank.x, other.y - tank.y);
      const oc = clamp(Math.floor(other.x / TILE_SIZE), 0, this.gridW - 1);
      const or = clamp(Math.floor(other.y / TILE_SIZE), 0, this.gridH - 1);
      const inSmoke = this._isInFriendlySmoke(other) && d > 48;
      const hidden = (this.map.tiles[or][oc] === TILE.BUSH && d > 135) || inSmoke;
      if (hidden) continue;
      if (d < bestScore) {
        bestScore = d;
        target = { x: other.x, y: other.y, isTank: true };
      }
    }

    // Enemy armor also prioritizes destroying allied S-300 / 30mm Bunkers!
    if (tank.team === 'red') {
      for (const st of this.structures) {
        if (!st.alive) continue;
        const d = Math.hypot(st.x - tank.x, st.y - tank.y);
        if (d < bestScore * 0.92) {
          bestScore = d;
          target = { x: st.x, y: st.y, isTank: true };
        }
      }
    }

    const enemyHq = this.hqs.find((h) => h.team !== tank.team && h.alive);
    if (enemyHq) {
      const dHq = Math.hypot(enemyHq.x - tank.x, enemyHq.y - tank.y);
      // In Breakthrough, red garrison units guard their line instead of abandoning fortifications!
      const allowHqRush = !(this.isBreakthroughMode && tank.team === 'red' && tank.isGarrison);
      if (allowHqRush && (!target || dHq < bestScore * 0.85 || (!this.isCsMode && Math.random() < 0.02))) {
        target = { x: enemyHq.x, y: enemyHq.y, isTank: false };
      }
    }

    // In Breakthrough, red garrison defenders hold their line until a player tank approaches within 440px!
    if (this.isBreakthroughMode && tank.team === 'red' && tank.isGarrison && (!target || bestScore > 440)) {
      if (Math.abs(tank.y - (tank.guardY || tank.y)) > 75) {
        return { dx: 0, dy: Math.sign((tank.guardY || tank.y) - tank.y), fire: false, aimAngle: Math.PI / 2 };
      }
      return { dx: 0, dy: 0, fire: false, aimAngle: Math.PI / 2 };
    }

    // Allied reinforcement bots advance into midfield or capture depots instead of loitering beside Blue HQ!
    if (tank.team === 'blue' && !target && !this.isCsMode) {
      const unownedDepot = this.depots.find((d) => d.owner !== 'blue');
      if (unownedDepot) {
        target = { x: unownedDepot.x, y: unownedDepot.y, isTank: false, isPatrol: true };
      } else {
        target = { x: this.worldW * (0.28 + ((tank.id.charCodeAt(tank.id.length - 1) % 3) * 0.22)), y: Math.max(4 * TILE_SIZE, this.forwardSpawnY - 180), isTank: false, isPatrol: true };
      }
    }

    if (tank.aiStuckTimer >= 0.42) {
      const moved = Math.hypot(tank.x - tank.aiLastPos.x, tank.y - tank.aiLastPos.y);
      tank.aiLastPos = { x: tank.x, y: tank.y };
      tank.aiStuckTimer = 0;
      if (moved < 7) tank.aiDecisionTimer = 0;
    }

    if (tank.aiDecisionTimer <= 0) {
      tank.aiDecisionTimer = 0.55 + Math.random() * 0.75;
      const dirs = [
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: -1 }
      ];
      let chosen = tank.aiDir;
      let bestDirScore = -Infinity;

      for (const d of dirs) {
        const probeX = tank.x + d.x * 26;
        const probeY = tank.y + d.y * 26;
        const blocked = this._collidesSolid(probeX, probeY, tank.radius - 1, tank.id);
        let score = blocked ? -50 : 10;
        // Keep allied reinforcement tanks out of the Blue HQ ring zone unless intercepting
        if (tank.team === 'blue' && !this.isCsMode && probeY > 16.5 * TILE_SIZE && Math.abs(probeX - 13 * TILE_SIZE) < 110) {
          score -= 35;
        }
        if (target) {
          const toX = target.x - tank.x;
          const toY = target.y - tank.y;
          const dot = (toX * d.x + toY * d.y) / (Math.hypot(toX, toY) + 1);
          score += dot * 26;
        }
        score += Math.random() * 14;
        if (score > bestDirScore) {
          bestDirScore = score;
          chosen = d;
        }
      }
      tank.aiDir = chosen;
    }

    let aimAngle = Math.atan2(tank.aiDir.y, tank.aiDir.x);
    let fire = false;

    if (target && !target.isPatrol) {
      const dx = target.x - tank.x;
      const dy = target.y - tank.y;
      const dist = Math.hypot(dx, dy);
      const angleToTarget = Math.atan2(dy, dx);

      const los = this._checkLineOfSight(tank.x, tank.y, target.x, target.y, tank.team);
      if (los === 'friendly_hq') {
        fire = false;
      } else if (los === 'clear' && dist < 440) {
        aimAngle = angleToTarget;
        fire = true;
      } else if (los === 'brick' && dist < 260) {
        aimAngle = angleToTarget;
        fire = Math.random() < 0.7;
      } else if (los === 'steel' && tank.pierceSteel && dist < 250) {
        aimAngle = angleToTarget;
        fire = Math.random() < 0.6;
      }
    }

    if (!fire && Math.random() < 0.08) {
      const fc = clamp(Math.floor((tank.x + tank.aiDir.x * 24) / TILE_SIZE), 0, this.gridW - 1);
      const fr = clamp(Math.floor((tank.y + tank.aiDir.y * 24) / TILE_SIZE), 0, this.gridH - 1);
      const isFriendlyRing = tank.team === 'blue' && !this.isCsMode && this.activeBlueHqRingSet.has(`${fc},${fr}`);
      const raySafe = this._checkLineOfSight(
        tank.x, tank.y,
        tank.x + tank.aiDir.x * 160, tank.y + tank.aiDir.y * 160,
        tank.team
      ) !== 'friendly_hq';
      if (this.map.tiles[fr][fc] === TILE.BRICK && !isFriendlyRing && raySafe) {
        fire = true;
      }
    }

    // Final hard safety lock: allied AI bots NEVER fire a shell whose line intersects friendly HQ!
    if (fire && tank.team === 'blue' && !this.isCsMode) {
      const checkX = tank.x + Math.cos(aimAngle) * 280;
      const checkY = tank.y + Math.sin(aimAngle) * 280;
      if (this._checkLineOfSight(tank.x, tank.y, checkX, checkY, 'blue') === 'friendly_hq') {
        fire = false;
      }
    }

    return { dx: tank.aiDir.x, dy: tank.aiDir.y, fire, aimAngle };
  }

  _checkLineOfSight(x0, y0, x1, y1, ownTeam = null) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.floor(dist / 14));
    let sawBrick = false;
    for (let i = 1; i <= steps; i++) {
      const f = i / steps;
      const px = x0 + (x1 - x0) * f;
      const py = y0 + (y1 - y0) * f;
      if (px < 0 || px >= this.worldW || py < 0 || py >= this.worldH) break;
      const c = clamp(Math.floor(px / TILE_SIZE), 0, this.gridW - 1);
      const r = clamp(Math.floor(py / TILE_SIZE), 0, this.gridH - 1);
      const tile = this.map.tiles[r][c];
      if (ownTeam === 'blue' && (tile === TILE.HQ_BLUE || (!this.isCsMode && this.activeBlueHqRingSet.has(`${c},${r}`)))) {
        return 'friendly_hq';
      }
      if (ownTeam === 'red' && tile === TILE.HQ_RED) {
        return 'friendly_hq';
      }
      if (tile === TILE.STEEL) return 'steel';
      if (tile === TILE.BRICK && this.map.brickMask[r][c] > 0) sawBrick = true;
    }
    return sawBrick ? 'brick' : 'clear';
  }

  _handleRespawnsAndCleanup(dt) {
    for (const tank of this.tanks) {
      if (tank.alive) continue;
      if (!this.isCsMode && tank.isPlayer && tank.lives > 1) {
        tank.respawnTimer = (tank.respawnTimer ?? 1.6) - dt;
        if (tank.respawnTimer <= 0) {
          tank.lives -= 1;
          tank.respawnTimer = undefined;
          const spCoords = PLAYER_SPAWNS_COOP[tank.playerSlot % PLAYER_SPAWNS_COOP.length];
          const sp = this.isBreakthroughMode
            ? { x: spCoords[0] * TILE_SIZE, y: this.forwardSpawnY }
            : tileCenter(spCoords[0], spCoords[1]);
          tank.x = sp.x;
          tank.y = sp.y;
          tank.hp = tank.maxHp;
          tank.alive = true;
          tank.spawnInvuln = 3.0;
          tank.shieldTimer = 3.0;
          tank.bodyAngle = -Math.PI / 2;
          tank.turretAngle = -Math.PI / 2;
          this._spawnImpactSparks(tank.x, tank.y, '#38bdf8', 14);
        }
      } else if (this.mode === 'demo' && tank.team === 'blue') {
        tank.respawnTimer = (tank.respawnTimer ?? 2.0) - dt;
        if (tank.respawnTimer <= 0) {
          tank.respawnTimer = undefined;
          const sp = tileCenter(PLAYER_SPAWNS_COOP[Math.floor(Math.random() * 4)][0], 18);
          tank.x = sp.x;
          tank.y = sp.y;
          tank.hp = tank.maxHp;
          tank.alive = true;
        }
      }
    }

    this.tanks = this.tanks.filter((tk) => tk.alive || tk.isPlayer || this.mode === 'demo');
  }

  _checkWinLoss() {
    if (this.mode === 'demo') {
      const hq = this.hqs[0];
      if (hq && !hq.alive) {
        hq.alive = true;
        hq.hp = hq.maxHp;
      }
      // Keep demo national SAM alive so user always sees active air defense!
      if (!this.structures.some((s) => s.alive && s.kind === 'sam')) {
        this._deployStructure('sam', 8.5 * TILE_SIZE, 16.5 * TILE_SIZE, this.activeNation);
      }
      return;
    }
    if (this.isCsMode) return;

    const blueHq = this.hqs.find((h) => h.team === 'blue');
    if (blueHq && !blueHq.alive) {
      this._finishMatch({
        victory: false,
        reason: 'hq',
        stars: 0,
        kills: this.enemiesKilled,
        endlessWave: this.isEndlessMode ? this.endlessWave : undefined,
        goldEarned: Math.round(this.matchGoldEarned * (this.isEndlessMode ? 1 : 0.5))
      });
      return;
    }

    const anyPlayerRemaining = this.tanks.some((tk) => tk.isPlayer && (tk.alive || tk.lives > 1));
    if (!anyPlayerRemaining) {
      this._finishMatch({
        victory: false,
        reason: 'tanks',
        stars: 0,
        kills: this.enemiesKilled,
        endlessWave: this.isEndlessMode ? this.endlessWave : undefined,
        goldEarned: Math.round(this.matchGoldEarned * (this.isEndlessMode ? 1 : 0.5))
      });
      return;
    }

    // Forward Breakthrough Victory: destroy the Enemy Command Citadel HQ at top of the front!
    if (this.isBreakthroughMode) {
      const redHq = this.hqs.find((h) => h.team === 'red');
      if (redHq && !redHq.alive) {
        const diffMult = getDifficultyDef(this.difficulty).rewardMult || 1;
        const rankGoldMult = 1 + (getRankInfo(this.saveData?.rankXp || 0).goldBonus || 0);
        const hqPct = blueHq ? blueHq.hp / blueHq.maxHp : 1;
        const stars = hqPct >= 0.85 ? 3 : hqPct >= 0.45 ? 2 : 1;
        const hqBonus = Math.round(hqPct * 190);
        const totalGold = Math.round(((this.levelConfig?.baseReward || 420) + this.matchGoldEarned + hqBonus) * diffMult * rankGoldMult);
        this.matchStats.sectors += 1;
        this._finishMatch({
          victory: true,
          reason: 'breakthrough_captured',
          stars,
          hqBonus,
          kills: this.enemiesKilled,
          breakthroughSector: this.breakthroughSector,
          goldEarned: totalGold
        });
      }
      return;
    }

    const enemiesLeft = this.enemyQueue.length
      + this.spawnTelegraphs.length
      + this.tanks.filter((tk) => tk.alive && tk.team === 'red').length
      + this.drones.filter((d) => d.team === 'red').length;

    if (enemiesLeft === 0) {
      if (this.isEndlessMode) {
        if (this.endlessBreakTimer <= 0) {
          this.endlessBreakTimer = 4.0;
          const diffMult = getDifficultyDef(this.difficulty).rewardMult || 1;
          const waveBonus = Math.round((115 + this.endlessWave * 48) * diffMult);
          this.matchGoldEarned += waveBonus;
          this.cp = Math.min(999, this.cp + 65);
          if (blueHq) blueHq.hp = Math.min(blueHq.maxHp, blueHq.hp + Math.round(blueHq.maxHp * 0.15));
          sound.fanfare(true);
          this.cb.onBanner?.(`${t('alertWaveClear')} (+${waveBonus} +65 CP)`, '#4ade80');
          if (!this.isLan) this.openPowerDraft();
        }
        return;
      }

      // Multi-echelon World Map operation: advance to next echelon + offer 1-of-3 Power Draft!
      if (this.missionEchelons.length > 0) {
        if (this.echelonBreakTimer <= 0) {
          this.echelonBreakTimer = 4.5;
          this.cp = Math.min(999, this.cp + 70);
          if (blueHq) blueHq.hp = Math.min(blueHq.maxHp, blueHq.hp + Math.round(blueHq.maxHp * 0.16));
          sound.depotCaptured?.();
          this.cb.onBanner?.(`${t('echelonCleared')} ${this.currentEchelon}/${this.totalEchelons} (+70 CP)`, '#4ade80');
          this._pushHud(true);
          if (!this.isLan) this.openPowerDraft();
        }
        return;
      }

      const diffMult = getDifficultyDef(this.difficulty).rewardMult || 1;
      const rankGoldMult = 1 + (getRankInfo(this.saveData?.rankXp || 0).goldBonus || 0);
      const hqPct = blueHq ? blueHq.hp / blueHq.maxHp : 1;
      const stars = hqPct >= 0.85 ? 3 : hqPct >= 0.45 ? 2 : 1;
      const hqBonus = Math.round(hqPct * 160);
      const totalGold = Math.round(((this.levelConfig?.baseReward || 220) + this.matchGoldEarned + hqBonus) * diffMult * rankGoldMult);
      this._finishMatch({
        victory: true,
        reason: 'cleared',
        stars,
        hqBonus,
        kills: this.enemiesKilled,
        goldEarned: totalGold
      });
    }
  }

  _finishMatch(summary) {
    if (this.matchEnded) return;
    this.matchEnded = true;
    this.draftOpen = false;
    this.targetingMode = null;
    sound.setEngineThrottle(0);
    sound.fanfare(summary.victory);
    const diffXpMult = this.difficulty === 'marshal' ? 1.75 : this.difficulty === 'general' ? 1.35 : 1.0;
    const xpEarned = Math.round((
      (summary.kills || this.enemiesKilled || 0) * 18
      + (this.matchStats.airKills || 0) * 28
      + (this.matchStats.sectors || 0) * 95
      + (this.bestCombo >= 3 ? this.bestCombo * 14 : 0)
      + (summary.victory ? 180 : 50)
    ) * diffXpMult);
    this._emitEvent({ type: 'match_end', summary });
    this._pushHud(true);
    const opName = this.isCsMode
      ? (this.cs?.mapDef?.name || null)
      : (this.levelConfig?.name || null);
    this.cb.onMatchEnd?.({
      ...summary,
      mode: this.mode,
      difficulty: this.difficulty,
      marshalWin: Boolean(summary.victory && this.difficulty === 'marshal'),
      bestCombo: this.bestCombo,
      levelId: this.levelConfig?.id || 1,
      regionId: this.activeRegionId,
      opName,
      breakthroughSector: this.isBreakthroughMode ? this.breakthroughSector : undefined,
      activePerksCount: this.activePerks.length,
      xpEarned,
      matchStats: { ...this.matchStats },
      canRevive: !summary.victory && !this.isLan && !this.isCsMode && this.reviveAvailable
    });
  }

  // ---------------- VFX & Particle Simulation ----------------
  _spawnFlash(x, y, radius = 48, color = '#fbbf24', life = 0.14) {
    this.flashes.push({ x, y, radius, color, life, maxLife: life });
    if (this.flashes.length > 24) this.flashes.shift();
  }

  _spawnExplosion(x, y, scale = 1) {
    this._spawnFlash(x, y, 42 * scale, '#fb923c', 0.18 + scale * 0.05);
    this.particles.push({
      kind: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      size: 6 * scale,
      expand: 30 * scale,
      color: '#fbbf24',
      life: 0.28,
      maxLife: 0.28
    });

    const fireColors = ['#ffffff', '#fef08a', '#fb923c', '#ef4444'];
    const count = Math.round(10 * scale);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (20 + Math.random() * 85) * scale;
      this.particles.push({
        kind: 'fire',
        x: x + (Math.random() - 0.5) * 8 * scale,
        y: y + (Math.random() - 0.5) * 8 * scale,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: (5 + Math.random() * 8) * scale,
        grow: 0.5,
        color: fireColors[i % fireColors.length],
        life: 0.25 + Math.random() * 0.28,
        maxLife: 0.53
      });
    }

    for (let i = 0; i < Math.round(7 * scale); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (12 + Math.random() * 45) * scale;
      this.particles.push({
        kind: 'smoke',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 12,
        size: (7 + Math.random() * 7) * scale,
        grow: 1.5,
        color: 'rgba(26, 26, 28, 0.65)',
        life: 0.65 + Math.random() * 0.5,
        maxLife: 1.15
      });
    }

    this._spawnImpactSparks(x, y, '#fde047', Math.round(10 * scale));
  }

  _spawnImpactSparks(x, y, color = '#fde047', count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 170;
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 1.8,
        color,
        life: 0.16 + Math.random() * 0.16,
        maxLife: 0.32
      });
    }
  }

  _spawnBrickDebris(x, y, brickColor) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 110;
      this.particles.push({
        kind: 'chunk',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 3.5,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 16,
        color: i % 2 === 0 ? brickColor : '#452016',
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6
      });
    }
  }

  _addPopup(x, y, text, color = '#fde047', size = 13) {
    this.popups.push({ x, y, text, color, size, life: 1.05, maxLife: 1.05 });
  }

  _updateVfx(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.93;
      p.vy *= 0.93;
      if (p.vrot) p.rot = (p.rot || 0) + p.vrot * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.particles.length > 420) {
      this.particles.splice(0, this.particles.length - 420);
    }

    for (const w of this.wrecks) {
      w.life -= dt;
      w.smokeTimer -= dt;
      if (w.smokeTimer <= 0 && w.life > 0.6) {
        w.smokeTimer = 0.22;
        this.particles.push({
          kind: 'smoke',
          x: w.x + (Math.random() - 0.5) * 10,
          y: w.y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 12,
          vy: -20 - Math.random() * 15,
          size: 5 + Math.random() * 4,
          grow: 1.4,
          color: 'rgba(20,20,22,0.58)',
          life: 0.85,
          maxLife: 0.85
        });
      }
    }
    this.wrecks = this.wrecks.filter((w) => w.life > 0);

    for (const fl of this.flashes) fl.life -= dt;
    this.flashes = this.flashes.filter((f) => f.life > 0);

    for (const tr of this.aaTracers) tr.life -= dt;
    this.aaTracers = this.aaTracers.filter((tr) => tr.life > 0);

    for (const pop of this.popups) {
      pop.life -= dt;
      pop.y -= 28 * dt;
    }
    this.popups = this.popups.filter((pop) => pop.life > 0);

    if (this.killfeed.length > 0) {
      for (const k of this.killfeed) k.time -= dt;
      const before = this.killfeed.length;
      this.killfeed = this.killfeed.filter((k) => k.time > 0);
      if (this.killfeed.length !== before) this.cb.onKillfeed?.(this.killfeed);
    }
  }

  // ---------------- LAN Multiplayer Sync (Host & Client) ----------------
  _recordTileChange(c, r) {
    if (!this.isLan || !this.isLanHost) return;
    this._tileChanges.push([c, r, this.map.tiles[r][c], this.map.brickMask[r][c], this.map.steelHp[r][c]]);
  }

  _emitEvent(ev) {
    if (!this.isLan || !this.isLanHost) return;
    this._pendingEvents.push(ev);
  }

  handlePeerInput(fromId, input) {
    this.peerInputs.set(fromId, input);
  }

  handlePeerBuy(fromId, itemId) {
    this.requestBuyItem(itemId, fromId);
  }

  handlePeerCommand(fromId, cmdId, tx, ty, nationId) {
    this.executeCommandAt(cmdId, tx, ty, fromId, nationId);
  }

  _broadcastLanSnapshot() {
    if (!this.lanClient) return;
    const snap = {
      t: this.time,
      tanks: this.tanks.filter((tk) => tk.alive).map((tk) => ({
        id: tk.id,
        x: Math.round(tk.x * 10) / 10,
        y: Math.round(tk.y * 10) / 10,
        b: Math.round(tk.bodyAngle * 100) / 100,
        tu: Math.round(tk.turretAngle * 100) / 100,
        hp: Math.round(tk.hp),
        mhp: Math.round(tk.maxHp),
        sh: Math.round(tk.shieldHp),
        st: Math.round(tk.shieldTimer * 10) / 10,
        ft: Math.round(tk.frozenTimer * 10) / 10,
        rec: Math.round(tk.recoil * 100) / 100,
        team: tk.team,
        cls: tk.tankClass,
        nat: tk.nationId,
        et: tk.enemyType,
        vt: tk.vehicleType,
        hs: tk.hullStyle,
        wt: tk.weaponType,
        bar: tk.barrels,
        rad: tk.radius,
        boss: tk.isBoss ? 1 : 0,
        pc: tk.isPowerCarrier ? 1 : 0,
        pl: tk.isPlayer ? 1 : 0,
        slot: tk.playerSlot,
        lbl: tk.label,
        liv: tk.lives,
        tier: tk.weaponTier,
        aa: tk.aaLevel || 0,
        aaa: Math.round((tk.aaAngle || 0) * 100) / 100
      })),
      bullets: this.bullets.map((b) => ({
        id: b.id, x: Math.round(b.x), y: Math.round(b.y), a: Math.round(b.angle * 100) / 100, wt: b.weaponType, ps: b.pierceSteel ? 1 : 0
      })),
      powerups: this.powerups.map((p) => ({
        id: p.id, x: Math.round(p.x), y: Math.round(p.y), kind: p.kind, life: Math.round(p.life)
      })),
      structures: this.structures.filter((s) => s.alive).map((s) => ({
        id: s.id, kind: s.kind, team: s.team, x: Math.round(s.x), y: Math.round(s.y),
        hp: Math.round(s.hp), maxHp: s.maxHp, range: s.range, angle: Math.round(s.angle * 100) / 100,
        recoil: Math.round(s.recoil * 100) / 100, shortTag: s.shortTag, samStyle: s.samStyle,
        radarColor: s.radarColor, hullColor: s.hullColor, barrels: s.barrels, alive: true
      })),
      drones: this.drones.map((d) => ({
        id: d.id, team: d.team, model: d.model, x: Math.round(d.x), y: Math.round(d.y),
        angle: Math.round(d.angle * 100) / 100, altitude: Math.round(d.altitude || 22),
        diving: d.diving, loiterShots: d.loiterShots || 0, targetX: d.targetX, targetY: d.targetY
      })),
      airMissiles: this.airMissiles.map((m) => ({
        id: m.id, kind: m.kind, team: m.team, color: m.color, x: Math.round(m.x), y: Math.round(m.y),
        angle: Math.round(m.angle * 100) / 100, trail: (m.trail || []).slice(-10)
      })),
      ballistics: this.ballisticStrikes.map((b) => ({
        id: b.id, tx: Math.round(b.tx), ty: Math.round(b.ty), radius: b.radius,
        timer: Math.round(b.timer * 100) / 100, totalTime: b.totalTime, profile: b.profile, label: b.label
      })),
      depots: this.depots.map((d) => ({
        id: d.id, label: d.label, x: d.x, y: d.y, radius: d.radius,
        owner: d.owner, capturingTeam: d.capturingTeam, progress: Math.round(d.progress * 100) / 100
      })),
      hqs: this.hqs.map((h) => ({ team: h.team, hp: h.hp, maxHp: h.maxHp, alive: h.alive, hitFlash: h.hitFlash })),
      tiles: this._tileChanges,
      events: this._pendingEvents,
      meta: {
        enemiesLeft: this.enemyQueue.length + this.spawnTelegraphs.length + this.tanks.filter((tk) => tk.alive && tk.team === 'red').length,
        emp: Math.round(this.empFreezeTimer),
        fort: Math.round(this.hqFortifyTimer),
        gold: this.matchGoldEarned,
        cp: Math.floor(this.cp),
        wave: this.endlessWave,
        cs: this.isCsMode ? {
          round: this.cs.round,
          scoreBlue: this.cs.scoreBlue,
          scoreRed: this.cs.scoreRed,
          phase: this.cs.phase,
          phaseTimer: Math.ceil(this.cs.phaseTimer),
          roundTimer: Math.ceil(this.cs.roundTimer),
          cash: Object.fromEntries(this.cs.cash),
          gear: Object.fromEntries(this.cs.gear)
        } : null
      }
    };
    this._tileChanges = [];
    this._pendingEvents = [];
    this.lanClient.sendState(snap);
  }

  _updateLanClient(dt) {
    this.shake = Math.max(0, this.shake - dt * 28);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);

    this._netInputAccum += dt;
    if (this._netInputAccum >= 0.033 && this.lanClient) {
      this._netInputAccum = 0;
      const myTank = this.tanks.find((tk) => tk.id === this.localNetId) || { x: WORLD_W / 2, y: WORLD_H / 2, id: this.localNetId };
      const inp = this._getPlayerInput(myTank);
      this.lanClient.sendInput({
        dx: inp.dx,
        dy: inp.dy,
        fire: inp.fire,
        useAim: inp.aimAngle !== null,
        aimAngle: inp.aimAngle || 0
      });
    }

    for (const tk of this.tanks) {
      const dx = tk.netX - tk.x;
      const dy = tk.netY - tk.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 80) {
        tk.x = tk.netX;
        tk.y = tk.netY;
      } else {
        tk.x += dx * Math.min(1, dt * 18);
        tk.y += dy * Math.min(1, dt * 18);
        if (dist > 0.4) {
          tk.trackPhase += dist * 0.35;
          tk.trackDist += dist * 0.35;
          if (tk.trackDist >= 10) {
            tk.trackDist = 0;
            this.renderer.stampTrack(tk.x, tk.y, tk.bodyAngle, tk.radius);
          }
        }
      }
      tk.bodyAngle = lerpAngle(tk.bodyAngle, tk.netBody, dt * 18);
      tk.turretAngle = lerpAngle(tk.turretAngle, tk.netTurret, dt * 18);
    }

    this._updateVfx(dt);
    this._hudAccum += dt;
    if (this._hudAccum >= 0.1) {
      this._hudAccum = 0;
      this._pushHud(false);
    }
  }

  applyLanSnapshot(snap) {
    if (!snap || this.isLanHost) return;

    if (Array.isArray(snap.tiles)) {
      for (const [c, r, tile, mask, shp] of snap.tiles) {
        if (r >= 0 && r < GRID_H && c >= 0 && c < GRID_W) {
          this.map.tiles[r][c] = tile;
          this.map.brickMask[r][c] = mask;
          this.map.steelHp[r][c] = shp;
        }
      }
    }

    const existing = new Map(this.tanks.map((tk) => [tk.id, tk]));
    const nextTanks = [];
    for (const st of snap.tanks || []) {
      const prev = existing.get(st.id);
      const colors = st.et
        ? (ENEMY_TYPES[st.et]?.colors || ENEMY_TYPES.scout.colors)
        : (getVehicleDef(st.cls, st.nat || 'ru').colors);
      if (prev) {
        prev.netX = st.x;
        prev.netY = st.y;
        prev.netBody = st.b;
        prev.netTurret = st.tu;
        prev.hp = st.hp;
        prev.maxHp = st.mhp;
        prev.shieldHp = st.sh;
        prev.shieldTimer = st.st;
        prev.frozenTimer = st.ft;
        prev.recoil = st.rec;
        prev.weaponType = st.wt;
        prev.vehicleType = st.vt || 'tank';
        prev.hullStyle = st.hs || 'ru_mbt';
        prev.barrels = st.bar;
        prev.lives = st.liv;
        prev.weaponTier = st.tier;
        prev.aaLevel = st.aa || 0;
        prev.aaAngle = st.aaa || 0;
        prev.alive = true;
        nextTanks.push(prev);
      } else {
        nextTanks.push({
          id: st.id,
          x: st.x,
          y: st.y,
          netX: st.x,
          netY: st.y,
          bodyAngle: st.b,
          netBody: st.b,
          turretAngle: st.tu,
          netTurret: st.tu,
          hp: st.hp,
          maxHp: st.mhp,
          shieldHp: st.sh,
          shieldTimer: st.st,
          frozenTimer: st.ft,
          recoil: st.rec,
          team: st.team,
          tankClass: st.cls,
          nationId: st.nat || 'ru',
          enemyType: st.et,
          vehicleType: st.vt || 'tank',
          hullStyle: st.hs || 'ru_mbt',
          weaponType: st.wt,
          barrels: st.bar,
          radius: st.rad,
          isBoss: Boolean(st.boss),
          isPowerCarrier: Boolean(st.pc),
          isPlayer: Boolean(st.pl),
          playerSlot: st.slot,
          label: st.lbl,
          lives: st.liv,
          weaponTier: st.tier,
          aaLevel: st.aa || 0,
          aaAngle: st.aaa || 0,
          colors,
          alive: true,
          trackPhase: 0,
          trackDist: 0,
          spawnInvuln: 0
        });
      }
    }
    this.tanks = nextTanks;

    this.bullets = (snap.bullets || []).map((b) => ({
      id: b.id, x: b.x, y: b.y, angle: b.a, weaponType: b.wt, pierceSteel: Boolean(b.ps)
    }));
    this.powerups = snap.powerups || [];
    if (Array.isArray(snap.structures)) this.structures = snap.structures;
    if (Array.isArray(snap.drones)) this.drones = snap.drones;
    if (Array.isArray(snap.airMissiles)) this.airMissiles = snap.airMissiles;
    if (Array.isArray(snap.ballistics)) this.ballisticStrikes = snap.ballistics;
    if (Array.isArray(snap.depots)) this.depots = snap.depots;

    if (Array.isArray(snap.hqs)) {
      for (const sh of snap.hqs) {
        const hq = this.hqs.find((h) => h.team === sh.team);
        if (hq) {
          hq.hp = sh.hp;
          hq.maxHp = sh.maxHp;
          hq.alive = sh.alive;
          hq.hitFlash = sh.hitFlash;
        }
      }
    }

    if (snap.meta) {
      this._clientEnemiesLeft = snap.meta.enemiesLeft;
      this.empFreezeTimer = snap.meta.emp || 0;
      this.hqFortifyTimer = snap.meta.fort || 0;
      this.matchGoldEarned = snap.meta.gold || 0;
      if (snap.meta.cp !== undefined) this.cp = snap.meta.cp;
      if (snap.meta.wave !== undefined) this.endlessWave = snap.meta.wave;
      if (snap.meta.cs) {
        const prevPhase = this.cs.phase;
        this.cs.round = snap.meta.cs.round;
        this.cs.scoreBlue = snap.meta.cs.scoreBlue;
        this.cs.scoreRed = snap.meta.cs.scoreRed;
        this.cs.phase = snap.meta.cs.phase;
        this.cs.phaseTimer = snap.meta.cs.phaseTimer;
        this.cs.roundTimer = snap.meta.cs.roundTimer;
        this.cs.cash = new Map(Object.entries(snap.meta.cs.cash || {}));
        this.cs.gear = new Map(Object.entries(snap.meta.cs.gear || {}));
        if (prevPhase !== this.cs.phase) {
          this.cb.onBuyPhaseChange?.(this.cs.phase === 'buy', this.cs.phaseTimer);
        }
      }
    }

    for (const ev of snap.events || []) {
      if (ev.type === 'shot') {
        this._spawnMuzzleFlash(ev.x, ev.y, ev.angle, ev.weaponType);
        sound.cannon(ev.weaponType, ev.ownerId === this.localNetId ? 0.9 : 0.45);
      } else if (ev.type === 'kill') {
        this._spawnExplosion(ev.x, ev.y, ev.scale || 1.2);
        this.renderer.stampScorch(ev.x, ev.y, 26);
        sound.explosion(ev.scale || 1.2);
        if (this.isCsMode) {
          this.killfeed.unshift({
            killer: ev.killerLabel || 'TANK',
            victim: ev.victimLabel || 'TANK',
            killerTeam: ev.victimTeam === 'blue' ? 'red' : 'blue',
            time: 5
          });
          this.killfeed = this.killfeed.slice(0, 4);
          this.cb.onKillfeed?.(this.killfeed);
        }
      } else if (ev.type === 'cs_round_start') {
        const csMap = CS_MAPS[this.cs.mapIndex];
        this._resetArena(csMap.buildGrid(), csMap.biome, true);
        this.cb.onBuyPhaseChange?.(true, 6);
      } else if (ev.type === 'buy_ok' && ev.pid === this.localNetId) {
        sound.buy();
      } else if (ev.type === 'match_end') {
        this._finishMatch(ev.summary);
      }
    }
  }

  // ---------------- HUD Telemetry Snapshot ----------------
  _pushHud(force = false) {
    if (!this.cb.onHudUpdate) return;
    if (this.mode === 'demo' && !force) return;

    const p1 = this.tanks.find((tk) => tk.id === this.localNetId);
    const p2 = this.tanks.find((tk) => tk.id === 'p2');
    const blueHq = this.hqs.find((h) => h.team === 'blue');
    const redHq = this.hqs.find((h) => h.team === 'red');
    const boss = this.tanks.find((tk) => tk.alive && tk.isBoss);
    const remainingEchelons = this.missionEchelons.reduce((acc, e) => acc + e.length, 0);
    const enemiesLeft = this.isLan && !this.isLanHost
      ? (this._clientEnemiesLeft ?? 0)
      : (this.enemyQueue.length + remainingEchelons + this.spawnTelegraphs.length + this.tanks.filter((tk) => tk.alive && tk.team === 'red').length + this.drones.filter((d) => d.team === 'red').length);

    const p1SpeedPx = p1 && p1.alive ? Math.hypot(p1.vx || 0, p1.vy || 0) : 0;
    const kmh = Math.round(p1SpeedPx * 0.65);
    const btProgress = (this.isBreakthroughMode && p1)
      ? Math.max(0, Math.min(100, Math.round(((this.worldH - 96 - p1.y) / Math.max(1, this.worldH - 160)) * 100)))
      : 0;

    const arsenal = this.getArsenal(this.activeNation);
    this.cb.onHudUpdate({
      mode: this.mode,
      isCsMode: this.isCsMode,
      isEndlessMode: this.isEndlessMode,
      isBreakthroughMode: this.isBreakthroughMode,
      breakthroughSector: this.breakthroughSector,
      breakthroughProgress: btProgress,
      activePerksCount: this.activePerks.length,
      isLan: this.isLan,
      hasTacticalCommands: this.hasTacticalCommands,
      nationId: this.activeNation,
      difficulty: this.difficulty,
      arsenal,
      levelId: this.levelConfig?.id || 1,
      levelName: this.customMapDef ? this.customMapDef.name : this.levelConfig?.name,
      regionId: this.activeRegionId,
      currentEchelon: this.currentEchelon,
      totalEchelons: this.totalEchelons,
      endlessWave: this.endlessWave,
      playerGear: this.playerGear,
      kmh,
      thermalMode: this.thermalMode,
      smokeCooldown: Math.ceil(this.smokeCooldown),
      comboCount: this.comboCount,
      comboTimer: Math.ceil(this.comboTimer),
      bestCombo: this.bestCombo,
      killStreak: this.killStreak,
      depotsOwned: this.depots.filter((d) => d.owner === 'blue').length,
      depotsTotal: this.depots.length,
      cp: Math.floor(this.cp),
      targetingMode: this.targetingMode,
      samCount: this.structures.filter((s) => s.alive && s.team === 'blue' && (s.kind === 'sam' || s.kind === 's300')).length,
      turretCount: this.structures.filter((s) => s.alive && s.team === 'blue' && s.kind === 'turret').length,
      allyCount: this.tanks.filter((tk) => tk.alive && tk.isAlliedReinforce).length,
      enemiesLeft,
      blueHq: blueHq ? { hp: Math.ceil(blueHq.hp), maxHp: blueHq.maxHp } : null,
      redHq: redHq ? { hp: Math.ceil(redHq.hp), maxHp: redHq.maxHp } : null,
      p1: p1 ? { hp: Math.ceil(p1.hp), maxHp: p1.maxHp, shieldHp: Math.ceil(p1.shieldHp), lives: p1.lives, tier: p1.weaponTier, aaLevel: p1.aaLevel || 0, alive: p1.alive } : null,
      p2: p2 ? { hp: Math.ceil(p2.hp), maxHp: p2.maxHp, lives: p2.lives, tier: p2.weaponTier, aaLevel: p2.aaLevel || 0, alive: p2.alive } : null,
      boss: boss ? { hp: Math.ceil(boss.hp), maxHp: boss.maxHp } : null,
      empTimer: Math.ceil(this.empFreezeTimer),
      fortifyTimer: Math.ceil(this.hqFortifyTimer),
      goldEarned: this.matchGoldEarned,
      cs: this.isCsMode ? {
        round: this.cs.round,
        scoreBlue: this.cs.scoreBlue,
        scoreRed: this.cs.scoreRed,
        phase: this.cs.phase,
        phaseTimer: Math.ceil(this.cs.phaseTimer),
        roundTimer: Math.ceil(this.cs.roundTimer),
        myCash: this.cs.cash.get(this.localNetId) || 0,
        myGear: this.cs.gear.get(this.localNetId) || {},
        myTankClass: this.cs.roster.find((r) => r.id === this.localNetId)?.tankClass || this.getSelectedVehicleId(this.activeNation)
      } : null
    });
  }
}
