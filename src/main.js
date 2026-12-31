import { t, getLang, setLang, hasSavedLang, toggleLang, applyI18n, pickLoc } from './i18n.js';
import { platform } from './sdk/platform.js';
import { sound } from './audio/sound.js';
import {
  NATIONS, NATION_LIST, NATION_TECH_TREE,
  getNation, getVehicleDef, getNationTechCost, renderFlagSvg
} from './config/nations.js';
import {
  PERMANENT_UPGRADES, CS_BUY_ITEMS, DIFFICULTIES, TANK_GEARS,
  getDifficultyDef, getUpgradeCost, computePlayerStats, computePlayerPowerRating, computeNationArsenal
} from './config/tanks.js';
import {
  GRID_W, GRID_H, TILE, BIOMES, CS_MAPS, ENDLESS_MAPS,
  BLUE_HQ_TILES, BLUE_HQ_RING, RED_HQ_TILES, RED_HQ_RING,
  buildEndlessStrategyGrid, saveCustomMap
} from './config/maps.js';
import {
  WORLD_REGIONS, REGION_BY_ID, getAttackableRegionIds, buildRegionMission
} from './config/worldMap.js';
import {
  MILITARY_RANKS, MILITARY_MEDALS, CHASSIS_MODULES, ALL_CHASSIS_MODULES,
  CONTRACT_TEMPLATES, DAILY_STREAK_REWARDS,
  getRankInfo
} from './config/progression.js';
import { WorldMapView } from './ui/worldMapView.js';
import { drawTankSprite } from './game/renderer.js';
import { GameEngine } from './game/engine.js';
import { LanClient } from './net/lanClient.js';

function createDefaultSave() {
  const nationTech = {};
  const selectedTankByNation = {};
  const starterVehicles = [];
  for (const nat of NATION_LIST) {
    nationTech[nat.id] = { sam: 0, uav: 0, missile: 0, turret: 0 };
    selectedTankByNation[nat.id] = nat.vehicles[0].id;
    starterVehicles.push(nat.vehicles[0].id);
  }
  return {
    nation: 'ru',
    nationChosen: false,
    difficulty: 'officer',
    gold: 450,
    rankXp: 0,
    bestBreakthroughSector: 1,
    dailyStreak: 0,
    lastDailyDate: '',
    contracts: {},
    unlockedModules: ['ammo_std', 'def_std', 'eng_std', 'opt_std'],
    loadout: { ammo: 'ammo_std', defense: 'def_std', engine: 'eng_std', optics: 'opt_std' },
    unlockedLevel: 1,
    escalationCycle: 1,
    capturedRegions: ['russia_west'],
    regionStars: {},
    bestEndlessWave: 0,
    totalKills: 0,
    lifetimeAirKills: 0,
    lifetimeBarrels: 0,
    lifetimeRepairs: 0,
    bestCombo: 0,
    marshalWins: 0,
    claimedMedals: [],
    battleHistory: [],
    battlesWon: 0,
    selectedTank: 'ru_t72b3',
    selectedTankByNation,
    unlockedTanks: starterVehicles,
    nationTech,
    upgrades: { armor: 0, firepower: 0, reload: 0, engine: 0, fortress: 0, roof_aa: 0 },
    stars: {}
  };
}

const DEFAULT_SAVE = createDefaultSave();
const $ = (id) => document.getElementById(id);

let save = structuredClone(DEFAULT_SAVE);
let selectedRegionId = 'belarus';
let selectedEndlessMapId = 'steppe_outpost';
let selectedCsMapIdx = 0;
let selectedBtSector = 1;
let previewTankId = 'ru_t72b3';
let previewAngle = 0;
let lastResultSummary = null;
let lastMatchLaunch = null;
let bannerTimer = null;
let inGameplayScreen = false;
let touchDeviceDetected = typeof window !== 'undefined' && (
  new URLSearchParams(location.search).get('touch') === '1'
  || window.matchMedia?.('(pointer: coarse)')?.matches
  || (window.innerWidth <= 900 && ('ontouchstart' in window || navigator.maxTouchPoints > 0))
);

function syncTouchControlsVisibility() {
  const tc = $('touch-controls');
  if (!tc) return;
  const anyModalOpen = Array.from(document.querySelectorAll('.modal-screen'))
    .some((m) => !m.classList.contains('hidden'));
  const show = inGameplayScreen && touchDeviceDetected && !anyModalOpen && !engine.paused && !engine.matchEnded;
  tc.classList.toggle('hidden', !show);
  requestAnimationFrame(fitBattlefieldStage);
}

// ---------------- Engine, World Map & LAN Client ----------------
const canvas = $('game-canvas');
const lan = new LanClient();

const engine = new GameEngine(canvas, {
  onHudUpdate: renderHud,
  onMatchEnd: showResultModal,
  onKillfeed: renderKillfeed,
  onBanner: showBanner,
  onTogglePause: togglePause,
  onToggleBuyMenu: toggleBuyMenu,
  onPowerDraft: showPowerDraftModal,
  onBuyPhaseChange: (active, sec) => {
    if (active) {
      renderBuyMenu();
      $('modal-buy').classList.remove('hidden');
      $('buy-menu-timer').textContent = `${Math.ceil(sec)}s`;
    } else {
      $('modal-buy').classList.add('hidden');
    }
    syncTouchControlsVisibility();
  }
});

const worldMap = new WorldMapView($('world-map-canvas'), (region) => {
  sound.unlock();
  sound.mapSelect();
  selectedRegionId = region.id;
  renderWorldDossier();
  renderFrontlineChips();
});

// ---------------- Persistence & Active Nation Helpers ----------------
function getActiveNation() {
  return getNation(save.nation || 'ru');
}

function getActiveVehicleId(nationId = null) {
  const nat = getNation(nationId || save.nation);
  const chosen = save.selectedTankByNation?.[nat.id];
  if (chosen && nat.vehicles.some((v) => v.id === chosen)) return chosen;
  return nat.vehicles[0].id;
}

function getPassiveWorldIncome() {
  const set = new Set(save.capturedRegions || []);
  let total = 0;
  for (const id of set) {
    const r = REGION_BY_ID[id];
    if (r) total += r.income;
  }
  return total;
}

function ensureHomeRegionCaptured(nationId) {
  const nat = getNation(nationId);
  if (!Array.isArray(save.capturedRegions)) save.capturedRegions = [];
  if (!save.capturedRegions.includes(nat.homeRegionId)) {
    save.capturedRegions.push(nat.homeRegionId);
  }
}

function hasAnyClaimableReward() {
  if (save.lastDailyDate !== todayKey()) return true;
  if (save.contracts) {
    for (const tpl of CONTRACT_TEMPLATES) {
      const st = save.contracts[tpl.id];
      if (st && !st.claimed && (st.prog || 0) >= tpl.target) return true;
    }
  }
  const claimed = new Set(save.claimedMedals || []);
  const statValues = {
    lifetimeKills: save.totalKills || 0,
    lifetimeAirKills: save.lifetimeAirKills || 0,
    lifetimeBarrels: save.lifetimeBarrels || 0,
    lifetimeRepairs: save.lifetimeRepairs || 0,
    bestCombo: save.bestCombo || 0,
    bestBreakthroughSector: save.bestBreakthroughSector || 1,
    marshalWins: save.marshalWins || 0,
    capturedCount: new Set(save.capturedRegions || []).size,
    unlockedTanksCount: (save.unlockedTanks || []).length
  };
  for (const m of MILITARY_MEDALS) {
    if (!claimed.has(m.id) && (statValues[m.stat] || 0) >= m.target) return true;
  }
  return false;
}

function drawMiniMapThumb(canvasEl, rawGrid, biomeId) {
  const ctx = canvasEl.getContext('2d');
  const biome = BIOMES[biomeId] || BIOMES.city;
  const w = canvasEl.width;
  const h = canvasEl.height;
  ctx.fillStyle = biome.groundA;
  ctx.fillRect(0, 0, w, h);
  const rows = rawGrid.length;
  const cols = rawGrid[0]?.length || GRID_W;
  const cw = w / cols;
  const ch = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = rawGrid[r][c];
      if (!v) continue;
      if (v === TILE.BRICK) ctx.fillStyle = biome.brickTop;
      else if (v === TILE.STEEL) ctx.fillStyle = '#94a3b8';
      else if (v === TILE.WATER) ctx.fillStyle = '#0ea5e9';
      else if (v === TILE.BUSH) ctx.fillStyle = '#22c55e';
      else if (v === TILE.ICE) ctx.fillStyle = '#bae6fd';
      else if (v === TILE.FUEL) ctx.fillStyle = '#f97316';
      else if (v === TILE.MINE) ctx.fillStyle = '#ef4444';
      else if (v === TILE.HQ_BLUE) ctx.fillStyle = '#facc15';
      else if (v === TILE.HQ_RED) ctx.fillStyle = '#dc2626';
      ctx.fillRect(c * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
    }
  }
}

function syncMenuTelemetry() {
  const lang = getLang();
  const nat = getActiveNation();
  const activeVeh = getVehicleDef(getActiveVehicleId(nat.id), nat.id);
  const capturedCnt = new Set(save.capturedRegions || []).size;
  const pct = Math.round((capturedCnt / WORLD_REGIONS.length) * 100);

  $('menu-gold').textContent = save.gold;
  $('garage-gold').textContent = save.gold;
  $('wm-gold').textContent = save.gold;
  $('contracts-gold').textContent = save.gold;
  $('endless-best-val').textContent = save.bestEndlessWave || 0;

  const rInfo = getRankInfo(save.rankXp || 0);
  $('menu-rank-badge').textContent = rInfo.rank.code;
  $('menu-rank-name').textContent = pickLoc(rInfo.rank).toUpperCase();

  // Show active tank combat power & adaptive enemy rating cleanly in 1 line!
  const pStats = computePlayerStats(activeVeh.id, save.upgrades, 1, null, nat.id, save.loadout, save.rankXp);
  const pwr = computePlayerPowerRating(pStats, 0);
  const pwrEl = $('menu-power-line');
  if (pwrEl) {
    const vName = pickLoc(activeVeh.name);
    pwrEl.textContent = t('menuPowerFmt')
      .replace('{veh}', vName)
      .replace('{pwr}', pwr.toFixed(1));
  }

  $('menu-bt-sub').textContent = t('menuBtSubFmt').replace('{sec}', String(save.bestBreakthroughSector || 1));

  $('menu-nation-flag').innerHTML = renderFlagSvg(nat.id, 24, 16);
  $('menu-nation-name').textContent = pickLoc(nat.name).toUpperCase();
  $('menu-world-badge').textContent = `${capturedCnt}/${WORLD_REGIONS.length}`;
  $('menu-world-sub').textContent = t('menuWorldSubFmt')
    .replace('{pct}', String(pct))
    .replace('{inc}', String(getPassiveWorldIncome()));
  $('menu-best-wave').textContent = `${t('bestWave')}: ${save.bestEndlessWave || 0}`;
  $('menu-active-tank-sub').textContent = `${pickLoc(activeVeh.name)} • ${nat.sam.shortTag} • ${nat.uav.shortTag}`;

  const dot = $('menu-reward-dot');
  if (dot) dot.classList.toggle('hidden', !hasAnyClaimableReward());

  // Zero-hosting static portal mode (Yandex / VK / CrazyGames ZIP / GitHub Pages): hide local LAN button!
  const isStaticPortal = Boolean(window.IB_STATIC_PORTAL)
    || platform.isEmbeddedPortal()
    || location.hostname.endsWith('.github.io');
  const lanBtn = $('btn-open-lan');
  if (lanBtn) lanBtn.classList.toggle('hidden', isStaticPortal);

  syncDifficultyUI();
}

function syncDifficultyUI() {
  const diffId = save.difficulty || 'officer';
  const def = getDifficultyDef(diffId);
  const label = pickLoc(def.name);
  const desc = pickLoc(def.desc);

  const menuBtn = $('btn-menu-diff');
  if (menuBtn) {
    menuBtn.textContent = label;
    menuBtn.classList.toggle('btn-diff-marshal', diffId === 'marshal');
  }

  document.querySelectorAll('.diff-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.diff === diffId);
  });
  const dosDesc = $('dos-diff-desc');
  if (dosDesc) dosDesc.textContent = desc;
  const endDesc = $('endless-diff-desc');
  if (endDesc) endDesc.textContent = desc;
  const btDesc = $('bt-diff-desc');
  if (btDesc) btDesc.textContent = desc;
}

// Automatic pixel-exact responsive Battlefield Stage fitting for EVERY screen size & aspect ratio!
// True 100% Edge-to-Edge Fullscreen Dynamic Viewport Fitting for EVERY device & orientation!
function fitBattlefieldStage() {
  const area = $('stage-area');
  const wrap = $('stage-wrap');
  if (!area || !wrap) return;
  const rect = area.getBoundingClientRect();
  const w = Math.max(260, Math.round(rect.width || window.innerWidth));
  const h = Math.max(180, Math.round(rect.height || window.innerHeight));
  wrap.style.width = `${w}px`;
  wrap.style.height = `${h}px`;
  engine.setViewport(w, h, Math.min(2, window.devicePixelRatio || 1), touchDeviceDetected);
}

async function persistSave() {
  ensureHomeRegionCaptured(save.nation);
  save.selectedTank = getActiveVehicleId(save.nation);
  engine.setSaveData(save);
  engine.setMobileZoom(touchDeviceDetected);
  syncMenuTelemetry();
  await platform.saveData(save);
}

// ---------------- UI Helpers ----------------
function hideAllModals() {
  worldMap.stop();
  document.querySelectorAll('.modal-screen').forEach((m) => m.classList.add('hidden'));
}

function showScreenMenu() {
  inGameplayScreen = false;
  hideAllModals();
  clearTimeout(bannerTimer);
  $('battle-banner').classList.add('hidden');
  $('killfeed').innerHTML = '';
  $('hud').classList.add('hidden');
  $('bottom-dock').classList.add('hidden');
  $('tactical-bar').classList.add('hidden');
  $('boss-bar').classList.add('hidden');
  $('controls-hint').classList.add('hidden');
  $('touch-controls').classList.add('hidden');
  $('screen-menu').classList.remove('hidden');
  platform.gameplayStop();
  syncMenuTelemetry();
  engine.startDemo();
  requestAnimationFrame(fitBattlefieldStage);
}

function enterGameplayUI() {
  inGameplayScreen = true;
  hideAllModals();
  // Crucial for 2-Player Co-op: clear button focus so Space / Enter never click hidden buttons!
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  $('screen-menu').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('bottom-dock').classList.remove('hidden');
  $('controls-hint').classList.remove('hidden');
  updateControlsHint();
  syncTouchControlsVisibility();
  platform.gameplayStart();
  requestAnimationFrame(fitBattlefieldStage);
}

function updateControlsHint() {
  const el = $('controls-hint');
  if (engine.mode === 'coop2p' || engine.mode === 'world_coop' || engine.mode === 'breakthrough_coop') {
    el.textContent = `${t('controlsP1')}  |  ${t('controlsP2')}`;
  } else if (engine.isCsMode) {
    el.textContent = t('controlsCs');
  } else if (engine.hasTacticalCommands) {
    el.textContent = t('controlsEndless');
  } else {
    el.textContent = t('controlsP1');
  }
}

