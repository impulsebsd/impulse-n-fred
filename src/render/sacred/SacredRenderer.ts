// High-resolution grove renderer. World units project through the camera ortho
// onto a devicePixelRatio-aware canvas. Nothing is drawn at the old 480×270 grid.

import {
  PHYSICS,
  type BiomeId,
  type LevelData,
  type PackSource,
  type RenderSettings,
  type RendererModulePort,
  type SaveData,
  type SimEvent,
  type SimState,
  type TileCell,
} from '../../contracts';
import { AssetPackManager } from '../../assets';
import { drawJeff, drawPenguin, drawRope, drawStamina } from './actors';
import { GROVE, drawFern, seedOfLife } from './geometry';

const VIEW_H = PHYSICS.CAMERA_ORTHO_SIZE * 2;

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: 'spore' | 'leaf' | 'spark';
}

interface LevelIndex {
  key: string;
  rows: Map<number, TileCell[]>;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export class SacredRenderer implements RendererModulePort {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly packs: AssetPackManager;
  private readonly motes: Mote[] = [];
  private index: LevelIndex | null = null;

  private physW = 960;
  private physH = 540;
  private dpr = 1;
  private compact = false;
  private portraitPhone = false;
  private showHud = true;
  private ppu = 32;
  private camX = 0;
  private camY = 0;
  private time = 0;
  private intro = 1;
  private veil = 0;
  private lastBiome: BiomeId | null = null;
  private chain = 0;
  private chainT = 0;
  private toast = '';
  private toastT = 0;
  private toastColor: string = GROVE.gold;
  private sporeAcc = 0;
  private disposed = false;
  private readonly pickups: { x: number; y: number; life: number }[] = [];

  private readonly ropeX = new Float64Array(64);
  private readonly ropeY = new Float64Array(64);
  private readonly scarfX = new Float64Array(8);
  private readonly scarfY = new Float64Array(8);

  constructor(container: HTMLElement) {
    this.packs = new AssetPackManager();
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'game-canvas';
    this.canvas.style.position = 'absolute';
    this.canvas.style.inset = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    this.canvas.style.background = GROVE.night;
    this.canvas.style.imageRendering = 'auto';
    container.appendChild(this.canvas);
    const ctx = this.canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Impulse N-Fred: 2D canvas unavailable');
    this.ctx = ctx;
    const rect = container.getBoundingClientRect();
    this.resize(rect.width || window.innerWidth || 960, rect.height || window.innerHeight || 540);
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  getPackManager(): AssetPackManager {
    return this.packs;
  }

  setChrome(opts: { hud: boolean }): void {
    this.showHud = opts.hud;
  }

  resize(width: number, height: number): void {
    if (this.disposed) return;
    const cssW = Math.max(1, Math.floor(width));
    const cssH = Math.max(1, Math.floor(height));
    const raw = typeof window !== 'undefined' && window.devicePixelRatio > 0 ? window.devicePixelRatio : 1;
    const phone = cssW < 520 || cssH < 520;
    this.portraitPhone = cssW < 520;
    this.compact = phone;
    // Mid-range phones stay sharp without filling a 3× framebuffer.
    this.dpr = Math.min(phone ? 1.5 : 2, raw);
    this.physW = Math.max(1, Math.round(cssW * this.dpr));
    this.physH = Math.max(1, Math.round(cssH * this.dpr));
    if (this.canvas.width !== this.physW) this.canvas.width = this.physW;
    if (this.canvas.height !== this.physH) this.canvas.height = this.physH;
    this.ppu = this.physH / VIEW_H;
    this.ctx.imageSmoothingEnabled = true;
  }

  async setPackSource(source: PackSource): Promise<PackSource> {
    return this.packs.setPackSource(source);
  }

  getPackSource(): PackSource {
    return this.packs.getPackSource();
  }

  hasCustomPack(): boolean {
    return this.packs.hasCustomPack();
  }

  async loadCustomPackFromFiles(files: FileList | File[]): Promise<boolean> {
    return this.packs.loadCustomPackFromFiles(files);
  }

  consumeEvents(events: SimEvent[], _state: SimState): void {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'jump':
          this.burst(ev.x, ev.y, 8, GROVE.mint, 'leaf');
          break;
        case 'land':
        case 'land_hard':
          this.burst(ev.x, ev.y, ev.type === 'land_hard' ? 14 : 8, GROVE.cream, 'leaf');
          break;
        case 'swing_launch':
          this.chain = Math.min(24, this.chain + 1);
          this.chainT = 2.4;
          this.burst(ev.x, ev.y, 12, GROVE.amber, 'spark');
          break;
        case 'rope_taut':
          this.chain = Math.min(24, this.chain + 1);
          this.chainT = 2.2;
          this.burst(ev.x, ev.y, 6, GROVE.pink, 'spark');
          break;
        case 'collect_photo':
        case 'collect_manual':
        case 'rescue_seal':
          this.burst(ev.x, ev.y, 10, GROVE.gold, 'spark');
          this.pickups.push({ x: ev.x, y: ev.y, life: 0.85 });
          this.toast = ev.type === 'rescue_seal' ? 'SEED RESTORED' : 'GROVE RELIC';
          this.toastT = 2.2;
          this.toastColor = GROVE.gold;
          break;
        case 'summit_reached':
        case 'boss_defeated':
        case 'time_trial_finish':
          this.burst(_state.p1.x, _state.p1.y + 1, 28, GROVE.pink, 'spark');
          this.toast = ev.type === 'boss_defeated' ? 'BLOOM QUIETED' : 'SUMMIT BLOOMS';
          this.toastT = 2.8;
          this.toastColor = GROVE.gold;
          break;
        case 'flag_place':
          this.toast = 'FLAG PLANTED';
          this.toastT = 1.6;
          this.toastColor = GROVE.spore;
          break;
        default:
          break;
      }
    }
  }

