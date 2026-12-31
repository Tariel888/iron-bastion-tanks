// Unified Platform SDK: Yandex Games, VK Bridge, CrazyGames, GameDistribution, Android Capacitor & Offline LocalStorage

const SAVE_KEY = 'iron_bastion_save_v2';
const LEGACY_SAVE_KEY = 'iron_bastion_save_v1';

class PlatformSDK {
  constructor() {
    this.provider = 'local';
    this.ysdk = null;
    this.player = null;
    this.ready = false;
    this._readyNotified = false;
    this._adBusy = false;
    this._lastInterstitialAt = 0;
    this._adHooks = { onStart: null, onEnd: null };
    this._pendingRewardResolve = null;
    this._pendingInterstitialResolve = null;
    this._bindNativeBridgeCallbacks();
  }

  _bindNativeBridgeCallbacks() {
    if (typeof window === 'undefined') return;
    window.__ibNativeAdStart = (kind) => {
      this._adHooks.onStart?.(kind || 'rewarded');
    };
    window.__ibNativeAdEnd = (kind) => {
      this._adHooks.onEnd?.(kind || 'rewarded');
    };
    window.__ibNativeRewardResult = (rewarded) => {
      const fn = this._pendingRewardResolve;
      this._pendingRewardResolve = null;
      if (fn) fn(Boolean(rewarded));
    };
    window.__ibNativeInterstitialClosed = (shown) => {
      if (shown) this._lastInterstitialAt = Date.now();
      const fn = this._pendingInterstitialResolve;
      this._pendingInterstitialResolve = null;
      if (fn) fn(Boolean(shown));
    };
  }

  setAdHooks({ onStart = null, onEnd = null } = {}) {
    this._adHooks = { onStart, onEnd };
  }

  async init() {
    try {
      if (window.YaGames && typeof window.YaGames.init === 'function') {
        this.ysdk = await window.YaGames.init();
        this.provider = 'yandex';
        try {
          this.player = await this.ysdk.getPlayer({ scopes: false });
        } catch {
          this.player = null;
        }
      } else if (window.vkBridge && typeof window.vkBridge.send === 'function') {
        this.provider = 'vk';
        await window.vkBridge.send('VKWebAppInit');
      } else if (window.CrazyGames?.SDK) {
        this.provider = 'crazygames';
        await window.CrazyGames.SDK.init?.();
      } else if (window.IronBastionNative) {
        this.provider = 'rustore';
      } else if (window.gdsdk) {
        this.provider = 'gamedistribution';
      } else if (window.Capacitor) {
        this.provider = 'android';
      } else {
        this.provider = 'local';
      }
    } catch {
      this.provider = 'local';
    }
    this.ready = true;
    return this.provider;
  }

  // Call once initial save load + first screen render are complete (Yandex LoadingAPI.ready compliance!)
  notifyReady() {
    if (this._readyNotified) return;
    this._readyNotified = true;
    try {
      if (this.provider === 'yandex') this.ysdk?.features?.LoadingAPI?.ready?.();
    } catch { /* ignore */ }
  }

  // Auto-detect Russian vs English from Yandex / VK / Browser locale for Yandex Games i18n compliance
  getSdkLang() {
    try {
      let raw = '';
      if (this.provider === 'yandex') {
        raw = this.ysdk?.environment?.i18n?.lang || '';
      } else if (typeof navigator !== 'undefined') {
        raw = navigator.language || '';
      }
      const code = String(raw).toLowerCase().slice(0, 2);
      if (code === 'tr') return 'tr';
      if (code === 'az') return 'az';
      if (['ru', 'be', 'kk', 'uk', 'uz'].includes(code)) return 'ru';
      if (code) return 'en';
    } catch { /* ignore */ }
    return null;
  }

  isEmbeddedPortal() {
    return this.provider === 'yandex'
      || this.provider === 'vk'
      || this.provider === 'crazygames'
      || this.provider === 'gamedistribution'
      || this.provider === 'rustore'
      || this.provider === 'android';
  }

  gameplayStart() {
    try {
      if (this.provider === 'yandex') this.ysdk?.features?.GameplayAPI?.start?.();
      if (this.provider === 'crazygames') window.CrazyGames?.SDK?.game?.gameplayStart?.();
    } catch { /* ignore */ }
  }

  gameplayStop() {
    try {
      if (this.provider === 'yandex') this.ysdk?.features?.GameplayAPI?.stop?.();
      if (this.provider === 'crazygames') window.CrazyGames?.SDK?.game?.gameplayStop?.();
    } catch { /* ignore */ }
  }

