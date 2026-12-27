import { GRID_W, GRID_H, TILE_SIZE, TILE, BIOMES } from '../config/maps.js';

export const WORLD_W = GRID_W * TILE_SIZE; // 832
export const WORLD_H = GRID_H * TILE_SIZE; // 640

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// Reusable gritty realistic military vehicle renderer (MBT, IFV/BMP, MLRS Truck — used in combat & Garage)
export function drawTankSprite(ctx, opts) {
  const {
    x = 0,
    y = 0,
    bodyAngle = -Math.PI / 2,
    turretAngle = -Math.PI / 2,
    radius = 13,
    colors = { hull: '#3d4a36', hullDark: '#232c1f', turret: '#4b5a42', accent: '#c99738', barrel: '#2b3426' },
    barrels = 1,
    weaponType = 'standard',
    vehicleType = 'tank',
    hullStyle = 'ru_mbt',
    trackPhase = 0,
    recoil = 0,
    isBoss = false,
    isPowerCarrier = false,
    shieldTimer = 0,
    frozenTimer = 0,
    invulnBlink = false,
    teamStripe = null,
    aaLevel = 0,
    aaAngle = -Math.PI / 2,
    aaEwPulse = 0,
    time = 0,
    wreck = false
  } = opts;

  const s = radius / 13;

  ctx.save();
  ctx.translate(x, y);

  if (invulnBlink && Math.floor(time * 16) % 2 === 0) {
    ctx.globalAlpha = 0.62;
  }

  // Soft realistic directional ground shadow
  ctx.save();
  ctx.translate(4.5 * s, 5.5 * s);
  ctx.rotate(bodyAngle);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  roundRect(ctx, -15 * s, -12.5 * s, 30 * s, 25 * s, 3.5 * s);
  ctx.fill();
  ctx.restore();

  const hullColor = wreck ? '#1f1d1b' : colors.hull;
  const hullDark = wreck ? '#11100f' : colors.hullDark;
  const accentColor = wreck ? '#33241d' : (teamStripe || colors.accent);

  // ---- CHASSIS / HULL LAYER ----
  ctx.save();
  ctx.rotate(bodyAngle);

  if (vehicleType === 'mlrs') {
    // 6-Wheel Heavy Military MLRS Rocket Truck (Grad / HIMARS / TOS-1A silhouette)
    for (const side of [-1, 1]) {
      const wy = side * 9.8 * s - 2.1 * s;
      for (const wx of [-10 * s, -3 * s, 8.5 * s]) {
        ctx.fillStyle = '#121517';
        roundRect(ctx, wx - 3 * s, wy, 6 * s, 4.2 * s, 1.2 * s);
        ctx.fill();
        ctx.strokeStyle = '#2c3338';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
    ctx.fillStyle = hullDark;
    roundRect(ctx, -14 * s, -8.2 * s, 28 * s, 16.4 * s, 2.2 * s);
    ctx.fill();
    ctx.fillStyle = hullColor;
    roundRect(ctx, 4.5 * s, -7.8 * s, 9.5 * s, 15.6 * s, 2 * s);
    ctx.fill();
    ctx.fillStyle = '#0e1316';
    ctx.fillRect(10.2 * s, -6 * s, 2.4 * s, 5 * s);
    ctx.fillRect(10.2 * s, 1 * s, 2.4 * s, 5 * s);
    ctx.fillStyle = '#1c2023';
    ctx.fillRect(-13 * s, -6.8 * s, 16.5 * s, 13.6 * s);
    ctx.fillStyle = accentColor;
    ctx.fillRect(5.2 * s, -7.5 * s, 2 * s, 15 * s);
  } else if (hullStyle === 'wheeled') {
    // 8x8 Armored Wheeled Chassis (Stryker MGS / WhAP Kestrel)
    for (const side of [-1, 1]) {
      const wy = side * 9.6 * s - 2 * s;
      for (const wx of [-10.5 * s, -3.8 * s, 3.2 * s, 9.8 * s]) {
        ctx.fillStyle = '#101315';
        roundRect(ctx, wx - 2.6 * s, wy, 5.2 * s, 4 * s, 1.1 * s);
        ctx.fill();
        ctx.strokeStyle = '#2f373c';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }
    ctx.fillStyle = hullDark;
    roundRect(ctx, -14.2 * s, -8.2 * s, 28.4 * s, 16.4 * s, 2.5 * s);
    ctx.fill();
    ctx.fillStyle = hullColor;
    roundRect(ctx, -12.4 * s, -7 * s, 25 * s, 14 * s, 2 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fillRect(9 * s, -6.5 * s, 3 * s, 13 * s);
    ctx.fillStyle = accentColor;
    ctx.fillRect(6.5 * s, -6.8 * s, 2 * s, 3 * s);
    ctx.fillRect(6.5 * s, 3.8 * s, 2 * s, 3 * s);
    if (!wreck) {
      ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
      ctx.fillRect(11.6 * s, -5.8 * s, 1.6 * s, 2 * s);
      ctx.fillRect(11.6 * s, 3.8 * s, 1.6 * s, 2 * s);
    }
  } else {
    // Tracked Armored Chassis (MBT or IFV/BMP)
    const isIfv = vehicleType === 'ifv';
    const trackW = (isIfv ? 30 : 28.5) * s;
    const trackH = (isIfv ? 4.4 : 5.4) * s;
    for (const side of [-1, 1]) {
      const ty = side * (isIfv ? 9.4 : 10.2) * s - trackH / 2;
      ctx.fillStyle = '#111416';
      roundRect(ctx, -trackW / 2, ty, trackW, trackH, 1.8 * s);
      ctx.fill();
      ctx.strokeStyle = '#293034';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Animated dark weathered tread links
      ctx.fillStyle = '#272c30';
      const step = 4.5 * s;
      const offset = ((trackPhase % step) + step) % step;
      for (let tx = -trackW / 2 + offset; tx < trackW / 2 - 1.5 * s; tx += step) {
        ctx.fillRect(tx, ty + 0.6 * s, 2.1 * s, trackH - 1.2 * s);
      }
    }

    // Main hull body
    ctx.fillStyle = hullDark;
    roundRect(ctx, -14 * s, -9.2 * s, 28 * s, 18.4 * s, 2.6 * s);
    ctx.fill();

    // Matte military camo upper armor glacis
    const hullGrad = ctx.createLinearGradient(-12 * s, -8 * s, 12 * s, 8 * s);
    hullGrad.addColorStop(0, hullColor);
    hullGrad.addColorStop(0.55, hullColor);
    hullGrad.addColorStop(1, hullDark);
    ctx.fillStyle = hullGrad;
    roundRect(ctx, -12 * s, -7.8 * s, 24.5 * s, 15.6 * s, 2 * s);
    ctx.fill();

    // Subtle organic camo blotch stripe (serious military camouflage!)
    if (!wreck) {
      ctx.fillStyle = 'rgba(18, 22, 18, 0.24)';
      ctx.beginPath();
      ctx.moveTo(-7 * s, -7.8 * s);
      ctx.lineTo(1 * s, -7.8 * s);
      ctx.lineTo(-3 * s, 7.8 * s);
      ctx.lineTo(-9 * s, 7.8 * s);
      ctx.closePath();
      ctx.fill();
    }

    // Sloped front glacis bevel highlight
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(9.2 * s, -7.2 * s, 2.8 * s, 14.4 * s);

    // Rear engine deck louvers (or IFV troop hatches)
    ctx.fillStyle = '#15191c';
    ctx.fillRect(-11.8 * s, -5.6 * s, 5.6 * s, 11.2 * s);
    ctx.strokeStyle = '#333b40';
    ctx.lineWidth = 0.9;
    for (let ly = -4.2 * s; ly <= 4.2 * s; ly += 2.1 * s) {
      ctx.beginPath();
      ctx.moveTo(-11.2 * s, ly);
      ctx.lineTo(-6.8 * s, ly);
      ctx.stroke();
    }

    // Kontakt-5 / ERA Reactive Armor blocks along flanks
    ctx.fillStyle = hullDark;
    for (const side of [-1, 1]) {
      for (let bx = -5 * s; bx <= 6.5 * s; bx += 4.6 * s) {
        ctx.fillRect(bx, side * 7.8 * s - 1.1 * s, 3.6 * s, 2.2 * s);
      }
    }

    // Tactical identification chevron / fender marking
    ctx.fillStyle = accentColor;
    ctx.fillRect(7.4 * s, -7.2 * s, 2 * s, 3.2 * s);
    ctx.fillRect(7.4 * s, 4 * s, 2 * s, 3.2 * s);

    // Muted armored headlights
    if (!wreck) {
      ctx.fillStyle = isBoss ? '#ef4444' : 'rgba(254, 243, 199, 0.85)';
      ctx.fillRect(11.8 * s, -6.2 * s, 1.7 * s, 2.1 * s);
      ctx.fillRect(11.8 * s, 4.1 * s, 1.7 * s, 2.1 * s);
    }
  }

  // Boss heavy skirts & glowing reactor vents
  if (isBoss) {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-5 * s, -9.4 * s, 10 * s, 2 * s);
    ctx.fillRect(-5 * s, 7.4 * s, 10 * s, 2 * s);
    if (!wreck) {
      const pulse = 0.5 + 0.45 * Math.sin(time * 8);
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.fillRect(-9.5 * s, -3.2 * s, 2.6 * s, 6.4 * s);
    }
  }

  // Supply carrier pulsing tactical beacon
  if (isPowerCarrier && !wreck) {
    const blink = 0.35 + 0.45 * Math.abs(Math.sin(time * 9));
    ctx.strokeStyle = `rgba(239, 68, 68, ${blink})`;
    ctx.lineWidth = 2;
    roundRect(ctx, -15 * s, -13 * s, 30 * s, 26 * s, 3.5 * s);
    ctx.stroke();
  }

  ctx.restore();

  // ---- TURRET / LAUNCHER LAYER ----
  ctx.save();
  ctx.rotate(turretAngle);

  const rec = Math.max(0, recoil) * 4.5 * s;
  const barrelColor = wreck ? '#181615' : colors.barrel;
  const turretColor = wreck ? '#242220' : colors.turret;

  // Barrel(s) or Rocket Rack with recoil
  ctx.save();
  ctx.translate(-rec, 0);

  if (vehicleType === 'mlrs' || weaponType === 'rocket') {
    // Realistic Multi-Tube MLRS Rocket Pod (Grad / HIMARS)
    ctx.fillStyle = '#25211e';
    roundRect(ctx, -7 * s, -6.2 * s, 21.5 * s, 12.4 * s, 1.8 * s);
    ctx.fill();
    ctx.strokeStyle = '#47403a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // 4 rows of rocket launch tubes
    ctx.fillStyle = '#141210';
    for (const ry of [-4.2 * s, -1.4 * s, 1.4 * s, 4.2 * s]) {
      ctx.fillRect(-5.5 * s, ry - 0.9 * s, 18.5 * s, 1.8 * s);
      if (!wreck) {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(12.2 * s, ry - 0.8 * s, 2 * s, 1.6 * s);
        ctx.fillStyle = '#141210';
      }
    }
  } else if (weaponType === 'rail') {
    ctx.fillStyle = '#161e26';
    ctx.fillRect(3 * s, -3.3 * s, 18 * s, 2.1 * s);
    ctx.fillRect(3 * s, 1.2 * s, 18 * s, 2.1 * s);
    if (!wreck) {
      const glow = 0.65 + 0.35 * Math.sin(time * 12);
      ctx.fillStyle = `rgba(34, 211, 238, ${glow})`;
      ctx.fillRect(4 * s, -1 * s, 16 * s, 2 * s);
    }
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(19.5 * s, -3.7 * s, 2.2 * s, 7.4 * s);
  } else if (barrels === 2) {
    const spread = weaponType === 'auto' ? 2.5 * s : 3.4 * s;
    const len = weaponType === 'auto' ? 15.5 * s : 18 * s;
    const thick = weaponType === 'auto' ? 2 * s : 2.8 * s;
    for (const side of [-1, 1]) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(3 * s, side * spread - thick / 2 + 2, len, thick);
      ctx.fillStyle = barrelColor;
      ctx.fillRect(3 * s, side * spread - thick / 2, len, thick);
      ctx.fillStyle = '#181d20';
      ctx.fillRect(3 * s + len - 2.6 * s, side * spread - thick / 2 - 0.5 * s, 3 * s, thick + 1 * s);
    }
  } else {
    // Realistic 125mm / 30mm barrel with thermal sleeve, bore evacuator & muzzle brake
    const thick = vehicleType === 'ifv' ? 2.2 * s : 3.2 * s;
    const len = vehicleType === 'ifv' ? 15.5 * s : 18.5 * s;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(3 * s, -thick / 2 + 2, len, thick);
    ctx.fillStyle = barrelColor;
    ctx.fillRect(3 * s, -thick / 2, len, thick);
    if (vehicleType !== 'ifv') {
      ctx.fillStyle = turretColor;
      ctx.fillRect(9.5 * s, -2.4 * s, 4.4 * s, 4.8 * s);
    }
    ctx.fillStyle = '#151a1d';
    ctx.fillRect(3 * s + len - 2 * s, -thick * 0.72, 3 * s, thick * 1.44);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(4 * s, -thick * 0.4, len - 3 * s, 0.8 * s);
  }
  ctx.restore();

  // Turret body (skip bulky turret on MLRS since pod is the turret)
  if (vehicleType !== 'mlrs') {
    const ts = vehicleType === 'ifv' ? 0.76 * s : s;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(1.5 * ts, 2.5 * ts, 8.4 * ts, 7.2 * ts, 0, 0, Math.PI * 2);
    ctx.fill();

    // Distinct authentic national turret silhouettes (Western Bustle vs Russian Low-Profile vs Next-Gen vs SPAAG)
    ctx.fillStyle = turretColor;
    ctx.strokeStyle = hullDark;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (hullStyle === 'spaag') {
      // Wide boxy radar-equipped SPAAG air-defense turret (Pantsir / Gepard / M-SHORAD / Korkut / Tunguska)
      ctx.moveTo(7.5 * ts, -6.5 * ts);
      ctx.lineTo(7.5 * ts, 6.5 * ts);
      ctx.lineTo(-2 * ts, 8.6 * ts);
      ctx.lineTo(-9.5 * ts, 7.2 * ts);
      ctx.lineTo(-9.5 * ts, -7.2 * ts);
      ctx.lineTo(-2 * ts, -8.6 * ts);
    } else if (hullStyle === 'west_mbt') {
      // Abrams / Leopard 2 / Altay / Leclerc angular elongated bustle turret
      ctx.moveTo(9.4 * ts, -3.6 * ts);
      ctx.lineTo(9.4 * ts, 3.6 * ts);
      ctx.lineTo(2.4 * ts, 7.6 * ts);
      ctx.lineTo(-10.2 * ts, 6.8 * ts);
      ctx.lineTo(-10.8 * ts, -6.8 * ts);
      ctx.lineTo(2.4 * ts, -7.6 * ts);
    } else if (hullStyle === 'heavy_rail') {
      // T-14 Armata / AbramsX / KF51 stealth faceted unmanned turret
      ctx.moveTo(10.4 * ts, -3.2 * ts);
      ctx.lineTo(10.4 * ts, 3.2 * ts);
      ctx.lineTo(3.5 * ts, 7.2 * ts);
      ctx.lineTo(-8.8 * ts, 6.4 * ts);
      ctx.lineTo(-10.2 * ts, 0);
      ctx.lineTo(-8.8 * ts, -6.4 * ts);
      ctx.lineTo(3.5 * ts, -7.2 * ts);
    } else {
      // Russian / Chinese wedge-cheek low-profile ERA turret (T-72/T-90M/Type 99A)
      ctx.moveTo(8.8 * ts, -4.1 * ts);
      ctx.lineTo(8.8 * ts, 4.1 * ts);
      ctx.lineTo(1.6 * ts, 7.8 * ts);
      ctx.lineTo(-7.8 * ts, 6.2 * ts);
      ctx.lineTo(-9.4 * ts, 0);
      ctx.lineTo(-7.8 * ts, -6.2 * ts);
      ctx.lineTo(1.6 * ts, -7.8 * ts);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Turret cheek ERA wedges & smoke-grenade launchers
    ctx.fillStyle = hullDark;
    ctx.fillRect(2 * ts, -8.3 * ts, 4.2 * ts, 1.5 * ts);
    ctx.fillRect(2 * ts, 6.8 * ts, 4.2 * ts, 1.5 * ts);

    // Subtle overcast specular rim
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(7.4 * ts, -3.5 * ts);
    ctx.lineTo(1.4 * ts, -6.5 * ts);
    ctx.lineTo(-6.2 * ts, -4.8 * ts);
    ctx.lineTo(-5.5 * ts, -2.2 * ts);
    ctx.closePath();
    ctx.fill();

    // Commander cupola + coaxial pintle
    ctx.fillStyle = hullDark;
    ctx.beginPath();
    ctx.arc(-2 * ts, -2.1 * ts, 3 * ts, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    if (!wreck) {
      ctx.fillStyle = weaponType === 'rail' ? '#22d3ee' : accentColor;
      ctx.fillRect(3.6 * ts, 2.1 * ts, 2.4 * ts, 2 * ts);
    }

    // Swaying whip radio antenna
    ctx.strokeStyle = 'rgba(200, 212, 218, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-6.8 * ts, 4.2 * ts);
    ctx.lineTo(-11 * ts, 6.8 * ts + Math.sin(time * 7) * 1.4);
    ctx.stroke();

    // SPAAG Dedicated Spinning Search Radar Dish on Turret Rear
    if (hullStyle === 'spaag' && !wreck) {
      ctx.save();
      ctx.translate(-5.8 * ts, 0);
      ctx.rotate(time * 4.2);
      ctx.fillStyle = '#182026';
      ctx.fillRect(-2 * ts, -6.2 * ts, 4 * ts, 12.4 * ts);
      ctx.fillStyle = accentColor;
      ctx.fillRect(0.6 * ts, -5.4 * ts, 1.5 * ts, 10.8 * ts);
      ctx.restore();
    }
  }

  ctx.restore();

  // ---- MOUNTED ROOF ANTI-DRONE AA TURRET & C-UAS EW DOME (Lv 1..3) ----
  if (aaLevel >= 1 && !wreck) {
    ctx.save();
    // Soft C-UAS EW active jammer wave pulse on Lv 3
    if (aaLevel >= 3) {
      const ewR = (16 + ((time * 32) % 28)) * s;
      const ewA = (aaEwPulse > 0 ? 0.48 : 0.16) * (1 - ((ewR / s - 16) / 28));
      ctx.strokeStyle = `rgba(74, 222, 128, ${Math.max(0.05, ewA)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, ewR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rotate independent Roof AA pintle toward active air target!
    ctx.rotate(aaAngle);
    const aaScale = s * 0.95;

    // Armored base mount ring on roof
    ctx.fillStyle = '#1b2226';
    ctx.strokeStyle = aaLevel >= 3 ? '#4ade80' : aaLevel === 2 ? '#38bdf8' : '#d99a2a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, 3.6 * aaScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Anti-drone barrel(s)
    ctx.fillStyle = '#cbd5e1';
    if (aaLevel === 1) {
      // Lv 1: 12.7mm CROWS / Kord RWS
      ctx.fillRect(1.5 * aaScale, -0.8 * aaScale, 9.5 * aaScale, 1.6 * aaScale);
    } else {
      // Lv 2 / 3: Twin rapid 23mm / 30mm C-UAS autocannon mount
      ctx.fillRect(1.5 * aaScale, -2.2 * aaScale, 10.5 * aaScale, 1.3 * aaScale);
      ctx.fillRect(1.5 * aaScale, 0.9 * aaScale, 10.5 * aaScale, 1.3 * aaScale);
      // Micro tracking radar pod
      ctx.fillStyle = aaLevel >= 3 ? '#4ade80' : '#38bdf8';
      ctx.fillRect(-3.8 * aaScale, -1.8 * aaScale, 2.2 * aaScale, 3.6 * aaScale);
    }
    ctx.restore();
  }

  // ---- STATUS OVERLAYS (Energy Shield / EMP Freeze) ----
  if (shieldTimer > 0 && !wreck) {
    const pulse = 0.5 + 0.35 * Math.sin(time * 10);
    ctx.save();
    ctx.rotate(time * 2.2);
    ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.fillStyle = `rgba(56, 189, 248, ${pulse * 0.14})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const r = radius + 6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (frozenTimer > 0 && !wreck) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.82)';
    ctx.fillStyle = 'rgba(125, 211, 252, 0.16)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.dpr = 1;
    this.setDpr(Math.min(2, window.devicePixelRatio || 1));

    this.groundCache = new Map();
    this.decalCanvas = document.createElement('canvas');
    this.decalCanvas.width = WORLD_W;
    this.decalCanvas.height = WORLD_H;
    this.decalCtx = this.decalCanvas.getContext('2d');

    this.weatherParticles = Array.from({ length: 70 }, () => ({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      v: 0.6 + Math.random() * 0.9,
      s: 1 + Math.random() * 2.1
    }));

    // Ambient drifting warzone smoke haze banks
    this.smokeBanks = Array.from({ length: 6 }, (_, i) => ({
      x: (i * 170) % WORLD_W,
      y: 70 + ((i * 113) % (WORLD_H - 140)),
      rx: 75 + (i % 3) * 35,
      ry: 36 + (i % 2) * 20,
      speed: 7 + (i % 3) * 3.5,
      alpha: 0.045 + (i % 2) * 0.022
    }));
  }

  setDpr(dpr) {
    this.setViewport(this.viewW || WORLD_W, this.viewH || WORLD_H, dpr);
  }

  setViewport(cssW, cssH, dpr = 1) {
    const w = Math.max(260, Math.round(cssW || WORLD_W));
    const h = Math.max(180, Math.round(cssH || WORLD_H));
    const clamped = Math.max(1, Math.min(2, dpr || 1));
    const pw = Math.round(w * clamped);
    const ph = Math.round(h * clamped);
    if (this.dpr === clamped && this.viewW === w && this.viewH === h && this.canvas.width === pw && this.canvas.height === ph) {
      return;
    }
    this.dpr = clamped;
    this.viewW = w;
    this.viewH = h;
    this.canvas.width = pw;
    this.canvas.height = ph;
  }

  resizeWorld(worldW = WORLD_W, worldH = WORLD_H) {
    if (this.decalCanvas.width === worldW && this.decalCanvas.height === worldH) return;
    this.decalCanvas.width = worldW;
    this.decalCanvas.height = worldH;
  }

  clearDecals() {
    this.decalCtx.clearRect(0, 0, this.decalCanvas.width, this.decalCanvas.height);
  }

  stampTrack(x, y, angle, radius = 13) {
    const d = this.decalCtx;
    const s = radius / 13;
    d.save();
    d.translate(x, y);
    d.rotate(angle);
    d.fillStyle = 'rgba(8, 10, 9, 0.22)';
    d.fillRect(-2 * s, -11.5 * s, 3.4 * s, 4.5 * s);
    d.fillRect(-2 * s, 7.0 * s, 3.4 * s, 4.5 * s);
    d.restore();
  }

  stampScorch(x, y, radius = 22, brickColor = null) {
    const d = this.decalCtx;
    d.save();
    const grad = d.createRadialGradient(x, y, 2, x, y, radius);
    grad.addColorStop(0, 'rgba(6, 6, 6, 0.78)');
    grad.addColorStop(0.45, 'rgba(20, 15, 12, 0.48)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    d.fillStyle = grad;
    d.beginPath();
    d.arc(x, y, radius, 0, Math.PI * 2);
    d.fill();

    // Inner blasted crater depression for big strikes
    if (radius >= 40) {
      d.strokeStyle = 'rgba(0,0,0,0.45)';
      d.lineWidth = 2;
      d.beginPath();
      d.arc(x, y, radius * 0.48, 0, Math.PI * 2);
      d.stroke();
    }

    const chipColor = brickColor || 'rgba(54, 46, 40, 0.6)';
    d.fillStyle = chipColor;
    const count = Math.min(18, Math.round(radius * 0.35));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius * 0.9;
      d.fillRect(x + Math.cos(a) * dist, y + Math.sin(a) * dist, 2 + Math.random() * 2.8, 2 + Math.random() * 2.2);
    }
    d.restore();
  }

  // ---- Gritty Satellite-View Realistic Terrain Generator (NO Checkerboard!) ----
  _getGroundCanvas(biomeId) {
    if (this.groundCache.has(biomeId)) return this.groundCache.get(biomeId);
    const biome = BIOMES[biomeId] || BIOMES.city;
    const off = document.createElement('canvas');
    off.width = WORLD_W;
    off.height = WORLD_H;
    const c = off.getContext('2d');

    let seed = biomeId.charCodeAt(0) * 1337 + biomeId.charCodeAt(1) * 97 + 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Base continuous military earth/asphalt tone
    c.fillStyle = biome.groundA;
    c.fillRect(0, 0, WORLD_W, WORLD_H);

    // Organic large-scale terrain variation patches (satellite earth/soil/concrete undulations)
    for (let i = 0; i < 140; i++) {
      const px = rand() * WORLD_W;
      const py = rand() * WORLD_H;
      const rx = 28 + rand() * 88;
      const ry = 18 + rand() * 64;
      const rot = rand() * Math.PI;
      c.save();
      c.translate(px, py);
      c.rotate(rot);
      c.fillStyle = rand() > 0.5 ? 'rgba(0, 0, 0, 0.14)' : 'rgba(255, 255, 255, 0.045)';
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    if (biomeId === 'city') {
      // Realistic weathered military urban asphalt roads & cracked concrete apron
      c.fillStyle = biome.roadCol;
      // Vertical main boulevard & horizontal tactical avenue
      c.fillRect(WORLD_W * 0.5 - 46, 0, 92, WORLD_H);
      c.fillRect(0, WORLD_H * 0.5 - 38, WORLD_W, 76);

      // Faded worn asphalt lane dashes
      c.strokeStyle = 'rgba(185, 175, 145, 0.16)';
      c.lineWidth = 2;
      c.setLineDash([16, 18]);
      c.beginPath();
      c.moveTo(WORLD_W * 0.5, 0);
      c.lineTo(WORLD_W * 0.5, WORLD_H);
      c.moveTo(0, WORLD_H * 0.5);
      c.lineTo(WORLD_W, WORLD_H * 0.5);
      c.stroke();
      c.setLineDash([]);

      // Asphalt cracks & weathered patches
      c.strokeStyle = 'rgba(0, 0, 0, 0.34)';
      c.lineWidth = 1;
      for (let i = 0; i < 45; i++) {
        let cx = rand() * WORLD_W;
        let cy = rand() * WORLD_H;
        c.beginPath();
        c.moveTo(cx, cy);
        for (let seg = 0; seg < 4; seg++) {
          cx += (rand() - 0.5) * 24;
          cy += (rand() - 0.5) * 24;
          c.lineTo(cx, cy);
        }
        c.stroke();
      }
    } else if (biomeId === 'winter') {
      // Gritty dark muddy snowpack & frozen armored column ruts
      for (let i = 0; i < 85; i++) {
        c.fillStyle = rand() > 0.42 ? 'rgba(215, 228, 238, 0.17)' : 'rgba(22, 28, 32, 0.24)';
        c.beginPath();
        c.ellipse(rand() * WORLD_W, rand() * WORLD_H, 26 + rand() * 58, 10 + rand() * 26, -0.25 + rand() * 0.5, 0, Math.PI * 2);
        c.fill();
      }
      // Muddy slush tank road tracks down center
      c.strokeStyle = 'rgba(28, 32, 34, 0.28)';
      c.lineWidth = 7;
      for (const ox of [-26, -12, 12, 26]) {
        c.beginPath();
        c.moveTo(WORLD_W * 0.5 + ox, 0);
        c.bezierCurveTo(WORLD_W * 0.5 + ox - 18, WORLD_H * 0.35, WORLD_W * 0.5 + ox + 16, WORLD_H * 0.7, WORLD_W * 0.5 + ox, WORLD_H);
        c.stroke();
      }
    } else if (biomeId === 'steppe') {
      // Eastern European steppe: dark black-earth soil patches, muddy convoy tracks, dry field rows
      for (let i = 0; i < 95; i++) {
        c.fillStyle = rand() > 0.48 ? 'rgba(65, 76, 44, 0.22)' : 'rgba(26, 23, 17, 0.24)';
        c.beginPath();
        c.ellipse(rand() * WORLD_W, rand() * WORLD_H, 22 + rand() * 68, 12 + rand() * 34, rand() * Math.PI, 0, Math.PI * 2);
        c.fill();
      }
      // Muddy armored dirt roads crossing battlefield
      c.strokeStyle = 'rgba(42, 34, 24, 0.55)';
      c.lineWidth = 34;
      c.beginPath();
      c.moveTo(WORLD_W * 0.5, 0);
      c.bezierCurveTo(WORLD_W * 0.45, WORLD_H * 0.35, WORLD_W * 0.56, WORLD_H * 0.68, WORLD_W * 0.5, WORLD_H);
      c.stroke();
      c.strokeStyle = 'rgba(20, 16, 11, 0.42)';
      c.lineWidth = 4;
      for (const ox of [-10, 10]) {
        c.beginPath();
        c.moveTo(WORLD_W * 0.5 + ox, 0);
        c.bezierCurveTo(WORLD_W * 0.45 + ox, WORLD_H * 0.35, WORLD_W * 0.56 + ox, WORLD_H * 0.68, WORLD_W * 0.5 + ox, WORLD_H);
        c.stroke();
      }
    } else if (biomeId === 'jungle') {
      // Tropical humid battlefield: rich dark mud, mossy patches, wet rain puddles & dirt trail
      for (let i = 0; i < 110; i++) {
        c.fillStyle = rand() > 0.5 ? 'rgba(22, 52, 26, 0.28)' : 'rgba(18, 22, 16, 0.28)';
        c.beginPath();
        c.ellipse(rand() * WORLD_W, rand() * WORLD_H, 24 + rand() * 62, 14 + rand() * 40, rand() * Math.PI, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = 'rgba(48, 38, 26, 0.55)';
      c.lineWidth = 28;
      c.beginPath();
      c.moveTo(0, WORLD_H * 0.52);
      c.bezierCurveTo(WORLD_W * 0.32, WORLD_H * 0.44, WORLD_W * 0.68, WORLD_H * 0.58, WORLD_W, WORLD_H * 0.48);
      c.stroke();
    } else if (biomeId === 'desert') {
      // Serious scorched rocky steppe / desert earth with topographic contour lines & dry dust tracks
      c.strokeStyle = 'rgba(25, 18, 10, 0.16)';
      c.lineWidth = 1.4;
      for (let i = 0; i < 36; i++) {
        const cx = rand() * WORLD_W;
        const cy = rand() * WORLD_H;
        const r = 30 + rand() * 75;
        c.beginPath();
        c.ellipse(cx, cy, r, r * (0.45 + rand() * 0.3), rand() * Math.PI, 0, Math.PI * 2);
        c.stroke();
      }
      // Dark rocky gravel outcrops & compacted dusty track
      for (let i = 0; i < 160; i++) {
        c.fillStyle = rand() > 0.5 ? 'rgba(34, 26, 18, 0.22)' : 'rgba(182, 158, 120, 0.12)';
        c.fillRect(rand() * WORLD_W, rand() * WORLD_H, 3 + rand() * 9, 2 + rand() * 6);
      }
    } else {
      // Citadel: Heavy industrial brushed bunker concrete & welded steel panels (subtle, moody!)
      c.strokeStyle = 'rgba(0, 0, 0, 0.38)';
      c.lineWidth = 1.2;
      for (let y = 0; y < WORLD_H; y += 64) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(WORLD_W, y);
        c.stroke();
      }
      for (let x = 0; x < WORLD_W; x += 64) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, WORLD_H);
        c.stroke();
      }
      // Subtle rusted oil stains & worn warning border
      c.strokeStyle = 'rgba(205, 145, 35, 0.14)';
      c.lineWidth = 4;
      c.setLineDash([12, 12]);
      c.strokeRect(18, 18, WORLD_W - 36, WORLD_H - 36);
      c.setLineDash([]);
    }

    // Subtle tactical map coordinate grid overlay (like a real military drone feed!)
    c.strokeStyle = biome.gridLine;
    c.lineWidth = 1;
    for (let x = 0; x <= WORLD_W; x += TILE_SIZE * 2) {
      c.beginPath();
      c.moveTo(x + 0.5, 0);
      c.lineTo(x + 0.5, WORLD_H);
      c.stroke();
    }
    for (let y = 0; y <= WORLD_H; y += TILE_SIZE * 2) {
      c.beginPath();
      c.moveTo(0, y + 0.5);
      c.lineTo(WORLD_W, y + 0.5);
      c.stroke();
    }

    // Dense realistic micro-grain & pebbles (gives photographic satellite grit)
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.055)';
      c.fillRect(rand() * WORLD_W, rand() * WORLD_H, 1.4, 1.4);
    }

    // Subtle edge ambient darkening (cinematic tactical optics vignette)
    const vig = c.createRadialGradient(WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.35, WORLD_W / 2, WORLD_H / 2, WORLD_W * 0.7);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.34)');
    c.fillStyle = vig;
    c.fillRect(0, 0, WORLD_W, WORLD_H);

    this.groundCache.set(biomeId, off);
    return off;
  }

  render(state) {
    const ctx = this.ctx;
    const {
      map, tanks, bullets, particles, wrecks, powerups, popups, hqs,
      depots, structures, drones, airMissiles, ballisticStrikes, aaTracers, flashes, smokeScreens = [],
      thermalMode, playerGear, cameraX = 0, cameraY = 0, cameraScale = 1, touchAimActive = false,
      isBreakthroughMode = false,
      time, shake, damageFlash, spawnTelegraphs, localPlayerIds,
      targetingMode, targetingMeta, mousePos
    } = state;
    const biome = map.biome;
    const vw = this.viewW || WORLD_W;
    const vh = this.viewH || WORLD_H;
    const sc = cameraScale || 1;
    const camX = cameraX || 0;
    const camY = cameraY || 0;
    const visH = vh / sc;

    // Maintain crisp Retina DPR transform every frame across the FULL 100% viewport!
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.save();
    if (thermalMode) {
      ctx.filter = 'grayscale(100%) contrast(138%) brightness(88%)';
    }

    // Seamless tactical outer terrain fill (eliminates harsh black bars on ANY screen aspect ratio!)
    ctx.fillStyle = biome.groundB || '#0d1418';
    ctx.fillRect(0, 0, vw, vh);

    if (shake > 0.2) {
      const sx = (Math.random() * 2 - 1) * shake;
      const sy = (Math.random() * 2 - 1) * shake;
      ctx.translate(sx, sy);
    }

    // ---- WORLD CAMERA PASS (100% Fullscreen Edge-to-Edge Viewport!) ----
    ctx.save();
    ctx.scale(sc, sc);
    ctx.translate(-camX, -camY);

    // Subtle extended recon grid beyond playable arena fence
    const totalW = map.worldW || WORLD_W;
    const totalH = map.worldH || WORLD_H;
    const groundImg = this._getGroundCanvas(map.biomeId);

    // 1. Gritty satellite terrain backdrop (tiled seamlessly across arena)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, totalW, totalH);
    ctx.clip();
    const firstTileY = Math.max(0, Math.floor(camY / WORLD_H) * WORLD_H);
    for (let gy = firstTileY; gy < camY + visH + WORLD_H && gy < totalH + WORLD_H; gy += WORLD_H) {
      ctx.drawImage(groundImg, 0, gy);
    }
    ctx.restore();

    // Crisp tactical perimeter fence around playable combat sector
    ctx.strokeStyle = 'rgba(226, 157, 35, 0.36)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, totalW - 2, totalH - 2);

    // 2. Water & Ice ground-level tiles (culled to full dynamic camera height)
    this._drawFlatTiles(ctx, map, time, camY, visH);

    // 3. Capturable Strategic Supply Depots & Breakthrough Frontline Checkpoints
    if (depots && depots.length > 0) {
      for (const dep of depots) {
        this._drawDepot(ctx, dep, time);
      }
    }

    // 4. Persistent battle aftermath decals (tracks, craters, scorch, rubble)
    ctx.drawImage(this.decalCanvas, 0, 0);

    // 5. Enemy drop-zone telegraphs
    if (spawnTelegraphs && spawnTelegraphs.length > 0) {
      for (const sp of spawnTelegraphs) {
        const pulse = 0.3 + 0.5 * Math.abs(Math.sin(time * 12));
        ctx.save();
        ctx.strokeStyle = sp.isBoss ? `rgba(239, 68, 68, ${pulse})` : `rgba(217, 154, 42, ${pulse})`;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(sp.x - 16, sp.y - 16, 32, 32);
        ctx.beginPath();
        ctx.moveTo(sp.x - 10, sp.y);
        ctx.lineTo(sp.x + 10, sp.y);
        ctx.moveTo(sp.x, sp.y - 10);
        ctx.lineTo(sp.x, sp.y + 10);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. 2.5D Extruded Weathered Brick, Steel Walls & Explosive Fuel Cisterns
    this._drawExtrudedWalls(ctx, map, time, camY, visH);

    // 7. Fortified Eagle Command HQ(s)
    for (const hq of hqs) {
      this._drawHQ(ctx, hq, time);
    }

    // 8. Deployed Strategic Structures (Country-specific SAM Batteries & Fortified Turrets)
    if (structures && structures.length > 0) {
      for (const st of structures) {
        if (!st.alive) continue;
        if (st.kind === 'sam' || st.kind === 's300') this._drawSamBattery(ctx, st, time);
        else this._drawBunkerTurret(ctx, st, time);
      }
    }

    // 9. Smoking & Burning Tank Wrecks
    for (const w of wrecks) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, w.life / 1.4);
      drawTankSprite(ctx, {
        x: w.x,
        y: w.y,
        bodyAngle: w.bodyAngle,
        turretAngle: w.turretAngle,
        radius: w.radius,
        vehicleType: w.vehicleType || 'tank',
        hullStyle: w.hullStyle || 'ru_mbt',
        isBoss: w.isBoss,
        wreck: true,
        time
      });
      if (w.life > 1.2) {
        const flick = 0.5 + 0.5 * Math.sin(time * 22 + w.x);
        const fg = ctx.createRadialGradient(w.x, w.y, 1, w.x, w.y, 11 * flick + 5);
        fg.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
        fg.addColorStop(0.5, 'rgba(234, 88, 12, 0.45)');
        fg.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(w.x, w.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 10. Tactical Power-Up Crates
    for (const p of powerups) {
      this._drawPowerup(ctx, p, time);
    }

    // 11. Ground Combat Vehicles (MBTs, IFVs, SPAAGs, MLRS Trucks, Bosses)
    const sortedTanks = [...tanks].sort((a, b) => a.y - b.y);
    for (const tank of sortedTanks) {
      if (!tank.alive) continue;
      // Night Ops tactical headlight cone!
      if (biome.isNight && !thermalMode) {
        ctx.save();
        ctx.translate(tank.x, tank.y);
        ctx.rotate(tank.bodyAngle);
        const lg = ctx.createRadialGradient(14, 0, 4, 58, 0, 74);
        lg.addColorStop(0, tank.team === 'blue' ? 'rgba(254, 243, 199, 0.24)' : 'rgba(254, 202, 202, 0.16)');
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(10, -8);
        ctx.lineTo(125, -44);
        ctx.lineTo(125, 44);
        ctx.lineTo(10, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      let teamStripe = null;
      if (state.isCsMode) {
        teamStripe = tank.team === 'blue' ? '#38bdf8' : '#dc2626';
      } else if (tank.isPlayer && tank.playerSlot === 1) {
        teamStripe = '#d99a2a';
      } else if (tank.isPlayer && tank.playerSlot > 1) {
        const palette = ['#38bdf8', '#d99a2a', '#4ade80', '#c084fc', '#fb923c', '#f472b6', '#2dd4bf', '#facc15'];
        teamStripe = palette[tank.playerSlot % palette.length];
      }

      drawTankSprite(ctx, {
        x: tank.x,
        y: tank.y,
        bodyAngle: tank.bodyAngle,
        turretAngle: tank.turretAngle,
        radius: tank.radius,
        colors: tank.colors,
        barrels: tank.barrels,
        weaponType: tank.weaponType,
        vehicleType: tank.vehicleType || 'tank',
        hullStyle: tank.hullStyle || 'ru_mbt',
        trackPhase: tank.trackPhase,
        recoil: tank.recoil,
        isBoss: tank.isBoss,
        isPowerCarrier: tank.isPowerCarrier,
        shieldTimer: tank.shieldTimer,
        frozenTimer: tank.frozenTimer,
        invulnBlink: tank.spawnInvuln > 0,
        teamStripe,
        aaLevel: tank.aaLevel || 0,
        aaAngle: tank.aaAngle || tank.turretAngle,
        aaEwPulse: tank.aaEwPulse || 0,
        time
      });

      if (tank.isPlayer && tank.aaLevel >= 1) {
        ctx.save();
        ctx.strokeStyle = tank.aaLevel >= 3 ? 'rgba(74, 222, 128, 0.16)' : 'rgba(56, 189, 248, 0.13)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 9]);
        ctx.beginPath();
        ctx.arc(tank.x, tank.y, 175 + tank.aaLevel * 48, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (tank.isPlayer && tank.playerSlot === 1 && touchAimActive) {
        // Live Twin-Stick Tactical Laser Sightline when aiming turret with right thumb on phone!
        const ax = Math.cos(tank.turretAngle);
        const ay = Math.sin(tank.turretAngle);
        const sx = tank.x + ax * (tank.radius + 10);
        const sy = tank.y + ay * (tank.radius + 10);
        const ex = tank.x + ax * 235;
        const ey = tank.y + ay * 235;
        ctx.save();
        const grad = ctx.createLinearGradient(sx, sy, ex, ey);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
        grad.addColorStop(0.65, 'rgba(239, 68, 68, 0.55)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0.0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
        // Laser lock reticle tip
        const rx = tank.x + ax * 160;
        const ry = tank.y + ay * 160;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rx, ry, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      this._drawTankOverlay(ctx, tank, state);
    }

    // 12. Shells, Rockets & Rail Beams
    for (const b of bullets) {
      this._drawBullet(ctx, b, time);
    }

    // 13. Swaying Forest Canopy OVER ground units (culled to full camera height)
    this._drawFoliage(ctx, map, tanks, localPlayerIds, time, camY, visH);

    // 13.5. Tactical Thermal Smoke Screens (concealment clouds breaking enemy AI & drone lock!)
    if (smokeScreens && smokeScreens.length > 0) {
      this._drawSmokeScreens(ctx, smokeScreens, time);
    }

    // 14. Ballistic Ground Target Reticles
    if (ballisticStrikes && ballisticStrikes.length > 0) {
      for (const bs of ballisticStrikes) {
        this._drawBallisticReticle(ctx, bs, time);
      }
    }

    // 15. Explosions, Smoke, Sparks, Rubble Particles + Dynamic Additive Lighting Flashes
    this._drawParticles(ctx, particles);
    if (flashes && flashes.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const fl of flashes) {
        const a = Math.max(0, Math.min(1, fl.life / fl.maxLife));
        const g = ctx.createRadialGradient(fl.x, fl.y, 2, fl.x, fl.y, fl.radius);
        g.addColorStop(0, fl.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = a * 0.52;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, fl.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 16. HIGH-ALTITUDE AIRBORNE LAYER
    if (aaTracers && aaTracers.length > 0) {
      this._drawAaTracers(ctx, aaTracers);
    }
    if (drones && drones.length > 0) {
      for (const dr of drones) {
        this._drawDrone(ctx, dr, time);
      }
    }
    if (airMissiles && airMissiles.length > 0) {
      for (const ms of airMissiles) {
        this._drawAirMissile(ctx, ms, time);
      }
    }
    if (ballisticStrikes && ballisticStrikes.length > 0) {
      for (const bs of ballisticStrikes) {
        this._drawBallisticMissileBody(ctx, bs, time);
      }
    }

    // Thermal signatures inside world space
    if (thermalMode) {
      ctx.filter = 'none';
      this._drawThermalWorldGlows(ctx, tanks, drones, airMissiles, wrecks);
    }

    // 18. Interactive Tactical Targeting / Deployment Cursor Overlay (in world coords)
    if (targetingMode && mousePos) {
      this._drawTargetingCursor(ctx, targetingMode, targetingMeta, mousePos.x, mousePos.y, time);
    }

    // 19. Floating Combat Popups (in world coords)
    this._drawPopups(ctx, popups);

    ctx.restore(); // ---- END WORLD CAMERA PASS ----

    // 17. Screen-space Battlefield Haze, Weather & FLIR Scanlines
    this._drawBattlefieldHaze(ctx, time);
    this._drawWeather(ctx, biome.weather, time);

    if (thermalMode) {
      ctx.filter = 'none';
      this._drawThermalScreenOverlay(ctx, time);
    }

    // Breakthrough Vertical Frontline Progress Compass Bar on Right Edge!
    if (isBreakthroughMode && (map.worldH || WORLD_H) > WORLD_H) {
      this._drawBreakthroughCompass(ctx, map, tanks, depots, hqs, time);
    }

    // 20. Tactical UAV/Satellite Optics Frame & Damage Vignette (Full Viewport!)
    const bracketCol = thermalMode ? 'rgba(241, 245, 249, 0.55)' : 'rgba(229, 160, 36, 0.34)';
    ctx.strokeStyle = bracketCol;
    ctx.lineWidth = 1.6;
    const cb = 14;
    ctx.beginPath();
    ctx.moveTo(6, 6 + cb); ctx.lineTo(6, 6); ctx.lineTo(6 + cb, 6);
    ctx.moveTo(vw - 6 - cb, 6); ctx.lineTo(vw - 6, 6); ctx.lineTo(vw - 6, 6 + cb);
    ctx.moveTo(6, vh - 6 - cb); ctx.lineTo(6, vh - 6); ctx.lineTo(6 + cb, vh - 6);
    ctx.moveTo(vw - 6 - cb, vh - 6); ctx.lineTo(vw - 6, vh - 6); ctx.lineTo(vw - 6, vh - 6 - cb);
    ctx.stroke();

    if (damageFlash > 0.01) {
      const vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.25, vw / 2, vh / 2, Math.max(vw, vh) * 0.65);
      vg.addColorStop(0, 'rgba(217, 56, 41, 0)');
      vg.addColorStop(1, `rgba(217, 56, 41, ${Math.min(0.48, damageFlash * 0.45)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, vw, vh);
    }

    ctx.restore();
  }

  _drawAaTracers(ctx, tracers) {
    ctx.save();
    for (const tr of tracers) {
      const a = Math.max(0, Math.min(1, tr.life / tr.maxLife));
      // Glowing skyward AA tracer streak
      const grad = ctx.createLinearGradient(tr.x0, tr.y0, tr.x1, tr.y1);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.15)');
      grad.addColorStop(0.7, tr.color || '#fef08a');
      grad.addColorStop(1, '#ffffff');
      ctx.globalAlpha = a;
      ctx.strokeStyle = grad;
      ctx.lineWidth = tr.flak ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.moveTo(tr.x0, tr.y0);
      ctx.lineTo(tr.x1, tr.y1);
      ctx.stroke();

      // Realistic dark airburst flak puff + hot orange shrapnel spark at sky endpoint!
      if (tr.flak) {
        ctx.fillStyle = `rgba(24, 24, 26, ${a * 0.65})`;
        ctx.beginPath();
        ctx.arc(tr.x1, tr.y1, 7 + (1 - a) * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(251, 146, 60, ${a})`;
        ctx.beginPath();
        ctx.arc(tr.x1, tr.y1, 3.2 * a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawSmokeScreens(ctx, smokeScreens, time) {
    ctx.save();
    for (const s of smokeScreens) {
      const ratio = Math.max(0, Math.min(1, s.life / Math.max(0.1, s.maxLife)));
      const fade = ratio < 0.25 ? ratio / 0.25 : 1;
      const expand = 0.72 + 0.28 * Math.min(1, (1 - ratio) * 4.5);
      const rad = s.radius * expand;

      // Dashed blue tactical concealment perimeter
      ctx.save();
      ctx.strokeStyle = `rgba(148, 210, 245, ${0.42 * fade})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Layered billowing thermal-smoke puffs
      for (let i = 0; i < 7; i++) {
        const ang = (Math.PI * 2 * i) / 7 + time * (i % 2 === 0 ? 0.35 : -0.28);
        const dist = i === 0 ? 0 : rad * (0.34 + (i % 3) * 0.14);
        const px = s.x + Math.cos(ang) * dist;
        const py = s.y + Math.sin(ang) * dist;
        const pr = rad * (i === 0 ? 0.65 : 0.48);
        const grad = ctx.createRadialGradient(px, py, 4, px, py, pr);
        grad.addColorStop(0, `rgba(216, 224, 232, ${0.58 * fade})`);
        grad.addColorStop(0.6, `rgba(148, 163, 174, ${0.38 * fade})`);
        grad.addColorStop(1, 'rgba(110, 122, 132, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawBattlefieldHaze(ctx, time) {
    const vw = this.viewW || WORLD_W;
    const vh = this.viewH || WORLD_H;
    ctx.save();
    for (const b of this.smokeBanks) {
      const px = ((b.x + time * b.speed) % (vw + b.rx * 2)) - b.rx;
      const py = (b.y / WORLD_H) * vh + Math.sin(time * 0.35 + b.x) * 14;
      const g = ctx.createRadialGradient(px, py, 6, px, py, b.rx);
      g.addColorStop(0, `rgba(175, 178, 172, ${b.alpha})`);
      g.addColorStop(1, 'rgba(175, 178, 172, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, b.rx, b.ry, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawThermalWorldGlows(ctx, tanks, drones, airMissiles, wrecks) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const tk of tanks) {
      if (!tk.alive) continue;
      const r = tk.isBoss ? 34 : 20;
      const g = ctx.createRadialGradient(tk.x, tk.y, 2, tk.x, tk.y, r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
      g.addColorStop(0.55, 'rgba(226, 232, 240, 0.25)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(tk.x, tk.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const w of wrecks) {
      const g = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, 24);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(w.x, w.y, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const dr of drones || []) {
      const g = ctx.createRadialGradient(dr.x, dr.y, 1, dr.x, dr.y, 14);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dr.x, dr.y, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const ms of airMissiles || []) {
      const g = ctx.createRadialGradient(ms.x, ms.y, 1, ms.x, ms.y, 16);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ms.x, ms.y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawThermalScreenOverlay(ctx, time) {
    const vw = this.viewW || WORLD_W;
    const vh = this.viewH || WORLD_H;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.11)';
    for (let y = (Math.floor(time * 24) % 4); y < vh; y += 4) {
      ctx.fillRect(0, y, vw, 1);
    }
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.34)';
    ctx.lineWidth = 1;
    const cx = vw / 2;
    const cy = vh / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy); ctx.lineTo(cx - 10, cy);
    ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 28, cy);
    ctx.moveTo(cx, cy - 28); ctx.lineTo(cx, cy - 10);
    ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, cy + 28);
    ctx.stroke();
    ctx.restore();
  }

  // Vertical Frontline Conquest Compass Bar on Right Edge (Breakthrough Mode!)
  _drawBreakthroughCompass(ctx, map, tanks, depots, hqs, time) {
    const vw = this.viewW || WORLD_W;
    const vh = this.viewH || WORLD_H;
    const compact = vh <= 480;
    const barX = vw - (compact ? 14 : 20);
    const barTop = compact ? 46 : 62;
    const barBot = compact ? 156 : 196;
    const barH = Math.max(80, vh - barTop - barBot);
    const worldH = map.worldH || WORLD_H;
    const toBarY = (wy) => barTop + (wy / worldH) * barH;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 19, 0.78)';
    ctx.strokeStyle = 'rgba(226, 157, 35, 0.45)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, barX - 8, barTop - 16, 18, barH + 32, 4);
    ctx.fill();
    ctx.stroke();

    // Advance-North arrow at top
    const pulse = 0.65 + 0.35 * Math.sin(time * 5);
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.beginPath();
    ctx.moveTo(barX + 1, barTop - 12);
    ctx.lineTo(barX - 4, barTop - 4);
    ctx.lineTo(barX + 6, barTop - 4);
    ctx.closePath();
    ctx.fill();

    // Vertical spine track
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(barX + 1, barTop);
    ctx.lineTo(barX + 1, barTop + barH);
    ctx.stroke();

    // Checkpoints
    for (const dep of depots || []) {
      const cy = toBarY(dep.y);
      ctx.fillStyle = dep.owner === 'blue' ? '#4ade80' : '#f59e0b';
      ctx.fillRect(barX - 4, cy - 2, 10, 4);
    }

    // HQs
    for (const hq of hqs || []) {
      const hy = toBarY(hq.y);
      ctx.fillStyle = hq.team === 'red' ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(barX + 1, hy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemy blips
    ctx.fillStyle = 'rgba(248, 113, 113, 0.8)';
    for (const tk of tanks) {
      if (!tk.alive || tk.team !== 'red') continue;
      ctx.fillRect(barX - 1, toBarY(tk.y) - 1, 4, 2);
    }

    // Player bright cyan triangle marker
    const p1 = tanks.find((tk) => tk.alive && tk.isPlayer);
    if (p1) {
      const py = toBarY(p1.y);
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(barX + 1, py - 5);
      ctx.lineTo(barX - 4, py + 4);
      ctx.lineTo(barX + 6, py + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- Capturable Strategic Supply / Oil Depot ----
  _drawDepot(ctx, dep, time) {
    ctx.save();
    ctx.translate(dep.x, dep.y);

    const ownerColor = dep.owner === 'blue' ? '#22c55e' : dep.owner === 'red' ? '#ef4444' : '#94a3b8';
    const r = dep.radius || 38;

    // Concrete logistics pad
    ctx.fillStyle = 'rgba(22, 27, 30, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
    ctx.fill();

    // Dashed tactical capture perimeter
    ctx.strokeStyle = ownerColor;
    ctx.globalAlpha = 0.55 + 0.2 * Math.sin(time * 3.5);
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Capture progress arc
    if (dep.progress > 0 && dep.progress < 1) {
      ctx.strokeStyle = dep.capturingTeam === 'blue' ? '#4ade80' : '#f87171';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dep.progress);
      ctx.stroke();
    }

    // Military fuel cisterns / logistics depot detail
    ctx.fillStyle = '#30393e';
    ctx.strokeStyle = '#505e66';
    ctx.lineWidth = 1.2;
    roundRect(ctx, -16, -10, 14, 20, 4);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 2, -10, 14, 20, 4);
    ctx.fill();
    ctx.stroke();

    // Status beacon
    ctx.fillStyle = ownerColor;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Sector label & income tag
    ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillText(dep.owner === 'blue' ? `${dep.label} +CP` : dep.label, 1, r + 13);
    ctx.fillStyle = ownerColor;
    ctx.fillText(dep.owner === 'blue' ? `${dep.label} +CP` : dep.label, 0, r + 12);

    ctx.restore();
  }

  // ---- Country-Specific SAM Air-Defense Battery (S-300V4 / Patriot PAC-3 / HQ-9B / IRIS-T / HISAR / Akash) ----
  _drawSamBattery(ctx, st, time) {
    ctx.save();
    ctx.translate(st.x, st.y);

    const radarCol = st.radarColor || '#4ade80';
    const hullCol = st.hullColor || '#334230';
    const style = st.samStyle || 'tel_vertical';
    const tag = st.shortTag || 'S-300';

    // Air-defense radar dome ring
    ctx.save();
    ctx.strokeStyle = radarCol;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, st.range || 275, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating 360° radar sweep cone
    const sweep = (time * 2.3 + st.id) % (Math.PI * 2);
    const sweepR = 56;
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = radarCol;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, sweepR, sweep - 0.5, sweep);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = radarCol;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sweep) * sweepR, Math.sin(sweep) * sweepR);
    ctx.stroke();
    ctx.restore();

    // Ground drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    roundRect(ctx, -14, -14, 34, 34, 4);
    ctx.fill();

    // Sandbag / concrete stabilizer revetment
    ctx.fillStyle = '#232926';
    ctx.strokeStyle = '#4a594e';
    ctx.lineWidth = 1.5;
    roundRect(ctx, -18, -18, 36, 36, 4);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(-Math.PI / 2);

    if (style === 'patriot_slant') {
      // Patriot PAC-3 / IRIS-T SLM: Slanted rectangular 4-canister launcher + phased-array radar slab
      ctx.fillStyle = '#111416';
      for (const side of [-1, 1]) {
        for (const wx of [-10, -2, 8]) ctx.fillRect(wx - 2.4, side * 9.5 - 1.8, 4.8, 3.6);
      }
      ctx.fillStyle = hullCol;
      roundRect(ctx, -14, -8.8, 28, 17.6, 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // 4 Rectangular Patriot/IRIS-T missile pods
      ctx.fillStyle = '#262b28';
      ctx.fillRect(-11, -7.2, 16, 6.2);
      ctx.fillRect(-11, 1, 16, 6.2);
      ctx.strokeStyle = radarCol;
      ctx.lineWidth = 1;
      ctx.strokeRect(-11, -7.2, 16, 6.2);
      ctx.strokeRect(-11, 1, 16, 6.2);
      // Forward angled phased-array radar panel
      ctx.fillStyle = '#1b2630';
      ctx.fillRect(7, -6.5, 5.5, 13);
      ctx.fillStyle = radarCol;
      ctx.fillRect(9.5, -5.2, 2, 10.4);
    } else if (style === 'compact_sam') {
      // HISAR-O+ / Akash-NG: 6x6 compact tactical SAM carrier with quad launch cell & mast
      ctx.fillStyle = '#111416';
      for (const side of [-1, 1]) {
        for (const wx of [-10, 0, 10]) ctx.fillRect(wx - 2.3, side * 9.2 - 1.8, 4.6, 3.6);
      }
      ctx.fillStyle = hullCol;
      roundRect(ctx, -14, -8.2, 28, 16.4, 2.5);
      ctx.fill();
      ctx.fillStyle = '#1b201e';
      roundRect(ctx, -11, -6.4, 13, 12.8, 2);
      ctx.fill();
      ctx.fillStyle = radarCol;
      for (const cy of [-4.2, -1.4, 1.4, 4.2]) {
        ctx.fillRect(-9.5, cy - 0.8, 10, 1.6);
      }
      ctx.fillStyle = '#10161a';
      ctx.fillRect(8, -5.5, 4.5, 11);
    } else {
      // S-300V4 / HQ-9B: Heavy 8x8 MAZ TEL + 4 Vertical Cylindrical Canisters
      ctx.fillStyle = '#111416';
      for (const side of [-1, 1]) {
        for (const wx of [-12, -4, 4, 11]) {
          ctx.fillRect(wx - 2.2, side * 9.5 - 1.8, 4.4, 3.6);
        }
      }
      ctx.fillStyle = hullCol;
      roundRect(ctx, -15, -8.5, 30, 17, 2.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#40523c';
      ctx.fillRect(7, -7.8, 7.5, 6.2);
      ctx.fillRect(7, 1.6, 7.5, 6.2);
      ctx.fillStyle = '#0e1417';
      ctx.fillRect(11.5, -6.8, 2.2, 4.4);
      ctx.fillRect(11.5, 2.4, 2.2, 4.4);
      for (const cy of [-5.2, -1.8, 1.8, 5.2]) {
        ctx.fillStyle = '#586855';
        ctx.beginPath();
        ctx.arc(-5, cy, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#161b18';
        ctx.beginPath();
        ctx.arc(-5, cy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Spinning mast radar bar
    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(sweep);
    ctx.fillStyle = radarCol;
    ctx.fillRect(-5.5, -1.3, 11, 2.6);
    ctx.restore();

    this._drawStructureHud(ctx, st, tag, radarCol);
    ctx.restore();
  }

  // ---- Deployed Country-Specific Autocannon / CIWS Bunker ----
  _drawBunkerTurret(ctx, st, time) {
    ctx.save();
    ctx.translate(st.x, st.y);

    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.arc(3.5, 4.5, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3b4247';
    ctx.strokeStyle = '#606b73';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * 15;
      const py = Math.sin(a) * 15;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(st.angle || -Math.PI / 2);
    const rec = (st.recoil || 0) * 3.5;
    ctx.fillStyle = '#1d2226';
    if ((st.barrels || 2) === 1) {
      ctx.fillRect(2 - rec, -2, 16, 4);
    } else {
      ctx.fillRect(2 - rec, -3.4, 15, 2.1);
      ctx.fillRect(2 - rec, 1.3, 15, 2.1);
    }
    ctx.fillStyle = '#485746';
    ctx.strokeStyle = '#252e24';
    ctx.lineWidth = 1.2;
    roundRect(ctx, -7, -6.5, 13, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e5a024';
    ctx.fillRect(2, -1.5, 2.5, 3);
    ctx.restore();

    this._drawStructureHud(ctx, st, st.shortTag || '30MM', '#fbbf24');
    ctx.restore();
  }

  _drawStructureHud(ctx, st, tag, color) {
    const pct = Math.max(0, Math.min(1, st.hp / st.maxHp));
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(-16, -24, 32, 4);
    ctx.fillStyle = color;
    ctx.fillRect(-15, -23, 30 * pct, 2);

    ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillText(tag, 1, 27);
    ctx.fillStyle = color;
    ctx.fillText(tag, 0, 26);
  }

  // ---- High-Altitude UAVs: Quad FPV, Lancet X-Wing Loitering Munition, and MALE UCAVs (Bayraktar TB2 / MQ-9 Reaper) ----
  _drawDrone(ctx, dr, time) {
    const alt = dr.altitude || 22;
    const isBlue = dr.team === 'blue';
    const accent = isBlue ? '#38bdf8' : '#ef4444';
    const model = dr.model || 'quad_fpv';

    // Ground drop shadow far below -> unmistakable 3D flight altitude
    ctx.save();
    ctx.translate(dr.x + alt * 0.85, dr.y + alt * 1.0);
    ctx.rotate(dr.angle);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    if (model === 'ucav') {
      ctx.fillRect(-10, -2, 22, 4);
      ctx.fillRect(-2, -19, 5, 38);
    } else if (model === 'lancet') {
      ctx.fillRect(-9, -1.5, 18, 3);
      ctx.fillRect(-3, -10, 4, 20);
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Targeting laser designator beam
    if (dr.targetX !== undefined && (dr.diving || model === 'ucav')) {
      ctx.save();
      ctx.strokeStyle = isBlue ? 'rgba(56, 189, 248, 0.32)' : 'rgba(239, 68, 68, 0.38)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(dr.x, dr.y);
      ctx.lineTo(dr.targetX, dr.targetY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(dr.x, dr.y);
    ctx.rotate(dr.angle);

    if (model === 'ucav') {
      // High-altitude MALE Strike UCAV (Bayraktar TB2 / MQ-9 Reaper silhouette)
      // Long straight high-aspect-ratio wings
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(3, -22);
      ctx.lineTo(-2, -22);
      ctx.lineTo(-4, -3);
      ctx.lineTo(-4, 3);
      ctx.lineTo(-2, 22);
      ctx.lineTo(3, 22);
      ctx.lineTo(5, 3);
      ctx.lineTo(5, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tail boom & inverted-V / twin tail fins
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-15, -2.3, 27, 4.6);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(-11, -8);
      ctx.lineTo(-16, -8);
      ctx.lineTo(-14, 0);
      ctx.lineTo(-16, 8);
      ctx.lineTo(-11, 8);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();

      // Forward bulbous satcom nose + EO/IR gimbal turret
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(11, 0, 5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(8, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Remaining smart munitions pips under wings
      const ammo = dr.loiterShots || 0;
      if (ammo > 0) {
        ctx.fillStyle = '#f59e0b';
        for (let i = 0; i < Math.min(4, ammo); i++) {
          const wy = (i % 2 === 0 ? -1 : 1) * (7 + Math.floor(i / 2) * 5);
          ctx.fillRect(-1, wy - 0.8, 5, 1.6);
        }
      }
    } else if (model === 'lancet') {
      // Lancet-3 / HERO-120 X-Wing Loitering Munition
      ctx.fillStyle = isBlue ? '#cbd5e1' : '#a8a29e';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.9;
      // Forward & rear cruciform wings
      ctx.fillRect(-1, -11, 3.6, 22);
      ctx.fillRect(-8, -7, 2.8, 14);
      // Slender tubular fuselage
      ctx.fillStyle = isBlue ? '#475569' : '#573030';
      roundRect(ctx, -10, -2.3, 21, 4.6, 2);
      ctx.fill();
      ctx.stroke();
      // Optical nose seeker
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(10, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Quad-rotor FPV Drone
      ctx.strokeStyle = '#1f2428';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-7.5, -7.5);
      ctx.lineTo(7.5, 7.5);
      ctx.moveTo(-7.5, 7.5);
      ctx.lineTo(7.5, -7.5);
      ctx.stroke();

      const spin = time * 42 + dr.id;
      for (const [rx, ry] of [[-7.5, -7.5], [7.5, -7.5], [-7.5, 7.5], [7.5, 7.5]]) {
        ctx.fillStyle = 'rgba(220, 232, 240, 0.22)';
        ctx.beginPath();
        ctx.arc(rx, ry, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(220, 232, 240, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx + Math.cos(spin) * 4, ry + Math.sin(spin) * 4);
        ctx.lineTo(rx - Math.cos(spin) * 4, ry - Math.sin(spin) * 4);
        ctx.stroke();
      }

      ctx.fillStyle = isBlue ? '#283640' : '#3a2222';
      roundRect(ctx, -4.5, -3.2, 9.5, 6.4, 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(4.2, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ---- SAM Interceptors, UCAV Guided Missiles (Hellfire/MAM-L) & Hostile Cruise Missiles ----
  _drawAirMissile(ctx, ms, time) {
    const isSam = ms.kind === 'sam';
    const isAgm = ms.kind === 'agm';
    const alt = isSam ? 20 : isAgm ? 14 : 28;

    // Dense realistic white contrail smoke ribbon
    if (ms.trail && ms.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < ms.trail.length; i++) {
        const a = i / ms.trail.length;
        ctx.strokeStyle = isSam
          ? `rgba(242, 248, 255, ${a * 0.78})`
          : isAgm
            ? `rgba(254, 240, 210, ${a * 0.72})`
            : `rgba(215, 205, 195, ${a * 0.62})`;
        ctx.lineWidth = isSam ? (1.8 + a * 3.0) : isAgm ? (1.4 + a * 2.2) : (2 + a * 3.6);
        ctx.beginPath();
        ctx.moveTo(ms.trail[i - 1].x, ms.trail[i - 1].y);
        ctx.lineTo(ms.trail[i].x, ms.trail[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Altitude ground shadow
    ctx.save();
    ctx.translate(ms.x + alt * 0.8, ms.y + alt);
    ctx.rotate(ms.angle);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.fillRect(-10, -2.5, 20, 5);
    ctx.restore();

    // Missile fuselage
    ctx.save();
    ctx.translate(ms.x, ms.y);
    ctx.rotate(ms.angle);

    const fl = 9 + Math.sin(time * 65 + ms.id) * 4;
    ctx.fillStyle = isSam ? '#fef08a' : isAgm ? '#38bdf8' : '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-8, -2.2);
    ctx.lineTo(-8 - fl, 0);
    ctx.lineTo(-8, 2.2);
    ctx.closePath();
    ctx.fill();

    if (isSam) {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(-8, -1.9, 16, 3.8);
      ctx.fillStyle = ms.color || '#4ade80';
      ctx.beginPath();
      ctx.moveTo(8, -1.9);
      ctx.lineTo(13.5, 0);
      ctx.lineTo(8, 1.9);
      ctx.closePath();
      ctx.fill();
    } else if (isAgm) {
      // Precision air-to-ground missile (AGM-114 Hellfire / MAM-L)
      ctx.fillStyle = '#334155';
      ctx.fillRect(-7, -1.6, 14, 3.2);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(7, -1.6);
      ctx.lineTo(11, 0);
      ctx.lineTo(7, 1.6);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#474c52';
      ctx.beginPath();
      ctx.moveTo(2, -10);
      ctx.lineTo(-4, -10);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-4, 10);
      ctx.lineTo(2, 10);
      ctx.lineTo(5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#687078';
      ctx.fillRect(-11, -2.6, 21, 5.2);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(10, -2.6);
      ctx.lineTo(16, 0);
      ctx.lineTo(10, 2.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Flashing red radar threat diamond on hostile cruise missile
    if (!isSam && !isAgm) {
      const blink = 0.55 + 0.45 * Math.sin(time * 16);
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${blink})`;
      ctx.lineWidth = 1.6;
      ctx.translate(ms.x, ms.y);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-11, -11, 22, 22);
      ctx.restore();
    }
  }

  // ---- Allied Ballistic Missile Strike Reticle & High-Mach Re-Entry Streak ----
  _drawBallisticReticle(ctx, bs, time) {
    const pct = Math.max(0, Math.min(1, 1 - bs.timer / bs.totalTime));
    ctx.save();
    ctx.translate(bs.tx, bs.ty);

    // Outer blast danger zone
    ctx.fillStyle = `rgba(239, 68, 68, ${0.09 + pct * 0.14})`;
    ctx.beginPath();
    ctx.arc(0, 0, bs.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 6]);
    ctx.save();
    ctx.rotate(time * 1.5);
    ctx.beginPath();
    ctx.arc(0, 0, bs.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);

    // Shrinking countdown lock circle
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(6, bs.radius * (1 - pct)), 0, Math.PI * 2);
    ctx.stroke();

    // Center crosshair
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.lineTo(16, 0);
    ctx.moveTo(0, -16); ctx.lineTo(0, 16);
    ctx.stroke();

    ctx.font = '800 11px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = bs.profile === 'hypersonic' ? '#38bdf8' : '#fef08a';
    ctx.fillText(`${bs.label || 'BALLISTIC'} T-${Math.max(0, bs.timer).toFixed(1)}s`, 0, -bs.radius - 8);
    ctx.restore();
  }

  _drawBallisticMissileBody(ctx, bs) {
    const windowSec = bs.profile === 'hypersonic' ? 0.55 : bs.profile === 'stealth_cruise' ? 0.95 : 0.72;
    if (bs.timer > windowSec) return;
    const p = 1 - bs.timer / windowSec;
    const sx = bs.profile === 'stealth_cruise' ? bs.tx - 380 : bs.tx - 160;
    const sy = bs.profile === 'stealth_cruise' ? bs.ty - 140 : bs.ty - 460;
    const mx = sx + (bs.tx - sx) * p;
    const my = sy + (bs.ty - sy) * p;
    const ang = Math.atan2(bs.ty - sy, bs.tx - sx);

    ctx.save();
    const grad = ctx.createLinearGradient(sx, sy, mx, my);
    if (bs.profile === 'hypersonic') {
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.55)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.98)');
    } else if (bs.profile === 'stealth_cruise') {
      grad.addColorStop(0, 'rgba(200, 210, 220, 0)');
      grad.addColorStop(1, 'rgba(220, 230, 240, 0.55)');
    } else {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(0.55, 'rgba(255, 195, 110, 0.48)');
      grad.addColorStop(1, 'rgba(255, 245, 210, 0.95)');
    }
    ctx.strokeStyle = grad;
    ctx.lineWidth = bs.profile === 'hypersonic' ? 8.5 : bs.profile === 'stealth_cruise' ? 4 : 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(mx, my);
    ctx.stroke();

    ctx.translate(mx, my);
    ctx.rotate(ang);
    if (bs.profile === 'stealth_cruise') {
      // Storm Shadow swept-wing stealth cruise body
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(4, -12); ctx.lineTo(-4, -12); ctx.lineTo(-2, 0);
      ctx.lineTo(-4, 12); ctx.lineTo(4, 12); ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(-14, -3.5, 26, 7);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(12, -3.5); ctx.lineTo(20, 0); ctx.lineTo(12, 3.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(-20, -4, 28, 8);
      ctx.fillStyle = bs.profile === 'hypersonic' ? '#38bdf8' : '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(8, -4);
      ctx.lineTo(22, 0);
      ctx.lineTo(8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = bs.profile === 'hypersonic' ? 'rgba(224, 242, 254, 0.92)' : 'rgba(255, 250, 220, 0.85)';
      ctx.beginPath();
      ctx.arc(16, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawTargetingCursor(ctx, mode, meta, mx, my, time) {
    ctx.save();
    ctx.translate(mx, my);

    if (mode === 'sam' || mode === 'turret') {
      const range = meta?.range || (mode === 'sam' ? 280 : 230);
      const valid = meta?.valid !== false;
      const col = valid ? (meta?.color || (mode === 'sam' ? '#4ade80' : '#fbbf24')) : '#ef4444';

      // Range ring preview
      ctx.fillStyle = valid ? 'rgba(74, 222, 128, 0.06)' : 'rgba(239, 68, 68, 0.1)';
      ctx.beginPath();
      ctx.arc(0, 0, range, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Unit footprint box
      ctx.fillStyle = valid ? 'rgba(34, 197, 94, 0.25)' : 'rgba(239, 68, 68, 0.35)';
      ctx.fillRect(-16, -16, 32, 32);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.strokeRect(-16, -16, 32, 32);

      ctx.font = '800 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = col;
      ctx.fillText(valid ? `DEPLOY ${meta?.tag || mode.toUpperCase()} [CLICK]` : 'BLOCKED', 0, -24);
      ctx.restore();
      return;
    }

    // Ballistic / Tactical Missile Target Cursor
    const rad = meta?.radius || 115;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.save();
    ctx.rotate(time * 1.4);
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, 0); ctx.lineTo(22, 0);
    ctx.moveTo(0, -22); ctx.lineTo(0, 22);
    ctx.stroke();

    ctx.font = '800 11px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`${meta?.tag || 'STRIKE'} [CLICK]`, 0, -26);
    ctx.restore();
  }

  _drawFlatTiles(ctx, map, time, camY = 0, visH = WORLD_H) {
    const biome = map.biome;
    const gH = map.gridH || GRID_H;
    const gW = map.gridW || GRID_W;
    const rStart = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const rEnd = Math.min(gH - 1, Math.ceil((camY + visH) / TILE_SIZE) + 1);
    for (let r = rStart; r <= rEnd; r++) {
      for (let c = 0; c < gW; c++) {
        const t = map.tiles[r][c];
        if (t !== TILE.WATER && t !== TILE.ICE && t !== TILE.MINE) continue;
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;

        if (t === TILE.MINE) {
          // TM-62 Anti-Tank Landmine: octagonal olive-steel pressure disk + armed red LED
          const cx = x + TILE_SIZE / 2;
          const cy = y + TILE_SIZE / 2;
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.beginPath();
          ctx.arc(cx + 1.5, cy + 2, 10, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#2d352a';
          ctx.strokeStyle = '#566451';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (Math.PI * 2 * i) / 8 + Math.PI / 8;
            const px = cx + Math.cos(a) * 9.5;
            const py = cy + Math.sin(a) * 9.5;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Inner pressure cap
          ctx.fillStyle = '#1b2019';
          ctx.beginPath();
          ctx.arc(cx, cy, 4.8, 0, Math.PI * 2);
          ctx.fill();

          // Pulsing red armed sensor diode
          const blink = 0.45 + 0.55 * Math.abs(Math.sin(time * 5 + c + r));
          ctx.fillStyle = `rgba(239, 68, 68, ${blink})`;
          ctx.beginPath();
          ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        if (t === TILE.WATER) {
          ctx.fillStyle = biome.waterA;
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
          ctx.fillRect(x, y, TILE_SIZE, 4);
          ctx.fillRect(x, y, 3, TILE_SIZE);

          ctx.strokeStyle = biome.waterB;
          ctx.lineWidth = 1.8;
          const phase = (time * 16 + r * 9 + c * 5) % TILE_SIZE;
          for (let wy = 7; wy < TILE_SIZE; wy += 10) {
            ctx.beginPath();
            const shift = Math.sin(time * 2.2 + wy + c) * 3;
            ctx.moveTo(x + ((phase + shift) % (TILE_SIZE - 8)), y + wy);
            ctx.lineTo(x + ((phase + shift) % (TILE_SIZE - 8)) + 8, y + wy);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(186, 230, 253, 0.18)';
          ctx.fillRect(x + ((time * 10 + c * 11) % (TILE_SIZE - 6)), y + 12, 5, 1.4);
        } else if (t === TILE.ICE) {
          ctx.fillStyle = '#6d8a9c';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = 'rgba(220, 240, 250, 0.22)';
          ctx.beginPath();
          ctx.moveTo(x + 2, y + 14);
          ctx.lineTo(x + 14, y + 2);
          ctx.lineTo(x + 19, y + 2);
          ctx.lineTo(x + 2, y + 19);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(200, 225, 240, 0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
        }
      }
    }
  }

  // ---- Gritty Weathered Brickwork, Steel Concrete Walls & Explosive Fuel Cisterns ----
  _drawExtrudedWalls(ctx, map, time, camY = 0, visH = WORLD_H) {
    const biome = map.biome;
    const half = TILE_SIZE / 2;
    const gH = map.gridH || GRID_H;
    const gW = map.gridW || GRID_W;
    const rStart = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const rEnd = Math.min(gH - 1, Math.ceil((camY + visH) / TILE_SIZE) + 1);

    // Pass 1: Deep directional cast shadows
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    for (let r = rStart; r <= rEnd; r++) {
      for (let c = 0; c < gW; c++) {
        const t = map.tiles[r][c];
        if (t === TILE.BRICK) {
          const mask = map.brickMask[r][c];
          if (!mask) continue;
          const x = c * TILE_SIZE;
          const y = r * TILE_SIZE;
          if (mask & 1) ctx.fillRect(x + 4, y + 6, half, half);
          if (mask & 2) ctx.fillRect(x + half + 4, y + 6, half, half);
          if (mask & 4) ctx.fillRect(x + 4, y + half + 6, half, half);
          if (mask & 8) ctx.fillRect(x + half + 4, y + half + 6, half, half);
        } else if (t === TILE.STEEL || t === TILE.FUEL) {
          ctx.fillRect(c * TILE_SIZE + 5, r * TILE_SIZE + 7, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // Pass 2: 2.5D Extruded Front Faces + Weathered Textured Tops + Explosive Fuel Drums
    for (let r = rStart; r <= rEnd; r++) {
      for (let c = 0; c < gW; c++) {
        const t = map.tiles[r][c];
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;

        if (t === TILE.FUEL) {
          // Tactical Explosive Pressurized Fuel Cisterns (shoot for chain blast!)
          ctx.fillStyle = '#251a18';
          roundRect(ctx, x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4, 4);
          ctx.fill();
          ctx.fillStyle = '#991b1b';
          ctx.strokeStyle = '#450a0a';
          ctx.lineWidth = 1.2;
          roundRect(ctx, x + 3, y + 3, TILE_SIZE - 6, 12, 4);
          ctx.fill();
          ctx.stroke();
          roundRect(ctx, x + 3, y + 17, TILE_SIZE - 6, 12, 4);
          ctx.fill();
          ctx.stroke();
          // High-visibility hazard amber bands
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(x + 8, y + 4, 4, 10);
          ctx.fillRect(x + 20, y + 4, 4, 10);
          ctx.fillRect(x + 8, y + 18, 4, 10);
          ctx.fillRect(x + 20, y + 18, 4, 10);
          // Metallic highlight
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
          ctx.fillRect(x + 5, y + 5, TILE_SIZE - 10, 2);
          ctx.fillRect(x + 5, y + 19, TILE_SIZE - 10, 2);
        } else if (t === TILE.BRICK) {
          const mask = map.brickMask[r][c];
          if (!mask) continue;
          const quads = [
            [1, 0, 0],
            [2, half, 0],
            [4, 0, half],
            [8, half, half]
          ];
          for (const [bit, ox, oy] of quads) {
            if (!(mask & bit)) continue;
            const qx = x + ox;
            const qy = y + oy;
            const hash = ((c * 31 + r * 17 + bit * 7) & 7);

            // Shaded 3D front face lip
            ctx.fillStyle = biome.brickFace;
            ctx.fillRect(qx, qy + half - 4, half, 5);
            // Weathered masonry top slab
            ctx.fillStyle = biome.brickTop;
            ctx.fillRect(qx, qy - 1, half, half - 3);
            // Organic weathering / grime tint variation per masonry block
            if (hash < 3) {
              ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
              ctx.fillRect(qx, qy - 1, half, half - 3);
            } else if (hash === 6) {
              ctx.fillStyle = 'rgba(255, 230, 200, 0.06)';
              ctx.fillRect(qx, qy - 1, half, half - 3);
            }
            // Recessed mortar joints
            ctx.fillStyle = biome.brickMortar;
            ctx.fillRect(qx, qy + 5, half, 1.5);
            ctx.fillRect(qx + 7, qy - 1, 1.5, 6);
            ctx.fillRect(qx + 2, qy + 6, 1.5, 6);
            ctx.fillRect(qx + 12, qy + 6, 1.5, 6);
            // Subtle worn edge highlight
            ctx.fillStyle = 'rgba(255, 225, 200, 0.11)';
            ctx.fillRect(qx, qy - 1, half, 1.2);
            // Chipped grime corner
            if (hash & 1) {
              ctx.fillStyle = 'rgba(0,0,0,0.22)';
              ctx.fillRect(qx + half - 3, qy + 2, 3, 3);
            }
          }
        } else if (t === TILE.STEEL) {
          const hp = map.steelHp[r][c];
          const flash = map.hqFortifyFlash && Math.floor(time * 8) % 2 === 0;
          // 3D beveled concrete/steel front wall face
          ctx.fillStyle = biome.steelFace;
          ctx.fillRect(x, y + TILE_SIZE - 5, TILE_SIZE, 6);
          // Armored military barrier top
          ctx.fillStyle = flash ? '#9e7d3c' : biome.steelTop;
          ctx.fillRect(x, y - 2, TILE_SIZE, TILE_SIZE - 3);
          // Recessed bunker slab frame & X-rib bracing
          ctx.strokeStyle = 'rgba(0,0,0,0.44)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 4, y + 2, TILE_SIZE - 8, TILE_SIZE - 11);
          // Brushed steel subtle directional highlight
          ctx.fillStyle = 'rgba(255,255,255,0.09)';
          ctx.fillRect(x + 1, y - 2, TILE_SIZE - 2, 2);
          ctx.fillRect(x + 1, y - 2, 2, TILE_SIZE - 5);
          // Corner anchor bolts
          ctx.fillStyle = 'rgba(12, 16, 19, 0.72)';
          ctx.fillRect(x + 3, y + 1, 2.5, 2.5);
          ctx.fillRect(x + TILE_SIZE - 5.5, y + 1, 2.5, 2.5);
          ctx.fillRect(x + 3, y + TILE_SIZE - 10, 2.5, 2.5);
          ctx.fillRect(x + TILE_SIZE - 5.5, y + TILE_SIZE - 10, 2.5, 2.5);

          // Dramatic impact cracks & exposed rebar when damaged
          if (hp === 1) {
            ctx.strokeStyle = '#0c1012';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(x + 5, y + 3);
            ctx.lineTo(x + 15, y + 13);
            ctx.lineTo(x + 11, y + 19);
            ctx.lineTo(x + 26, y + 23);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(234, 88, 12, 0.65)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
    }
  }

  _drawHQ(ctx, hq, time) {
    const x = hq.x;
    const y = hq.y;
    const isRed = hq.team === 'red';
    const primary = isRed ? '#dc2626' : '#d99a2a';
    const glowColor = isRed ? 'rgba(220, 38, 38, 0.25)' : 'rgba(217, 154, 42, 0.24)';

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    roundRect(ctx, -26, -24, 58, 56, 7);
    ctx.fill();

    // Heavy armored command bunker roof
    ctx.fillStyle = hq.alive ? '#242b2f' : '#161312';
    roundRect(ctx, -29, -29, 58, 58, 6);
    ctx.fill();
    ctx.strokeStyle = hq.alive ? primary : '#4a261f';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Corner armored vents
    ctx.fillStyle = '#384349';
    for (const sx of [-26, 18]) {
      for (const sy of [-26, 18]) {
        ctx.fillRect(sx, sy, 8, 8);
      }
    }

    if (hq.alive) {
      const pulse = 0.72 + 0.28 * Math.sin(time * 4);
      const rg = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
      rg.addColorStop(0, glowColor);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Rotating command radar dish ring
      ctx.save();
      ctx.rotate(time * 1.4 * (isRed ? -1 : 1));
      ctx.strokeStyle = isRed ? 'rgba(239, 68, 68, 0.48)' : 'rgba(217, 154, 42, 0.48)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Armored Eagle Command Crest
      ctx.fillStyle = primary;
      ctx.strokeStyle = '#14191c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(5, -10);
      ctx.lineTo(20, -13);
      ctx.lineTo(15, -2);
      ctx.lineTo(18, 4);
      ctx.lineTo(7, 6);
      ctx.lineTo(4, 17);
      ctx.lineTo(0, 13);
      ctx.lineTo(-4, 17);
      ctx.lineTo(-7, 6);
      ctx.lineTo(-18, 4);
      ctx.lineTo(-15, -2);
      ctx.lineTo(-20, -13);
      ctx.lineTo(-5, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isRed ? '#fee2e2' : '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, -1, 3.8, 0, Math.PI * 2);
      ctx.fill();

      if (hq.hitFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${Math.min(0.62, hq.hitFlash)})`;
        roundRect(ctx, -29, -29, 58, 58, 6);
        ctx.fill();
      }

      if (isRed) {
        // Enemy Citadel HQ: ALWAYS show pulsing red target brackets + prominent HP bar BELOW bunker (never cut off at y=0!)
        const p = 0.55 + 0.45 * Math.sin(time * 6);
        ctx.strokeStyle = `rgba(239, 68, 68, ${p})`;
        ctx.lineWidth = 2.2;
        const br = 34;
        const bl = 9;
        ctx.beginPath();
        ctx.moveTo(-br, -br + bl); ctx.lineTo(-br, -br); ctx.lineTo(-br + bl, -br);
        ctx.moveTo(br - bl, -br); ctx.lineTo(br, -br); ctx.lineTo(br, -br + bl);
        ctx.moveTo(-br, br - bl); ctx.lineTo(-br, br); ctx.lineTo(-br + bl, br);
        ctx.moveTo(br - bl, br); ctx.lineTo(br, br); ctx.lineTo(br, br - bl);
        ctx.stroke();

        const pct = Math.max(0, hq.hp / Math.max(1, hq.maxHp));
        ctx.fillStyle = 'rgba(12, 6, 8, 0.90)';
        roundRect(ctx, -34, 32, 68, 13, 3);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = pct > 0.5 ? '#ef4444' : pct > 0.25 ? '#f97316' : '#facc15';
        ctx.fillRect(-32, 34, 64 * pct, 9);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 8px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`HQ ${Math.ceil(hq.hp)}`, 0, 38.5);
      } else if (hq.hp < hq.maxHp) {
        const pct = Math.max(0, hq.hp / Math.max(1, hq.maxHp));
        ctx.fillStyle = 'rgba(0,0,0,0.82)';
        ctx.fillRect(-26, -38, 52, 7);
        ctx.fillStyle = pct > 0.5 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(-25, -37, 50 * pct, 5);
      }
    } else {
      ctx.fillStyle = '#0b0908';
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -10); ctx.lineTo(10, 12);
      ctx.moveTo(12, -11); ctx.lineTo(-11, 10);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawTankOverlay(ctx, tank, state) {
    const showHp = tank.hp < tank.maxHp || tank.isBoss || tank.shieldHp > 0;
    if (showHp) {
      const w = tank.isBoss ? 54 : 30;
      const h = tank.isBoss ? 6 : 4;
      const bx = tank.x - w / 2;
      const by = tank.y - tank.radius - (tank.isBoss ? 14 : 10);
      const pct = Math.max(0, Math.min(1, tank.hp / tank.maxHp));

      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
      ctx.fillStyle = tank.isBoss
        ? '#dc2626'
        : tank.team === 'blue'
          ? (pct > 0.45 ? '#22c55e' : '#f59e0b')
          : '#dc2626';
      ctx.fillRect(bx, by, w * pct, h);

      if (tank.shieldHp > 0) {
        const spct = Math.min(1, tank.shieldHp / 75);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(bx, by - 3, w * spct, 2);
      }
    }

    if (tank.label && (state.showLabels || tank.isPlayer)) {
      ctx.save();
      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      const ly = tank.y - tank.radius - (showHp ? 15 : 8);
      ctx.fillStyle = 'rgba(0,0,0,0.82)';
      ctx.fillText(tank.label, tank.x + 1, ly + 1);
      ctx.fillStyle = tank.team === 'red' ? '#fca5a5' : (tank.playerSlot === 1 ? '#fde68a' : '#bae6fd');
      ctx.fillText(tank.label, tank.x, ly);
      ctx.restore();
    }
  }

  _drawBullet(ctx, b, time) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    if (b.weaponType === 'rail') {
      const grad = ctx.createLinearGradient(-30, 0, 8, 0);
      grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.88)');
      grad.addColorStop(1, '#ffffff');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(4, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.weaponType === 'rocket') {
      const flicker = 7 + Math.sin(time * 55 + b.id) * 3;
      ctx.fillStyle = 'rgba(249, 115, 22, 0.9)';
      ctx.beginPath();
      ctx.moveTo(-5, -2.4);
      ctx.lineTo(-5 - flicker, 0);
      ctx.lineTo(-5, 2.4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(-5, -2.2, 9, 4.4);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(4, -2.3);
      ctx.lineTo(9.5, 0);
      ctx.lineTo(4, 2.3);
      ctx.closePath();
      ctx.fill();
    } else {
      const len = b.pierceSteel ? 16 : 11;
      const tail = ctx.createLinearGradient(-len, 0, 4, 0);
      tail.addColorStop(0, 'rgba(245, 158, 11, 0)');
      tail.addColorStop(1, b.pierceSteel ? 'rgba(250, 204, 21, 0.95)' : 'rgba(251, 146, 60, 0.92)');
      ctx.strokeStyle = tail;
      ctx.lineWidth = b.pierceSteel ? 3.2 : 2.5;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(4, 0);
      ctx.stroke();

      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.ellipse(3, 0, 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawPowerup(ctx, p, time) {
    const dropZ = p.dropZ || 0;
    const blink = dropZ <= 0 && p.life < 3.5 && Math.floor(time * 10) % 2 === 0;
    if (blink) return;

    const palette = {
      star: { bg: '#3f3518', border: '#eab308', sym: 'AP+' },
      shovel: { bg: '#28333b', border: '#94a3b8', sym: 'FORT' },
      clock: { bg: '#113347', border: '#38bdf8', sym: 'EMP' },
      grenade: { bg: '#471a1a', border: '#ef4444', sym: 'AIR' },
      shield: { bg: '#12364a', border: '#22d3ee', sym: 'APS' },
      repair: { bg: '#193b25', border: '#4ade80', sym: 'REP' },
      gold: { bg: '#422c10', border: '#fbbf24', sym: 'CP+' },
      loot_gold: { bg: '#5a3a08', border: '#fde047', sym: 'LOOT' }
    };
    const style = palette[p.kind] || palette.star;

    ctx.save();
    if (dropZ > 0) {
      // Ground shadow shrinks as military supply crate descends under parachute!
      const shScale = Math.max(0.45, 1 - dropZ / 130);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, 13 * shScale, 8 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      const sway = Math.sin(time * 3.8 + (p.swayPhase || 0)) * (dropZ * 0.12);
      const cx = p.x + sway;
      const cy = p.y - dropZ;

      // Shroud cords & olive-drab cargo parachute canopy
      ctx.strokeStyle = 'rgba(215, 220, 210, 0.55)';
      ctx.lineWidth = 1;
      for (const sx of [-13, -5, 5, 13]) {
        ctx.beginPath();
        ctx.moveTo(cx + sx * 0.55, cy - 9);
        ctx.lineTo(cx + sx, cy - 28);
        ctx.stroke();
      }
      ctx.fillStyle = '#57614c';
      ctx.strokeStyle = '#2d3326';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy - 26, 15, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.translate(cx, cy);
    } else {
      ctx.translate(p.x, p.y);
      const ring = 14 + Math.sin(time * 4.5) * 1.6;
      ctx.strokeStyle = style.border;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, ring, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Grounded crate shadow
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      roundRect(ctx, -11, -9, 24, 22, 2);
      ctx.fill();
    }

    // Steel tactical airdrop supply crate
    ctx.fillStyle = style.bg;
    roundRect(ctx, -12, -11, 24, 22, 2);
    ctx.fill();
    ctx.strokeStyle = style.border;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Crate reinforcing ribs
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-9.5, -8.5, 19, 17);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 8px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.sym, 0, 0.5);

    ctx.restore();
  }

  _drawFoliage(ctx, map, tanks, localPlayerIds, time, camY = 0, visH = WORLD_H) {
    const biome = map.biome;
    const gH = map.gridH || GRID_H;
    const gW = map.gridW || GRID_W;
    const rStart = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const rEnd = Math.min(gH - 1, Math.ceil((camY + visH) / TILE_SIZE) + 1);
    for (let r = rStart; r <= rEnd; r++) {
      for (let c = 0; c < gW; c++) {
        if (map.tiles[r][c] !== TILE.BUSH) continue;
        const cx = c * TILE_SIZE + TILE_SIZE / 2;
        const cy = r * TILE_SIZE + TILE_SIZE / 2;

        let fade = 0.94;
        for (const t of tanks) {
          if (!t.alive) continue;
          if (localPlayerIds && localPlayerIds.has(t.id)) {
            if (Math.hypot(t.x - cx, t.y - cy) < 30) {
              fade = 0.38;
              break;
            }
          }
        }

        const swayX = Math.sin(time * 2.1 + c * 0.7 + r * 0.5) * 1.5;
        const swayY = Math.cos(time * 1.9 + r * 0.8) * 1.0;

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(cx + swayX, cy + swayY);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.arc(3.5, 4.5, 15, 0, Math.PI * 2);
        ctx.fill();

        const blobs = [
          [-7, -5, 9, biome.bushA],
          [7, -6, 8.5, biome.bushA],
          [-6, 6, 9, biome.bushA],
          [6, 6, 8.5, biome.bushA],
          [0, 0, 10, biome.bushB],
          [-4, -4, 5, 'rgba(255,255,255,0.08)'],
          [4, 2, 5, biome.bushB]
        ];
        for (const [bx, by, br, col] of blobs) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  _drawParticles(ctx, particles) {
    for (const p of particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'ring') {
        const curR = p.size + (1 - alpha) * p.expand;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, (p.lineWidth || 4) * alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, curR, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032);
        ctx.stroke();
      } else if (p.kind === 'chunk') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.75);
      } else {
        const r = p.size * (p.grow ? (1 + (1 - alpha) * p.grow) : 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, r), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawWeather(ctx, weather, time) {
    if (!weather) return;
    const vw = this.viewW || WORLD_W;
    const vh = this.viewH || WORLD_H;
    ctx.save();
    for (const w of this.weatherParticles) {
      if (weather === 'snow') {
        const px = (w.x * (vw / WORLD_W) + time * 20 * w.v + Math.sin(time * 2 + w.y * 0.04) * 14) % vw;
        const py = (w.y * (vh / WORLD_H) + time * 46 * w.v) % vh;
        ctx.fillStyle = 'rgba(235, 244, 250, 0.48)';
        ctx.beginPath();
        ctx.arc(px < 0 ? px + vw : px, py, w.s * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else if (weather === 'rain') {
        const px = (w.x * (vw / WORLD_W) - time * 95 * w.v) % vw;
        const py = (w.y * (vh / WORLD_H) + time * 330 * w.v) % vh;
        const rx = px < 0 ? px + vw : px;
        ctx.strokeStyle = 'rgba(175, 205, 225, 0.24)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(rx, py);
        ctx.lineTo(rx - 4, py + 15);
        ctx.stroke();
      } else if (weather === 'sand') {
        const px = (w.x * (vw / WORLD_W) + time * 72 * w.v) % vw;
        const py = (w.y * (vh / WORLD_H) + time * 14 * w.v) % vh;
        ctx.fillStyle = 'rgba(225, 195, 145, 0.18)';
        ctx.fillRect(px, py, w.s * 2.4, 1.2);
      } else {
        const px = (w.x * (vw / WORLD_W) + time * 14 * w.v) % vw;
        const py = (w.y * (vh / WORLD_H) - time * 10 * w.v) % vh;
        ctx.fillStyle = 'rgba(245, 195, 130, 0.14)';
        ctx.fillRect(px, py < 0 ? py + vh : py, w.s, w.s);
      }
    }
    ctx.restore();
  }

  _drawPopups(ctx, popups) {
    ctx.save();
    ctx.textAlign = 'center';
    for (const pop of popups) {
      const alpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${pop.size || 13}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
      ctx.fillStyle = pop.color || '#fde047';
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  }
}