  render(
    state: SimState,
    level: LevelData,
    interpAlpha: number,
    settings: RenderSettings,
    skins: SaveData['skins'],
    dt: number,
    fps?: number,
  ): void {
    if (this.disposed) return;
    const safeDt = dt > 0 && dt < 0.1 ? dt : 0.016;
    this.time += safeDt;
    if (this.intro > 0) this.intro = Math.max(0, this.intro - safeDt * 0.85);
    if (this.toastT > 0) this.toastT = Math.max(0, this.toastT - safeDt);
    if (this.chainT > 0) {
      this.chainT = Math.max(0, this.chainT - safeDt);
      if (this.chainT === 0) this.chain = 0;
    }
    if (this.veil > 0) this.veil = Math.max(0, this.veil - safeDt * 0.7);
    if (this.lastBiome !== state.currentBiome) {
      if (this.lastBiome) this.veil = 0.45;
      this.lastBiome = state.currentBiome;
    }

    const alpha = settings.classic50HzSnap ? 1 : clamp(interpAlpha, 0, 1);
    let cx = lerp(state.camera.prevX, state.camera.x, alpha);
    let cy = lerp(state.camera.prevY, state.camera.y, alpha);
    if (settings.screenShake && state.camera.shakeTimer > 0 && state.camera.shakeMag > 0) {
      const mag = state.camera.shakeMag * Math.min(1, state.camera.shakeTimer * 4);
      cx += Math.sin(this.time * 48) * mag * 0.15;
      cy += Math.cos(this.time * 41) * mag * 0.12;
    }
    this.camX = cx;
    this.camY = cy;
    this.ppu = this.physH / VIEW_H;

    const glow = settings.groveGlow !== false;
    this.ctx.imageSmoothingEnabled = true;
    this.drawBackdrop(state.currentBiome, glow);
    const rows = this.ensureIndex(level);
    this.drawTiles(level, rows, state);
    this.drawDynamics(state, level, alpha, glow);
    this.drawActors(state, skins, alpha, glow);
    this.drawPickupMotif(safeDt);
    this.drawMotes(safeDt);
    this.ambientSpores(state, safeDt, glow);
    if (state.camera.darknessAlpha > 0.03) this.drawDarkness(state, alpha);
    this.drawVignette(glow);
    if (this.showHud) this.drawHud(state, settings, fps);
    if (this.veil > 0.01) {
      this.ctx.fillStyle = `rgba(244, 183, 198, ${this.veil * 0.35})`;
      this.ctx.fillRect(0, 0, this.physW, this.physH);
    }
    if (this.intro > 0.01) {
      this.ctx.fillStyle = `rgba(7, 20, 15, ${this.intro})`;
      this.ctx.fillRect(0, 0, this.physW, this.physH);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.packs.dispose();
    this.canvas.remove();
  }

  private toX(wx: number): number {
    return (wx - this.camX) * this.ppu + this.physW * 0.5;
  }

  private toY(wy: number): number {
    return this.physH * 0.5 - (wy - this.camY) * this.ppu;
  }

  private burst(x: number, y: number, n: number, color: string, kind: Mote['kind']): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + this.time;
      const sp = kind === 'spark' ? 1.6 : 0.8;
      this.motes.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp + 0.4,
        life: 0.7 + (i % 4) * 0.08,
        max: 0.9,
        size: kind === 'leaf' ? 0.12 : 0.07,
        color,
        kind,
      });
    }
    if (this.motes.length > 360) this.motes.splice(0, this.motes.length - 300);
  }

  private drawBackdrop(biome: BiomeId, glow: boolean): void {
    const ctx = this.ctx;
    const w = this.physW;
    const h = this.physH;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (biome === 'mines') {
      sky.addColorStop(0, '#06140f');
      sky.addColorStop(0.55, '#0c2a20');
      sky.addColorStop(1, '#143226');
    } else if (biome === 'lab' || biome === 'boss') {
      sky.addColorStop(0, '#082018');
      sky.addColorStop(0.5, '#123d2c');
      sky.addColorStop(1, '#1c4a38');
    } else if (biome === 'summit') {
      sky.addColorStop(0, '#123524');
      sky.addColorStop(0.45, '#3d6b62');
      sky.addColorStop(0.75, '#f4b7c6');
      sky.addColorStop(1, '#e7fff3');
    } else if (biome === 'crags') {
      sky.addColorStop(0, '#0c2418');
      sky.addColorStop(0.5, '#24543a');
      sky.addColorStop(1, '#c47a32');
    } else {
      sky.addColorStop(0, '#123d2a');
      sky.addColorStop(0.42, '#1f8a5b');
      sky.addColorStop(0.72, '#f4b7c6');
      sky.addColorStop(1, '#e7fff3');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Soft sky light only. The Seed of Life stays on the title and on pickups.
    const moonX = w * 0.78;
    const moonY = h * 0.14;
    const moonR = Math.min(w, h) * 0.045;
    const moon = ctx.createRadialGradient(moonX, moonY, moonR * 0.2, moonX, moonY, moonR * 2.2);
    moon.addColorStop(0, 'rgba(247, 241, 230, 0.55)');
    moon.addColorStop(0.45, 'rgba(244, 183, 198, 0.12)');
    moon.addColorStop(1, 'rgba(244, 183, 198, 0)');
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7f1e6';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();

    if (biome === 'summit' || biome === 'foothills' || biome === 'village') {
      for (let i = 0; i < 4; i++) {
        const y = h * (0.18 + i * 0.08);
        ctx.globalAlpha = 0.12 + i * 0.03;
        ctx.fillStyle = i % 2 === 0 ? GROVE.pink : GROVE.spore;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= w; x += 24) {
          ctx.lineTo(x, y + Math.sin(x * 0.01 + this.time * 0.4 + i) * (18 + i * 6));
        }
        ctx.lineTo(w, y + 40);
        ctx.lineTo(0, y + 40);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    this.drawParallaxGrove(biome);
  }

  private groveHash(n: number): number {
    let x = (n ^ 0x45d9f3b) | 0;
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (x ^ (x >>> 16)) >>> 0;
  }

  private drawParallaxGrove(biome: BiomeId): void {
    const ctx = this.ctx;
    const w = this.physW;
    const h = this.physH;
    const cave = biome === 'mines' || biome === 'lab' || biome === 'boss';
    const far = cave ? '#06140f' : '#071a12';
    const mid = cave ? '#0c2418' : '#0e2e1e';

    const band = (factor: number, spacing: number, color: string, scale: number, baseline: number) => {
      const reach = w / this.ppu / Math.max(0.15, factor) + spacing * 2;
      const i0 = Math.floor((this.camX - reach) / spacing);
      const i1 = Math.ceil((this.camX + reach) / spacing);
      for (let i = i0; i <= i1; i++) {
        const wx = i * spacing;
        const sx = (wx - this.camX * factor) * this.ppu + w * 0.5;
        if (sx < -this.ppu * 4 || sx > w + this.ppu * 4) continue;
        const hv = this.groveHash(i * 17 + Math.round(spacing * 10));
        const treeH = this.ppu * scale * (1.4 + (hv % 9) * 0.12);
        const ground = h * baseline;
        ctx.fillStyle = color;
        ctx.fillRect(sx - this.ppu * 0.06, ground - treeH * 0.45, this.ppu * 0.12, treeH * 0.45);
        ctx.beginPath();
        ctx.moveTo(sx, ground - treeH);
        ctx.quadraticCurveTo(sx + treeH * 0.55, ground - treeH * 0.62, sx + treeH * 0.22, ground - treeH * 0.28);
        ctx.quadraticCurveTo(sx + treeH * 0.7, ground - treeH * 0.22, sx, ground - treeH * 0.08);
        ctx.quadraticCurveTo(sx - treeH * 0.7, ground - treeH * 0.22, sx - treeH * 0.22, ground - treeH * 0.28);
        ctx.quadraticCurveTo(sx - treeH * 0.55, ground - treeH * 0.62, sx, ground - treeH);
        ctx.fill();
      }
    };

    band(0.12, 11, far, cave ? 2.2 : 3.4, cave ? 0.84 : 0.58);
    band(0.28, 7.5, mid, cave ? 1.8 : 2.6, cave ? 0.9 : 0.7);

    // Hanging vines, slower than the climb.
    ctx.save();
    ctx.lineCap = 'round';
    const vines = this.compact ? 6 : 10;
    const v0 = Math.floor((this.camX - 30) / 4.5);
    const v1 = Math.ceil((this.camX + 30) / 4.5);
    for (let i = v0; i <= v1 && i < v0 + vines * 3; i++) {
      const wx = i * 4.5;
      const sx = (wx - this.camX * 0.2) * this.ppu + w * 0.5;
      if (sx < -20 || sx > w + 20) continue;
      const len = h * (0.16 + (this.groveHash(i) % 5) * 0.03);
      const sway = Math.sin(this.time * 0.65 + i) * this.ppu * 0.18;
      ctx.strokeStyle = cave ? 'rgba(94, 175, 98, 0.28)' : 'rgba(20, 61, 40, 0.72)';
      ctx.lineWidth = Math.max(1.5, this.ppu * 0.035);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.quadraticCurveTo(sx + sway, len * 0.55, sx + sway * 0.35, len);
      ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? '#1f8a5b' : '#143d28';
      ctx.beginPath();
      ctx.ellipse(sx + sway * 0.35, len, this.ppu * 0.1, this.ppu * 0.05, sway * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private ensureIndex(level: LevelData): Map<number, TileCell[]> {
    const key = `${level.id}:${level.tileList.length}`;
    if (this.index && this.index.key === key) return this.index.rows;
    const rows = new Map<number, TileCell[]>();
    for (let i = 0; i < level.tileList.length; i++) {
      const cell = level.tileList[i];
      let bucket = rows.get(cell.ty);
      if (!bucket) {
        bucket = [];
        rows.set(cell.ty, bucket);
      }
      bucket.push(cell);
    }
    this.index = { key, rows };
    return rows;
  }

  private mossLip(x: number, y: number, w: number, h: number, color: string, seed: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let s = 0; s <= 8; s++) {
      const t = s / 8;
      const bump = Math.sin(seed * 1.7 + t * 6.2) * h * 0.28;
      ctx.lineTo(x + w * t, y + bump);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(16, 40, 28, 0.35)';
    for (let s = 0; s < 3; s++) {
      const px = x + (((seed * 13 + s * 37) % 100) / 100) * w;
      ctx.fillRect(px, y + h * 0.5, Math.max(1.5, w * 0.05), Math.max(1.5, h * 0.2));
    }
  }

  private drawMushroom(x: number, y: number, tile: number): void {
    const ctx = this.ctx;
    const s = Math.min(tile * 0.42, this.ppu * 0.38);
    ctx.fillStyle = '#f7f1e6';
    ctx.fillRect(x - s * 0.08, y - s * 0.55, s * 0.16, s * 0.55);
    const g = ctx.createRadialGradient(x - s * 0.1, y - s * 0.75, s * 0.04, x, y - s * 0.55, s * 0.5);
    g.addColorStop(0, '#fff6df');
    g.addColorStop(0.4, '#f0b45a');
    g.addColorStop(1, '#7dffc3');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y - s * 0.62, s * 0.46, s * 0.26, 0, Math.PI, 0, true);
    ctx.fill();
    ctx.fillStyle = 'rgba(157, 255, 195, 0.9)';
    ctx.beginPath();
    ctx.arc(x - s * 0.12, y - s * 0.7, Math.max(1.2, s * 0.07), 0, Math.PI * 2);
    ctx.arc(x + s * 0.14, y - s * 0.66, Math.max(1, s * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }

  private tileInk(terrain: string, biome: BiomeId): { body: string; cap: string; mark: string } {
    if (biome === 'summit') return { body: '#d7efe4', cap: '#f7fff8', mark: GROVE.pink };
    if (biome === 'mines') return { body: '#1a3d2e', cap: '#3f8f55', mark: GROVE.amber };
    if (biome === 'lab' || biome === 'boss') return { body: '#14382c', cap: '#1f9a68', mark: GROVE.spore };
    if (terrain === 'ICE') return { body: '#c9efe0', cap: '#f3fffb', mark: GROVE.mint };
    if (terrain === 'DIRT' || terrain === 'MUD') return { body: '#6d4c32', cap: GROVE.moss, mark: GROVE.gold };
    if (terrain === 'BELL_HOUSE' || terrain === 'WORKSHOP') return { body: '#c4a574', cap: GROVE.amber, mark: GROVE.pink };
    if (terrain === 'LAB' || terrain === 'LAB2' || terrain === 'LAB_PLATFORM' || terrain === 'LAB_PLATFORM2') {
      return { body: '#1c4a3c', cap: '#2f7a45', mark: GROVE.spore };
    }
    return { body: '#3f8f55', cap: '#d7ffe8', mark: GROVE.gold };
  }

  private drawTiles(level: LevelData, rows: Map<number, TileCell[]>, state: SimState): void {
    const halfW = this.physW / (2 * this.ppu) + 1.5;
    const halfH = this.physH / (2 * this.ppu) + 1.5;
    const minTx = Math.floor(this.camX - halfW);
    const maxTx = Math.ceil(this.camX + halfW);
    const minTy = Math.floor(this.camY - halfH);
    const maxTy = Math.ceil(this.camY + halfH);
    const ctx = this.ctx;
    const biome = state.currentBiome;

    for (let ty = minTy; ty <= maxTy; ty++) {
      const row = rows.get(ty);
      if (!row) continue;
      for (let i = 0; i < row.length; i++) {
        const cell = row[i];
        if (cell.tx < minTx || cell.tx > maxTx) continue;
        const x0 = this.toX(cell.tx);
        const x1 = this.toX(cell.tx + 1);
        const yTop = this.toY(cell.ty + 1);
        const yBot = this.toY(cell.ty);
        const tw = x1 - x0;
        const th = yBot - yTop;
        const exposed = (cell.mask & 1) === 0;
        const vary = Math.abs((cell.tx * 17 + cell.ty * 31) % 5);
        const bodyTone = ['#2a6b3e', '#347a48', '#2f7a45', '#3d8a52', '#245c38'][vary];
        const capTone = ['#c8f5d4', '#d7ffe8', '#b8ffd8', '#e7fff3', '#9ddeb0'][vary];

        if (cell.kind === 'ONE_WAY') {
          this.mossLip(x0, yTop + th * 0.15, tw, th * 0.28, capTone, cell.tx);
          continue;
        }

        const grad = ctx.createLinearGradient(x0, yTop, x0, yBot);
        grad.addColorStop(0, exposed ? capTone : bodyTone);
        grad.addColorStop(exposed ? 0.34 : 0.12, bodyTone);
        grad.addColorStop(0.62, '#1a4030');
        grad.addColorStop(1, '#0c2418');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(x0, yTop);
        ctx.lineTo(x1, yTop);
        ctx.lineTo(x1, yBot + 0.6);
        ctx.lineTo(x0, yBot + 0.6);
        ctx.closePath();
        ctx.fill();

        if (exposed) {
          this.mossLip(x0, yTop, tw, Math.max(8, th * 0.4), capTone, cell.tx + cell.ty);
          ctx.fillStyle = 'rgba(8, 24, 16, 0.45)';
          ctx.fillRect(x0, yTop + th * 0.34, tw, Math.max(2, th * 0.07));
          const deco = Math.abs((cell.tx * 5 + cell.ty * 11) % 13);
          if (deco === 0 && biome !== 'mines') {
            this.drawMushroom(x0 + tw * 0.55, yTop, tw);
          } else if (deco === 4 && biome !== 'mines') {
            drawFern(ctx, x0 + tw * 0.35, yTop + 2, Math.min(th * 1.6, this.ppu * 1.35), this.time + cell.tx);
          }
        }

        if (cell.kind === 'KRUNKED_ONLY' || cell.kind === 'FRED_ONLY') {
          ctx.strokeStyle = cell.kind === 'KRUNKED_ONLY' ? GROVE.pink : GROVE.emerald;
          ctx.lineWidth = Math.max(1.5, tw * 0.06);
          ctx.strokeRect(x0 + 1, yTop + 1, tw - 2, th - 2);
        }
        if (cell.terrain === 'ICE') {
          ctx.fillStyle = 'rgba(199, 239, 224, 0.35)';
          ctx.fillRect(x0, yTop, tw, th);
        }
      }
    }

    for (let i = 0; i < level.slopes.length; i++) {
      const sl = level.slopes[i];
      const x0 = this.toX(sl.x);
      const yBottom = this.toY(sl.y);
      const pw = sl.w * this.ppu;
      const ph = sl.h * this.ppu;
      if (x0 > this.physW + 20 || x0 + pw < -20 || yBottom < -20 || yBottom - ph > this.physH + 20) continue;
      const ink = this.tileInk(sl.terrain, biome);
      ctx.fillStyle = ink.body;
      ctx.beginPath();
      if (sl.dir === 'right') {
        ctx.moveTo(x0, yBottom);
        ctx.lineTo(x0 + pw, yBottom);
        ctx.lineTo(x0 + pw, yBottom - ph);
      } else {
        ctx.moveTo(x0, yBottom);
        ctx.lineTo(x0 + pw, yBottom);
        ctx.lineTo(x0, yBottom - ph);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink.cap;
      ctx.lineWidth = Math.max(2, this.ppu * 0.06);
      ctx.beginPath();
      if (sl.dir === 'right') {
        ctx.moveTo(x0, yBottom);
        ctx.lineTo(x0 + pw, yBottom - ph);
      } else {
        ctx.moveTo(x0 + pw, yBottom);
        ctx.lineTo(x0, yBottom - ph);
      }
      ctx.stroke();
    }
  }

  private drawDynamics(state: SimState, level: LevelData, alpha: number, glow: boolean): void {
    const ctx = this.ctx;
    const ppu = this.ppu;

    for (let i = 0; i < state.movablePlatforms.length; i++) {
      const m = state.movablePlatforms[i];
      const x = lerp(m.prevX, m.x, alpha);
      const y = lerp(m.prevY, m.y, alpha);
      this.slab(x, y, m.w, m.h, GROVE.mossDeep, GROVE.mint);
    }

    for (let i = 0; i < state.fallingBlocks.length; i++) {
      const b = state.fallingBlocks[i];
      if (b.state === 'crumbled') continue;
      const shake = b.state === 'shaking' ? Math.sin(this.time * 40) * 0.04 : 0;
      this.slab(b.x + shake, b.y, b.w, b.h, '#6d4c32', GROVE.amber);
    }

    for (let i = 0; i < state.swingPlatforms.length; i++) {
      const sp = state.swingPlatforms[i];
      const x = lerp(sp.prevX, sp.x, alpha);
      const y = lerp(sp.prevY, sp.y, alpha);
      ctx.strokeStyle = GROVE.mossDeep;
      ctx.lineWidth = Math.max(2, ppu * 0.04);
      ctx.beginPath();
      ctx.moveTo(this.toX(sp.pivotX), this.toY(sp.pivotY));
      ctx.lineTo(this.toX(x + sp.w * 0.5), this.toY(y + sp.h));
      ctx.stroke();
      this.slab(x, y, sp.w, sp.h, GROVE.emerald, GROVE.gold);
    }

    for (let i = 0; i < state.colorPlatforms.length; i++) {
      const cp = state.colorPlatforms[i];
      const col = cp.owner === 'krunked' ? GROVE.pink : GROVE.emerald;
      ctx.save();
      ctx.globalAlpha = cp.active ? 0.95 : 0.35;
      this.slab(cp.x, cp.y, cp.w, cp.h, col, GROVE.cream);
      ctx.restore();
      if (!cp.active) {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = col;
        ctx.strokeRect(this.toX(cp.x), this.toY(cp.y + cp.h), cp.w * ppu, cp.h * ppu);
        ctx.restore();
      }
    }

    for (let i = 0; i < state.buttons.length; i++) {
      const b = state.buttons[i];
      const y = b.y + (b.pressed ? 0.08 : 0);
      ctx.fillStyle = b.pressed ? GROVE.gold : GROVE.spore;
      ctx.beginPath();
      ctx.arc(this.toX(b.x + b.w * 0.5), this.toY(y + b.h * 0.5), ppu * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < state.lasers.length; i++) {
      const l = state.lasers[i];
      if (!l.active) continue;
      ctx.save();
      ctx.strokeStyle = GROVE.pink;
      ctx.globalAlpha = 0.35 + Math.sin(this.time * 8) * 0.1;
      ctx.lineWidth = ppu * 0.12;
      ctx.beginPath();
      ctx.moveTo(this.toX(l.x1), this.toY(l.y1));
      ctx.lineTo(this.toX(l.x2), this.toY(l.y2));
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = ppu * 0.03;
      ctx.strokeStyle = GROVE.cream;
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < state.tronchos.length; i++) {
      const tr = state.tronchos[i];
      const x = lerp(tr.prevX, tr.x, alpha);
      const y = lerp(tr.prevY, tr.y, alpha);
      this.slab(x, y, tr.w, tr.h, GROVE.amberDeep, GROVE.gold);
    }

    for (let i = 0; i < state.circuits.length; i++) {
      const c = state.circuits[i];
      if (c.nodes.length < 2) continue;
      ctx.strokeStyle = c.powered ? GROVE.spore : 'rgba(94,175,98,0.35)';
      ctx.lineWidth = c.powered ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(this.toX(c.nodes[0].x), this.toY(c.nodes[0].y));
      for (let n = 1; n < c.nodes.length; n++) ctx.lineTo(this.toX(c.nodes[n].x), this.toY(c.nodes[n].y));
      ctx.stroke();
    }

    for (let i = 0; i < state.collectibles.length; i++) {
      const c = state.collectibles[i];
      if (c.collected) continue;
      const bob = Math.sin(this.time * 2.2 + c.x) * 0.12;
      const sx = this.toX(c.x);
      const sy = this.toY(c.y + bob);
      if (sx < -40 || sx > this.physW + 40 || sy < -40 || sy > this.physH + 40) continue;
      const orb = ctx.createRadialGradient(sx, sy, 1, sx, sy, ppu * 0.28);
      orb.addColorStop(0, '#fff6df');
      orb.addColorStop(1, c.kind === 'seal' ? GROVE.spore : GROVE.amber);
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(sx, sy, ppu * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < level.signs.length; i++) {
      const s = level.signs[i];
      const sx = this.toX(s.x);
      const sy = this.toY(s.y);
      if (sx < -30 || sx > this.physW + 30 || sy < -40 || sy > this.physH + 40) continue;
      ctx.strokeStyle = GROVE.amberDeep;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - ppu * 0.7);
      ctx.stroke();
      ctx.fillStyle = GROVE.gold;
      ctx.beginPath();
      ctx.arc(sx, sy - ppu * 0.82, ppu * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.checkpoint.placed) {
      const fx = this.toX(state.checkpoint.x);
      const fy = this.toY(state.checkpoint.y);
      ctx.strokeStyle = GROVE.spore;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy - ppu * 1.1);
      ctx.stroke();
      ctx.fillStyle = GROVE.pink;
      ctx.beginPath();
      ctx.moveTo(fx, fy - ppu * 1.1);
      ctx.lineTo(fx + ppu * 0.45, fy - ppu * 0.9);
      ctx.lineTo(fx, fy - ppu * 0.7);
      ctx.fill();
    }

    if (state.windPhase === 'active' || state.windPhase === 'telegraph') {
      ctx.save();
      ctx.globalAlpha = state.windPhase === 'active' ? 0.35 : 0.18;
      ctx.strokeStyle = GROVE.mint;
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const y = this.physH * (0.2 + i * 0.14);
        const x0 = ((this.time * 90 * state.windDir + i * 160) % (this.physW + 120)) - 60;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x0 + 70 * state.windDir, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (state.boss.active && level.bossArena) {
      const a = level.bossArena;
      const cx = this.toX((a.minX + a.maxX) * 0.5);
      const cy = this.toY((a.minY + a.maxY) * 0.5);
      const bossR = ppu * (state.boss.defeated ? 1.1 : 1.8);
      const bossGlow = ctx.createRadialGradient(cx, cy, bossR * 0.2, cx, cy, bossR);
      bossGlow.addColorStop(0, state.boss.defeated ? 'rgba(232, 201, 122, 0.45)' : 'rgba(244, 183, 198, 0.4)');
      bossGlow.addColorStop(1, 'rgba(244, 183, 198, 0)');
      ctx.fillStyle = bossGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, bossR, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < state.boss.chains.length; i++) {
        const ch = state.boss.chains[i];
        ctx.fillStyle = ch.broken ? GROVE.moss : GROVE.amber;
        ctx.globalAlpha = ch.broken ? 0.35 : 0.9;
        ctx.beginPath();
        ctx.arc(this.toX(ch.x), this.toY(ch.y), ppu * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    const near = this.nearestSign(state, level);
    if (near) this.drawSignCard(near.title, near.text);

    void glow;
  }

  private slab(x: number, y: number, w: number, h: number, body: string, cap: string): void {
    const x0 = this.toX(x);
    const y0 = this.toY(y + h);
    const pw = w * this.ppu;
    const ph = h * this.ppu;
    if (x0 > this.physW + 30 || x0 + pw < -30 || y0 > this.physH + 30 || y0 + ph < -30) return;
    const ctx = this.ctx;
    ctx.fillStyle = body;
    const r = Math.min(pw, ph) * 0.25;
    ctx.beginPath();
    ctx.moveTo(x0 + r, y0);
    ctx.arcTo(x0 + pw, y0, x0 + pw, y0 + ph, r);
    ctx.arcTo(x0 + pw, y0 + ph, x0, y0 + ph, r);
    ctx.arcTo(x0, y0 + ph, x0, y0, r);
    ctx.arcTo(x0, y0, x0 + pw, y0, r);
    ctx.fill();
    ctx.fillStyle = cap;
    ctx.fillRect(x0, y0, pw, Math.max(2, ph * 0.22));
  }

  private nearestSign(state: SimState, level: LevelData): { title: string; text: string } | null {
    let best = 1.7;
    let found: { title: string; text: string } | null = null;
    const pts = [
      { x: state.p1.x, y: state.p1.y },
      { x: state.jeff.active ? state.jeff.x : state.p2.x, y: state.jeff.active ? state.jeff.y : state.p2.y },
    ];
    for (let i = 0; i < level.signs.length; i++) {
      const s = level.signs[i];
      for (let p = 0; p < pts.length; p++) {
        const d = Math.hypot(pts[p].x - s.x, pts[p].y - s.y);
        if (d < best) {
          best = d;
          found = s;
        }
      }
    }
    return found;
  }

  private drawSignCard(title: string, text: string): void {
    const ctx = this.ctx;
    const pad = 14 * this.dpr;
    const maxW = Math.min(this.physW * 0.7, 420 * this.dpr);
    ctx.save();
    ctx.font = `600 ${Math.round(15 * this.dpr)}px Outfit, sans-serif`;
    const words = text.split(' ');
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const trial = line ? `${line} ${word}` : word;
      if (ctx.measureText(trial).width > maxW - pad * 2) {
        if (line) lines.push(line);
        line = word;
      } else line = trial;
    }
    if (line) lines.push(line);
    const titleH = 22 * this.dpr;
    const lineH = 18 * this.dpr;
    const boxH = pad * 2 + titleH + lines.length * lineH;
    const boxW = maxW;
    const x = (this.physW - boxW) / 2;
    const y = this.portraitPhone ? 86 * this.dpr : this.physH - boxH - 28 * this.dpr;
    ctx.fillStyle = 'rgba(12, 36, 24, 0.82)';
    ctx.beginPath();
    const r = 16 * this.dpr;
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + boxW, y, x + boxW, y + boxH, r);
    ctx.arcTo(x + boxW, y + boxH, x, y + boxH, r);
    ctx.arcTo(x, y + boxH, x, y, r);
    ctx.arcTo(x, y, x + boxW, y, r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 201, 122, 0.7)';
    ctx.lineWidth = 1.5 * this.dpr;
    ctx.stroke();
    ctx.fillStyle = GROVE.gold;
    ctx.font = `700 ${Math.round(14 * this.dpr)}px Syne, Outfit, sans-serif`;
    ctx.fillText(title.toUpperCase(), x + pad, y + pad + 12 * this.dpr);
    ctx.fillStyle = GROVE.cream;
    ctx.font = `500 ${Math.round(13 * this.dpr)}px Outfit, sans-serif`;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x + pad, y + pad + titleH + i * lineH + 8 * this.dpr);
    }
    ctx.restore();
  }

  private drawActors(state: SimState, skins: SaveData['skins'], alpha: number, glow: boolean): void {
    const p1x = lerp(state.p1.prevX, state.p1.x, alpha);
    const p1y = lerp(state.p1.prevY, state.p1.y, alpha);
    const p2x = state.jeff.active ? lerp(state.jeff.prevX, state.jeff.x, alpha) : lerp(state.p2.prevX, state.p2.x, alpha);
    const p2y = state.jeff.active ? lerp(state.jeff.prevY, state.jeff.y, alpha) : lerp(state.p2.prevY, state.p2.y, alpha);

    const nodes = state.rope.nodes;
    const count = Math.min(nodes.length, this.ropeX.length);
    for (let i = 0; i < count; i++) {
      this.ropeX[i] = this.toX(lerp(nodes[i].prevX, nodes[i].x, alpha));
      this.ropeY[i] = this.toY(lerp(nodes[i].prevY, nodes[i].y, alpha));
    }
    drawRope(this.ctx, this.ropeX, this.ropeY, count, state.rope.taut || state.rope.tension > 0.65, skins.rope, this.time, this.ppu, glow);

    const drawOne = (p: SimState['p1'], skin: string) => {
      const wx = lerp(p.prevX, p.x, alpha);
      const wy = lerp(p.prevY, p.y, alpha);
      const n = Math.min(p.scarfNodes.length, 8);
      for (let i = 0; i < n; i++) {
        this.scarfX[i] = this.toX(p.scarfNodes[i].x);
        this.scarfY[i] = this.toY(p.scarfNodes[i].y);
      }
      drawPenguin(this.ctx, {
        x: this.toX(wx),
        y: this.toY(wy),
        ppu: this.ppu,
        time: this.time + (p.id === 'p2' ? 0.4 : 0),
        facing: p.action === 'Grab' && p.wallSide !== 0 ? p.wallSide : p.facing,
        action: p.action,
        swingDeg: p.swingAngleDeg,
        grabTint: p.grabRedTint,
        who: p.id,
        skin,
        glow,
        scarfX: this.scarfX,
        scarfY: this.scarfY,
        scarfCount: n,
      });
      if (p.action === 'Grab' && p.grabMaxStamina > 0) {
        drawStamina(
          this.ctx,
          this.toX(wx) + p.facing * this.ppu * 0.55,
          this.toY(wy),
          p.grabStamina / p.grabMaxStamina,
          this.ppu,
        );
      }
    };

    if (state.jeff.active) {
      drawJeff(this.ctx, this.toX(p2x), this.toY(p2y), this.ppu, this.time, skins.jeff);
    } else {
      drawOne(state.p2, skins.p2);
    }
    drawOne(state.p1, skins.p1);

    this.edgeHint(state.p1.id === 'p1' ? p2x : p1x, state.jeff.active ? p2y : p2y, state.jeff.active ? 'JEFF' : 'N-FRED');
    if (!this.onScreen(p1x, p1y)) this.edgeHint(p1x, p1y, 'IMPULSE');
  }

  private drawPickupMotif(dt: number): void {
    if (this.pickups.length === 0) return;
    const ctx = this.ctx;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }
      const a = p.life / 0.85;
      seedOfLife(ctx, this.toX(p.x), this.toY(p.y), this.ppu * (0.35 + (1 - a) * 0.45), GROVE.gold, a * 0.85, this.time * 0.4);
    }
  }

  private onScreen(wx: number, wy: number): boolean {
    const x = this.toX(wx);
    const y = this.toY(wy);
    return x > 0 && y > 0 && x < this.physW && y < this.physH;
  }

  private edgeHint(wx: number, wy: number, label: string): void {
    if (this.onScreen(wx, wy)) return;
    const x = clamp(this.toX(wx), 24 * this.dpr, this.physW - 24 * this.dpr);
    const y = clamp(this.toY(wy), 24 * this.dpr, this.physH - 24 * this.dpr);
    this.ctx.fillStyle = label === 'IMPULSE' ? GROVE.pink : GROVE.emerald;
    this.ctx.beginPath();
    this.ctx.arc(x, y, 7 * this.dpr, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private drawMotes(dt: number): void {
    const ctx = this.ctx;
    for (let i = this.motes.length - 1; i >= 0; i--) {
      const m = this.motes[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.motes.splice(i, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.vy += (m.kind === 'leaf' ? -0.3 : 0.2) * dt;
      const a = m.life / m.max;
      const sx = this.toX(m.x);
      const sy = this.toY(m.y);
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = m.color;
      ctx.beginPath();
      if (m.kind === 'spore') {
        ctx.globalAlpha = a * 0.28;
        ctx.arc(sx, sy, this.ppu * m.size * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.4, this.ppu * m.size * 0.7), 0, Math.PI * 2);
      } else if (m.kind === 'leaf') {
        ctx.ellipse(sx, sy, this.ppu * m.size, this.ppu * m.size * 0.45, m.life * 4, 0, Math.PI * 2);
      } else {
        ctx.arc(sx, sy, this.ppu * m.size * (0.6 + a), 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private ambientSpores(state: SimState, dt: number, glow: boolean): void {
    this.sporeAcc += dt;
    if (this.sporeAcc < (this.compact ? 0.09 : 0.05)) return;
    this.sporeAcc = 0;
    const burstN = glow ? 2 : 1;
    for (let i = 0; i < burstN; i++) {
      const x = this.camX + ((this.groveHash(Math.floor(this.time * 10) + i * 19) % 200) - 100) * 0.08;
      const y = this.camY + ((this.groveHash(i * 13 + 4) % 160) - 80) * 0.06;
      this.motes.push({
        x,
        y,
        vx: Math.sin(this.time + i) * 0.25,
        vy: 0.2 + (i % 2) * 0.15,
        life: 2.8,
        max: 2.8,
        size: 0.055,
        color: state.currentBiome === 'summit' ? GROVE.pink : i % 2 ? GROVE.amber : GROVE.spore,
        kind: 'spore',
      });
    }
  }

  private drawDarkness(state: SimState, alpha: number): void {
    const ctx = this.ctx;
    const a = state.camera.darknessAlpha;
    ctx.save();
    ctx.fillStyle = `rgba(4, 16, 12, ${0.78 * a})`;
    ctx.fillRect(0, 0, this.physW, this.physH);
    ctx.globalCompositeOperation = 'destination-out';
    const punch = (wx: number, wy: number) => {
      const x = this.toX(wx);
      const y = this.toY(wy);
      const r = this.ppu * 5.2;
      const g = ctx.createRadialGradient(x, y, this.ppu * 0.4, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    punch(lerp(state.p1.prevX, state.p1.x, alpha), lerp(state.p1.prevY, state.p1.y, alpha));
    if (!state.jeff.active) {
      punch(lerp(state.p2.prevX, state.p2.x, alpha), lerp(state.p2.prevY, state.p2.y, alpha));
    }
    ctx.restore();
  }

  private drawVignette(glow: boolean): void {
    const ctx = this.ctx;
    const g = ctx.createRadialGradient(
      this.physW * 0.5,
      this.physH * 0.45,
      Math.min(this.physW, this.physH) * 0.25,
      this.physW * 0.5,
      this.physH * 0.5,
      Math.max(this.physW, this.physH) * 0.72,
    );
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, glow ? 'rgba(7,20,15,0.45)' : 'rgba(7,20,15,0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.physW, this.physH);
  }

  private drawHud(state: SimState, settings: RenderSettings, fps?: number): void {
    const ctx = this.ctx;
    const d = this.dpr;
    const top = this.portraitPhone
      ? Math.round(58 * d)
      : this.compact
        ? Math.round(58 * d)
        : Math.round(14 * d);
    const alt = `${Math.max(0, Math.round(state.altitude))}m`;
    ctx.save();
    ctx.font = `700 ${Math.round(22 * d)}px Syne, Outfit, sans-serif`;
    const pad = 12 * d;
    const tw = ctx.measureText(alt).width;
    this.pill(16 * d, top, tw + pad * 2, 36 * d);
    ctx.font = `700 ${Math.round(22 * d)}px Outfit, Syne, sans-serif`;
    ctx.fillStyle = GROVE.cream;
    ctx.fillText(alt, 16 * d + pad, top + 25 * d);
    ctx.font = `600 ${Math.round(11 * d)}px Outfit, sans-serif`;
    ctx.fillStyle = GROVE.gold;
    const biome = (state.currentBiome || 'grove').toUpperCase();
    ctx.fillText(biome, 18 * d, top + 52 * d);

    const time = formatTime(state.elapsedSec);
    ctx.font = `700 ${Math.round(16 * d)}px Outfit, sans-serif`;
    const timeW = ctx.measureText(time).width;
    this.pill(this.physW - timeW - pad * 2 - 16 * d, top, timeW + pad * 2, 32 * d);
    ctx.font = `700 ${Math.round(16 * d)}px Outfit, sans-serif`;
    ctx.fillStyle = GROVE.cream;
    ctx.fillText(time, this.physW - timeW - pad - 16 * d, top + 22 * d);

    if (settings.showFps && typeof fps === 'number') {
      ctx.font = `600 ${Math.round(11 * d)}px Outfit, sans-serif`;
      ctx.fillStyle = GROVE.spore;
      ctx.fillText(`${Math.round(fps)} FPS`, this.physW - 80 * d, 62 * d);
    }

    if (this.chain > 1 && this.chainT > 0) {
      const label = `IMPULSE  ×${this.chain}`;
      ctx.font = `700 ${Math.round(18 * d)}px Syne, Outfit, sans-serif`;
      const lw = ctx.measureText(label).width;
      const x = (this.physW - lw) / 2 - pad;
      this.pill(x, 18 * d, lw + pad * 2, 34 * d);
      ctx.fillStyle = GROVE.amber;
      ctx.fillText(label, x + pad, 18 * d + 23 * d);
    }

    if (this.toastT > 0 && this.toast) {
      ctx.globalAlpha = this.toastT < 0.4 ? this.toastT / 0.4 : 1;
      ctx.font = `700 ${Math.round(16 * d)}px Syne, Outfit, sans-serif`;
      const sw = ctx.measureText(this.toast).width;
      const x = (this.physW - sw) / 2 - pad;
      const y = this.chain > 1 ? 60 * d : 20 * d;
      this.pill(x, y, sw + pad * 2, 32 * d);
      ctx.fillStyle = this.toastColor;
      ctx.fillText(this.toast, x + pad, y + 22 * d);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  private pill(x: number, y: number, w: number, h: number): void {
    const ctx = this.ctx;
    const r = h * 0.45;
    ctx.fillStyle = 'rgba(12, 36, 24, 0.72)';
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 201, 122, 0.45)';
    ctx.lineWidth = Math.max(1, this.dpr);
    ctx.stroke();
  }
}

function formatTime(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const t = Math.floor((safe - Math.floor(safe)) * 10);
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}.${t}`;
}