  async showInterstitial(minCooldownMs = 75000) {
    if (this._adBusy) return false;
    const now = Date.now();
    if (now - this._lastInterstitialAt < minCooldownMs) return false;
    if (this.provider === 'local') return false;
    this._adBusy = true;
    this._adHooks.onStart?.('interstitial');
    try {
      if (this.provider === 'yandex' && this.ysdk?.adv) {
        await new Promise((resolve) => {
          this.ysdk.adv.showFullscreenAdv({
            callbacks: {
              onOpen: () => this._adHooks.onStart?.('interstitial'),
              onClose: () => { this._lastInterstitialAt = Date.now(); resolve(); },
              onError: () => resolve()
            }
          });
        });
      } else if (this.provider === 'vk' && window.vkBridge) {
        await window.vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' }).catch(() => {});
        this._lastInterstitialAt = Date.now();
      } else if (this.provider === 'rustore' && window.IronBastionNative?.showInterstitial) {
        await new Promise((resolve) => {
          let settled = false;
          const finish = (v) => {
            if (settled) return;
            settled = true;
            this._pendingInterstitialResolve = null;
            resolve(Boolean(v));
          };
          this._pendingInterstitialResolve = finish;
          setTimeout(() => finish(false), 30000);
          try {
            window.IronBastionNative.showInterstitial();
          } catch {
            finish(false);
          }
        });
      } else if (this.provider === 'crazygames' && window.CrazyGames?.SDK?.ad) {
        await new Promise((resolve) => {
          window.CrazyGames.SDK.ad.requestAd('midgame', {
            adStarted: () => this._adHooks.onStart?.('interstitial'),
            adFinished: () => { this._lastInterstitialAt = Date.now(); resolve(); },
            adError: () => resolve()
          });
        });
      }
      return true;
    } finally {
      this._adBusy = false;
      this._adHooks.onEnd?.('interstitial');
    }
  }

  async showRewarded(reason = 'reward') {
    if (this._adBusy) return false;
    this._adBusy = true;
    this._adHooks.onStart?.('rewarded');
    try {
      if (this.provider === 'yandex' && this.ysdk?.adv) {
        return await new Promise((resolve) => {
          let rewarded = false;
          this.ysdk.adv.showRewardedVideo({
            callbacks: {
              onOpen: () => this._adHooks.onStart?.('rewarded'),
              onRewarded: () => { rewarded = true; },
              onClose: () => resolve(rewarded),
              onError: () => resolve(false)
            }
          });
        });
      }
      if (this.provider === 'vk' && window.vkBridge) {
        const res = await window.vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' }).catch(() => null);
        return Boolean(res?.result);
      }
      if (this.provider === 'rustore' && window.IronBastionNative?.showRewarded) {
        return await new Promise((resolve) => {
          let settled = false;
          const finish = (ok) => {
            if (settled) return;
            settled = true;
            this._pendingRewardResolve = null;
            resolve(Boolean(ok));
          };
          this._pendingRewardResolve = finish;
          setTimeout(() => finish(false), 45000);
          try {
            window.IronBastionNative.showRewarded(String(reason));
          } catch {
            finish(false);
          }
        });
      }
      if (this.provider === 'crazygames' && window.CrazyGames?.SDK?.ad) {
        return await new Promise((resolve) => {
          window.CrazyGames.SDK.ad.requestAd('rewarded', {
            adStarted: () => this._adHooks.onStart?.('rewarded'),
            adFinished: () => resolve(true),
            adError: () => resolve(false)
          });
        });
      }
      await this._showLocalAdOverlay(reason);
      return true;
    } finally {
      this._adBusy = false;
      this._adHooks.onEnd?.('rewarded');
    }
  }