function showBanner(text, color = '#e29d23') {
  const el = $('battle-banner');
  el.textContent = text;
  el.style.borderColor = color;
  el.style.color = color;
  el.classList.remove('hidden');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function renderKillfeed(list) {
  const box = $('killfeed');
  box.innerHTML = '';
  for (const item of list) {
    const row = document.createElement('div');
    row.className = 'kf-row';
    const kCol = item.killerTeam === 'blue' ? '#38bdf8' : '#f87171';
    const vCol = item.killerTeam === 'blue' ? '#f87171' : '#38bdf8';
    row.innerHTML = `<span style="color:${kCol}">${escapeHtml(item.killer)}</span> -> <span style="color:${vCol}">${escapeHtml(item.victim)}</span>`;
    box.appendChild(row);
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------------- Live HUD Updates ----------------
function renderHud(h) {
  if (!h) return;
  const lang = getLang();
  const nat = getNation(h.nationId || save.nation);
  $('hud-nation-badge').innerHTML = `${renderFlagSvg(nat.id, 20, 13)} <span>${nat.code}</span>`;

  if (h.isCsMode) {
    $('hud-stage-label').textContent = `${t('round')} ${h.cs?.round || 1}`;
    $('hud-enemies-box').classList.add('hidden');
    $('hud-cs-score').classList.remove('hidden');
    $('hud-cs-cash-box').classList.remove('hidden');
    $('hud-depots-box').classList.add('hidden');
    $('btn-hud-buy').classList.remove('hidden');
    $('btn-hud-fortify').classList.add('hidden');
    $('btn-hud-cpdrop').classList.add('hidden');

    if (h.cs) {
      $('cs-score-blue').textContent = h.cs.scoreBlue;
      $('cs-score-red').textContent = h.cs.scoreRed;
      const secs = Math.max(0, h.cs.phase === 'buy' ? h.cs.phaseTimer : h.cs.roundTimer);
      const mm = Math.floor(secs / 60);
      const ss = String(secs % 60).padStart(2, '0');
      $('cs-timer').textContent = h.cs.phase === 'buy' ? `${t('buyPhase')} ${secs}s` : `${mm}:${ss}`;
      $('hud-cs-cash').textContent = `$${h.cs.myCash}`;
      $('buy-menu-cash').textContent = `$${h.cs.myCash}`;
      $('buy-menu-timer').textContent = `${h.cs.phaseTimer}s`;
      $('btn-hud-buy').disabled = h.cs.phase !== 'buy';
    }
  } else if (h.isBreakthroughMode) {
    const title = typeof h.levelName === 'object' ? (h.levelName[lang] || h.levelName.en) : (h.levelName || '');
    const compact = window.innerWidth <= 520;
    $('hud-stage-label').textContent = compact
      ? `${lang === 'ru' ? 'СЕКТОР' : 'SEC'} ${h.breakthroughSector || 1} • ▲ ${h.breakthroughProgress || 0}%`
      : `${title} • ▲ ${h.breakthroughProgress || 0}%`;
    $('hud-enemies-box').classList.remove('hidden');
    $('hud-enemies-val').textContent = h.enemiesLeft;
    $('hud-cs-score').classList.add('hidden');
    $('hud-cs-cash-box').classList.add('hidden');
    $('hud-depots-box').classList.remove('hidden');
    $('hud-depots-val').textContent = `${h.depotsOwned}/${h.depotsTotal}`;
    $('btn-hud-buy').classList.add('hidden');
    $('btn-hud-fortify').classList.remove('hidden');
    $('btn-hud-cpdrop').classList.remove('hidden');
  } else if (h.isEndlessMode) {
    $('hud-stage-label').textContent = `${t('wave')} ${h.endlessWave || 1}`;
    $('hud-enemies-box').classList.remove('hidden');
    $('hud-enemies-val').textContent = h.enemiesLeft;
    $('hud-cs-score').classList.add('hidden');
    $('hud-cs-cash-box').classList.add('hidden');
    $('hud-depots-box').classList.remove('hidden');
    $('hud-depots-val').textContent = `${h.depotsOwned}/${h.depotsTotal}`;
    $('btn-hud-buy').classList.add('hidden');
    $('btn-hud-fortify').classList.toggle('hidden', h.isLan);
    $('btn-hud-cpdrop').classList.toggle('hidden', h.isLan);
  } else {
    const title = typeof h.levelName === 'object' ? (h.levelName[lang] || h.levelName.en) : (h.levelName || '');
    const echSuffix = (h.totalEchelons && h.totalEchelons > 1)
      ? ` • ${lang === 'ru' ? 'ЭШ' : 'ECH'} ${h.currentEchelon || 1}/${h.totalEchelons}`
      : '';
    $('hud-stage-label').textContent = `#${h.levelId} ${title}${echSuffix}`;
    $('hud-enemies-box').classList.remove('hidden');
    $('hud-enemies-val').textContent = h.enemiesLeft;
    $('hud-cs-score').classList.add('hidden');
    $('hud-cs-cash-box').classList.add('hidden');
    $('hud-depots-box').classList.toggle('hidden', h.depotsTotal <= 0);
    if (h.depotsTotal > 0) $('hud-depots-val').textContent = `${h.depotsOwned}/${h.depotsTotal}`;
    $('btn-hud-buy').classList.add('hidden');
    $('btn-hud-fortify').classList.toggle('hidden', h.isLan);
    $('btn-hud-cpdrop').classList.toggle('hidden', h.isLan);
  }

  // Transmission Gear & Speedometer + Camera Zoom + FLIR Optics button state
  const gearObj = TANK_GEARS[h.playerGear || 2] || TANK_GEARS[2];
  const gearBtn = $('btn-hud-gear');
  if (gearBtn) {
    const gCode = lang === 'ru' ? gearObj.code : lang === 'tr' ? gearObj.codeTr : lang === 'az' ? gearObj.codeAz : gearObj.codeEn;
    $('hud-gear-tag').textContent = gCode || gearObj.codeEn;
    $('hud-kmh-val').textContent = String(h.kmh || 0);
    gearBtn.classList.toggle('gear-low', h.playerGear === 1);
    gearBtn.classList.toggle('gear-cmb', h.playerGear === 2);
    gearBtn.classList.toggle('gear-ovd', h.playerGear === 3);
  }
  const zoomBtn = $('btn-hud-zoom');
  if (zoomBtn) {
    zoomBtn.textContent = engine.mobileZoomEnabled ? '1.4×' : '1×';
    zoomBtn.classList.toggle('btn-zoom-active', Boolean(engine.mobileZoomEnabled));
  }
  const flirBtn = $('btn-hud-flir');
  if (flirBtn) {
    flirBtn.classList.toggle('btn-flir-active', Boolean(h.thermalMode));
  }
  const smokeBtn = $('btn-hud-smoke');
  const touchSmokeBtn = $('touch-smoke-btn');
  const cd = h.smokeCooldown || 0;
  if (smokeBtn) {
    smokeBtn.textContent = cd > 0 ? `${cd}s` : 'SMK';
    smokeBtn.disabled = cd > 0;
    smokeBtn.classList.toggle('btn-smoke-cd', cd > 0);
  }
  if (touchSmokeBtn) {
    touchSmokeBtn.textContent = cd > 0 ? `${cd}s` : 'SMK';
    touchSmokeBtn.disabled = cd > 0;
  }
  const touchGearBtn = $('touch-gear-btn');
  if (touchGearBtn) {
    touchGearBtn.textContent = h.playerGear === 1 ? 'I·LOW' : h.playerGear === 3 ? 'III·OVD' : 'II·CMB';
  }
  const cmdSmokeBtn = $('cmd-btn-smoke');
  if (cmdSmokeBtn) {
    $('cmd-smoke-name').textContent = lang === 'ru' ? 'ДЫМ ПВО' : lang === 'tr' ? 'SİS' : lang === 'az' ? 'TÜSTÜ' : 'SMOKE';
    $('cmd-smoke-cost').textContent = cd > 0 ? `${cd}s` : (lang === 'ru' ? 'ГОТОВ • 0 CP' : lang === 'tr' ? 'HAZIR • 0 CP' : lang === 'az' ? 'HAZIR • 0 CP' : 'READY • 0 CP');
    cmdSmokeBtn.disabled = cd > 0;
  }
  const comboPill = $('hud-combo-pill');
  if (comboPill) {
    const cc = h.comboCount || 0;
    if (cc >= 2) {
      $('hud-combo-val').textContent = `x${cc}`;
      comboPill.classList.remove('hidden');
    } else {
      comboPill.classList.add('hidden');
    }
  }

  // National 6-Command Tactical Bar (SAM, UAV, Missile, Turret, Reinforcement, Roof AA)
  const tacBar = $('tactical-bar');
  if (h.hasTacticalCommands && h.arsenal) {
    tacBar.classList.remove('hidden');
    const cp = h.cp || 0;
    const ars = h.arsenal;
    $('hud-cp-val').textContent = cp;

    $('cmd-sam-name').textContent = ars.sam.shortTag;
    $('cmd-sam-cnt').textContent = `${h.samCount || 0}/${ars.sam.maxActive}`;
    $('cmd-sam-cost').textContent = ars.sam.cost;
    $('cmd-btn-sam').disabled = cp < ars.sam.cost || (h.samCount || 0) >= ars.sam.maxActive;
    $('cmd-btn-sam').classList.toggle('cmd-targeting', h.targetingMode === 'sam');

    $('cmd-uav-name').textContent = ars.uav.shortTag;
    $('cmd-uav-cost').textContent = ars.uav.cost;
    $('cmd-btn-uav').disabled = cp < ars.uav.cost;

    $('cmd-missile-name').textContent = ars.missile.shortTag;
    $('cmd-missile-cost').textContent = ars.missile.cost;
    $('cmd-btn-missile').disabled = cp < ars.missile.cost;
    $('cmd-btn-missile').classList.toggle('cmd-targeting', h.targetingMode === 'missile');

    $('cmd-turret-name').textContent = ars.turret.shortTag;
    $('cmd-turret-cnt').textContent = `${h.turretCount || 0}/${ars.turret.maxActive}`;
    $('cmd-turret-cost').textContent = ars.turret.cost;
    $('cmd-btn-turret').disabled = cp < ars.turret.cost || (h.turretCount || 0) >= ars.turret.maxActive;
    $('cmd-btn-turret').classList.toggle('cmd-targeting', h.targetingMode === 'turret');

    $('cmd-reinforce-name').textContent = ars.reinforcement.shortTag;
    $('cmd-reinforce-cnt').textContent = `${h.allyCount || 0}/${ars.reinforcement.maxActive}`;
    $('cmd-reinforce-cost').textContent = ars.reinforcement.cost;
    $('cmd-btn-reinforce').disabled = cp < ars.reinforcement.cost || (h.allyCount || 0) >= ars.reinforcement.maxActive;

    const aaLv = h.p1?.aaLevel || 0;
    const aaMax = ars.roofAa?.maxLevel || 3;
    const aaCost = ars.roofAa?.cost || 85;
    $('cmd-roofaa-name').textContent = t('roofAaShort');
    $('cmd-roofaa-lv').textContent = `${aaLv}/${aaMax}`;
    $('cmd-roofaa-cost').textContent = aaLv >= aaMax ? 'MAX' : aaCost;
    $('cmd-btn-roofaa').disabled = aaLv >= aaMax || cp < aaCost;

    const repCost = ars.hqRepair?.cost || 115;
    $('cmd-hqrepair-name').textContent = t('hqRepairShort');
    $('cmd-hqrepair-cost').textContent = repCost;
    $('cmd-btn-hqrepair').disabled = cp < repCost;
  } else {
    tacBar.classList.add('hidden');
  }

  if (h.blueHq) {
    const pct = Math.max(0, Math.min(100, (h.blueHq.hp / h.blueHq.maxHp) * 100));
    $('hud-hq-fill').style.width = `${pct}%`;
    $('hud-hq-fill').style.background = pct > 50 ? '#e29d23' : pct > 25 ? '#f97316' : '#ef4444';
    $('hud-hq-val').textContent = h.blueHq.hp;
  }

  if (h.p1) {
    const pct = Math.max(0, Math.min(100, (h.p1.hp / h.p1.maxHp) * 100));
    $('hud-p1-fill').style.width = `${pct}%`;
    $('hud-p1-meta').textContent = h.isCsMode
      ? `${h.p1.hp}HP${h.p1.shieldHp > 0 ? ` +${h.p1.shieldHp}` : ''}`
      : `L${h.p1.lives} T${h.p1.tier}`;
  }

  if (h.p2 && (h.mode === 'coop2p' || h.mode === 'world_coop' || h.mode === 'breakthrough_coop' || h.mode === 'cs_local')) {
    $('hud-p2-box').classList.remove('hidden');
    const pct = Math.max(0, Math.min(100, (h.p2.hp / h.p2.maxHp) * 100));
    $('hud-p2-fill').style.width = `${pct}%`;
    $('hud-p2-meta').textContent = h.isCsMode ? `${h.p2.hp}HP` : `L${h.p2.lives} T${h.p2.tier}`;
  } else {
    $('hud-p2-box').classList.add('hidden');
  }

  const timers = [];
  if (h.fortifyTimer > 0) timers.push(`FORT ${h.fortifyTimer}s`);
  if (h.empTimer > 0) timers.push(`EMP ${h.empTimer}s`);
  if (timers.length > 0) {
    $('hud-timers').textContent = timers.join('  ');
    $('hud-timers').classList.remove('hidden');
  } else {
    $('hud-timers').classList.add('hidden');
  }

  if (h.boss) {
    $('boss-bar').classList.remove('hidden');
    $('boss-fill').style.width = `${Math.max(0, (h.boss.hp / h.boss.maxHp) * 100)}%`;
  } else {
    $('boss-bar').classList.add('hidden');
  }
}

// ---------------- Nation Selector Modal ----------------
function openNationModal() {
  renderNationsGrid();
  $('modal-nations').classList.remove('hidden');
}

function renderNationsGrid() {
  const grid = $('nations-grid');
  const lang = getLang();
  grid.innerHTML = '';

  for (const nat of NATION_LIST) {
    const isAct = save.nation === nat.id;
    const card = document.createElement('div');
    card.className = `nation-card ${isAct ? 'active' : ''}`;
    const topMbt = nat.vehicles[nat.vehicles.length - 1].name[lang] || nat.vehicles[nat.vehicles.length - 1].name.en;
    const startMbt = nat.vehicles[0].name[lang] || nat.vehicles[0].name.en;
    const spaagVeh = nat.vehicles.find((v) => v.vehicleType === 'spaag');
    const spaagName = spaagVeh ? (spaagVeh.name[lang] || spaagVeh.name.en) : '';
    const arsLbls = {
      mbt: { ru: 'ОБТ / Броня', tr: 'Tank / Zırh', az: 'Tank / Zireh', en: 'MBT / Armor' },
      aa: { ru: 'ЗСУ / Анти-дрон', tr: 'Uçaksavar', az: 'Zenit / Anti-dron', en: 'SPAAG / Anti-UAV' },
      sam: { ru: 'ПВО', tr: 'Hava Savunma', az: 'HHM', en: 'SAM' },
      uav: { ru: 'БПЛА', tr: 'SİHA / İHA', az: 'PUA / Dron', en: 'UAV' },
      msl: { ru: 'Ракеты', tr: 'Füzeler', az: 'Raketlər', en: 'Missiles' }
    };
    card.innerHTML = `
      <div class="nc-head">
        <div class="nc-title-wrap">
          ${renderFlagSvg(nat.id, 32, 21)}
          <span class="nc-name">${pickLoc(nat.name)}</span>
        </div>
        <span class="nc-badge">${isAct ? t('activeNation') : t('chooseNation')}</span>
      </div>
      <div class="nc-doc">${pickLoc(nat.doctrine.name)} — ${pickLoc(nat.doctrine.desc)}</div>
      <div class="nc-arsenal">
        <div><strong>${pickLoc(arsLbls.mbt)}:</strong> ${startMbt} -> ${topMbt}</div>
        <div><strong>${pickLoc(arsLbls.aa)}:</strong> ${spaagName}</div>
        <div><strong>${pickLoc(arsLbls.sam)}:</strong> ${pickLoc(nat.sam.name)}</div>
        <div><strong>${pickLoc(arsLbls.uav)}:</strong> ${pickLoc(nat.uav.name)}</div>
        <div><strong>${pickLoc(arsLbls.msl)}:</strong> ${pickLoc(nat.missile.name)}</div>
      </div>
    `;
    card.onclick = async () => {
      sound.unlock();
      sound.mapSelect();
      save.nation = nat.id;
      save.nationChosen = true;
      ensureHomeRegionCaptured(nat.id);
      if (!save.unlockedTanks.includes(nat.vehicles[0].id)) {
        save.unlockedTanks.push(nat.vehicles[0].id);
      }
      previewTankId = getActiveVehicleId(nat.id);
      await persistSave();
      renderNationsGrid();
      $('modal-nations').classList.add('hidden');
      if (!$('modal-worldmap').classList.contains('hidden')) {
        openWorldMapModal();
      } else if (!$('modal-garage').classList.contains('hidden')) {
        renderGarage();
      } else if (!$('screen-menu').classList.contains('hidden')) {
        engine.startDemo();
      }
    };
    grid.appendChild(card);
  }
}

// ---------------- Interactive Strategic World Map War Room ----------------
function openWorldMapModal() {
  ensureHomeRegionCaptured(save.nation);
  const attackable = getAttackableRegionIds(save.capturedRegions, save.nation);
  if (!REGION_BY_ID[selectedRegionId] || (!attackable.has(selectedRegionId) && save.capturedRegions.includes(selectedRegionId))) {
    selectedRegionId = [...attackable][0] || WORLD_REGIONS[0].id;
  }

  const lang = getLang();
  const nat = getActiveNation();
  const capturedCnt = new Set(save.capturedRegions).size;
  const pct = Math.round((capturedCnt / WORLD_REGIONS.length) * 100);

  $('btn-world-switch-nation').innerHTML = `${renderFlagSvg(nat.id, 24, 16)} <span>${pickLoc(nat.name).toUpperCase()}</span>`;
  $('wm-control-val').textContent = `${capturedCnt}/${WORLD_REGIONS.length} (${pct}%)`;
  $('wm-cycle-val').textContent = save.escalationCycle || 1;
  $('wm-income-val').textContent = `+${getPassiveWorldIncome()}`;
  $('wm-gold').textContent = save.gold;

  worldMap.setState(save, selectedRegionId);
  renderFrontlineChips();
  renderWorldDossier();
  $('modal-worldmap').classList.remove('hidden');
  worldMap.start();
}

function renderFrontlineChips() {
  const box = $('frontline-chips');
  const lang = getLang();
  const attackable = getAttackableRegionIds(save.capturedRegions, save.nation);
  box.innerHTML = '';

  const list = WORLD_REGIONS.filter((r) => attackable.has(r.id) && !(save.capturedRegions || []).includes(r.id));
  const items = list.length > 0 ? list : WORLD_REGIONS.slice(0, 8);
  for (const reg of items.slice(0, 12)) {
    const btn = document.createElement('button');
    btn.className = `fl-chip ${reg.id === selectedRegionId ? 'selected' : ''}`;
    btn.textContent = `#${reg.num} ${reg.name[lang] || reg.name.en}${reg.isBoss ? ' [BOSS]' : ''}`;
    btn.onclick = () => {
      sound.mapSelect();
      selectedRegionId = reg.id;
      worldMap.setState(save, reg.id);
      renderWorldDossier();
      renderFrontlineChips();
    };
    box.appendChild(btn);
  }
}

function renderWorldDossier() {
  const reg = REGION_BY_ID[selectedRegionId] || WORLD_REGIONS[0];
  const lang = getLang();
  const captured = new Set(save.capturedRegions || []);
  const attackable = getAttackableRegionIds([...captured], save.nation);
  const isOwned = captured.has(reg.id);
  const isFront = !isOwned && attackable.has(reg.id);
  const canFight = isOwned || isFront;
  const allConquered = captured.size >= WORLD_REGIONS.length;
  const mission = buildRegionMission(reg.id, save.escalationCycle || 1);
  const defNat = getNation(reg.defenderNation);
  const stars = save.regionStars?.[reg.id] || 0;

  $('dos-num').textContent = `#${String(reg.num).padStart(2, '0')}`;
  $('dos-name').textContent = reg.name[lang] || reg.name.en;
  $('dos-capital').textContent = `${reg.capital[lang] || reg.capital.en}${mission.isBoss ? ' • ' + t('bossStage') : ''}`;

  const stEl = $('dos-status');
  if (isOwned) {
    stEl.className = 'dos-status status-owned';
    stEl.textContent = t('regionStatusOwned');
  } else if (isFront) {
    stEl.className = 'dos-status status-front';
    stEl.textContent = t('regionStatusFront');
  } else {
    stEl.className = 'dos-status status-locked';
    stEl.textContent = t('regionStatusLocked');
  }

  $('dos-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('dos-defender').innerHTML = `${renderFlagSvg(defNat.id, 18, 12)} ${pickLoc(defNat.name)}`;
  $('dos-biome').textContent = t(`biome_${reg.biome}`);
  $('dos-diff').textContent = `${mission.difficulty} / 10`;
  $('dos-air').textContent = t(`air_${mission.airThreat}`);
  $('dos-reward').textContent = `+${mission.baseReward} ◈`;
  $('dos-income').textContent = `+${reg.income}`;

  const btn1p = $('btn-dos-assault-1p');
  const btn2p = $('btn-dos-assault-2p');
  btn1p.disabled = !canFight;
  btn2p.disabled = !canFight;
  btn1p.textContent = isOwned ? t('btnReAssault') : t('btnAssault1p');
  btn1p.onclick = () => launchWorldBattle(reg.id, false);
  btn2p.onclick = () => launchWorldBattle(reg.id, true);

  const cycleBtn = $('btn-dos-next-cycle');
  cycleBtn.classList.toggle('hidden', !allConquered);
}

function launchWorldBattle(regionId, coop2p = false) {
  sound.unlock();
  const cycle = save.escalationCycle || 1;
  const difficulty = save.difficulty || 'officer';
  lastMatchLaunch = () => engine.startWorldRegion({ regionId, coop2p, escalationCycle: cycle, difficulty });
  enterGameplayUI();
  lastMatchLaunch();
}

// ---------------- Endless Front Modal ----------------
function openEndlessModal() {
  $('endless-best-val').textContent = save.bestEndlessWave || 0;
  renderEndlessBiomes();
  $('modal-endless').classList.remove('hidden');
}

function renderEndlessBiomes() {
  const box = $('endless-biome-list');
  const lang = getLang();
  box.innerHTML = '';
  for (const m of ENDLESS_MAPS) {
    const card = document.createElement('div');
    card.className = `cs-map-card ${m.id === selectedEndlessMapId ? 'selected' : ''}`;
    card.innerHTML = `
      <canvas class="map-thumb" width="65" height="50"></canvas>
      <div class="cs-map-info">
        <div class="cs-map-name">${m.name[lang] || m.name.en}</div>
        <div class="cs-map-biome">${t('biome_' + m.biome)}</div>
      </div>
    `;
    drawMiniMapThumb(card.querySelector('canvas'), buildEndlessStrategyGrid(m.id), m.biome);
    card.onclick = () => {
      selectedEndlessMapId = m.id;
      renderEndlessBiomes();
    };
    box.appendChild(card);
  }
}

// ---------------- Tank CS Setup & Upgraded Buy Menu ----------------
function openCsModal() {
  renderCsMaps();
  $('modal-cs').classList.remove('hidden');
}

function renderCsMaps() {
  const list = $('cs-map-list');
  const lang = getLang();
  list.innerHTML = '';
  CS_MAPS.forEach((m, idx) => {
    const card = document.createElement('div');
    card.className = `cs-map-card ${idx === selectedCsMapIdx ? 'selected' : ''}`;
    card.innerHTML = `
      <canvas class="map-thumb" width="65" height="50"></canvas>
      <div class="cs-map-info">
        <div class="cs-map-name">${m.name[lang] || m.name.en}</div>
        <div class="cs-map-biome">${t('biome_' + m.biome)}</div>
      </div>
    `;
    drawMiniMapThumb(card.querySelector('canvas'), m.buildGrid(), m.biome);
    card.onclick = () => {
      selectedCsMapIdx = idx;
      renderCsMaps();
    };
    list.appendChild(card);
  });
}

function toggleBuyMenu() {
  if (!engine.isCsMode || engine.cs.phase !== 'buy') return;
  const el = $('modal-buy');
  if (el.classList.contains('hidden')) {
    renderBuyMenu();
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

function renderBuyMenu() {
  const grid = $('buy-items-grid');
  const vehGrid = $('buy-vehicles-grid');
  const lang = getLang();
  const cash = engine.cs.cash.get(engine.localNetId) || 0;
  const gear = engine.cs.gear.get(engine.localNetId) || {};
  const nat = getActiveNation();
  const myMember = engine.cs.roster.find((r) => r.id === engine.localNetId);
  const currentVehId = myMember?.tankClass || getActiveVehicleId(nat.id);

  $('buy-menu-cash').textContent = `$${cash}`;
  grid.innerHTML = '';

  for (const item of CS_BUY_ITEMS) {
    const owned = Boolean(gear[item.id]);
    const canAfford = cash >= item.cost;
    const btn = document.createElement('button');
    btn.className = `buy-card ${owned ? 'equipped' : ''}`;
    btn.disabled = owned || !canAfford;
    const extraTag = item.id === 'cs_uav' ? ` (${nat.uav.shortTag})` : item.id === 'cs_sam' ? ` (${nat.sam.shortTag})` : '';
    btn.innerHTML = `
      <div class="buy-top">
        <span>[${item.key}] ${t('cs_' + item.id + '_name')}${extraTag}</span>
        <span class="buy-cost">${owned ? t('bought') : '$' + item.cost}</span>
      </div>
      <div class="buy-desc">${t('cs_' + item.id + '_desc')}</div>
    `;
    btn.onclick = () => {
      if (engine.requestBuyItem(item.id)) renderBuyMenu();
    };
    grid.appendChild(btn);
  }

  // National vehicle swaps during CS Buy Phase
  vehGrid.innerHTML = '';
  for (const v of nat.vehicles) {
    const isCur = v.id === currentVehId;
    const price = Math.min(1800, Math.max(450, Math.round((v.cost * 0.28) / 50) * 50));
    const btn = document.createElement('button');
    btn.className = `buy-card ${isCur ? 'equipped' : ''}`;
    btn.disabled = isCur || cash < price;
    btn.innerHTML = `
      <div class="buy-top">
        <span>${v.name[lang] || v.name.en}</span>
      </div>
      <div class="buy-desc">${v.role[lang] || v.role.en}</div>
      <div class="buy-cost">${isCur ? t('equipped') : '$' + price}</div>
    `;
    btn.onclick = () => {
      if (engine.requestBuyItem(`veh:${v.id}`)) renderBuyMenu();
    };
    vehGrid.appendChild(btn);
  }
}

// ---------------- National Arsenal & Hangar Modal ----------------
function openGarageModal() {
  const nat = getActiveNation();
  previewTankId = getActiveVehicleId(nat.id);
  $('garage-gold').textContent = save.gold;
  renderGarage();
  $('modal-garage').classList.remove('hidden');
}

function renderGarage() {
  const lang = getLang();
  const nat = getActiveNation();
  const vehicles = nat.vehicles;
  if (!vehicles.some((v) => v.id === previewTankId)) {
    previewTankId = getActiveVehicleId(nat.id);
  }
  const tankDef = getVehicleDef(previewTankId, nat.id);
  const activeId = getActiveVehicleId(nat.id);
  const unlocked = tankDef.cost === 0 || save.unlockedTanks.includes(tankDef.id);
  const selected = activeId === tankDef.id;

  $('btn-garage-nation').innerHTML = `${renderFlagSvg(nat.id, 24, 16)} <span>${pickLoc(nat.name).toUpperCase()}</span>`;
  $('garage-gold').textContent = save.gold;
  $('garage-tank-role').textContent = tankDef.role[lang] || tankDef.role.en;
  $('garage-tank-title').textContent = tankDef.name[lang] || tankDef.name.en;
  $('garage-tank-desc').textContent = tankDef.desc[lang] || tankDef.desc.en;

  const bars = [
    ['statArmor', tankDef.statBars.armor],
    ['statPower', tankDef.statBars.power],
    ['statSpeed', tankDef.statBars.speed],
    ['statReload', tankDef.statBars.reload]
  ];
  $('garage-stat-bars').innerHTML = bars.map(([key, val]) => `
    <div class="stat-row">
      <span>${t(key)}</span>
      <div class="stat-track"><div class="stat-fill" style="width:${val}%"></div></div>
    </div>
  `).join('');

  const actionBtn = $('btn-garage-action');
  const trialBtn = $('btn-garage-trial');
  const stickyName = $('garage-sticky-name');
  const stickyBadge = $('garage-sticky-badge');
  const confirmBtn = $('btn-garage-confirm');
  const playBtn = $('btn-garage-play');

  const equipOrBuyVehicle = async (vehDef) => {
    const isVehUnlocked = vehDef.cost === 0 || save.unlockedTanks.includes(vehDef.id);
    if (isVehUnlocked) {
      save.selectedTankByNation[nat.id] = vehDef.id;
      previewTankId = vehDef.id;
      sound.buy();
      await persistSave();
      renderGarage();
      showBanner(`${t('tankConfirmedMsg')} ${pickLoc(vehDef.name)}`, '#4ade80');
      return true;
    }
    if (save.gold < vehDef.cost) {
      previewTankId = vehDef.id;
      renderGarage();
      showBanner(t('notEnoughCp'), '#ef4444');
      return false;
    }
    save.gold -= vehDef.cost;
    if (!save.unlockedTanks.includes(vehDef.id)) save.unlockedTanks.push(vehDef.id);
    save.selectedTankByNation[nat.id] = vehDef.id;
    previewTankId = vehDef.id;
    sound.powerup();
    await persistSave();
    renderGarage();
    showBanner(`${t('tankConfirmedMsg')} ${pickLoc(vehDef.name)}`, '#fbbf24');
    return true;
  };

  if (stickyName) stickyName.textContent = pickLoc(tankDef.name);
  if (stickyBadge) {
    stickyBadge.textContent = selected ? `★ ${t('selected')}` : unlocked ? t('select') : `${tankDef.cost} ◈`;
    stickyBadge.classList.toggle('is-active', selected);
  }

  if (selected) {
    actionBtn.textContent = `★ ${t('selected')}`;
    actionBtn.disabled = true;
    actionBtn.onclick = null;
    trialBtn.classList.add('hidden');
    if (confirmBtn) {
      confirmBtn.textContent = `★ ${t('selected')}`;
      confirmBtn.disabled = true;
      confirmBtn.onclick = null;
    }
  } else if (unlocked) {
    actionBtn.textContent = t('confirmTank');
    actionBtn.disabled = false;
    trialBtn.classList.add('hidden');
    actionBtn.onclick = () => equipOrBuyVehicle(tankDef);
    if (confirmBtn) {
      confirmBtn.textContent = t('confirmTank');
      confirmBtn.disabled = false;
      confirmBtn.onclick = () => equipOrBuyVehicle(tankDef);
    }
  } else {
    actionBtn.textContent = `${t('unlock')} — ${tankDef.cost} ◈`;
    actionBtn.disabled = save.gold < tankDef.cost;
    actionBtn.onclick = () => equipOrBuyVehicle(tankDef);
    if (confirmBtn) {
      confirmBtn.textContent = `${t('unlock')} • ${tankDef.cost} ◈`;
      confirmBtn.disabled = save.gold < tankDef.cost;
      confirmBtn.onclick = () => equipOrBuyVehicle(tankDef);
    }
    trialBtn.classList.remove('hidden');
    trialBtn.onclick = async () => {
      const ok = await platform.showRewarded(`TEST-DRIVE: ${tankDef.name.en}`);
      if (ok) {
        sound.rankUp();
        const sector = save.bestBreakthroughSector || 1;
        lastMatchLaunch = () => engine.startBreakthrough({
          sectorNum: sector,
          coop2p: false,
          difficulty: save.difficulty || 'officer',
          keepPerks: false,
          trialVehicleId: tankDef.id
        });
        enterGameplayUI();
        lastMatchLaunch();
        syncTouchControlsVisibility();
      }
    };
  }

  if (playBtn) {
    playBtn.disabled = !unlocked && save.gold < tankDef.cost;
    playBtn.onclick = async () => {
      sound.unlock();
      if (!selected) {
        const ok = await equipOrBuyVehicle(tankDef);
        if (!ok) return;
      }
      $('modal-garage').classList.add('hidden');
      launchBreakthrough(save.bestBreakthroughSector || 1, false, false);
    };
  }

  // Tab 1: National Armored Vehicles (7 unique vehicles incl. Anti-Drone SPAAG!) with inline 1-tap Confirm/Buy buttons!
  const tList = $('garage-tanks-list');
  tList.innerHTML = '';
  for (const cls of vehicles) {
    const isUnl = cls.cost === 0 || save.unlockedTanks.includes(cls.id);
    const isSel = activeId === cls.id;
    const canAfford = save.gold >= cls.cost;
    const card = document.createElement('div');
    card.className = `tank-card ${cls.id === previewTankId ? 'active' : ''} ${isSel ? 'deployed' : ''}`;
    const aaTag = cls.builtInAaLevel ? `<div class="spaag-badge">C-UAS AA LV.${cls.builtInAaLevel}</div>` : '';
    const actBtnHtml = isSel
      ? `<span class="tank-card-status is-deployed">★ ${t('selected')}</span>`
      : isUnl
        ? `<button type="button" class="tac-btn btn-olive btn-sm tank-card-act-btn">${t('confirmTank')}</button>`
        : `<button type="button" class="tac-btn btn-amber btn-sm tank-card-act-btn" ${!canAfford ? 'disabled' : ''}>${t('unlock')} • ${cls.cost} ◈</button>`;
    card.innerHTML = `
      <div class="tank-card-role">${pickLoc(cls.role)}</div>
      <div class="tank-card-name">${pickLoc(cls.name)}</div>
      ${aaTag}
      <div class="tank-card-foot">${actBtnHtml}</div>
    `;
    card.onclick = () => {
      sound.mapSelect();
      previewTankId = cls.id;
      renderGarage();
    };
    const inlineBtn = card.querySelector('.tank-card-act-btn');
    if (inlineBtn) {
      inlineBtn.onclick = (e) => {
        e.stopPropagation();
        equipOrBuyVehicle(cls);
      };
    }
    tList.appendChild(card);
  }

  // Tab 1.5: 4 Customizable Tank Chassis Module Slots (Build Crafting!)
  const mList = $('garage-modules-list');
  mList.innerHTML = '';
  const slotLabels = {
    ammo: { ru: 'СЛОТ 1: ОРУДИЕ И БОЕПРИПАСЫ', tr: 'SLOT 1: TOP VE MÜHİMMAT', az: 'SLOT 1: TOP VƏ SURSAT', en: 'SLOT 1: ORDNANCE & AMMO' },
    defense: { ru: 'СЛОТ 2: АКТИВНАЯ ЗАЩИТА (КАЗ)', tr: 'SLOT 2: AKTİF KORUMA (APS)', az: 'SLOT 2: AKTİV QORUMA (APS)', en: 'SLOT 2: ACTIVE PROTECTION' },
    engine: { ru: 'СЛОТ 3: СИЛОВАЯ УСТАНОВКА', tr: 'SLOT 3: MOTOR VE ZIRH', az: 'SLOT 3: MÜHƏRRİK VƏ GÖVDƏ', en: 'SLOT 3: POWERPLANT & HULL' },
    optics: { ru: 'СЛОТ 4: БОРТОВАЯ ЭЛЕКТРОНИКА', tr: 'SLOT 4: OPTİK VE RADAR', az: 'SLOT 4: OPTİKA VƏ RADAR', en: 'SLOT 4: AVIONICS & C-UAS' }
  };
  for (const slot of ['ammo', 'defense', 'engine', 'optics']) {
    const grp = document.createElement('div');
    grp.className = 'module-slot-group';
    const cardsHtml = CHASSIS_MODULES[slot].map((mod) => {
      const owned = mod.cost === 0 || (save.unlockedModules || []).includes(mod.id);
      const eq = save.loadout?.[slot] === mod.id;
      return `
        <button class="mod-card ${eq ? 'equipped' : ''}" data-mod-id="${mod.id}" data-slot="${slot}">
          <div class="mod-name">[${mod.code}] ${pickLoc(mod.name)}</div>
          <div class="mod-desc">${pickLoc(mod.desc)}</div>
          <div class="mod-price">${eq ? '★ ' + t('equipped') : owned ? t('select') : `${mod.cost} ◈`}</div>
        </button>
      `;
    }).join('');
    grp.innerHTML = `<div class="module-slot-title">${pickLoc(slotLabels[slot])}</div><div class="module-slot-grid">${cardsHtml}</div>`;
    grp.querySelectorAll('.mod-card').forEach((btn) => {
      btn.onclick = async () => {
        const mid = btn.dataset.modId;
        const sl = btn.dataset.slot;
        const mod = ALL_CHASSIS_MODULES[mid];
        if (!mod) return;
        const owned = mod.cost === 0 || (save.unlockedModules || []).includes(mid);
        if (!owned) {
          if (save.gold < mod.cost) {
            showBanner(t('notEnoughCp'), '#ef4444');
            return;
          }
          save.gold -= mod.cost;
          if (!Array.isArray(save.unlockedModules)) save.unlockedModules = [];
          save.unlockedModules.push(mid);
          sound.powerup();
        } else {
          sound.buy();
        }
        if (!save.loadout) save.loadout = { ammo: 'ammo_std', defense: 'def_std', engine: 'eng_std', optics: 'opt_std' };
        save.loadout[sl] = mid;
        await persistSave();
        renderGarage();
      };
    });
    mList.appendChild(grp);
  }

  // Tab 2: National Special Weapons Tech Tree (Unique SAM, UAV, Ballistic Missile, Turret!)
  const sList = $('garage-special-list');
  sList.innerHTML = '';
  const natTech = save.nationTech[nat.id] || { sam: 0, uav: 0, missile: 0, turret: 0 };
  const ars = computeNationArsenal(nat.id, natTech);
  const specEntries = [
    { id: 'sam', name: nat.sam.name[lang] || nat.sam.name.en, stat: `RNG ${ars.sam.range}px • HP ${ars.sam.hp} • CAP ${ars.sam.maxActive} • ${ars.sam.cost} CP`, desc: nat.sam.desc[lang] || nat.sam.desc.en },
    { id: 'uav', name: nat.uav.name[lang] || nat.uav.name.en, stat: `DMG ${ars.uav.damage} • x${ars.uav.count}${ars.uav.loiterShots ? ' + UCAV(' + ars.uav.loiterShots + ')' : ''} • ${ars.uav.cost} CP`, desc: nat.uav.desc[lang] || nat.uav.desc.en },
    { id: 'missile', name: nat.missile.name[lang] || nat.missile.name.en, stat: `DMG ${ars.missile.damage} • RAD ${ars.missile.radius}px • x${ars.missile.subStrikes} • ${ars.missile.cost} CP`, desc: nat.missile.desc[lang] || nat.missile.desc.en },
    { id: 'turret', name: nat.turret.name[lang] || nat.turret.name.en, stat: `DMG ${ars.turret.damage} • HP ${ars.turret.hp} • CAP ${ars.turret.maxActive} • ${ars.turret.cost} CP`, desc: nat.turret.desc[lang] || nat.turret.desc.en }
  ];

  for (const item of specEntries) {
    const def = NATION_TECH_TREE.find((x) => x.id === item.id);
    const lvl = natTech[item.id] || 0;
    const cost = getNationTechCost(item.id, lvl);
    const pips = Array.from({ length: def.maxLevel }, (_, i) => `<span class="upg-pip ${i < lvl ? 'filled' : ''}"></span>`).join('');
    const row = document.createElement('div');
    row.className = 'upg-row';
    row.innerHTML = `
      <div class="upg-info">
        <div class="upg-name">${item.name} (LV ${lvl}/${def.maxLevel})</div>
        <div class="upg-sub-stat">${item.stat}</div>
        <div class="upg-desc">${item.desc} — ${t('tech_' + item.id + '_desc')}</div>
        <div class="upg-pips">${pips}</div>
      </div>
      <button class="tac-btn ${cost && save.gold >= cost ? 'btn-amber' : ''} btn-sm" ${!cost || save.gold < cost ? 'disabled' : ''}>
        ${cost ? `${t('upgrade')} ${cost}◈` : t('maxed')}
      </button>
    `;
    row.querySelector('button').onclick = async () => {
      if (!cost || save.gold < cost) return;
      save.gold -= cost;
      if (!save.nationTech[nat.id]) save.nationTech[nat.id] = { sam: 0, uav: 0, missile: 0, turret: 0 };
      save.nationTech[nat.id][item.id] = lvl + 1;
      sound.buy();
      await persistSave();
      renderGarage();
    };
    sList.appendChild(row);
  }

  // Tab 3: Global Army Modernization
  const uList = $('garage-upgrades-list');
  uList.innerHTML = '';
  for (const u of PERMANENT_UPGRADES) {
    const lvl = save.upgrades[u.id] || 0;
    const cost = getUpgradeCost(u.id, lvl);
    const pips = Array.from({ length: u.maxLevel }, (_, i) => `<span class="upg-pip ${i < lvl ? 'filled' : ''}"></span>`).join('');
    const row = document.createElement('div');
    row.className = 'upg-row';
    row.innerHTML = `
      <div class="upg-info">
        <div class="upg-name">[${u.code}] ${t('upg_' + u.id + '_name')} (${lvl}/${u.maxLevel})</div>
        <div class="upg-desc">${t('upg_' + u.id + '_desc')}</div>
        <div class="upg-pips">${pips}</div>
      </div>
      <button class="tac-btn ${cost && save.gold >= cost ? 'btn-amber' : ''} btn-sm" ${!cost || save.gold < cost ? 'disabled' : ''}>
        ${cost ? `${t('upgrade')} ${cost}◈` : t('maxed')}
      </button>
    `;
    row.querySelector('button').onclick = async () => {
      if (!cost || save.gold < cost) return;
      save.gold -= cost;
      save.upgrades[u.id] = lvl + 1;
      sound.buy();
      await persistSave();
      renderGarage();
    };
    uList.appendChild(row);
  }
}

function startGaragePreviewLoop() {
  const pCanvas = $('garage-preview');
  const pCtx = pCanvas.getContext('2d');
  const tick = () => {
    requestAnimationFrame(tick);
    if ($('modal-garage').classList.contains('hidden')) return;
    previewAngle += 0.014;
    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);

    pCtx.save();
    pCtx.translate(125, 88);
    pCtx.strokeStyle = 'rgba(226, 157, 35, 0.25)';
    pCtx.lineWidth = 1.5;
    pCtx.beginPath();
    pCtx.ellipse(0, 8, 76, 44, 0, 0, Math.PI * 2);
    pCtx.stroke();
    pCtx.restore();

    const cls = getVehicleDef(previewTankId, save.nation);
    const previewAa = Math.max(cls.builtInAaLevel || 0, save.upgrades?.roof_aa || 0);
    drawTankSprite(pCtx, {
      x: 125,
      y: 88,
      bodyAngle: -Math.PI / 6 + Math.sin(previewAngle * 0.5) * 0.25,
      turretAngle: previewAngle,
      radius: (cls.radius || 13) * 2.15,
      colors: cls.colors,
      barrels: cls.barrels,
      weaponType: cls.weaponType,
      vehicleType: cls.vehicleType || 'tank',
      hullStyle: cls.hullStyle || 'ru_mbt',
      aaLevel: previewAa,
      aaAngle: -previewAngle * 1.4,
      trackPhase: previewAngle * 18,
      time: previewAngle * 2
    });
  };
  requestAnimationFrame(tick);
}

// ---------------- LAN / Online Multiplayer Squad Lobby ----------------
async function openLanModal() {
  $('modal-lan').classList.remove('hidden');
  $('lan-error').classList.add('hidden');
  populateLanNationAndTankSelects(save.nation);
  await refreshLanHub();
}

async function refreshLanHub() {
  const info = await lan.fetchLanInfo();
  renderLanUrls(info);
  const ok = await lan.connect();
  updateLanStatusBadge(ok);
  if (ok) lan.listRooms();
  renderLanRoomList(info.rooms || []);
}

function updateLanStatusBadge(online) {
  const pill = $('lan-status-pill');
  pill.className = `status-pill ${online ? 'online' : 'offline'}`;
  pill.textContent = online ? `${t('lanConnected')}${lan.pingMs ? ` (${lan.pingMs}ms)` : ''}` : t('lanDisconnected');
}

function renderLanUrls(info) {
  const box = $('lan-urls-box');
  box.innerHTML = '';
  const urls = info?.urls || [];
  if (urls.length === 0) {
    box.innerHTML = `<span style="font-size:11.5px;color:#fca5a5">${t('lanOfflineHint')}</span>`;
    return;
  }
  for (const url of urls) {
    const chip = document.createElement('div');
    chip.className = 'lan-url-chip';
    chip.innerHTML = `<span>${escapeHtml(url)}</span><button class="tac-btn btn-sm">${t('lanCopy')}</button>`;
    const btn = chip.querySelector('button');
    btn.onclick = () => {
      navigator.clipboard?.writeText(url).catch(() => {});
      btn.textContent = t('lanCopied');
      setTimeout(() => { btn.textContent = t('lanCopy'); }, 1400);
    };
    box.appendChild(chip);
  }
}

function renderLanRoomList(rooms) {
  const list = $('lan-rooms-list');
  list.innerHTML = '';
  if (!rooms || rooms.length === 0) {
    list.innerHTML = `<div class="lan-empty">${t('lanNoRooms')}</div>`;
    return;
  }
  for (const r of rooms) {
    const row = document.createElement('div');
    row.className = 'lan-room-row';
    const modeLabel = r.mode === 'lan_cs' ? 'TANK CS' : r.mode === 'lan_endless' ? 'ENDLESS' : 'CO-OP';
    row.innerHTML = `
      <div>
        <strong>${escapeHtml(r.code)}</strong> • ${escapeHtml(r.hostName)}
        <div style="font-size:11px;color:#94a5ae">${modeLabel} • ${r.count}/${r.maxPlayers}</div>
      </div>
      <button class="tac-btn btn-amber btn-sm" ${r.started || r.count >= r.maxPlayers ? 'disabled' : ''}>${t('lanJoin')}</button>
    `;
    row.querySelector('button').onclick = () => {
      lan.joinRoom({
        code: r.code,
        name: $('lan-name').value || 'COMMANDER',
        nation: save.nation,
        tankClass: getActiveVehicleId(save.nation)
      });
    };
    list.appendChild(row);
  }
}

function populateLanNationAndTankSelects(nationId) {
  const lang = getLang();
  const nSel = $('room-nation-select');
  nSel.innerHTML = '';
  for (const nat of NATION_LIST) {
    const opt = document.createElement('option');
    opt.value = nat.id;
    opt.textContent = `${nat.code} — ${nat.name[lang] || nat.name.en}`;
    opt.selected = nat.id === nationId;
    nSel.appendChild(opt);
  }

  const tSel = $('room-tank-select');
  const nat = getNation(nationId);
  const curVeh = getActiveVehicleId(nat.id);
  tSel.innerHTML = '';
  for (const cls of nat.vehicles) {
    const opt = document.createElement('option');
    opt.value = cls.id;
    opt.textContent = cls.name[lang] || cls.name.en;
    opt.selected = cls.id === curVeh;
    tSel.appendChild(opt);
  }
}

function appendRoomChat(name, text, team) {
  const log = $('room-chat-log');
  const line = document.createElement('div');
  line.className = 'chat-line';
  const col = team === 'red' ? '#f87171' : '#38bdf8';
  line.innerHTML = `<strong style="color:${col}">${escapeHtml(name)}:</strong> ${escapeHtml(text)}`;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
}

function renderLanRoomView(room) {
  if (!room) {
    $('lan-browse-view').classList.remove('hidden');
    $('lan-room-view').classList.add('hidden');
    return;
  }
  $('lan-browse-view').classList.add('hidden');
  $('lan-room-view').classList.remove('hidden');

  const isHost = room.hostId === lan.id;
  const lang = getLang();
  $('room-code-display').textContent = room.code;

  const modeSel = $('room-mode-select');
  modeSel.value = room.mode;
  modeSel.disabled = !isHost;

  const mapSel = $('room-map-select');
  mapSel.innerHTML = '';
  if (room.mode === 'lan_cs') {
    CS_MAPS.forEach((m, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = m.name[lang] || m.name.en;
      mapSel.appendChild(opt);
    });
  } else if (room.mode === 'lan_endless') {
    ['city', 'steppe', 'winter', 'desert', 'jungle', 'citadel'].forEach((b, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = t(`biome_${b}`);
      mapSel.appendChild(opt);
    });
  } else {
    WORLD_REGIONS.forEach((reg, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = `#${reg.num} ${reg.name[lang] || reg.name.en}${reg.isBoss ? ' [BOSS]' : ''}`;
      mapSel.appendChild(opt);
    });
  }
  mapSel.value = String(room.mapIndex || 0);
  mapSel.disabled = !isHost;

  $('room-bots-wrap').classList.toggle('hidden', room.mode !== 'lan_cs');
  $('room-bots-check').checked = Boolean(room.fillBots);
  $('room-bots-check').disabled = !isHost;

  $('room-team-picker').classList.toggle('hidden', room.mode !== 'lan_cs');
  $('btn-room-start').classList.toggle('hidden', !isHost);
  $('room-wait-hint').classList.toggle('hidden', isHost);

  const me = room.players.find((p) => p.id === lan.id);
  $('btn-room-ready').textContent = me?.ready ? `✓ ${t('lanReady')}` : t('lanNotReady');

  const grid = $('room-players-grid');
  grid.innerHTML = '';
  for (const p of room.players) {
    const pNat = getNation(p.nation || 'ru');
    const pVeh = getVehicleDef(p.tankClass, pNat.id);
    const card = document.createElement('div');
    card.className = `room-player-card ${p.team === 'red' ? 'team-red-card' : ''}`;
    card.innerHTML = `
      <div>
        <div class="rp-name">${renderFlagSvg(pNat.id, 18, 12)} ${escapeHtml(p.name)} ${p.isHost ? '★' : ''}</div>
        <div class="rp-sub">${pVeh.name[lang] || pVeh.name.en}${room.mode === 'lan_cs' ? ` • ${p.team.toUpperCase()}` : ''}</div>
      </div>
      <span class="rp-badge ${p.ready ? 'ready' : ''}">${p.isHost ? t('lanHost') : p.ready ? t('lanReady') : '...'}</span>
    `;
    grid.appendChild(card);
  }
}

// Wire LAN Client Events
lan.on('status', ({ connected }) => updateLanStatusBadge(connected));
lan.on('ping', () => updateLanStatusBadge(lan.connected));
lan.on('room_list', (rooms) => renderLanRoomList(rooms));
lan.on('room_joined', (room) => {
  $('lan-error').classList.add('hidden');
  $('room-chat-log').innerHTML = '';
  renderLanRoomView(room);
});
lan.on('room_update', (room) => renderLanRoomView(room));
lan.on('room_left', () => {
  renderLanRoomView(null);
  lan.listRooms();
});
lan.on('chat', ({ name, text, team }) => appendRoomChat(name, text, team));
lan.on('error', ({ code }) => {
  const errEl = $('lan-error');
  errEl.textContent = code === 'ROOM_FULL' ? t('lanErrFull') : code === 'MATCH_ALREADY_STARTED' ? t('lanErrStarted') : t('lanErrNotFound');
  errEl.classList.remove('hidden');
});
lan.on('match_start', ({ room }) => {
  sound.unlock();
  enterGameplayUI();
  engine.startLanMatch({ lanClient: lan, room });
});
lan.on('lobby_return', (room) => {
  showScreenMenu();
  openLanModal();
  renderLanRoomView(room);
});
lan.on('peer_input', ({ fromId, input }) => engine.handlePeerInput(fromId, input));
lan.on('peer_buy', ({ fromId, itemId }) => engine.handlePeerBuy(fromId, itemId));
lan.on('peer_command', ({ fromId, cmdId, tx, ty, nation }) => engine.handlePeerCommand(fromId, cmdId, tx, ty, nation));
lan.on('state', ({ snapshot }) => engine.applyLanSnapshot(snapshot));

// ---------------- Map Editor ----------------
const ED_TILE = 24;
let editorGrid = Array.from({ length: GRID_H }, () => new Array(GRID_W).fill(0));
let editorTool = TILE.BRICK;
let editorPainting = false;

function openEditorModal() {
  $('modal-editor').classList.remove('hidden');
  renderEditorCanvas();
}

function renderEditorCanvas() {
  const eCanvas = $('editor-canvas');
  const ctx = eCanvas.getContext('2d');
  const biome = BIOMES[$('editor-biome').value] || BIOMES.city;
  const isCs = $('editor-mode').value === 'cs';

  ctx.fillStyle = biome.groundA;
  ctx.fillRect(0, 0, eCanvas.width, eCanvas.height);

  for (let r = 0; r < GRID_H; r++) {
    for (let c = 0; c < GRID_W; c++) {
      const x = c * ED_TILE;
      const y = r * ED_TILE;
      const val = editorGrid[r][c];
      if (val === TILE.BRICK) {
        ctx.fillStyle = biome.brickTop;
        ctx.fillRect(x + 1, y + 1, ED_TILE - 2, ED_TILE - 2);
        ctx.fillStyle = biome.brickMortar;
        ctx.fillRect(x + 1, y + ED_TILE / 2, ED_TILE - 2, 1.5);
      } else if (val === TILE.STEEL) {
        ctx.fillStyle = biome.steelTop;
        ctx.fillRect(x + 1, y + 1, ED_TILE - 2, ED_TILE - 2);
        ctx.strokeStyle = '#1f282d';
        ctx.strokeRect(x + 4, y + 4, ED_TILE - 8, ED_TILE - 8);
      } else if (val === TILE.WATER) {
        ctx.fillStyle = biome.waterB;
        ctx.fillRect(x, y, ED_TILE, ED_TILE);
      } else if (val === TILE.BUSH) {
        ctx.fillStyle = biome.bushB;
        ctx.beginPath();
        ctx.arc(x + ED_TILE / 2, y + ED_TILE / 2, ED_TILE * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else if (val === TILE.ICE) {
        ctx.fillStyle = '#a7cde0';
        ctx.fillRect(x + 1, y + 1, ED_TILE - 2, ED_TILE - 2);
      } else if (val === TILE.FUEL) {
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(x + 2, y + 2, ED_TILE - 4, ED_TILE - 4);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x + 6, y + 4, 4, ED_TILE - 8);
      } else if (val === TILE.MINE) {
        ctx.fillStyle = '#2d352a';
        ctx.beginPath();
        ctx.arc(x + ED_TILE / 2, y + ED_TILE / 2, ED_TILE * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(x + ED_TILE / 2, y + ED_TILE / 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.strokeRect(x, y, ED_TILE, ED_TILE);
    }
  }

  for (const [c, r] of BLUE_HQ_RING) {
    ctx.strokeStyle = 'rgba(226,157,35,0.5)';
    ctx.strokeRect(c * ED_TILE + 2, r * ED_TILE + 2, ED_TILE - 4, ED_TILE - 4);
  }
  for (const [c, r] of BLUE_HQ_TILES) {
    ctx.fillStyle = 'rgba(226,157,35,0.7)';
    ctx.fillRect(c * ED_TILE + 2, r * ED_TILE + 2, ED_TILE - 4, ED_TILE - 4);
  }
  if (isCs) {
    for (const [c, r] of RED_HQ_RING) {
      ctx.strokeStyle = 'rgba(239,68,68,0.5)';
      ctx.strokeRect(c * ED_TILE + 2, r * ED_TILE + 2, ED_TILE - 4, ED_TILE - 4);
    }
    for (const [c, r] of RED_HQ_TILES) {
      ctx.fillStyle = 'rgba(239,68,68,0.7)';
      ctx.fillRect(c * ED_TILE + 2, r * ED_TILE + 2, ED_TILE - 4, ED_TILE - 4);
    }
  }
}

function paintEditorAt(ev) {
  const eCanvas = $('editor-canvas');
  const rect = eCanvas.getBoundingClientRect();
  const c = Math.floor((((ev.clientX - rect.left) / rect.width) * eCanvas.width) / ED_TILE);
  const r = Math.floor((((ev.clientY - rect.top) / rect.height) * eCanvas.height) / ED_TILE);
  if (r < 0 || r >= GRID_H || c < 0 || c >= GRID_W) return;
  editorGrid[r][c] = editorTool;
  if ($('editor-symmetry').checked) editorGrid[r][GRID_W - 1 - c] = editorTool;
  renderEditorCanvas();
}

function buildEditorMapDef() {
  return {
    id: `custom_${Date.now()}`,
    name: ($('editor-name').value || '').trim() || `Sector ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    biome: $('editor-biome').value,
    mode: $('editor-mode').value,
    rows: editorGrid.map((row) => [...row])
  };
}

function launchCustomMap(cm) {
  sound.unlock();
  if (cm.mode === 'cs') {
    lastMatchLaunch = () => engine.startCsLocal({ mapIndex: 0, withP2: false, customMap: cm });
  } else {
    lastMatchLaunch = () => engine.startCampaign({ levelId: 1, coop2p: false, customMap: cm });
  }
  enterGameplayUI();
  lastMatchLaunch();
}

// ---------------- Forward Breakthrough, Roguelite Power Draft & Ranks/Contracts Modals ----------------
function openBreakthroughModal() {
  const best = save.bestBreakthroughSector || 1;
  selectedBtSector = Math.max(1, Math.min(best, selectedBtSector || best));
  $('bt-best-sector').textContent = best;
  $('bt-start-sector').textContent = selectedBtSector;
  $('btn-bt-sec-prev').disabled = selectedBtSector <= 1;
  $('btn-bt-sec-next').disabled = selectedBtSector >= best;
  syncDifficultyUI();
  $('modal-breakthrough').classList.remove('hidden');
}

function launchBreakthrough(sectorNum, coop2p = false, keepPerks = false) {
  sound.unlock();
  const difficulty = save.difficulty || 'officer';
  lastMatchLaunch = () => engine.startBreakthrough({ sectorNum, coop2p, difficulty, keepPerks, trialVehicleId: null });
  enterGameplayUI();
  lastMatchLaunch();
}

function showPowerDraftModal(cards) {
  const lang = getLang();
  const grid = $('draft-cards-grid');
  grid.innerHTML = '';
  for (const c of cards) {
    const btn = document.createElement('button');
    btn.className = `draft-card rarity-${c.rarity || 'common'}`;
    btn.innerHTML = `
      <div class="dc-tag">${lang === 'ru' ? c.tag : c.tagEn}</div>
      <div class="dc-name">${pickLoc(c.name)}</div>
      <div class="dc-desc">${pickLoc(c.desc)}</div>
      <div class="dc-pick">▶ ${t('installCard')}</div>
    `;
    btn.onclick = () => {
      $('modal-draft').classList.add('hidden');
      engine.applyPowerCard(c.id, true);
      btn.blur();
      syncTouchControlsVisibility();
    };
    grid.appendChild(btn);
  }
  $('modal-draft').classList.remove('hidden');
  syncTouchControlsVisibility();
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

let activeContractsTab = 'history';

function setContractsTab(tab = 'history') {
  activeContractsTab = tab;
  $('ctab-history')?.classList.toggle('active', tab === 'history');
  $('ctab-rewards')?.classList.toggle('active', tab === 'rewards');
  $('ctab-medals')?.classList.toggle('active', tab === 'medals');
  $('contracts-tab-history')?.classList.toggle('hidden', tab !== 'history');
  $('contracts-tab-rewards')?.classList.toggle('hidden', tab !== 'rewards');
  $('contracts-tab-medals')?.classList.toggle('hidden', tab !== 'medals');
}

function openContractsModal(preferredTab = null) {
  renderContractsModal();
  if (preferredTab) {
    setContractsTab(preferredTab);
  } else {
    setContractsTab(hasAnyClaimableReward() ? 'rewards' : 'history');
  }
  $('modal-contracts').classList.remove('hidden');
}

function formatHistoryDate(ts) {
  try {
    const d = new Date(ts);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${dd}.${mm} ${hh}:${mi}`;
  } catch {
    return '';
  }
}

function renderContractsModal() {
  const lang = getLang();
  $('contracts-gold').textContent = save.gold;
  const rInfo = getRankInfo(save.rankXp || 0);
  const nextXpTxt = rInfo.next
    ? `${save.rankXp || 0} / ${rInfo.next.xp} XP -> ${pickLoc(rInfo.next)}`
    : `${save.rankXp || 0} XP (MAX RANK)`;
  $('rank-hero-card').innerHTML = `
    <div class="rank-hero-top">
      <div class="rank-hero-title">★ [${rInfo.rank.code}] ${pickLoc(rInfo.rank).toUpperCase()}</div>
      <div class="rank-hero-bonus">+${Math.round(rInfo.dmgBonus * 100)}% DMG • +${Math.round(rInfo.goldBonus * 100)}% ◈ • +${rInfo.startCpBonus} CP</div>
    </div>
    <div style="font-size:11px;color:#94a5ae;margin-top:4px;">${nextXpTxt}</div>
    <div class="rank-xp-track"><div class="rank-xp-fill" style="width:${Math.round(rInfo.progress * 100)}%"></div></div>
  `;

  // Tab claim indicator badges
  const dailyOrContractReady = (save.lastDailyDate !== todayKey()) || CONTRACT_TEMPLATES.some((tpl) => {
    const st = save.contracts?.[tpl.id];
    return st && !st.claimed && (st.prog || 0) >= tpl.target;
  });
  const ctabRew = $('ctab-rewards');
  if (ctabRew) ctabRew.textContent = dailyOrContractReady ? `${t('ctabRewards')} • !` : t('ctabRewards');

  // ---------------- TAB 1: SERVICE RECORD, CONQUERED CITIES/STARS & PERSISTENT BATTLE HISTORY ----------------
  const saveBanner = $('service-save-status');
  if (saveBanner) {
    saveBanner.textContent = platform.isEmbeddedPortal() ? `✓ ${t('saveStatusCloud')}` : `✓ ${t('saveStatusLocal')}`;
  }

  const capturedList = Array.from(new Set(save.capturedRegions || []));
  const totalStars = Object.values(save.regionStars || {}).reduce((acc, s) => acc + (Number(s) || 0), 0);
  const maxStars = WORLD_REGIONS.length * 3;
  const totalVehicles = NATION_LIST.reduce((acc, n) => acc + n.vehicles.length, 0);
  const ownedVehicles = (save.unlockedTanks || []).length;

  const sGrid = $('service-record-grid');
  if (sGrid) {
    const statCards = [
      { val: `${capturedList.length}/${WORLD_REGIONS.length}`, lbl: t('statCaptured'), cls: 'val-green' },
      { val: `★ ${totalStars}/${maxStars}`, lbl: t('statTotalStars'), cls: '' },
      { val: `${save.battlesWon || 0}`, lbl: t('statWins'), cls: 'val-sky' },
      { val: `${save.totalKills || 0}`, lbl: t('statKills'), cls: '' },
      { val: `S${save.bestBreakthroughSector || 1}`, lbl: t('statBestSector'), cls: 'val-green' },
      { val: `W${save.bestEndlessWave || 0}`, lbl: t('statBestWave'), cls: 'val-sky' },
      { val: `${ownedVehicles}/${totalVehicles}`, lbl: t('statVehicles'), cls: '' },
      { val: `${save.marshalWins || 0}`, lbl: t('statMarshalWins'), cls: '' }
    ];
    sGrid.innerHTML = statCards.map((c) => `
      <div class="service-stat-card">
        <div class="service-stat-val ${c.cls}">${c.val}</div>
        <div class="service-stat-lbl">${c.lbl}</div>
      </div>
    `).join('');
  }

  const cityEl = $('conquered-cities-list');
  if (cityEl) {
    const homeIds = new Set(NATION_LIST.map((n) => n.homeRegionId));
    const sortedCities = capturedList
      .map((id) => REGION_BY_ID[id])
      .filter(Boolean)
      .sort((a, b) => ((save.regionStars?.[b.id] || 0) - (save.regionStars?.[a.id] || 0)));
    cityEl.innerHTML = sortedCities.map((reg) => {
      const st = save.regionStars?.[reg.id] || 0;
      const isHome = homeIds.has(reg.id) && st === 0;
      const starHtml = st > 0
        ? `<span class="city-stars">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`
        : `<span class="city-home-tag">${isHome ? t('homeBaseTag') : '★'}</span>`;
      return `<div class="city-chip ${isHome ? 'home-base' : ''}"><span>${pickLoc(reg.name)}</span>${starHtml}</div>`;
    }).join('');
  }

  const histEl = $('battle-history-list');
  if (histEl) {
    const history = Array.isArray(save.battleHistory) ? save.battleHistory : [];
    if (!history.length) {
      histEl.innerHTML = `<div class="history-empty">${t('battleLogEmpty')}</div>`;
    } else {
      histEl.innerHTML = history.map((h) => {
        const modeTag = h.mode === 'breakthrough' || h.mode === 'breakthrough_coop'
          ? t('mode_breakthrough')
          : h.mode === 'world' || h.mode === 'world_coop'
            ? t('mode_world')
            : h.mode === 'endless' || h.mode === 'lan_endless'
              ? t('mode_endless')
              : h.mode === 'cs_local' || h.mode === 'lan_cs'
                ? t('mode_cs')
                : t('mode_custom');
        const title = lang === 'ru' ? (h.titleRu || h.titleEn || modeTag) : (h.titleEn || h.titleRu || modeTag);
        const veh = lang === 'ru' ? (h.vehRu || h.vehEn || '') : (h.vehEn || h.vehRu || '');
        const nat = getNation(h.nationId || save.nation);
        const diffLbl = t(`diff_${h.difficulty || 'officer'}`);
        const stStr = h.stars > 0 ? ('★'.repeat(h.stars) + '☆'.repeat(Math.max(0, 3 - h.stars))) : '—';
        const winCls = h.victory ? 'win' : 'loss';
        return `
          <div class="history-row ${winCls}">
            <div class="history-main">
              <div class="history-top">
                <span class="history-badge ${winCls}">${h.victory ? t('logVictory') : t('logDefeat')}</span>
                <span class="history-mode">${modeTag}</span>
                <span class="history-title">${title}</span>
              </div>
              <div class="history-meta">${pickLoc(nat.shortName)} • ${veh} • ${diffLbl} • ${t('killsShort')}: ${h.kills || 0}${h.bestCombo >= 2 ? ` • x${h.bestCombo}` : ''}</div>
            </div>
            <div class="history-right">
              <div class="history-stars">${stStr}</div>
              <div class="history-loot">+${h.gold || 0}◈ • +${h.xp || 0} XP</div>
              <div class="history-date">${formatHistoryDate(h.ts)}</div>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // 7-Day Daily Supply Streak
  const claimedToday = save.lastDailyDate === todayKey();
  const nextDayIdx = (save.dailyStreak || 0) % DAILY_STREAK_REWARDS.length;
  const dGrid = $('daily-streak-grid');
  dGrid.innerHTML = DAILY_STREAK_REWARDS.map((d, idx) => {
    const isCur = !claimedToday && idx === nextDayIdx;
    const isDone = idx < (save.dailyStreak || 0) % 7 || (claimedToday && idx === ((save.dailyStreak - 1 + 7) % 7));
    return `
      <div class="daily-cell ${isCur ? 'current' : isDone ? 'done' : ''}">
        <div class="daily-day">D${d.day}</div>
        <div class="daily-val">${d.gold}◈</div>
      </div>
    `;
  }).join('');
  $('btn-daily-claim').disabled = claimedToday;
  $('btn-daily-claim-2x').disabled = claimedToday;
  $('btn-daily-claim').textContent = claimedToday ? t('dailyClaimed') : t('dailyClaim');

  // Combat Contracts
  const cList = $('contracts-list');
  cList.innerHTML = '';
  if (!save.contracts) save.contracts = {};
  for (const tpl of CONTRACT_TEMPLATES) {
    const state = save.contracts[tpl.id] || { prog: 0, claimed: false };
    const prog = Math.min(tpl.target, state.prog || 0);
    const done = prog >= tpl.target;
    const row = document.createElement('div');
    row.className = 'upg-row';
    row.innerHTML = `
      <div class="upg-info">
        <div class="upg-name">${pickLoc(tpl)} (${prog}/${tpl.target})</div>
        <div class="upg-sub-stat">+${tpl.gold} ◈  •  +${tpl.xp} XP</div>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        <button class="tac-btn btn-olive btn-sm btn-claim-1x" ${!done || state.claimed ? 'disabled' : ''}>${state.claimed ? t('bought') : t('claimReward')}</button>
        <button class="tac-btn btn-amber btn-sm btn-claim-2x" ${!done || state.claimed ? 'disabled' : ''}>${t('claimReward2x')}</button>
      </div>
    `;
    const claimFn = async (mult) => {
      if (mult === 2) {
        const ok = await platform.showRewarded(`x2 CONTRACT REWARD (+${tpl.gold * 2} GOLD)`);
        if (!ok) return;
      }
      save.gold += tpl.gold * mult;
      save.rankXp = (save.rankXp || 0) + tpl.xp * mult;
      save.contracts[tpl.id] = { prog: 0, claimed: false };
      sound.rankUp();
      await persistSave();
      renderContractsModal();
    };
    row.querySelector('.btn-claim-1x').onclick = () => claimFn(1);
    row.querySelector('.btn-claim-2x').onclick = () => claimFn(2);
    cList.appendChild(row);
  }

  // 12 Permanent Offline Combat Medals / Achievements
  const mList = $('medals-list');
  if (mList) {
    mList.innerHTML = '';
    if (!Array.isArray(save.claimedMedals)) save.claimedMedals = [];
    const statValues = {
      lifetimeKills: save.totalKills || 0,
      lifetimeAirKills: save.lifetimeAirKills || 0,
      lifetimeBarrels: save.lifetimeBarrels || 0,
      lifetimeRepairs: save.lifetimeRepairs || 0,
      bestCombo: save.bestCombo || 0,
      bestBreakthroughSector: save.bestBreakthroughSector || 1,
      marshalWins: save.marshalWins || 0,
      capturedCount: new Set(save.capturedRegions || []).size,
      unlockedTanksCount: (save.unlockedTanks || []).length
    };
    for (const m of MILITARY_MEDALS) {
      const val = statValues[m.stat] || 0;
      const clamped = Math.min(m.target, val);
      const isClaimed = save.claimedMedals.includes(m.id);
      const canClaim = !isClaimed && val >= m.target;
      const card = document.createElement('div');
      card.className = `medal-card ${isClaimed ? 'claimed' : canClaim ? 'ready' : ''}`;
      card.innerHTML = `
        <div class="medal-badge">${m.code}</div>
        <div class="medal-body">
          <div class="medal-name">${pickLoc(m)}</div>
          <div class="medal-desc">${lang === 'ru' ? m.descRu : lang === 'tr' ? (m.descTr || m.descEn) : lang === 'az' ? (m.descAz || m.descTr || m.descEn) : m.descEn}</div>
          <div class="medal-prog">${clamped}/${m.target} • +${m.gold}◈ +${m.xp} XP</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;">
          <button class="tac-btn btn-olive btn-sm btn-m-claim" ${!canClaim ? 'disabled' : ''}>${isClaimed ? t('medalClaimed') : t('claimReward')}</button>
          ${canClaim ? `<button class="tac-btn btn-amber btn-sm btn-m-claim2x">${t('claimReward2x')}</button>` : ''}
        </div>
      `;
      const doClaim = async (mult) => {
        if (!canClaim) return;
        if (mult === 2) {
          const ok = await platform.showRewarded(`x2 MEDAL REWARD (+${m.gold * 2} GOLD)`);
          if (!ok) return;
        }
        save.claimedMedals.push(m.id);
        save.gold += m.gold * mult;
        save.rankXp = (save.rankXp || 0) + m.xp * mult;
        sound.rankUp();
        await persistSave();
        renderContractsModal();
      };
      card.querySelector('.btn-m-claim').onclick = () => doClaim(1);
      const btn2x = card.querySelector('.btn-m-claim2x');
      if (btn2x) btn2x.onclick = () => doClaim(2);
      mList.appendChild(card);
    }
    const readyMedals = MILITARY_MEDALS.filter((m) => !save.claimedMedals.includes(m.id) && (statValues[m.stat] || 0) >= m.target).length;
    const ctabMed = $('ctab-medals');
    if (ctabMed) ctabMed.textContent = readyMedals > 0 ? `${t('ctabMedals')} • ${readyMedals}!` : t('ctabMedals');
  }
}

// ---------------- Pause & Result Modals ----------------
function togglePause() {
  if (engine.mode === 'demo' || engine.matchEnded) return;
  const next = !engine.paused;
  if (!engine.isLan) engine.setPaused(next);
  if (next) platform.gameplayStop();
  else platform.gameplayStart();
  $('btn-pause-worldmap').classList.toggle('hidden', engine.mode !== 'world' && engine.mode !== 'world_coop');
  $('modal-pause').classList.toggle('hidden', !next);
  syncTouchControlsVisibility();
}

async function showResultModal(summary) {
  lastResultSummary = summary;
  $('modal-buy').classList.add('hidden');
  $('modal-pause').classList.add('hidden');

  const isWorld = summary.mode === 'world' || summary.mode === 'world_coop';
  const isBt = summary.mode === 'breakthrough' || summary.mode === 'breakthrough_coop';
  const passiveIncome = summary.victory ? getPassiveWorldIncome() : 0;
  const totalReward = (summary.goldEarned || 0) + passiveIncome;

  const prevRankId = getRankInfo(save.rankXp || 0).rank.id;
  if (totalReward > 0) save.gold += totalReward;
  if (summary.xpEarned) save.rankXp = (save.rankXp || 0) + summary.xpEarned;
  if (summary.kills) save.totalKills = (save.totalKills || 0) + summary.kills;
  if (summary.endlessWave && summary.endlessWave > (save.bestEndlessWave || 0)) {
    save.bestEndlessWave = summary.endlessWave;
  }

  // Update Daily Contract progress & Lifetime Medal stats from live match telemetry!
  if (!save.contracts) save.contracts = {};
  const ms = summary.matchStats || {};
  save.lifetimeAirKills = (save.lifetimeAirKills || 0) + (ms.airKills || 0);
  save.lifetimeBarrels = (save.lifetimeBarrels || 0) + (ms.barrels || 0);
  save.lifetimeRepairs = (save.lifetimeRepairs || 0) + (ms.repairs || 0);
  if ((summary.bestCombo || 0) > (save.bestCombo || 0)) save.bestCombo = summary.bestCombo;
  if (summary.marshalWin) save.marshalWins = (save.marshalWins || 0) + 1;
  const addProg = (statKey, delta) => {
    if (!delta) return;
    for (const tpl of CONTRACT_TEMPLATES) {
      if (tpl.stat === statKey) {
        const st = save.contracts[tpl.id] || { prog: 0, claimed: false };
        st.prog = Math.min(tpl.target, (st.prog || 0) + delta);
        save.contracts[tpl.id] = st;
      }
    }
  };
  addProg('kills', ms.kills || summary.kills || 0);
  addProg('airKills', ms.airKills || 0);
  addProg('repairs', ms.repairs || 0);
  addProg('barrels', ms.barrels || 0);
  addProg('sectors', ms.sectors || 0);
  if (summary.victory) addProg('wins', 1);

  let newlyCaptured = false;
  if (summary.victory) {
    save.battlesWon = (save.battlesWon || 0) + 1;
    if (isBt && summary.breakthroughSector) {
      save.bestBreakthroughSector = Math.max(save.bestBreakthroughSector || 1, summary.breakthroughSector + 1);
    }
    if (isWorld && summary.regionId) {
      if (!save.capturedRegions.includes(summary.regionId)) {
        save.capturedRegions.push(summary.regionId);
        newlyCaptured = true;
      }
      const prevSt = save.regionStars[summary.regionId] || 0;
      save.regionStars[summary.regionId] = Math.max(prevSt, summary.stars || 1);
    }
  }
  const newRankInfo = getRankInfo(save.rankXp || 0);
  const rankPromoted = newRankInfo.rank.id > prevRankId;
  if (rankPromoted) {
    setTimeout(() => sound.rankUp(), 450);
  }

  // Record persistent Battle History entry (saved to localStorage + platform cloud!)
  if (!Array.isArray(save.battleHistory)) save.battleHistory = [];
  const activeVeh = getVehicleDef(getActiveVehicleId(save.nation));
  let titleRu = summary.opName?.ru || '';
  let titleEn = summary.opName?.en || '';
  if (isWorld && summary.regionId && REGION_BY_ID[summary.regionId]) {
    const reg = REGION_BY_ID[summary.regionId];
    titleRu = reg.name.ru;
    titleEn = reg.name.en;
  } else if (isBt) {
    const secNum = summary.breakthroughSector || 1;
    titleRu = `Сектор ${secNum}${titleRu ? ` • ${titleRu}` : ''}`;
    titleEn = `Sector ${secNum}${titleEn ? ` • ${titleEn}` : ''}`;
  } else if (summary.mode === 'endless' || summary.mode === 'lan_endless') {
    const wNum = summary.endlessWave || 1;
    titleRu = `${titleRu || 'Оборона'} — Волна ${wNum}`;
    titleEn = `${titleEn || 'Defense'} — Wave ${wNum}`;
  } else if (summary.mode === 'cs_local' || summary.mode === 'lan_cs') {
    titleRu = titleRu || 'Танковый CS (3v3)';
    titleEn = titleEn || 'Tank CS (3v3)';
  }
  save.battleHistory.unshift({
    ts: Date.now(),
    mode: summary.mode,
    titleRu: titleRu || 'Операция',
    titleEn: titleEn || 'Operation',
    vehRu: activeVeh?.name?.ru || activeVeh?.id || 'Tank',
    vehEn: activeVeh?.name?.en || activeVeh?.id || 'Tank',
    nationId: save.nation,
    difficulty: summary.difficulty || save.difficulty || 'officer',
    victory: Boolean(summary.victory),
    stars: summary.victory ? (summary.stars || 1) : 0,
    kills: summary.kills || 0,
    bestCombo: summary.bestCombo || 0,
    gold: totalReward,
    xp: summary.xpEarned || 0
  });
  if (save.battleHistory.length > 30) save.battleHistory = save.battleHistory.slice(0, 30);

  lastResultSummary.totalReward = totalReward;
  await persistSave();

  const isCs = summary.mode === 'cs_local' || summary.mode === 'lan_cs';
  const isEnd = summary.mode === 'endless' || summary.mode === 'lan_endless';

  $('result-title').textContent = isCs
    ? (summary.reason === 'cs_blue' ? t('csBlueWin') : t('csRedWin'))
    : isEnd
      ? `${t('wave')} ${summary.endlessWave || 1}`
      : (summary.victory ? t('victoryTitle') : t('defeatTitle'));
  $('result-title').style.color = (summary.victory || isEnd) ? '#fbbf24' : '#ef4444';

  $('result-stars').textContent = summary.victory
    ? ('★'.repeat(summary.stars || 3) + '☆'.repeat(3 - (summary.stars || 3)))
    : isEnd ? 'DEFENSE LOG' : 'X';

  const lang = getLang();
  $('result-reason').textContent = rankPromoted
    ? `${t('rankPromoted')} ${pickLoc(newRankInfo.rank)}`
    : summary.reason === 'breakthrough_captured'
      ? t('breakthroughCapturedMsg')
      : newlyCaptured
        ? t('regionCapturedMsg')
        : summary.reason === 'hq'
          ? t('hqDestroyed')
          : summary.reason === 'tanks'
            ? t('allDestroyed')
            : '';

  const rows = [];
  if (summary.kills !== undefined) rows.push([t('killsLabel'), summary.kills]);
  if ((summary.bestCombo || 0) >= 2) rows.push([t('bestComboLabel'), `x${summary.bestCombo}`]);
  if (summary.hqBonus !== undefined) rows.push([t('hqBonusLabel'), `+${summary.hqBonus} ◈`]);
  if (passiveIncome > 0) rows.push([t('incomeBonusLabel'), `+${passiveIncome} ◈`]);
  if (summary.xpEarned) rows.push([t('xpLabel'), `+${summary.xpEarned} XP`]);
  rows.push([t('rewardLabel'), `+${totalReward} ◈`]);
  $('result-stats').innerHTML = rows.map(([k, v]) => `<div class="rstat-row"><span>${k}</span><strong>${v}</strong></div>`).join('');

  const nextSecBtn = $('btn-result-next-sector');
  if (isBt && summary.victory) {
    const nextSec = (summary.breakthroughSector || 1) + 1;
    nextSecBtn.textContent = `${t('breakthroughNext')} ${nextSec} (${summary.activePerksCount || 0} PERKS!)`;
    nextSecBtn.classList.remove('hidden');
    nextSecBtn.onclick = () => {
      $('modal-result').classList.add('hidden');
      launchBreakthrough(nextSec, summary.mode === 'breakthrough_coop', true);
    };
  } else {
    nextSecBtn.classList.add('hidden');
  }

  $('btn-result-ad-double').classList.toggle('hidden', totalReward <= 0);
  $('btn-result-ad-double').disabled = false;
  $('btn-result-ad-revive').classList.toggle('hidden', !summary.canRevive);
  $('btn-result-worldmap').classList.toggle('hidden', !isWorld);
  $('btn-result-retry').classList.toggle('hidden', engine.isLan && !lan.isHost);

  platform.gameplayStop();
  $('modal-result').classList.remove('hidden');
  syncTouchControlsVisibility();
}

// ---------------- Bulletproof Native iOS / Android Twin-Stick Multi-Touch Gamepad ----------------
function bindTouchControls() {
  const pad = $('touch-stick-p1');
  const knob = $('stick-knob-p1');
  const aimPad = $('touch-aim-pad');
  const fireKnob = $('touch-fire-p1');

  let stickTouchId = null;
  let fireTouchId = null;
  let stickMouseActive = false;
  let fireMouseActive = false;
  let fireDown = false;
  let stickDx = 0;
  let stickDy = 0;
  let aimDx = 0;
  let aimDy = 0;
  let aimActive = false;

  const push = () => engine.setTouchInput(1, stickDx, stickDy, fireDown, aimDx, aimDy, aimActive);

  function updateStickXY(clientX, clientY) {
    const rect = pad.getBoundingClientRect();
    if (rect.width <= 0) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    stickDx = dx / maxR;
    stickDy = dy / maxR;
    push();
  }

  function resetStick() {
    stickTouchId = null;
    stickMouseActive = false;
    stickDx = 0;
    stickDy = 0;
    knob.style.transform = 'translate(-50%, -50%)';
    push();
  }

  function updateAimXY(clientX, clientY) {
    const rect = aimPad.getBoundingClientRect();
    if (rect.width <= 0) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.34;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    fireKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    aimDx = dx / maxR;
    aimDy = dy / maxR;
    aimActive = Math.hypot(aimDx, aimDy) > 0.14;
    push();
  }

  function resetAim() {
    fireTouchId = null;
    fireMouseActive = false;
    fireDown = false;
    aimDx = 0;
    aimDy = 0;
    aimActive = false;
    aimPad.classList.remove('firing');
    fireKnob.style.transform = 'translate(-50%, -50%)';
    push();
  }

  const findTouch = (touchList, id) => {
    if (id === null || !touchList) return null;
    for (let i = 0; i < touchList.length; i++) {
      if (touchList[i].identifier === id) return touchList[i];
    }
    return null;
  };

  // --- Native Touch Events (100% Reliable on iOS Safari, iPhone Telegram WebView & Android Chrome!) ---
  pad.addEventListener('touchstart', (e) => {
    e.preventDefault();
    sound.unlock();
    const tch = e.changedTouches[0];
    if (!tch) return;
    stickTouchId = tch.identifier;
    updateStickXY(tch.clientX, tch.clientY);
  }, { passive: false });

  pad.addEventListener('touchmove', (e) => {
    const tch = findTouch(e.touches, stickTouchId) || e.changedTouches[0];
    if (!tch) return;
    e.preventDefault();
    stickTouchId = tch.identifier;
    updateStickXY(tch.clientX, tch.clientY);
  }, { passive: false });

  const onStickTouchEnd = (e) => {
    if (stickTouchId === null) return;
    if (!findTouch(e.touches, stickTouchId)) {
      resetStick();
    }
  };
  pad.addEventListener('touchend', onStickTouchEnd, { passive: true });
  pad.addEventListener('touchcancel', onStickTouchEnd, { passive: true });

  aimPad.addEventListener('touchstart', (e) => {
    e.preventDefault();
    sound.unlock();
    const tch = e.changedTouches[0];
    if (!tch) return;
    fireTouchId = tch.identifier;
    fireDown = true;
    aimPad.classList.add('firing');
    updateAimXY(tch.clientX, tch.clientY);
  }, { passive: false });

  aimPad.addEventListener('touchmove', (e) => {
    const tch = findTouch(e.touches, fireTouchId) || e.changedTouches[0];
    if (!tch) return;
    e.preventDefault();
    fireTouchId = tch.identifier;
    updateAimXY(tch.clientX, tch.clientY);
  }, { passive: false });

  const onAimTouchEnd = (e) => {
    if (fireTouchId === null) return;
    if (!findTouch(e.touches, fireTouchId)) {
      resetAim();
    }
  };
  aimPad.addEventListener('touchend', onAimTouchEnd, { passive: true });
  aimPad.addEventListener('touchcancel', onAimTouchEnd, { passive: true });

  // Global touch reconciliation: NEVER allow orphaned/stuck fingers on iOS WKWebView!
  window.addEventListener('touchmove', (e) => {
    if (stickTouchId !== null) {
      const s = findTouch(e.touches, stickTouchId);
      if (s) updateStickXY(s.clientX, s.clientY);
      else resetStick();
    }
    if (fireTouchId !== null) {
      const f = findTouch(e.touches, fireTouchId);
      if (f) updateAimXY(f.clientX, f.clientY);
      else resetAim();
    }
  }, { passive: true });

  const reconcileAllTouches = (e) => {
    if (stickTouchId !== null && !findTouch(e.touches, stickTouchId)) resetStick();
    if (fireTouchId !== null && !findTouch(e.touches, fireTouchId)) resetAim();
  };
  window.addEventListener('touchend', reconcileAllTouches, { passive: true });
  window.addEventListener('touchcancel', reconcileAllTouches, { passive: true });

  // --- Mouse/Pen Fallback (for desktop ?touch=1 preview without touching native iOS touch flow!) ---
  pad.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    e.preventDefault();
    sound.unlock();
    stickMouseActive = true;
    pad.setPointerCapture?.(e.pointerId);
    updateStickXY(e.clientX, e.clientY);
  });
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !stickMouseActive) return;
    e.preventDefault();
    updateStickXY(e.clientX, e.clientY);
  });
  const endMouseStick = (e) => {
    if (e.pointerType === 'touch' || !stickMouseActive) return;
    resetStick();
  };
  pad.addEventListener('pointerup', endMouseStick);
  pad.addEventListener('pointercancel', endMouseStick);

  aimPad.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    e.preventDefault();
    sound.unlock();
    fireMouseActive = true;
    fireDown = true;
    aimPad.classList.add('firing');
    aimPad.setPointerCapture?.(e.pointerId);
    updateAimXY(e.clientX, e.clientY);
  });
  aimPad.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !fireMouseActive) return;
    e.preventDefault();
    updateAimXY(e.clientX, e.clientY);
  });
  const endMouseAim = (e) => {
    if (e.pointerType === 'touch' || !fireMouseActive) return;
    resetAim();
  };
  aimPad.addEventListener('pointerup', endMouseAim);
  aimPad.addEventListener('pointercancel', endMouseAim);

  // Mobile quick Smoke & Speed Gear buttons on the Gamepad Deck
  const touchSmk = $('touch-smoke-btn');
  if (touchSmk) {
    const fireSmoke = (e) => {
      e.preventDefault();
      sound.unlock();
      engine.triggerSmokeScreen();
    };
    touchSmk.addEventListener('touchstart', fireSmoke, { passive: false });
    touchSmk.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') fireSmoke(e); });
  }
  const touchGear = $('touch-gear-btn');
  if (touchGear) {
    const shiftGear = (e) => {
      e.preventDefault();
      sound.unlock();
      engine.setGear((engine.playerGear % 3) + 1);
    };
    touchGear.addEventListener('touchstart', shiftGear, { passive: false });
    touchGear.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') shiftGear(e); });
  }

  // Reveal mobile gamepad & auto-enable Big-Tank Camera Zoom on first real finger touch!
  const markTouch = () => {
    if (!touchDeviceDetected) {
      touchDeviceDetected = true;
      engine.setMobileZoom(true);
      syncTouchControlsVisibility();
      fitBattlefieldStage();
    }
  };
  window.addEventListener('touchstart', markTouch, { passive: true, capture: true });
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') markTouch();
  }, { passive: true, capture: true });

  window.addEventListener('blur', () => {
    resetStick();
    resetAim();
  });
}

// ---------------- Event Bindings ----------------
function bindUI() {
  const syncAudioIcons = () => {
    $('btn-menu-mute').textContent = sound.muted ? 'SFX OFF' : 'SFX ON';
    $('btn-hud-mute').textContent = sound.muted ? 'MUTE' : 'SFX';
  };
  syncAudioIcons();

  $('btn-menu-mute').onclick = () => { sound.unlock(); sound.toggleMute(); syncAudioIcons(); };
  $('btn-hud-mute').onclick = () => { sound.unlock(); sound.toggleMute(); syncAudioIcons(); };

  const langEl = $('btn-lang');
  const applyLangRefresh = (nextLang) => {
    setLang(nextLang);
    if (langEl) langEl.value = getLang();
    syncMenuTelemetry();
    if (!$('modal-worldmap').classList.contains('hidden')) {
      renderFrontlineChips();
      renderWorldDossier();
    }
    if (!$('modal-garage').classList.contains('hidden')) renderGarage();
    if (!$('modal-nations').classList.contains('hidden')) renderNationsGrid();
    if (!$('modal-contracts').classList.contains('hidden')) renderContractsModal();
    updateControlsHint();
  };
  if (langEl) {
    langEl.value = getLang();
    langEl.onchange = () => {
      sound.unlock();
      sound.mapSelect();
      applyLangRefresh(langEl.value);
    };
  }

  // One-Tap Fullscreen + Auto-Landscape Lock on Mobile (lets players play horizontally with big tanks!)
  const toggleLandscapeFullscreen = async () => {
    sound.unlock();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        if (touchDeviceDetected || window.innerWidth <= 960) {
          await screen.orientation?.lock?.('landscape').catch(() => {});
        }
      } else {
        try { screen.orientation?.unlock?.(); } catch { /* ignore */ }
        await document.exitFullscreen?.();
      }
    } catch { /* ignore */ }
    setTimeout(() => {
      syncTouchControlsVisibility();
      fitBattlefieldStage();
    }, 150);
  };
  $('btn-fullscreen').onclick = toggleLandscapeFullscreen;
  const hudFs = $('btn-hud-fs');
  if (hudFs) hudFs.onclick = () => { toggleLandscapeFullscreen(); hudFs.blur(); };

  const hudZoom = $('btn-hud-zoom');
  if (hudZoom) {
    hudZoom.onclick = () => {
      sound.unlock();
      engine.toggleCameraZoom();
      hudZoom.blur();
    };
  }

  // Main menu & Nation triggers
  $('btn-menu-nation').onclick = () => { sound.unlock(); openNationModal(); };
  $('btn-open-nations').onclick = () => { sound.unlock(); openNationModal(); };
  $('btn-world-switch-nation').onclick = () => { sound.unlock(); openNationModal(); };
  $('btn-garage-nation').onclick = () => { sound.unlock(); openNationModal(); };

  $('btn-quick-play').onclick = () => launchBreakthrough(save.bestBreakthroughSector || 1, false, false);
  $('btn-open-breakthrough').onclick = () => { sound.unlock(); openBreakthroughModal(); };
  $('btn-open-worldmap').onclick = () => { sound.unlock(); openWorldMapModal(); };
  $('btn-open-endless').onclick = () => { sound.unlock(); openEndlessModal(); };
  $('btn-open-cs').onclick = () => { sound.unlock(); openCsModal(); };
  $('btn-open-lan').onclick = () => { sound.unlock(); openLanModal(); };
  $('btn-open-garage').onclick = () => { sound.unlock(); openGarageModal(); };
  $('btn-open-editor').onclick = () => { sound.unlock(); openEditorModal(); };
  $('btn-open-contracts').onclick = () => { sound.unlock(); openContractsModal(); };
  $('btn-menu-rank').onclick = () => { sound.unlock(); openContractsModal('history'); };
  $('ctab-history').onclick = () => { sound.mapSelect(); setContractsTab('history'); };
  $('ctab-rewards').onclick = () => { sound.mapSelect(); setContractsTab('rewards'); };
  $('ctab-medals').onclick = () => { sound.mapSelect(); setContractsTab('medals'); };

  // Breakthrough Sector Picker & Launchers
  $('btn-bt-sec-prev').onclick = () => {
    selectedBtSector = Math.max(1, selectedBtSector - 1);
    openBreakthroughModal();
  };
  $('btn-bt-sec-next').onclick = () => {
    selectedBtSector = Math.min(save.bestBreakthroughSector || 1, selectedBtSector + 1);
    openBreakthroughModal();
  };
  $('btn-launch-bt-1p').onclick = () => launchBreakthrough(selectedBtSector || save.bestBreakthroughSector || 1, false, false);
  $('btn-launch-bt-2p').onclick = () => launchBreakthrough(selectedBtSector || save.bestBreakthroughSector || 1, true, false);

  // Roguelite Power Draft Rewarded Hooks
  $('btn-draft-take-all').onclick = async () => {
    const ok = await platform.showRewarded('CLAIM ALL 3 POWER MODULES');
    if (ok) {
      $('modal-draft').classList.add('hidden');
      engine.applyAllDraftCards();
      syncTouchControlsVisibility();
    }
  };
  $('btn-draft-reroll').onclick = async () => {
    const ok = await platform.showRewarded('REROLL POWER MODULES');
    if (ok) {
      engine.draftOpen = false;
      engine.openPowerDraft();
    }
  };

  // Daily Supply Crate Claim (1x or 2x via Rewarded Ad!)
  const claimDaily = async (mult) => {
    if (save.lastDailyDate === todayKey()) return;
    if (mult === 2) {
      const ok = await platform.showRewarded('x2 DAILY WAR SUPPLY CRATE');
      if (!ok) return;
    }
    const dayIdx = (save.dailyStreak || 0) % DAILY_STREAK_REWARDS.length;
    const rew = DAILY_STREAK_REWARDS[dayIdx];
    save.gold += rew.gold * mult;
    save.rankXp = (save.rankXp || 0) + rew.xp * mult;
    save.dailyStreak = (save.dailyStreak || 0) + 1;
    save.lastDailyDate = todayKey();
    sound.rankUp();
    await persistSave();
    renderContractsModal();
  };
  $('btn-daily-claim').onclick = () => claimDaily(1);
  $('btn-daily-claim-2x').onclick = () => claimDaily(2);

  // World Map actions
  $('btn-wm-garage').onclick = () => {
    worldMap.stop();
    $('modal-worldmap').classList.add('hidden');
    openGarageModal();
  };
  $('btn-wm-ad-grant').onclick = async () => {
    const ok = await platform.showRewarded('+500 WAR BUDGET GRANT');
    if (ok) {
      save.gold += 500;
      sound.powerup();
      await persistSave();
      $('wm-gold').textContent = save.gold;
    }
  };
  $('btn-dos-next-cycle').onclick = async () => {
    save.escalationCycle = (save.escalationCycle || 1) + 1;
    save.capturedRegions = [getActiveNation().homeRegionId];
    save.gold += 1000;
    sound.fanfare(true);
    await persistSave();
    openWorldMapModal();
  };

  // Endless launch
  $('btn-launch-endless').onclick = () => {
    sound.unlock();
    const difficulty = save.difficulty || 'officer';
    lastMatchLaunch = () => engine.startEndlessStrategy({ mapId: selectedEndlessMapId, difficulty });
    enterGameplayUI();
    lastMatchLaunch();
  };

  // Player-selectable Difficulty controls (Menu badge + World Map Dossier + Endless Modal)
  const setDifficulty = async (diffId) => {
    if (!DIFFICULTIES[diffId]) return;
    save.difficulty = diffId;
    sound.mapSelect();
    syncDifficultyUI();
    await persistSave();
  };
  document.querySelectorAll('.diff-pill').forEach((btn) => {
    btn.onclick = () => setDifficulty(btn.dataset.diff);
  });
  $('btn-menu-diff').onclick = () => {
    sound.unlock();
    const order = ['recruit', 'officer', 'general', 'marshal'];
    const next = order[(order.indexOf(save.difficulty || 'officer') + 1) % order.length];
    setDifficulty(next);
  };

  // HUD Speed Gear toggle, Smoke Screen & FLIR Thermal Vision toggle
  $('btn-hud-gear').onclick = () => {
    sound.unlock();
    engine.setGear((engine.playerGear % 3) + 1);
    $('btn-hud-gear').blur();
  };
  $('btn-hud-smoke').onclick = () => {
    sound.unlock();
    engine.triggerSmokeScreen();
    $('btn-hud-smoke').blur();
  };
  $('btn-hud-flir').onclick = () => {
    sound.unlock();
    engine.toggleThermalMode();
    $('btn-hud-flir').blur();
  };

  // Tactical Command Bar clicks
  document.querySelectorAll('#tactical-bar .cmd-btn').forEach((btn) => {
    btn.onclick = () => {
      sound.unlock();
      if (btn.dataset.cmd === 'smoke') {
        engine.triggerSmokeScreen();
      } else {
        engine.triggerCommand(btn.dataset.cmd);
      }
      btn.blur();
    };
  });

  // Generic modal close
  document.querySelectorAll('.modal-close').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.close;
      if (id === 'modal-worldmap') worldMap.stop();
      if (id === 'modal-lan' && lan.room) lan.leaveRoom();
      $(id).classList.add('hidden');
    };
  });

  // Tank CS launch
  $('btn-launch-cs').onclick = () => {
    sound.unlock();
    const withP2 = $('cs-with-p2').checked;
    lastMatchLaunch = () => engine.startCsLocal({ mapIndex: selectedCsMapIdx, withP2 });
    enterGameplayUI();
    lastMatchLaunch();
  };

  // Hangar 4 tabs (Vehicles, 4-Slot Chassis Modules, National Special Weapons, Global Modernization)
  const setGarageTab = (tab) => {
    $('gtab-tanks').classList.toggle('active', tab === 'tanks');
    $('gtab-modules').classList.toggle('active', tab === 'modules');
    $('gtab-special').classList.toggle('active', tab === 'special');
    $('gtab-upgrades').classList.toggle('active', tab === 'upgrades');
    $('garage-tanks-list').classList.toggle('hidden', tab !== 'tanks');
    $('garage-modules-list').classList.toggle('hidden', tab !== 'modules');
    $('garage-special-list').classList.toggle('hidden', tab !== 'special');
    $('garage-upgrades-list').classList.toggle('hidden', tab !== 'upgrades');
  };
  $('gtab-tanks').onclick = () => setGarageTab('tanks');
  $('gtab-modules').onclick = () => setGarageTab('modules');
  $('gtab-special').onclick = () => setGarageTab('special');
  $('gtab-upgrades').onclick = () => setGarageTab('upgrades');

  $('btn-ad-supply').onclick = async () => {
    const ok = await platform.showRewarded('+500 WAR BUDGET DROP');
    if (ok) {
      save.gold += 500;
      sound.powerup();
      await persistSave();
      renderGarage();
    }
  };

  // LAN / Online controls
  $('btn-lan-connect').onclick = async () => {
    lan.setCustomServer($('lan-custom-host').value);
    await refreshLanHub();
  };
  $('btn-lan-refresh').onclick = () => {
    lan.fetchLanInfo().then((info) => {
      renderLanUrls(info);
      renderLanRoomList(info.rooms || []);
    });
    if (lan.connected) lan.listRooms();
  };
  const createRoomOfMode = async (mode) => {
    if (!lan.connected) await lan.connect();
    lan.createRoom({
      name: $('lan-name').value || 'COMMANDER',
      mode,
      mapIndex: 0,
      nation: save.nation,
      tankClass: getActiveVehicleId(save.nation),
      fillBots: true
    });
  };
  $('btn-lan-create-coop').onclick = () => createRoomOfMode('lan_coop');
  $('btn-lan-create-endless').onclick = () => createRoomOfMode('lan_endless');
  $('btn-lan-create-cs').onclick = () => createRoomOfMode('lan_cs');

  $('btn-lan-quickjoin').onclick = async () => {
    if (!lan.connected) await lan.connect();
    lan.joinRoom({
      quickJoin: true,
      name: $('lan-name').value || 'COMMANDER',
      nation: save.nation,
      tankClass: getActiveVehicleId(save.nation)
    });
  };
  $('btn-lan-join').onclick = async () => {
    const code = ($('lan-code-input').value || '').trim().toUpperCase();
    if (!code) return;
    if (!lan.connected) await lan.connect();
    lan.joinRoom({
      code,
      name: $('lan-name').value || 'COMMANDER',
      nation: save.nation,
      tankClass: getActiveVehicleId(save.nation)
    });
  };
  $('btn-room-leave').onclick = () => lan.leaveRoom();
  $('room-mode-select').onchange = (e) => lan.updateSettings({ mode: e.target.value, mapIndex: 0 });
  $('room-map-select').onchange = (e) => lan.updateSettings({ mapIndex: Number(e.target.value) });
  $('room-bots-check').onchange = (e) => lan.updateSettings({ fillBots: e.target.checked });
  $('room-nation-select').onchange = (e) => {
    const nid = e.target.value;
    populateLanNationAndTankSelects(nid);
    const vId = getActiveVehicleId(nid);
    lan.updatePlayer({ nation: nid, tankClass: vId });
  };
  $('room-tank-select').onchange = (e) => lan.updatePlayer({ tankClass: e.target.value });
  $('btn-team-blue').onclick = () => lan.updatePlayer({ team: 'blue' });
  $('btn-team-red').onclick = () => lan.updatePlayer({ team: 'red' });
  $('btn-room-ready').onclick = () => {
    const me = lan.room?.players.find((p) => p.id === lan.id);
    lan.updatePlayer({ ready: !me?.ready });
  };
  $('btn-room-start').onclick = () => lan.startMatch();

  const sendLobbyChat = () => {
    const inp = $('room-chat-input');
    const txt = (inp.value || '').trim();
    if (!txt) return;
    lan.sendChat(txt);
    inp.value = '';
  };
  $('btn-room-chat-send').onclick = sendLobbyChat;
  $('room-chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendLobbyChat();
  });

  // Map Editor
  document.querySelectorAll('#editor-tools .tool-btn').forEach((btn) => {
    btn.onclick = () => {
      editorTool = Number(btn.dataset.tile);
      document.querySelectorAll('#editor-tools .tool-btn').forEach((b) => b.classList.toggle('active', b === btn));
    };
  });
  $('editor-biome').onchange = renderEditorCanvas;
  $('editor-mode').onchange = renderEditorCanvas;
  $('btn-editor-clear').onclick = () => {
    editorGrid = Array.from({ length: GRID_H }, () => new Array(GRID_W).fill(0));
    renderEditorCanvas();
  };
  $('btn-editor-save').onclick = () => {
    saveCustomMap(buildEditorMapDef());
    sound.buy();
    showBanner(t('editorSaved'), '#22c55e');
  };
  $('btn-editor-play').onclick = () => {
    const def = buildEditorMapDef();
    saveCustomMap(def);
    launchCustomMap(def);
  };
  const eCanvas = $('editor-canvas');
  eCanvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    editorPainting = true;
    eCanvas.setPointerCapture?.(ev.pointerId);
    paintEditorAt(ev);
  });
  eCanvas.addEventListener('pointermove', (ev) => {
    if (editorPainting) {
      ev.preventDefault();
      paintEditorAt(ev);
    }
  });
  const endEdPaint = () => { editorPainting = false; };
  window.addEventListener('pointerup', endEdPaint);
  window.addEventListener('pointercancel', endEdPaint);

  // HUD / Pause / Buy / Result buttons
  const exitToMainMenu = () => {
    sound.unlock();
    sound.mapSelect();
    if (engine.isLan && lan.room) lan.leaveRoom();
    engine.setPaused(false);
    showScreenMenu();
  };
  const hudMenuBtn = $('btn-hud-menu');
  if (hudMenuBtn) {
    hudMenuBtn.onclick = () => { exitToMainMenu(); hudMenuBtn.blur(); };
  }
  const draftMenuBtn = $('btn-draft-menu');
  if (draftMenuBtn) {
    draftMenuBtn.onclick = exitToMainMenu;
  }
  $('btn-hud-pause').onclick = () => { togglePause(); $('btn-hud-pause').blur(); };
  $('btn-hud-buy').onclick = toggleBuyMenu;
  $('btn-hud-fortify').onclick = async () => {
    if (engine.isLan || engine.isCsMode) return;
    engine.setPaused(true);
    const ok = await platform.showRewarded('STEEL HQ PERIMETER');
    engine.setPaused(false);
    if (ok) engine.fortifyBlueHQ(28);
  };
  $('btn-hud-cpdrop').onclick = async () => {
    if (engine.isLan || engine.isCsMode) return;
    engine.setPaused(true);
    const ok = await platform.showRewarded('EMERGENCY +200 COMMAND POINTS');
    engine.setPaused(false);
    if (ok) engine.grantEmergencyCp(200);
    $('btn-hud-cpdrop').blur();
  };
  $('btn-buy-close').onclick = () => {
    $('modal-buy').classList.add('hidden');
    syncTouchControlsVisibility();
  };

  $('btn-pause-resume').onclick = togglePause;
  $('btn-pause-restart').onclick = () => {
    $('modal-pause').classList.add('hidden');
    if (engine.isLan && lan.isHost) {
      lan.returnLobby();
    } else if (lastMatchLaunch) {
      engine.setPaused(false);
      lastMatchLaunch();
      syncTouchControlsVisibility();
    }
  };
  $('btn-pause-worldmap').onclick = () => {
    showScreenMenu();
    openWorldMapModal();
  };
  $('btn-pause-menu').onclick = () => {
    if (engine.isLan && lan.room) lan.leaveRoom();
    showScreenMenu();
  };

  $('btn-result-ad-double').onclick = async () => {
    const bonus = lastResultSummary?.totalReward || lastResultSummary?.goldEarned;
    if (!bonus) return;
    const ok = await platform.showRewarded('x2 WAR BUDGET BONUS');
    if (ok) {
      save.gold += bonus;
      sound.powerup();
      $('btn-result-ad-double').disabled = true;
      await persistSave();
    }
  };
  $('btn-result-ad-revive').onclick = async () => {
    const ok = await platform.showRewarded('EMERGENCY REPAIR & SHIELD');
    if (ok) {
      $('modal-result').classList.add('hidden');
      engine.applyRevive();
      platform.gameplayStart();
      syncTouchControlsVisibility();
    }
  };
  $('btn-result-worldmap').onclick = async () => {
    await platform.showInterstitial();
    showScreenMenu();
    openWorldMapModal();
  };
  $('btn-result-retry').onclick = async () => {
    if (engine.isLan && lan.isHost) {
      lan.returnLobby();
    } else if (lastMatchLaunch) {
      await platform.showInterstitial();
      enterGameplayUI();
      lastMatchLaunch();
      syncTouchControlsVisibility();
    }
  };
  $('btn-result-garage').onclick = () => {
    showScreenMenu();
    openGarageModal();
  };
  $('btn-result-menu').onclick = async () => {
    if (engine.isLan && lan.room) lan.leaveRoom();
    await platform.showInterstitial();
    showScreenMenu();
  };

  // In-App Privacy Policy Modal (RuStore / ФЗ-152 compliance)
  const openPrivacyModal = () => {
    $('modal-privacy')?.classList.remove('hidden');
  };
  if ($('btn-open-privacy')) $('btn-open-privacy').onclick = openPrivacyModal;
  if ($('btn-contracts-privacy')) $('btn-contracts-privacy').onclick = openPrivacyModal;
  if ($('link-privacy-web')) {
    $('link-privacy-web').onclick = (e) => {
      if (window.IronBastionNative?.openExternalUrl) {
        e.preventDefault();
        window.IronBastionNative.openExternalUrl('https://tariel888.github.io/iron-bastion-tanks/privacy.html');
      }
    };
  }

  // Android Hardware Back Button handler (called from MainActivity.java)
  window.__ibOnBackPressed = () => {
    // 1. Close topmost open modal if any
    const modalIds = [
      'modal-privacy', 'modal-buy', 'modal-draft', 'modal-result', 'modal-pause',
      'modal-contracts', 'modal-garage', 'modal-worldmap', 'modal-nations',
      'modal-breakthrough', 'modal-endless', 'modal-cs', 'modal-lan', 'modal-editor'
    ];
    for (const id of modalIds) {
      const el = $(id);
      if (el && !el.classList.contains('hidden')) {
        if (id === 'modal-pause') {
          togglePause();
        } else if (id === 'modal-result') {
          if (engine.isLan && lan.room) lan.leaveRoom();
          showScreenMenu();
        } else if (id === 'modal-draft') {
          el.classList.add('hidden');
          showScreenMenu();
        } else {
          el.classList.add('hidden');
          if (inGameplayScreen) syncTouchControlsVisibility();
        }
        return true;
      }
    }
    // 2. If in active gameplay, toggle pause overlay
    if (inGameplayScreen && engine.mode !== 'demo' && !engine.matchEnded) {
      togglePause();
      return true;
    }
    // 3. On Main Menu -> return false so Android shows double-tap-to-exit toast
    return false;
  };

  bindTouchControls();
}

// ---------------- Bootstrap ----------------
async function init() {
  // Yandex / VK / CrazyGames moderation compliance: silence audio & pause active match during ads!
  let pausedBeforeAd = false;
  platform.setAdHooks({
    onStart: () => {
      sound.setSystemMuted(true);
      pausedBeforeAd = engine.paused;
      if (inGameplayScreen && !engine.isLan && !engine.matchEnded) {
        engine.setPaused(true);
      }
      platform.gameplayStop();
    },
    onEnd: () => {
      sound.setSystemMuted(false);
      if (inGameplayScreen && !engine.isLan && !engine.matchEnded && !pausedBeforeAd && !engine.draftOpen) {
        engine.setPaused(false);
        platform.gameplayStart();
      }
    }
  });

  // Yandex / VK / CrazyGames moderation compliance: block browser context menu & page scrolling keys!
  window.addEventListener('contextmenu', (e) => {
    if (!e.target?.closest?.('input, textarea')) e.preventDefault();
  });
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  }, { passive: false });

  // Auto-pause active single-player battle when user switches tabs or receives a phone call
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && inGameplayScreen && !engine.isLan && !engine.paused && !engine.matchEnded && !engine.draftOpen) {
      togglePause();
    }
  });

  applyI18n();
  await platform.init();
  if (!hasSavedLang()) {
    const sdkLang = platform.getSdkLang();
    if (sdkLang) setLang(sdkLang, false);
  }
  save = await platform.loadData(DEFAULT_SAVE);
  if (!NATIONS[save.nation]) save.nation = 'ru';
  if (!DIFFICULTIES[save.difficulty]) save.difficulty = 'officer';
  save.upgrades = { ...DEFAULT_SAVE.upgrades, ...(save.upgrades || {}) };
  save.loadout = { ...DEFAULT_SAVE.loadout, ...(save.loadout || {}) };
  if (!Array.isArray(save.unlockedModules)) save.unlockedModules = [...DEFAULT_SAVE.unlockedModules];
  if (!save.contracts) save.contracts = {};
  if (!Array.isArray(save.claimedMedals)) save.claimedMedals = [];
  if (!Array.isArray(save.battleHistory)) save.battleHistory = [];
  if (!save.bestBreakthroughSector) save.bestBreakthroughSector = 1;
  selectedBtSector = save.bestBreakthroughSector;
  ensureHomeRegionCaptured(save.nation);
  engine.setSaveData(save);
  engine.setMobileZoom(touchDeviceDetected);

  // Support direct online/LAN room invite link: ?server=host:port&room=ABCD
  const params = new URLSearchParams(location.search);
  const customSrv = params.get('server');
  const inviteRoom = params.get('room');
  if (customSrv) {
    lan.setCustomServer(customSrv);
    $('lan-custom-host').value = customSrv;
  }

  bindUI();
  startGaragePreviewLoop();

  // Auto-recompute exact battlefield sizing on resize, orientation change, or HUD height changes
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => fitBattlefieldStage());
    ro.observe($('stage-area'));
  }
  window.addEventListener('resize', fitBattlefieldStage);
  window.addEventListener('orientationchange', () => setTimeout(() => {
    syncTouchControlsVisibility();
    fitBattlefieldStage();
  }, 140));

  engine.startLoop();
  showScreenMenu();
  fitBattlefieldStage();

  // Signal platform SDK that initial boot & first frame are 100% ready (Yandex LoadingAPI.ready)
  platform.notifyReady();

  if (inviteRoom) {
    await openLanModal();
    $('lan-code-input').value = inviteRoom.toUpperCase().slice(0, 4);
  }

  // Register offline PWA Service Worker ONLY in standalone / LAN / Android modes (never inside portal iframes)
  if (!platform.isEmbeddedPortal() && 'serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
