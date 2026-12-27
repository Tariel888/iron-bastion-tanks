// Interactive Military Command Satellite World Map (36 Conquerable Regions)
import { WORLD_CONTINENTS, WORLD_REGIONS, REGION_BY_ID, getAttackableRegionIds } from '../config/worldMap.js';
import { getNation } from '../config/nations.js';
import { getLang } from '../i18n.js';

const MAP_W = 1000;
const MAP_H = 520;

export class WorldMapView {
  constructor(canvas, onSelectRegion) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = MAP_W;
    this.canvas.height = MAP_H;
    this.onSelectRegion = onSelectRegion;

    this.selectedId = null;
    this.hoverId = null;
    this.saveRef = null;
    this.rafId = null;
    this.time = 0;
    this.active = false;

    this._baseCache = this._buildBaseMapCanvas();
    this._bindEvents();
  }

  _buildBaseMapCanvas() {
    const off = document.createElement('canvas');
    off.width = MAP_W;
    off.height = MAP_H;
    const c = off.getContext('2d');

    // Deep military ocean bathymetry gradient
    const bg = c.createRadialGradient(MAP_W * 0.52, MAP_H * 0.45, 60, MAP_W * 0.5, MAP_H * 0.5, MAP_W * 0.65);
    bg.addColorStop(0, '#0f1c24');
    bg.addColorStop(0.65, '#0a1319');
    bg.addColorStop(1, '#060c10');
    c.fillStyle = bg;
    c.fillRect(0, 0, MAP_W, MAP_H);

    // Subtle satellite latitude / longitude grid
    c.strokeStyle = 'rgba(110, 155, 175, 0.08)';
    c.lineWidth = 1;
    for (let x = 50; x < MAP_W; x += 62.5) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, MAP_H);
      c.stroke();
    }
    for (let y = 40; y < MAP_H; y += 52) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(MAP_W, y);
      c.stroke();
    }

    // Equator & Tropic tactical reference lines
    c.strokeStyle = 'rgba(229, 160, 36, 0.12)';
    c.setLineDash([6, 8]);
    c.beginPath();
    c.moveTo(0, 290);
    c.lineTo(MAP_W, 290);
    c.stroke();
    c.setLineDash([]);

    // Coordinate labels along frame edges
    c.fillStyle = 'rgba(148, 178, 194, 0.36)';
    c.font = '700 9px Consolas, monospace';
    c.fillText('60°N', 8, 108);
    c.fillText('30°N', 8, 200);
    c.fillText('0° EQ', 8, 286);
    c.fillText('30°S', 8, 392);
    c.fillText('120°W', 150, 14);
    c.fillText('60°W', 310, 14);
    c.fillText('0° GMT', 462, 14);
    c.fillText('60°E', 630, 14);
    c.fillText('120°E', 790, 14);

    // Draw tactical continent silhouettes with layered coastal contour
    for (const poly of WORLD_CONTINENTS) {
      if (poly.length < 3) continue;
      // Outer coastal bathymetry shelf glow
      c.save();
      c.beginPath();
      c.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) c.lineTo(poly[i][0], poly[i][1]);
      c.closePath();
      c.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      c.lineWidth = 7;
      c.lineJoin = 'round';
      c.stroke();

      // Matte olive-slate landmass fill
      const landGrad = c.createLinearGradient(0, 60, 0, 470);
      landGrad.addColorStop(0, '#222e2b');
      landGrad.addColorStop(0.5, '#1d2724');
      landGrad.addColorStop(1, '#17201e');
      c.fillStyle = landGrad;
      c.fill();

      // Crisp tactical coastline border
      c.strokeStyle = 'rgba(128, 168, 152, 0.45)';
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();
    }

    // Subtle topographic hatch overlay across landmasses
    c.strokeStyle = 'rgba(255, 255, 255, 0.018)';
    c.lineWidth = 1;
    for (let i = -MAP_H; i < MAP_W; i += 14) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + MAP_H, MAP_H);
      c.stroke();
    }

    // Subtle corner optical command brackets
    c.strokeStyle = 'rgba(229, 160, 36, 0.42)';
    c.lineWidth = 2;
    const b = 18;
    const drawCorner = (x, y, dx, dy) => {
      c.beginPath();
      c.moveTo(x + dx * b, y);
      c.lineTo(x, y);
      c.lineTo(x, y + dy * b);
      c.stroke();
    };
    drawCorner(6, 6, 1, 1);
    drawCorner(MAP_W - 6, 6, -1, 1);
    drawCorner(6, MAP_H - 6, 1, -1);
    drawCorner(MAP_W - 6, MAP_H - 6, -1, -1);

    return off;
  }

  _bindEvents() {
    const toMapCoord = (ev) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return { x: -999, y: -999 };
      return {
        x: ((ev.clientX - rect.left) / rect.width) * MAP_W,
        y: ((ev.clientY - rect.top) / rect.height) * MAP_H
      };
    };

    const pickRegion = (mx, my, hitRadius = 26) => {
      let best = null;
      let bestDist = hitRadius;
      for (const r of WORLD_REGIONS) {
        const d = Math.hypot(r.x - mx, r.y - my);
        if (d < bestDist) {
          bestDist = d;
          best = r;
        }
      }
      return best;
    };

    this.canvas.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch') return;
      const { x, y } = toMapCoord(ev);
      const hit = pickRegion(x, y, 26);
      this.hoverId = hit ? hit.id : null;
      this.canvas.style.cursor = hit ? 'pointer' : 'crosshair';
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoverId = null;
    });

    this.canvas.addEventListener('pointerdown', (ev) => {
      const { x, y } = toMapCoord(ev);
      const hit = pickRegion(x, y, ev.pointerType === 'touch' ? 46 : 26);
      if (hit) {
        this.selectedId = hit.id;
        this.onSelectRegion?.(hit);
      }
    });
  }

  setState(save, selectedRegionId = null) {
    this.saveRef = save;
    if (selectedRegionId) {
      this.selectedId = selectedRegionId;
    } else if (!this.selectedId) {
      const attackable = getAttackableRegionIds(save.capturedRegions, save.nation);
      const first = [...attackable][0];
      this.selectedId = first || WORLD_REGIONS[0].id;
    }
  }

  start() {
    if (this.active) return;
    this.active = true;
    let prev = performance.now();
    const step = (now) => {
      if (!this.active) return;
      this.rafId = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      this.time += dt;
      this.render();
    };
    this.rafId = requestAnimationFrame(step);
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  render() {
    const ctx = this.ctx;
    const save = this.saveRef;
    if (!save) return;

    const lang = getLang();
    const playerNation = getNation(save.nation);
    const captured = new Set(save.capturedRegions || []);
    if (captured.size === 0) captured.add(playerNation.homeRegionId);
    const attackable = getAttackableRegionIds([...captured], save.nation);
    const starsMap = save.regionStars || {};

    ctx.drawImage(this._baseCache, 0, 0);

    // Subtle global satellite scan sweep line
    const scanX = (this.time * 68) % (MAP_W + 180) - 90;
    const scanGrad = ctx.createLinearGradient(scanX - 55, 0, scanX + 8, 0);
    scanGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    scanGrad.addColorStop(0.85, 'rgba(56, 189, 248, 0.05)');
    scanGrad.addColorStop(1, 'rgba(56, 189, 248, 0.14)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(scanX - 55, 0, 63, MAP_H);

    // 1. Strategic Supply Corridors & Active Battlefronts
    const drawnEdges = new Set();
    for (const reg of WORLD_REGIONS) {
      for (const nbId of reg.neighbors) {
        const key = reg.id < nbId ? `${reg.id}|${nbId}` : `${nbId}|${reg.id}`;
        if (drawnEdges.has(key)) continue;
        drawnEdges.add(key);

        const nb = REGION_BY_ID[nbId];
        if (!nb) continue;

        const aCap = captured.has(reg.id);
        const bCap = captured.has(nb.id);
        const isFrontline = (aCap && !bCap) || (!aCap && bCap);

        // Handle Pacific wrap-around cleanly (usa_west <-> japan or siberia <-> canada)
        const dist = Math.hypot(nb.x - reg.x, nb.y - reg.y);
        const isPacificWrap = dist > 560;

        ctx.save();
        if (isFrontline) {
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.62)';
          ctx.lineWidth = 1.7;
          ctx.setLineDash([6, 4]);
          ctx.lineDashOffset = -this.time * 22;
        } else if (aCap && bCap) {
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.42)';
          ctx.lineWidth = 1.5;
        } else {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 5]);
        }

        if (isPacificWrap) {
          // Draw edges leaving left & right edges across Pacific Ocean
          const leftNode = reg.x < nb.x ? reg : nb;
          const rightNode = reg.x < nb.x ? nb : reg;
          const midY = (leftNode.y + rightNode.y) * 0.5;
          ctx.beginPath();
          ctx.moveTo(leftNode.x, leftNode.y);
          ctx.lineTo(0, midY);
          ctx.moveTo(MAP_W, midY);
          ctx.lineTo(rightNode.x, rightNode.y);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(reg.x, reg.y);
          ctx.lineTo(nb.x, nb.y);
          ctx.stroke();
        }
        ctx.restore();

        // Moving tactical assault pip on frontline routes
        if (isFrontline && !isPacificWrap) {
          const from = aCap ? reg : nb;
          const to = aCap ? nb : reg;
          const p = (this.time * 0.55 + (reg.num * 0.17)) % 1;
          const px = from.x + (to.x - from.x) * p;
          const py = from.y + (to.y - from.y) * p;
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 2. Territory Control Halos
    for (const reg of WORLD_REGIONS) {
      const isCap = captured.has(reg.id);
      const isAtk = attackable.has(reg.id) && !isCap;
      if (isCap) {
        const g = ctx.createRadialGradient(reg.x, reg.y, 4, reg.x, reg.y, 34);
        g.addColorStop(0, 'rgba(34, 197, 94, 0.30)');
        g.addColorStop(1, 'rgba(34, 197, 94, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(reg.x, reg.y, 34, 0, Math.PI * 2);
        ctx.fill();
      } else if (isAtk) {
        const pulse = 20 + Math.sin(this.time * 4 + reg.num) * 5;
        const g = ctx.createRadialGradient(reg.x, reg.y, 3, reg.x, reg.y, pulse);
        g.addColorStop(0, 'rgba(239, 68, 68, 0.32)');
        g.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(reg.x, reg.y, pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Draw All 36 Strategic Region Nodes
    for (const reg of WORLD_REGIONS) {
      const isCap = captured.has(reg.id);
      const isAtk = attackable.has(reg.id) && !isCap;
      const isHome = reg.id === playerNation.homeRegionId;
      const isSel = reg.id === this.selectedId;
      const isHover = reg.id === this.hoverId;
      const stars = starsMap[reg.id] || 0;

      ctx.save();
      ctx.translate(reg.x, reg.y);

      // Selected / Hover pulsing tactical reticle
      if (isSel || isHover) {
        const rr = isSel ? 18 + Math.sin(this.time * 6) * 1.6 : 16;
        ctx.strokeStyle = isSel ? '#fbbf24' : 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = isSel ? 2 : 1.3;
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.stroke();

        // Crosshair ticks
        ctx.beginPath();
        ctx.moveTo(-rr - 5, 0); ctx.lineTo(-rr + 3, 0);
        ctx.moveTo(rr - 3, 0); ctx.lineTo(rr + 5, 0);
        ctx.moveTo(0, -rr - 5); ctx.lineTo(0, -rr + 3);
        ctx.moveTo(0, rr - 3); ctx.lineTo(0, rr + 5);
        ctx.stroke();
      }

      // Frontline attackable radar ping ring
      if (isAtk) {
        const p = (this.time * 0.9 + reg.num * 0.23) % 1;
        ctx.strokeStyle = `rgba(245, 158, 11, ${(1 - p) * 0.72})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 9 + p * 14, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Node shape: Hexagon for captured/home, Diamond for boss stronghold, Circle for standard hostile
      const nodeR = isHome ? 10.5 : reg.isBoss ? 10 : 8.2;
      ctx.beginPath();
      if (isCap) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
          const px = Math.cos(a) * nodeR;
          const py = Math.sin(a) * nodeR;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (reg.isBoss) {
        ctx.moveTo(0, -nodeR - 1);
        ctx.lineTo(nodeR + 1, 0);
        ctx.lineTo(0, nodeR + 1);
        ctx.lineTo(-nodeR - 1, 0);
        ctx.closePath();
      } else {
        ctx.arc(0, 0, nodeR, 0, Math.PI * 2);
      }

      if (isHome) {
        ctx.fillStyle = '#15803d';
        ctx.strokeStyle = '#86efac';
      } else if (isCap) {
        ctx.fillStyle = '#166534';
        ctx.strokeStyle = '#4ade80';
      } else if (isAtk) {
        ctx.fillStyle = reg.isBoss ? '#991b1b' : '#7c2d12';
        ctx.strokeStyle = reg.isBoss ? '#f87171' : '#fbbf24';
      } else {
        ctx.fillStyle = '#1f2933';
        ctx.strokeStyle = reg.isBoss ? '#991b1b' : '#4b5a66';
      }
      ctx.lineWidth = isSel ? 2.4 : 1.6;
      ctx.fill();
      ctx.stroke();

      // Inner glyph
      ctx.fillStyle = isCap ? '#dcfce7' : isAtk ? '#fef08a' : '#94a3b8';
      ctx.font = '800 8px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isHome ? 'HQ' : reg.isBoss && !isCap ? '!' : String(reg.num), 0, 0.5);

      // Stars bar underneath conquered sectors
      if (stars > 0) {
        ctx.font = '700 8px "Segoe UI", sans-serif';
        ctx.fillStyle = '#facc15';
        ctx.fillText('★'.repeat(stars), 0, nodeR + 8);
      }

      // Region name tag for selected, hovered, home, or frontline bosses
      if (isSel || isHover || isHome || (isAtk && reg.isBoss)) {
        const label = (reg.name[lang] || reg.name.en).toUpperCase();
        ctx.font = '700 10px "Bahnschrift", "Segoe UI", sans-serif';
        const tw = ctx.measureText(label).width + 10;
        const ty = -nodeR - 14;
        ctx.fillStyle = 'rgba(8, 13, 17, 0.88)';
        ctx.fillRect(-tw / 2, ty - 7, tw, 14);
        ctx.strokeStyle = isSel ? '#fbbf24' : isCap ? '#4ade80' : '#ef4444';
        ctx.lineWidth = 1;
        ctx.strokeRect(-tw / 2, ty - 7, tw, 14);
        ctx.fillStyle = '#f1f5f9';
        ctx.fillText(label, 0, ty + 0.5);
      }

      ctx.restore();
    }
  }
}