  _showLocalAdOverlay(reason) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'ad-sim-overlay';
      el.innerHTML = `
        <div class="ad-sim-card">
          <div class="ad-sim-badge">STRATEGIC SUPPLY DISPATCH</div>
          <div class="ad-sim-title">${String(reason).toUpperCase()}</div>
          <div class="ad-sim-bar"><div class="ad-sim-fill"></div></div>
        </div>
      `;
      document.body.appendChild(el);
      setTimeout(() => {
        el.remove();
        resolve(true);
      }, 1050);
    });
  }

  async saveData(data) {
    const payload = { ...data, updatedAt: Date.now() };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch { /* ignore */ }

    try {
      if (this.provider === 'yandex' && this.player?.setData) {
        await this.player.setData(payload, true);
      } else if (this.provider === 'vk' && window.vkBridge) {
        await window.vkBridge.send('VKWebAppStorageSet', {
          key: SAVE_KEY,
          value: JSON.stringify(payload)
        }).catch(() => {});
      } else if (this.provider === 'crazygames' && window.CrazyGames?.SDK?.data) {
        window.CrazyGames.SDK.data.setItem(SAVE_KEY, JSON.stringify(payload));
      }
    } catch { /* ignore */ }
  }

  async loadData(defaults) {
    let local = null;
    try {
      const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
      if (raw) local = JSON.parse(raw);
    } catch { /* ignore */ }

    let cloud = null;
    try {
      if (this.provider === 'yandex' && this.player?.getData) {
        const d = await this.player.getData();
        if (d && Object.keys(d).length > 0) cloud = d;
      } else if (this.provider === 'vk' && window.vkBridge) {
        const res = await window.vkBridge.send('VKWebAppStorageGet', { keys: [SAVE_KEY] }).catch(() => null);
        const val = res?.keys?.[0]?.value;
        if (val) cloud = JSON.parse(val);
      } else if (this.provider === 'crazygames' && window.CrazyGames?.SDK?.data) {
        const val = window.CrazyGames.SDK.data.getItem(SAVE_KEY);
        if (val) cloud = JSON.parse(val);
      }
    } catch { /* ignore */ }

    // Pick whichever save was updated more recently for scalar choices, while safely union-merging all progress!
    const newer = (cloud?.updatedAt || 0) > (local?.updatedAt || 0) ? cloud : local;
    const older = newer === cloud ? local : cloud;

    const merged = {
      ...structuredClone(defaults),
      ...(older || {}),
      ...(newer || {})
    };

    // Merge global army upgrades (keep max)
    merged.upgrades = { ...defaults.upgrades };
    for (const k of Object.keys(defaults.upgrades)) {
      merged.upgrades[k] = Math.max(
        defaults.upgrades[k] || 0,
        local?.upgrades?.[k] || 0,
        cloud?.upgrades?.[k] || 0
      );
    }

    // Merge per-nation weapon tech trees (keep max per nation per branch)
    merged.nationTech = structuredClone(defaults.nationTech || {});
    for (const src of [local?.nationTech, cloud?.nationTech]) {
      if (!src || typeof src !== 'object') continue;
      for (const [natId, tree] of Object.entries(src)) {
        if (!merged.nationTech[natId]) merged.nationTech[natId] = { sam: 0, uav: 0, missile: 0, turret: 0 };
        for (const branch of ['sam', 'uav', 'missile', 'turret']) {
          merged.nationTech[natId][branch] = Math.max(
            merged.nationTech[natId][branch] || 0,
            tree?.[branch] || 0
          );
        }
      }
    }

    // Merge conquered regions & stars
    merged.capturedRegions = Array.from(new Set([
      ...(local?.capturedRegions || []),
      ...(cloud?.capturedRegions || [])
    ]));

    merged.regionStars = { ...(older?.regionStars || {}), ...(newer?.regionStars || {}) };
    for (const [regId, st] of Object.entries(older?.regionStars || {})) {
      merged.regionStars[regId] = Math.max(merged.regionStars[regId] || 0, st || 0);
    }

    merged.stars = { ...(local?.stars || {}), ...(cloud?.stars || {}) };
    merged.selectedTankByNation = {
      ...(defaults.selectedTankByNation || {}),
      ...(older?.selectedTankByNation || {}),
      ...(newer?.selectedTankByNation || {})
    };

    merged.unlockedTanks = Array.from(new Set([
      ...(defaults.unlockedTanks || []),
      ...(local?.unlockedTanks || []),
      ...(cloud?.unlockedTanks || [])
    ]));

    merged.unlockedModules = Array.from(new Set([
      ...(defaults.unlockedModules || []),
      ...(local?.unlockedModules || []),
      ...(cloud?.unlockedModules || [])
    ]));

    merged.claimedMedals = Array.from(new Set([
      ...(local?.claimedMedals || []),
      ...(cloud?.claimedMedals || [])
    ]));

    // Merge persistent battle history (deduplicated by timestamp, newest first, last 30 operations)
    const histMap = new Map();
    for (const src of [older?.battleHistory, newer?.battleHistory]) {
      if (!Array.isArray(src)) continue;
      for (const entry of src) {
        if (entry && entry.ts) histMap.set(entry.ts, entry);
      }
    }
    merged.battleHistory = Array.from(histMap.values())
      .sort((a, b) => (b.ts || 0) - (a.ts || 0))
      .slice(0, 30);

    merged.gold = Math.max(
      defaults.gold || 0,
      newer?.gold ?? 0,
      !newer && older ? (older.gold || 0) : 0
    );
    merged.rankXp = Math.max(local?.rankXp || 0, cloud?.rankXp || 0);
    merged.bestBreakthroughSector = Math.max(1, local?.bestBreakthroughSector || 1, cloud?.bestBreakthroughSector || 1);
    merged.bestEndlessWave = Math.max(local?.bestEndlessWave || 0, cloud?.bestEndlessWave || 0);
    merged.escalationCycle = Math.max(1, local?.escalationCycle || 1, cloud?.escalationCycle || 1);
    merged.totalKills = Math.max(local?.totalKills || 0, cloud?.totalKills || 0);
    merged.lifetimeAirKills = Math.max(local?.lifetimeAirKills || 0, cloud?.lifetimeAirKills || 0);
    merged.lifetimeBarrels = Math.max(local?.lifetimeBarrels || 0, cloud?.lifetimeBarrels || 0);
    merged.lifetimeRepairs = Math.max(local?.lifetimeRepairs || 0, cloud?.lifetimeRepairs || 0);
    merged.bestCombo = Math.max(local?.bestCombo || 0, cloud?.bestCombo || 0);
    merged.marshalWins = Math.max(local?.marshalWins || 0, cloud?.marshalWins || 0);
    merged.dailyStreak = Math.max(local?.dailyStreak || 0, cloud?.dailyStreak || 0);
    merged.battlesWon = Math.max(local?.battlesWon || 0, cloud?.battlesWon || 0);
    merged.unlockedLevel = Math.max(1, local?.unlockedLevel || 1, cloud?.unlockedLevel || 1);

    return merged;
  }
}

export const platform = new PlatformSDK();
