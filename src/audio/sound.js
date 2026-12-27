// Cinema-Grade Procedural Realistic Military Web Audio Engine (Zero external audio files!)
// Stereo Battlefield Echo Convolver + Acoustic Shockwave Saturation + V12 Diesel + Authentic War Acoustics

const MUTE_KEY = 'iron_bastion_muted';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbSend = null;
    this.reverbNode = null;
    this.whiteBuf = null;
    this.brownBuf = null;
    this.satCurveSoft = null;
    this.satCurveHard = null;

    this.muted = (() => {
      try {
        return localStorage.getItem(MUTE_KEY) === '1';
      } catch {
        return false;
      }
    })();
    this.demoSilent = false;
    this.systemMuted = false;

    // Continuous V12 Diesel + Armored Treads graph
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineLfo = null;
    this.engineLfoGain = null;
    this.engineNoise = null;
    this.engineNoiseGain = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.engineRunning = false;

    this._lastHitTime = 0;
    this._lastAaTime = 0;
    this._lastCannonTime = 0;

    // Auto-unlock AudioContext on ANY user gesture so audio is ALWAYS active immediately
    const autoUnlock = () => this.unlock();
    window.addEventListener('pointerdown', autoUnlock, { capture: true, passive: true });
    window.addEventListener('keydown', autoUnlock, { capture: true, passive: true });
    window.addEventListener('touchstart', autoUnlock, { capture: true, passive: true });
    window.addEventListener('click', autoUnlock, { capture: true, passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.setEngineThrottle(0);
        this.setSystemMuted(true);
      } else {
        this.setSystemMuted(false);
      }
    });
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();

        // Master broadcast brickwall compressor for massive punch without digital clipping
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -13;
        this.compressor.knee.value = 16;
        this.compressor.ratio.value = 8;
        this.compressor.attack.value = 0.002;
        this.compressor.release.value = 0.14;

        // Warm combat EQ: chest-punch low shelf + crisp breech presence
        const lowShelf = this.ctx.createBiquadFilter();
        lowShelf.type = 'lowshelf';
        lowShelf.frequency.value = 115;
        lowShelf.gain.value = 4.2;

        const presence = this.ctx.createBiquadFilter();
        presence.type = 'peaking';
        presence.frequency.value = 2300;
        presence.Q.value = 0.9;
        presence.gain.value = 2.4;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = (!this.muted && !this.systemMuted) ? 0.94 : 0;

        this.masterGain.connect(lowShelf);
        lowShelf.connect(presence);
        presence.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        // Stereo Outdoor Battlefield Echo Convolver (1.6s distant urban/valley artillery reverb!)
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this._buildBattlefieldIR(1.65);

        const revFilter = this.ctx.createBiquadFilter();
        revFilter.type = 'lowpass';
        revFilter.frequency.value = 1450;

        const revOut = this.ctx.createGain();
        revOut.gain.value = 0.44;

        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.value = 1.0;
        this.reverbSend.connect(this.reverbNode);
        this.reverbNode.connect(revFilter);
        revFilter.connect(revOut);
        revOut.connect(this.masterGain);

        this._buildNoiseBuffers();
        this.satCurveSoft = this._makeDriveCurve(2.6);
        this.satCurveHard = this._makeDriveCurve(6.8);
      } catch {
        return;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !this.systemMuted) {
      this.ctx.resume().catch(() => {});
    }
  }

  _buildNoiseBuffers() {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 2.5);

    const wBuf = this.ctx.createBuffer(1, len, sr);
    const wData = wBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this.whiteBuf = wBuf;

    // Deep brown/red rumble noise for authentic artillery thunder & armored explosions
    const bBuf = this.ctx.createBuffer(1, len, sr);
    const bData = bBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.045 * white) / 1.045;
      bData[i] = Math.max(-1, Math.min(1, last * 4.4));
    }
    this.brownBuf = bBuf;
  }

  _buildBattlefieldIR(seconds = 1.65) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const ir = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const frac = i / len;
        // Early urban slapback reflections + smooth outdoor valley decay
        const early = (i > sr * 0.045 && i < sr * 0.06) || (i > sr * 0.11 && i < sr * 0.13) ? 1.55 : 1.0;
        const env = Math.pow(1 - frac, 2.7) * early;
        const n = (Math.random() * 2 - 1);
        lp = lp * 0.72 + n * 0.28;
        data[i] = lp * env * 0.7;
      }
    }
    return ir;
  }

  _makeDriveCurve(amount = 4) {
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * amount);
    }
    return curve;
  }

  _createSat(hard = false) {
    const ws = this.ctx.createWaveShaper();
    ws.curve = hard ? this.satCurveHard : this.satCurveSoft;
    ws.oversample = 'none';
    return ws;
  }

  _connectOutput(node, dryVol = 1.0, revVol = 0.0) {
    if (dryVol > 0) {
      const dg = this.ctx.createGain();
      dg.gain.value = dryVol;
      node.connect(dg);
      dg.connect(this.masterGain);
    }
    if (revVol > 0 && this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.value = revVol;
      node.connect(rg);
      rg.connect(this.reverbSend);
    }
  }

  // Create a BufferSource starting at a random offset so rapid gunfire NEVER repeats the same waveform!
  _noiseSrc(buf, dur = 0.5) {
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const maxOff = Math.max(0, buf.duration - dur - 0.12);
    const offset = maxOff > 0 ? Math.random() * maxOff : 0;
    return { src, offset };
  }

  // Ultra-tight sub-bass pressure thump (<= 80Hz sine, pure physical chest-punch, zero synth/Dendy pitch!)
  _subKick(bus, t, startHz = 68, endHz = 28, dur = 0.085, vol = 0.65) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(18, endHz), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.015);
    osc.connect(g);
    g.connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.025);
  }

  // Short authentic VHF military radio PTT squelch burst
  _radioSquelch(t, dur = 0.055, vol = 0.14) {
    const { src, offset } = this._noiseSrc(this.whiteBuf, dur + 0.02);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2150;
    bp.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(t, offset, dur + 0.015);
  }

  setMuted(val) {
    this.muted = Boolean(val);
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch { /* ignore */ }
    this._syncMasterVolume();
    if (this.muted) this.setEngineThrottle(0);
  }

  setSystemMuted(val) {
    this.systemMuted = Boolean(val);
    if (this.systemMuted) {
      this.setEngineThrottle(0);
      this._syncMasterVolume();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this._syncMasterVolume();
    }
  }

  _syncMasterVolume() {
    if (this.masterGain && this.ctx) {
      const active = !this.muted && !this.systemMuted;
      this.masterGain.gain.setTargetAtTime(active ? 0.94 : 0, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.unlock();
    this.setMuted(!this.muted);
    return this.muted;
  }

  _canPlay(allowInDemo = false) {
    if (this.muted || this.systemMuted || (!allowInDemo && this.demoSilent)) return false;
    if (!this.ctx) this.unlock();
    if (!this.ctx || !this.whiteBuf || !this.brownBuf) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  // ---------------- Realistic 4-Stroke V12 Tank Diesel + Steel Track Clatter ----------------
  setEngineThrottle(amount, gear = 2) {
    if (!this._canPlay() || amount <= 0.01) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.09);
      }
      if (this.engineNoiseGain && this.ctx) {
        this.engineNoiseGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.09);
      }
      return;
    }

    const t = this.ctx.currentTime;
    if (!this.engineRunning) {
      // Deep pulsing 12-cylinder combustion rumble
      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc1.frequency.value = 46;

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 92;

      // Cylinder firing-order chug LFO (gives real diesel throb instead of synthetic buzz!)
      this.engineLfo = this.ctx.createOscillator();
      this.engineLfo.type = 'sine';
      this.engineLfo.frequency.value = 14;
      this.engineLfoGain = this.ctx.createGain();
      this.engineLfoGain.gain.value = 8;
      this.engineLfo.connect(this.engineLfoGain);
      this.engineLfoGain.connect(this.engineOsc1.frequency);

      const sat = this._createSat(false);

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 185;
      this.engineFilter.Q.value = 2.6;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0001;

      const h2Gain = this.ctx.createGain();
      h2Gain.gain.value = 0.48;

      this.engineOsc1.connect(sat);
      this.engineOsc2.connect(h2Gain);
      h2Gain.connect(sat);
      sat.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      // Steel track-link rolling clatter noise bed
      this.engineNoise = this.ctx.createBufferSource();
      this.engineNoise.buffer = this.brownBuf;
      this.engineNoise.loop = true;
      const trackBp = this.ctx.createBiquadFilter();
      trackBp.type = 'bandpass';
      trackBp.frequency.value = 340;
      trackBp.Q.value = 1.4;
      this.engineNoiseGain = this.ctx.createGain();
      this.engineNoiseGain.gain.value = 0.0001;
      this.engineNoise.connect(trackBp);
      trackBp.connect(this.engineNoiseGain);
      this.engineNoiseGain.connect(this.masterGain);

      this.engineOsc1.start();
      this.engineOsc2.start();
      this.engineLfo.start();
      this.engineNoise.start();
      this.engineRunning = true;
    }

    const clamped = Math.min(1.4, Math.max(0, amount));
    const gearPitch = gear === 1 ? 0.84 : gear === 3 ? 1.24 : 1.0;
    const baseHz = (42 + clamped * 32) * gearPitch;

    this.engineOsc1.frequency.setTargetAtTime(baseHz, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(baseHz * 2.01, t, 0.08);
    this.engineLfo.frequency.setTargetAtTime(11 + clamped * 13 * gearPitch, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(145 + clamped * 175 * gearPitch, t, 0.09);
    this.engineGain.gain.setTargetAtTime(0.042 + clamped * 0.048, t, 0.09);

    const moving = Math.max(0, clamped - 0.2);
    this.engineNoiseGain.gain.setTargetAtTime(moving * 0.085, t, 0.09);
  }

  // ---------------- 100% Acoustic Ballistic Gunfire (ZERO Dendy/NES Synth Sweeps!) ----------------
  cannon(kind = 'standard', vol = 1) {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    if (t - this._lastCannonTime < 0.022 && vol < 0.7) return;
    this._lastCannonTime = t;

    const bus = this.ctx.createGain();
    bus.gain.value = Math.min(1.18, vol);

    if (kind === 'rail') {
      // HYPER-VELOCITY MACH-7 KINETIC SABOT / RAILGUN:
      // Real double supersonic air-rending thunderclap + vacuum collapse boom (ZERO arcade laser sweep!)
      const satHard = this._createSat(true);
      const satSoft = this._createSat(false);

      // 1) Blinding capacitor/muzzle supersonic snap (0..45ms)
      const s1 = this._noiseSrc(this.whiteBuf, 0.06);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2250;
      const g1 = this.ctx.createGain();
      g1.gain.setValueAtTime(0.72, t);
      g1.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
      s1.src.connect(hp);
      hp.connect(satHard);
      satHard.connect(g1);
      g1.connect(bus);
      s1.src.start(t, s1.offset, 0.055);

      // 2) Mach-7 shockwave air-crack (0..110ms)
      const s2 = this._noiseSrc(this.whiteBuf, 0.13);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650 + Math.random() * 260, t);
      bp.frequency.exponentialRampToValueAtTime(290, t + 0.11);
      bp.Q.value = 0.7;
      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0.84, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.115);
      s2.src.connect(bp);
      bp.connect(g2);
      g2.connect(bus);
      s2.src.start(t, s2.offset, 0.125);

      // 3) Violent atmospheric collapse rolling thunder (0..0.72s)
      const s3 = this._noiseSrc(this.brownBuf, 0.76);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1380, t);
      lp.frequency.exponentialRampToValueAtTime(72, t + 0.70);
      const g3 = this.ctx.createGain();
      g3.gain.setValueAtTime(0.92, t);
      g3.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      s3.src.connect(lp);
      lp.connect(satSoft);
      satSoft.connect(g3);
      g3.connect(bus);
      s3.src.start(t, s3.offset, 0.74);

      // 4) Sub-acoustic pressure wave in chest
      this._subKick(bus, t, 68, 24, 0.115, 0.76);
      this._connectOutput(bus, 1.0, 0.84);
      return;
    }

    if (kind === 'rocket') {
      // SOLID-FUEL MLRS / TOS-1A / HIMARS LAUNCH:
      // Dry launch-tube pressure pop + roaring turbulent rocket flame plume (ZERO synth beep!)
      const sat = this._createSat(false);

      // 1) Tube ejection thump (lowpass brown noise + subtle sub pressure)
      const p1 = this._noiseSrc(this.brownBuf, 0.11);
      const plp = this.ctx.createBiquadFilter();
      plp.type = 'lowpass';
      plp.frequency.value = 280;
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(0.66, t);
      pg.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      p1.src.connect(plp);
      plp.connect(pg);
      pg.connect(bus);
      p1.src.start(t, p1.offset, 0.105);
      this._subKick(bus, t, 62, 28, 0.075, 0.42);

      // 2) Sharp propellant ignition crack
      const ig = this._noiseSrc(this.whiteBuf, 0.05);
      const igBp = this.ctx.createBiquadFilter();
      igBp.type = 'bandpass';
      igBp.frequency.value = 1750 + Math.random() * 320;
      igBp.Q.value = 0.8;
      const igg = this.ctx.createGain();
      igg.gain.setValueAtTime(0.46, t);
      igg.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
      ig.src.connect(igBp);
      igBp.connect(igg);
      igg.connect(bus);
      ig.src.start(t, ig.offset, 0.048);

      // 3) Ferocious solid-rocket gas exhaust roar
      const flame = this._noiseSrc(this.whiteBuf, 0.58);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1480, t + 0.01);
      bp.frequency.exponentialRampToValueAtTime(240, t + 0.54);
      bp.Q.value = 0.68;
      const fg = this.ctx.createGain();
      fg.gain.setValueAtTime(0.04, t);
      fg.gain.linearRampToValueAtTime(0.68, t + 0.04);
      fg.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      flame.src.connect(bp);
      bp.connect(sat);
      sat.connect(fg);
      fg.connect(bus);
      flame.src.start(t, flame.offset, 0.57);

      const rumble = this._noiseSrc(this.brownBuf, 0.56);
      const rlp = this.ctx.createBiquadFilter();
      rlp.type = 'lowpass';
      rlp.frequency.setValueAtTime(620, t + 0.02);
      rlp.frequency.exponentialRampToValueAtTime(110, t + 0.54);
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.04, t);
      rg.gain.linearRampToValueAtTime(0.56, t + 0.045);
      rg.gain.exponentialRampToValueAtTime(0.001, t + 0.54);
      rumble.src.connect(rlp);
      rlp.connect(rg);
      rg.connect(bus);
      rumble.src.start(t, rumble.offset, 0.56);

      this._connectOutput(bus, 1.0, 0.62);
      return;
    }

    if (kind === 'auto') {
      // REALISTIC 30MM BMP / BMPT / BRADLEY / SPAAG CHAIN-GUN:
      // Dry heavy mechanical "CHAK-THUK!" gunfire — ZERO sawtooth / Dendy oscillators!
      const satHard = this._createSat(true);
      const satSoft = this._createSat(false);

      // 1) Sharp dry cordite muzzle bark (0..38ms)
      const bark = this._noiseSrc(this.whiteBuf, 0.05);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1120 + Math.random() * 340, t);
      bp.frequency.exponentialRampToValueAtTime(420, t + 0.04);
      bp.Q.value = 0.85;
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.64, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.044);
      bark.src.connect(bp);
      bp.connect(satHard);
      satHard.connect(bg);
      bg.connect(bus);
      bark.src.start(t, bark.offset, 0.048);

      // 2) Punchy low mechanical breech thump (0..92ms brown noise)
      const body = this._noiseSrc(this.brownBuf, 0.10);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420 + Math.random() * 90, t);
      lp.frequency.exponentialRampToValueAtTime(95, t + 0.088);
      const lg = this.ctx.createGain();
      lg.gain.setValueAtTime(0.76, t);
      lg.gain.exponentialRampToValueAtTime(0.001, t + 0.092);
      body.src.connect(lp);
      lp.connect(satSoft);
      satSoft.connect(lg);
      lg.connect(bus);
      body.src.start(t, body.offset, 0.098);

      // 3) Crisp steel bolt-carrier clack (0..16ms)
      const bolt = this._noiseSrc(this.whiteBuf, 0.02);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2950;
      const hpg = this.ctx.createGain();
      hpg.gain.setValueAtTime(0.28, t);
      hpg.gain.exponentialRampToValueAtTime(0.001, t + 0.017);
      bolt.src.connect(hp);
      hp.connect(hpg);
      hpg.connect(bus);
      bolt.src.start(t, bolt.offset, 0.02);

      // 4) Micro chest punch (pure 40ms sub-pressure, zero audible tone)
      this._subKick(bus, t, 74, 34, 0.042, 0.34);
      this._connectOutput(bus, 1.0, 0.38);
      return;
    }

    // REALISTIC 120MM / 125MM MBT & 152MM / 155MM HEAVY HOWITZER:
    // Pure gunpowder shockwave + rolling valley thunder + steel breech clack (ZERO synth sweep!)
    const heavy = kind === 'heavy';
    const dur = heavy ? 1.02 : 0.66;
    const satHard = this._createSat(true);
    const satSoft = this._createSat(false);

    // Layer 1: Violent muzzle-brake shock-crack (0..75ms)
    const crack = this._noiseSrc(this.whiteBuf, 0.095);
    const crackBp = this.ctx.createBiquadFilter();
    crackBp.type = 'bandpass';
    crackBp.frequency.setValueAtTime((heavy ? 1520 : 1920) + Math.random() * 240, t);
    crackBp.frequency.exponentialRampToValueAtTime(340, t + 0.08);
    crackBp.Q.value = 0.65;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(heavy ? 0.90 : 0.74, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    crack.src.connect(crackBp);
    crackBp.connect(satHard);
    satHard.connect(cg);
    cg.connect(bus);
    crack.src.start(t, crack.offset, 0.092);

    // Layer 2: Tight sub-acoustic chest concussion wave (pure physical kick, not melodic!)
    this._subKick(bus, t, heavy ? 60 : 68, heavy ? 22 : 28, heavy ? 0.135 : 0.092, heavy ? 0.88 : 0.72);

    // Layer 3: Rolling deep gunpowder brown-noise artillery thunder
    const boom = this._noiseSrc(this.brownBuf, dur + 0.05);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(heavy ? 1080 : 1360, t);
    lp.frequency.exponentialRampToValueAtTime(heavy ? 68 : 88, t + dur);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(heavy ? 0.96 : 0.78, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    boom.src.connect(lp);
    lp.connect(satSoft);
    satSoft.connect(bg);
    bg.connect(bus);
    boom.src.start(t, boom.offset, dur + 0.03);

    // Layer 4: Secondary heavy-caliber atmospheric rumble crackle
    if (heavy) {
      const rumble = this._noiseSrc(this.whiteBuf, 0.30);
      const rbp = this.ctx.createBiquadFilter();
      rbp.type = 'bandpass';
      rbp.frequency.setValueAtTime(680, t + 0.06);
      rbp.frequency.exponentialRampToValueAtTime(160, t + 0.34);
      rbp.Q.value = 0.75;
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.32, t + 0.06);
      rg.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      rumble.src.connect(rbp);
      rbp.connect(rg);
      rg.connect(bus);
      rumble.src.start(t + 0.06, rumble.offset, 0.29);
    }

    // Send cannon strongly into stereo Battlefield Valley Reverb!
    this._connectOutput(bus, 1.0, heavy ? 0.88 : 0.68);

    // Layer 5: Subtle realistic non-tonal metallic breech / shell-casing clack on player cannon
    if (vol >= 0.75) {
      const clankTime = t + 0.22;
      const cl = this._noiseSrc(this.whiteBuf, 0.035);
      const clBp = this.ctx.createBiquadFilter();
      clBp.type = 'bandpass';
      clBp.frequency.value = 2550 + Math.random() * 450;
      clBp.Q.value = 5.5;
      const clg = this.ctx.createGain();
      clg.gain.setValueAtTime(0.14, clankTime);
      clg.gain.exponentialRampToValueAtTime(0.001, clankTime + 0.032);
      cl.src.connect(clBp);
      clBp.connect(clg);
      clg.connect(this.masterGain);
      cl.src.start(clankTime, cl.offset, 0.035);
    }
  }

  brickHit() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    if (t - this._lastHitTime < 0.03) return;
    this._lastHitTime = t;

    const bus = this.ctx.createGain();
    // Crumbling concrete / masonry impact thud + gravel spray
    const thud = this._noiseSrc(this.brownBuf, 0.13);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.42, t);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    thud.src.connect(lp);
    lp.connect(tg);
    tg.connect(bus);
    thud.src.start(t, thud.offset, 0.125);

    const grit = this._noiseSrc(this.whiteBuf, 0.21);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(760 + Math.random() * 340, t);
    bp.Q.value = 1.0;
    const gg = this.ctx.createGain();
    gg.gain.setValueAtTime(0.40, t);
    gg.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    grit.src.connect(bp);
    bp.connect(gg);
    gg.connect(bus);
    grit.src.start(t, grit.offset, 0.20);

    this._connectOutput(bus, 1.0, 0.28);
  }

  // Authentic Cold-Steel Armor Plate Clang + Deflection Ping (ZERO Dendy laser zing!)
  steelRicochet() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    if (t - this._lastHitTime < 0.03) return;
    this._lastHitTime = t;

    const bus = this.ctx.createGain();
    const base = 1950 + Math.random() * 1050;

    // 1. Sharp metallic cold-steel armor impact ping
    const clang = this._noiseSrc(this.whiteBuf, 0.085);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = base;
    bp.Q.value = 8.5;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.42, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    clang.src.connect(bp);
    bp.connect(cg);
    cg.connect(bus);
    clang.src.start(t, clang.offset, 0.08);

    // 2. Heavy armored hull dull steel resonance thud
    const hull = this._noiseSrc(this.brownBuf, 0.11);
    const hbp = this.ctx.createBiquadFilter();
    hbp.type = 'bandpass';
    hbp.frequency.value = 390 + Math.random() * 120;
    hbp.Q.value = 3.2;
    const hg = this.ctx.createGain();
    hg.gain.setValueAtTime(0.44, t);
    hg.gain.exponentialRampToValueAtTime(0.001, t + 0.10);
    hull.src.connect(hbp);
    hbp.connect(hg);
    hg.connect(bus);
    hull.src.start(t, hull.offset, 0.105);

    this._connectOutput(bus, 1.0, 0.36);
  }

  // ---------------- Multi-Stage Armored Tank Explosions + Falling Shrapnel Debris ----------------
  explosion(scale = 1) {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const dur = 0.72 + Math.min(0.95, scale * 0.36);
    const bus = this.ctx.createGain();

    // 1. Saturated supersonic detonation shockwave crack
    const snap = this._noiseSrc(this.whiteBuf, 0.18);
    const sat = this._createSat(true);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, t);
    bp.frequency.exponentialRampToValueAtTime(240, t + 0.15);
    bp.Q.value = 0.6;
    const sg0 = this.ctx.createGain();
    sg0.gain.setValueAtTime(Math.min(0.95, 0.64 * scale), t);
    sg0.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    snap.src.connect(bp);
    bp.connect(sat);
    sat.connect(sg0);
    sg0.connect(bus);
    snap.src.start(t, snap.offset, 0.17);

    // 2. Deep seismic chest shockwave
    this._subKick(bus, t, 66, 20, Math.min(0.32, 0.16 + scale * 0.08), Math.min(0.96, 0.68 * scale));

    // 3. Roaring brown-noise fireball blast tail
    const roar = this._noiseSrc(this.brownBuf, dur + 0.05);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1150, t);
    lp.frequency.exponentialRampToValueAtTime(84, t + dur);
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(Math.min(0.96, 0.72 * scale), t);
    rg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    roar.src.connect(lp);
    lp.connect(rg);
    rg.connect(bus);
    roar.src.start(t, roar.offset, dur + 0.03);

    // 4. Secondary crackling shrapnel / falling hot debris bursts
    if (scale >= 1.0) {
      const cracks = scale >= 1.5 ? 3 : 2;
      for (let i = 0; i < cracks; i++) {
        const dtOff = 0.14 + i * 0.12 + Math.random() * 0.08;
        const deb = this._noiseSrc(this.whiteBuf, 0.11);
        const dbp = this.ctx.createBiquadFilter();
        dbp.type = 'bandpass';
        dbp.frequency.value = 1800 + Math.random() * 1400;
        dbp.Q.value = 1.6;
        const dg = this.ctx.createGain();
        dg.gain.setValueAtTime(0.18 * Math.min(1.3, scale), t + dtOff);
        dg.gain.exponentialRampToValueAtTime(0.001, t + dtOff + 0.09);
        deb.src.connect(dbp);
        dbp.connect(dg);
        dg.connect(bus);
        deb.src.start(t + dtOff, deb.offset, 0.10);
      }
    }

    this._connectOutput(bus, 1.0, Math.min(0.95, 0.70 * scale));
  }

  fuelBarrelBoom() {
    this.explosion(1.75);
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    // Pressurized fuel-air roaring flame surge
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.brownBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, t + 0.05);
    bp.frequency.exponentialRampToValueAtTime(860, t + 0.28);
    bp.frequency.exponentialRampToValueAtTime(120, t + 1.15);
    bp.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.02, t + 0.04);
    g.gain.linearRampToValueAtTime(0.68, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.18);
    noise.connect(bp);
    bp.connect(g);
    g.connect(bus);
    noise.start(t + 0.04);
    noise.stop(t + 1.22);
    this._connectOutput(bus, 1.0, 0.8);
  }

  // Realistic Arc Welder Sizzle + Pneumatic Impact Wrench + Armored Plate Clunk (NO arcade bells!)
  hqRepair() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    // 3 short electric arc-welding sizzle crackles
    [0, 0.11, 0.22].forEach((off) => {
      const arc = this.ctx.createBufferSource();
      arc.buffer = this.whiteBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3400 + Math.random() * 900;
      bp.Q.value = 2.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.085);
      arc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      arc.start(t + off);
      arc.stop(t + off + 0.095);
    });
    // Heavy steel armor plate hydraulic lock
    const thud = this.ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(165, t + 0.28);
    thud.frequency.exponentialRampToValueAtTime(52, t + 0.42);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.42, t + 0.28);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    thud.connect(tg);
    tg.connect(this.masterGain);
    thud.start(t + 0.28);
    thud.stop(t + 0.46);
    this._radioSquelch(t + 0.36, 0.07, 0.14);
  }

  // Solemn Warm Military Brass Chord + Muffled Snare Roll (Rank Promotion)
  rankUp() {
    if (!this._canPlay(true)) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    // Crisp muffled military snare roll leading into brass chord
    for (let i = 0; i < 6; i++) {
      const st = t + i * 0.048;
      const sn = this.ctx.createBufferSource();
      sn.buffer = this.whiteBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1150;
      bp.Q.value = 1.1;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.09 + i * 0.025, st);
      sg.gain.exponentialRampToValueAtTime(0.001, st + 0.042);
      sn.connect(bp);
      bp.connect(sg);
      sg.connect(bus);
      sn.start(st);
      sn.stop(st + 0.05);
    }
    // Deep orchestral brass horn triad (D3 - A3 - D4 - F#4)
    const horns = [
      [146.83, 0.24, 0.85, 0.24],
      [220.00, 0.26, 0.85, 0.20],
      [293.66, 0.28, 0.85, 0.20],
      [369.99, 0.30, 0.85, 0.16]
    ];
    for (const [freq, st, dur, amp] of horns) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, t + st);
      lp.frequency.linearRampToValueAtTime(1450, t + st + 0.16);
      lp.frequency.exponentialRampToValueAtTime(520, t + st + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + st);
      g.gain.linearRampToValueAtTime(amp, t + st + 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, t + st + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(bus);
      osc.start(t + st);
      osc.stop(t + st + dur + 0.04);
    }
    this._connectOutput(bus, 0.9, 0.72);
  }

  // Heavy Mechanical Weapon Module Rack Lock + Hydraulic Hiss
  cardPick() {
    if (!this._canPlay(true)) return;
    const t = this.ctx.currentTime;
    const bolt = this.ctx.createOscillator();
    bolt.type = 'triangle';
    bolt.frequency.setValueAtTime(240, t);
    bolt.frequency.exponentialRampToValueAtTime(68, t + 0.09);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.36, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.10);
    bolt.connect(bg);
    bg.connect(this.masterGain);
    bolt.start(t);
    bolt.stop(t + 0.11);

    // Pressurized pneumatic lock hiss
    const hiss = this.ctx.createBufferSource();
    hiss.buffer = this.whiteBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2200;
    const hg = this.ctx.createGain();
    hg.gain.setValueAtTime(0.14, t + 0.04);
    hg.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    hiss.connect(hp);
    hp.connect(hg);
    hg.connect(this.masterGain);
    hiss.start(t + 0.04);
    hiss.stop(t + 0.18);
  }

  // Armored Supply Crate Latch Snap + Tactical SATCOM Confirm
  powerup() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    // Steel ammo-box latch snap
    const latch = this.ctx.createOscillator();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(280, t);
    latch.frequency.exponentialRampToValueAtTime(84, t + 0.07);
    const lg = this.ctx.createGain();
    lg.gain.setValueAtTime(0.34, t);
    lg.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    latch.connect(lg);
    lg.connect(this.masterGain);
    latch.start(t);
    latch.stop(t + 0.09);

    this._radioSquelch(t + 0.05, 0.05, 0.12);
    // Low-mid tactical data-link confirm
    [440, 587.33].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, t + 0.07 + i * 0.065);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07 + i * 0.065 + 0.12);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + 0.07 + i * 0.065);
      osc.stop(t + 0.07 + i * 0.065 + 0.14);
    });
  }

  // Heavy Breech / Procurement Bolt-Lock (NO arcade coin beep!)
  buy() {
    if (!this._canPlay(true)) return;
    const t = this.ctx.currentTime;
    // Twin metallic steel latch clacks
    [0, 0.075].forEach((off, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 210 : 320, t + off);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 70 : 105, t + off + 0.065);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.32, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.075);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + off);
      osc.stop(t + off + 0.085);
    });
    this._radioSquelch(t + 0.09, 0.045, 0.10);
  }

  // Authentic Command-Bunker Klaxon Horn (HQ Under Attack!)
  hqAlarm() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    for (let i = 0; i < 2; i++) {
      const st = t + i * 0.21;
      for (const freq of [330, 415]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, st);
        osc.frequency.linearRampToValueAtTime(freq * 0.88, st + 0.15);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 920;
        bp.Q.value = 1.6;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.20, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
        osc.connect(bp);
        bp.connect(g);
        g.connect(bus);
        osc.start(st);
        osc.stop(st + 0.17);
      }
    }
    this._connectOutput(bus, 0.9, 0.45);
  }

  // Haunting Low Air-Raid / Command Boss War-Horn Siren
  bossSiren() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    for (const det of [1.0, 1.008]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165 * det, t);
      osc.frequency.linearRampToValueAtTime(410 * det, t + 0.72);
      osc.frequency.linearRampToValueAtTime(185 * det, t + 1.48);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 980;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.005, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.52);
      osc.connect(lp);
      lp.connect(g);
      g.connect(bus);
      osc.start(t);
      osc.stop(t + 1.55);
    }
    this._connectOutput(bus, 0.85, 0.78);
  }

  // Dignified Military Brass Fanfare (Victory) / Low Somber Horn (Defeat)
  fanfare(win = true) {
    if (!this._canPlay(true)) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    const seq = win
      ? [
          [196.0, 0.00, 0.18],
          [293.66, 0.18, 0.18],
          [329.63, 0.36, 0.22],
          [392.00, 0.56, 0.78],
          [196.00, 0.56, 0.78]
        ]
      : [
          [164.81, 0.00, 0.32],
          [155.56, 0.32, 0.32],
          [146.83, 0.64, 0.34],
          [110.00, 0.96, 0.78]
        ];
    for (const [freq, st, dur] of seq) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, t + st);
      lp.frequency.linearRampToValueAtTime(win ? 1350 : 720, t + st + 0.10);
      lp.frequency.exponentialRampToValueAtTime(380, t + st + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + st);
      g.gain.linearRampToValueAtTime(0.22, t + st + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + st + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(bus);
      osc.start(t + st);
      osc.stop(t + st + dur + 0.04);
    }
    this._connectOutput(bus, 0.9, 0.75);
  }

  // ---------------- Modern Combined-Arms Military SFX ----------------
  // Cold-Launch SAM Tube Ejection Pop -> Blistering Solid-Rocket Booster Ignition!
  samLaunch() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();

    // Cold-launch canister mortar pop
    const pop = this.ctx.createOscillator();
    pop.type = 'triangle';
    pop.frequency.setValueAtTime(160, t);
    pop.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    const pg = this.ctx.createGain();
    pg.gain.setValueAtTime(0.55, t);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    pop.connect(pg);
    pg.connect(bus);
    pop.start(t);
    pop.stop(t + 0.15);

    // Main booster roaring ignition (+0.07s)
    const roar = this.ctx.createBufferSource();
    roar.buffer = this.whiteBuf;
    const sat = this._createSat(false);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680, t + 0.06);
    bp.frequency.exponentialRampToValueAtTime(2600, t + 0.22);
    bp.frequency.exponentialRampToValueAtTime(420, t + 0.68);
    bp.Q.value = 0.85;
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.02, t + 0.06);
    rg.gain.linearRampToValueAtTime(0.62, t + 0.12);
    rg.gain.exponentialRampToValueAtTime(0.001, t + 0.70);
    roar.connect(bp);
    bp.connect(sat);
    sat.connect(rg);
    rg.connect(bus);
    roar.start(t + 0.06);
    roar.stop(t + 0.72);

    this._connectOutput(bus, 1.0, 0.68);
  }

  // High-Altitude Sky Airburst Interception Flak Boom
  airIntercept() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();

    const crack = this.ctx.createBufferSource();
    crack.buffer = this.whiteBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950, t);
    bp.frequency.exponentialRampToValueAtTime(340, t + 0.34);
    bp.Q.value = 0.75;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.62, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    crack.connect(bp);
    bp.connect(cg);
    cg.connect(bus);
    crack.start(t);
    crack.stop(t + 0.38);

    const thump = this.ctx.createOscillator();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(240, t);
    thump.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.48, t);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    thump.connect(tg);
    tg.connect(bus);
    thump.start(t);
    thump.stop(t + 0.25);

    this._connectOutput(bus, 0.92, 0.80);
  }

  // Authentic High-RPM FPV Quad / Loitering Munition Electric-Motor Whine
  droneBuzz() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    for (const ratio of [1.0, 1.49]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340 * ratio, t);
      osc.frequency.linearRampToValueAtTime(620 * ratio, t + 0.24);
      osc.frequency.linearRampToValueAtTime(460 * ratio, t + 0.46);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1150;
      bp.Q.value = 2.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.008, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(bp);
      bp.connect(g);
      g.connect(bus);
      osc.start(t);
      osc.stop(t + 0.50);
    }
    this._connectOutput(bus, 0.95, 0.25);
  }

  // Crisp Military Radar Target-Acquisition Click-Lock
  radarLock() {
    if (!this._canPlay(true)) return;
    const t = this.ctx.currentTime;
    this._radioSquelch(t, 0.035, 0.11);
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, t + 0.02);
    osc.frequency.setValueAtTime(1174, t + 0.065);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.13, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t + 0.02);
    osc.stop(t + 0.13);
  }

  // Bone-Chilling Descending Supersonic Ballistic Missile Howl & Air-Tear
  ballisticInbound() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();

    // Howling supersonic air-tear wind noise
    const wind = this.ctx.createBufferSource();
    wind.buffer = this.whiteBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, t);
    bp.frequency.exponentialRampToValueAtTime(280, t + 1.05);
    bp.Q.value = 2.8;
    const wg = this.ctx.createGain();
    wg.gain.setValueAtTime(0.01, t);
    wg.gain.linearRampToValueAtTime(0.46, t + 0.65);
    wg.gain.exponentialRampToValueAtTime(0.001, t + 1.08);
    wind.connect(bp);
    bp.connect(wg);
    wg.connect(bus);
    wind.start(t);
    wind.stop(t + 1.12);

    // Metallic Doppler pitch drop
    const scream = this.ctx.createOscillator();
    scream.type = 'sawtooth';
    scream.frequency.setValueAtTime(1180, t);
    scream.frequency.exponentialRampToValueAtTime(145, t + 1.02);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.01, t);
    sg.gain.linearRampToValueAtTime(0.24, t + 0.62);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
    scream.connect(lp);
    lp.connect(sg);
    sg.connect(bus);
    scream.start(t);
    scream.stop(t + 1.08);

    this._connectOutput(bus, 0.95, 0.65);
  }

  // Earth-Shattering Ballistic / Thermobaric Impact (Double Shockwave + Valley Thunder!)
  thermobaricBoom() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();

    // Initial shock crack
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.whiteBuf;
    const sat = this._createSat(true);
    const cbp = this.ctx.createBiquadFilter();
    cbp.type = 'bandpass';
    cbp.frequency.setValueAtTime(1250, t);
    cbp.frequency.exponentialRampToValueAtTime(180, t + 0.35);
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.95, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    crack.connect(cbp);
    cbp.connect(sat);
    sat.connect(cg);
    cg.connect(bus);
    crack.start(t);
    crack.stop(t + 0.40);

    // Seismic sub-bass earth wave
    const sub = this.ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(86, t);
    sub.frequency.exponentialRampToValueAtTime(18, t + 1.45);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(1.0, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 1.50);
    sub.connect(sg);
    sg.connect(bus);
    sub.start(t);
    sub.stop(t + 1.55);

    // Long rolling thunder brown noise
    const roar = this.ctx.createBufferSource();
    roar.buffer = this.brownBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, t);
    lp.frequency.exponentialRampToValueAtTime(75, t + 1.65);
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.94, t);
    rg.gain.exponentialRampToValueAtTime(0.001, t + 1.68);
    roar.connect(lp);
    lp.connect(rg);
    rg.connect(bus);
    roar.start(t);
    roar.stop(t + 1.72);

    this._connectOutput(bus, 1.0, 0.95);
  }

  // Frontline / Supply Depot Secured: Radio PTT + Warm Tactical Horn Confirmation
  depotCaptured() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    this._radioSquelch(t, 0.06, 0.16);
    [293.66, 440.0].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1050;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, t + 0.06 + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06 + i * 0.09 + 0.28);
      osc.connect(lp);
      lp.connect(g);
      g.connect(bus);
      osc.start(t + 0.06 + i * 0.09);
      osc.stop(t + 0.06 + i * 0.09 + 0.30);
    });
    this._connectOutput(bus, 0.9, 0.50);
  }

  // Crisp Tactile Military Console Switch Click (NO arcade chirp!)
  mapSelect() {
    if (!this._canPlay(true)) return;
    const t = this.ctx.currentTime;
    const click = this.ctx.createBufferSource();
    click.buffer = this.whiteBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 2.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
    click.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    click.start(t);
    click.stop(t + 0.038);
  }

  ucavStrike() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.whiteBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950, t);
    bp.frequency.exponentialRampToValueAtTime(380, t + 0.42);
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.02, t);
    g.gain.linearRampToValueAtTime(0.44, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    noise.connect(bp);
    bp.connect(g);
    g.connect(bus);
    noise.start(t);
    noise.stop(t + 0.46);
    this._connectOutput(bus, 1.0, 0.48);
  }

  hypersonicBoom() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    const sat = this._createSat(true);
    // Double Mach-10 atmospheric N-wave sonic boom shock cracks (ZERO laser synth!)
    [0, 0.055].forEach((off, idx) => {
      const cr = this._noiseSrc(this.whiteBuf, 0.12);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(idx === 0 ? 1850 : 1250, t + off);
      bp.frequency.exponentialRampToValueAtTime(220, t + off + 0.10);
      bp.Q.value = 0.65;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(idx === 0 ? 0.85 : 0.72, t + off);
      cg.gain.exponentialRampToValueAtTime(0.001, t + off + 0.11);
      cr.src.connect(bp);
      bp.connect(sat);
      sat.connect(cg);
      cg.connect(bus);
      cr.src.start(t + off, cr.offset, 0.115);
    });
    this._connectOutput(bus, 1.0, 0.88);
    this.thermobaricBoom();
  }

  reinforceRadio() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    this._radioSquelch(t, 0.09, 0.18);
    // Low-mid armored column radio roger-beep + second squelch
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t + 0.08);
    osc.frequency.setValueAtTime(840, t + 0.15);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.15, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t + 0.08);
    osc.stop(t + 0.25);
    this._radioSquelch(t + 0.22, 0.055, 0.13);
  }

  // Crisp Heavy 23/30mm Twin Anti-Drone AA Flak Burst (100% Ballistic Noise — ZERO Dendy Sawtooth!)
  aaBurst(vol = 0.58) {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    if (t - this._lastAaTime < 0.042) return;
    this._lastAaTime = t;
    const bus = this.ctx.createGain();
    bus.gain.value = Math.min(0.95, vol);
    const sat = this._createSat(true);

    // 1) Crisp 23mm cordite snap
    const flak = this._noiseSrc(this.whiteBuf, 0.052);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1480 + Math.random() * 480, t);
    bp.Q.value = 1.0;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.54, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.046);
    flak.src.connect(bp);
    bp.connect(sat);
    sat.connect(ng);
    ng.connect(bus);
    flak.src.start(t, flak.offset, 0.05);

    // 2) Tight dry breech thump
    const thump = this._noiseSrc(this.brownBuf, 0.07);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 390;
    const pg = this.ctx.createGain();
    pg.gain.setValueAtTime(0.56, t);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.062);
    thump.src.connect(lp);
    lp.connect(pg);
    pg.connect(bus);
    thump.src.start(t, thump.offset, 0.066);

    this._connectOutput(bus, 1.0, 0.32);
  }

  // Heavy Mechanical Armored Transmission Gear Shift Clunk
  gearShift(gear = 2) {
    if (!this._canPlay(true)) return;
    const t = this.ctx.currentTime;
    const base = gear === 1 ? 135 : gear === 2 ? 195 : 270;
    const clunk = this.ctx.createOscillator();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(base, t);
    clunk.frequency.exponentialRampToValueAtTime(base * 0.42, t + 0.09);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.10);
    clunk.connect(g);
    g.connect(this.masterGain);
    clunk.start(t);
    clunk.stop(t + 0.11);
  }

  // Tactical Smoke Screen Discharger: twin mortar canister pops + pressurized billowing cloud hiss
  smokeDeploy() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    [0, 0.065].forEach((offset) => {
      const pop = this.ctx.createOscillator();
      pop.type = 'triangle';
      pop.frequency.setValueAtTime(190, t + offset);
      pop.frequency.exponentialRampToValueAtTime(48, t + offset + 0.095);
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(0.44, t + offset);
      pg.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.105);
      pop.connect(pg);
      pg.connect(bus);
      pop.start(t + offset);
      pop.stop(t + offset + 0.115);
    });
    const hiss = this.ctx.createBufferSource();
    hiss.buffer = this.whiteBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, t + 0.05);
    bp.frequency.exponentialRampToValueAtTime(380, t + 0.85);
    bp.Q.value = 0.7;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.02, t + 0.05);
    ng.gain.linearRampToValueAtTime(0.44, t + 0.14);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.88);
    hiss.connect(bp);
    bp.connect(ng);
    ng.connect(bus);
    hiss.start(t + 0.05);
    hiss.stop(t + 0.92);
    this._connectOutput(bus, 1.0, 0.42);
  }

  // Serious Military Tactical Radio Kill-Streak Confirmation (Radio Squelch + Low-Mid Lock Ping!)
  comboChime(combo = 2) {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    this._radioSquelch(t, 0.045, 0.13);
    const step = Math.min(6, Math.max(2, combo)) - 2;
    const root = 390 + step * 68;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(root, t + 0.03);
    osc.frequency.setValueAtTime(root * 1.25, t + 0.085);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t + 0.03);
    osc.stop(t + 0.20);
  }
}

export const sound = new SoundEngine();
