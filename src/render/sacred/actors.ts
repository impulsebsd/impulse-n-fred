// Vector characters for Impulse (p1) and N-Fred (p2).
// Proportions follow the golden ratio; markings are spirals, seeds, and vesica.

import type { CoopSkinId, RopeSkinId } from '../../contracts';
import {
  GROVE,
  PHI,
  goldenSpiral,
  phyllotaxis,
  seedOfLife,
  vesica,
} from './geometry';

export interface SkinLook {
  bodyHi: string;
  bodyLo: string;
  belly: string;
  scarf: string;
  scarfDeep: string;
  glow: string;
  beak: string;
  motif: 'spiral' | 'seed' | 'vesica' | 'phyllotaxis' | 'hex' | 'scales';
  hat: boolean;
  ears: boolean;
  cape: boolean;
  square: boolean;
}

const IMPULSE_BASE: SkinLook = {
  bodyHi: '#fff1ea',
  bodyLo: '#e7a090',
  belly: '#fffaf4',
  scarf: GROVE.pink,
  scarfDeep: GROVE.pinkDeep,
  glow: GROVE.amber,
  beak: GROVE.amber,
  motif: 'spiral',
  hat: false,
  ears: false,
  cape: false,
  square: false,
};

const NFRED_BASE: SkinLook = {
  bodyHi: '#f3fff6',
  bodyLo: '#7dcea0',
  belly: '#f7fff8',
  scarf: GROVE.emerald,
  scarfDeep: '#146046',
  glow: GROVE.spore,
  beak: GROVE.amber,
  motif: 'seed',
  hat: false,
  ears: false,
  cape: false,
  square: false,
};

export function skinLook(id: CoopSkinId | string, who: 'p1' | 'p2'): SkinLook {
  const impulse = who === 'p1';
  const base: SkinLook = { ...(impulse ? IMPULSE_BASE : NFRED_BASE) };
  switch (id) {
    case 'Knight':
      return { ...base, scarf: GROVE.gold, scarfDeep: GROVE.amberDeep, motif: 'vesica', bodyLo: impulse ? '#d7c4a2' : '#b7d7c4' };
    case 'Robot':
      return { ...base, motif: 'hex', glow: GROVE.spore, scarf: GROVE.spore, bodyLo: '#8fd0b0', bodyHi: '#e7fff3' };
    case 'Pot':
      return { ...base, bodyHi: '#f6e2c4', bodyLo: GROVE.amberDeep, belly: '#f8d7a8', motif: 'spiral' };
    case 'Skeleton':
      return { ...base, bodyHi: GROVE.cream, bodyLo: '#d9d0c2', belly: '#fff', motif: 'vesica' };
    case 'Bread':
      return { ...base, bodyHi: '#f6d7a2', bodyLo: GROVE.amberDeep, belly: '#f8e7c4', motif: 'phyllotaxis' };
    case 'Inverted':
      return skinLook('Default', impulse ? 'p2' : 'p1');
    case 'Fish':
      return { ...base, motif: 'scales', scarf: '#7dcea0', bodyLo: impulse ? '#9dcec0' : '#5eaf8a' };
    case 'Box':
      return { ...base, square: true, motif: 'vesica' };
    case 'Fruit':
      return { ...base, bodyLo: GROVE.pinkDeep, bodyHi: '#ffe4ea', scarf: GROVE.pink, motif: 'seed' };
    case 'Animals':
      return { ...base, ears: true, motif: 'phyllotaxis' };
    case 'SuperHero':
      return { ...base, cape: true, scarf: impulse ? GROVE.amber : GROVE.emerald };
    case 'Christmas':
      return { ...base, scarf: '#146046', scarfDeep: GROVE.amberDeep, motif: 'phyllotaxis', glow: GROVE.gold };
    case 'Detective':
      return { ...base, hat: true, motif: 'spiral', scarf: GROVE.amberDeep };
    case 'Halloween':
      return { ...base, bodyLo: '#c46b7a', glow: GROVE.amber, motif: 'vesica', belly: '#f8e4c8' };
    case 'Nuclear':
      return { ...base, glow: '#eafff2', motif: 'hex', scarf: GROVE.spore, bodyHi: '#f3fff6' };
    default:
      return base;
  }
}

export function ropeInk(id: RopeSkinId | string, taut: boolean): { outer: string; inner: string } {
  if (taut) return { outer: GROVE.amber, inner: '#fff6df' };
  switch (id) {
    case 'Fish':
      return { outer: '#3f8f78', inner: GROVE.mint };
    case 'Knight':
    case 'Super':
      return { outer: GROVE.amberDeep, inner: GROVE.gold };
    case 'Robot':
      return { outer: '#1f6b52', inner: GROVE.spore };
    case 'Fruit':
      return { outer: GROVE.pinkDeep, inner: GROVE.pink };
    case 'Inverted':
      return { outer: GROVE.pinkDeep, inner: GROVE.mint };
    default:
      return { outer: GROVE.mossDeep, inner: GROVE.glow };
  }
}

export function drawRope(
  ctx: CanvasRenderingContext2D,
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  count: number,
  taut: boolean,
  skin: string,
  time: number,
  ppu: number,
  glow: boolean,
): void {
  if (count < 2) return;
  const ink = ropeInk(skin, taut);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const stroke = () => {
    ctx.beginPath();
    ctx.moveTo(xs[0], ys[0]);
    for (let i = 1; i < count - 1; i++) {
      const mx = (xs[i] + xs[i + 1]) * 0.5;
      const my = (ys[i] + ys[i + 1]) * 0.5;
      ctx.quadraticCurveTo(xs[i], ys[i], mx, my);
    }
    ctx.lineTo(xs[count - 1], ys[count - 1]);
    ctx.stroke();
  };
  ctx.strokeStyle = 'rgba(16, 36, 26, 0.35)';
  ctx.lineWidth = ppu * 0.16;
  stroke();
  ctx.strokeStyle = ink.outer;
  ctx.lineWidth = ppu * 0.1;
  stroke();
  ctx.strokeStyle = ink.inner;
  ctx.globalAlpha = taut ? 0.95 : 0.75;
  ctx.lineWidth = ppu * 0.035;
  stroke();
  if (glow && taut) {
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = GROVE.pink;
    ctx.lineWidth = ppu * 0.22;
    stroke();
  }
  ctx.globalAlpha = 1;
  const step = Math.max(3, Math.floor(count / 7));
  for (let i = step; i < count - 1; i += step) {
    const r = ppu * (0.06 + (taut ? 0.03 : 0));
    vesica(ctx, xs[i], ys[i], r, time * 0.4 + i, taut ? GROVE.gold : GROVE.mint, taut ? 0.9 : 0.55);
  }
  ctx.restore();
}

export interface PenguinDraw {
  x: number;
  y: number;
  ppu: number;
  time: number;
  facing: number;
  action: string;
  swingDeg: number;
  grabTint: number;
  who: 'p1' | 'p2';
  skin: string;
  glow: boolean;
  scarfX: ArrayLike<number>;
  scarfY: ArrayLike<number>;
  scarfCount: number;
}

export function drawPenguin(ctx: CanvasRenderingContext2D, d: PenguinDraw): void {
  const look = skinLook(d.skin, d.who);
  // ~1.6× the previous on-screen size so the pair reads on a phone.
  const h = d.ppu * 1.92;
  const w = h / PHI;
  ctx.save();
  ctx.translate(d.x, d.y - d.ppu * 0.28);

  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = GROVE.ink;
  ctx.beginPath();
  ctx.ellipse(0, h * 0.42, w * 0.55, h * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (d.scarfCount > 1) {
    ctx.save();
    ctx.strokeStyle = look.scarf;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(3, d.ppu * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.12);
    const originY = d.y - d.ppu * 0.28;
    for (let i = 0; i < d.scarfCount; i++) {
      ctx.lineTo(d.scarfX[i] - d.x, d.scarfY[i] - originY);
    }
    ctx.stroke();
    ctx.strokeStyle = look.scarfDeep;
    ctx.lineWidth = Math.max(1.5, d.ppu * 0.04);
    ctx.stroke();
    ctx.restore();
  }

  if (d.action === 'Swing' && Math.abs(d.swingDeg) > 0.5) {
    ctx.rotate((-d.swingDeg * Math.PI) / 180);
  }
  ctx.scale(d.facing < 0 ? -1 : 1, 1);

  let sx = 1;
  let sy = 1;
  if (d.action === 'Jump') {
    sx = 0.9;
    sy = 1.12;
  } else if (d.action === 'Fall' || d.action === 'FallHard') {
    sx = 1.05;
    sy = 0.92;
  } else if (d.action === 'LandHard') {
    sx = 1.16;
    sy = 0.76;
  } else if (d.action === 'Anchor' || d.action === 'Grab') {
    sx = 1.06;
    sy = 0.88;
  } else if (d.action === 'Walk') {
    sy = 1 + Math.sin(d.time * 12) * 0.035;
  } else if (d.action === 'Clap') {
    sx = 1 + Math.sin(d.time * 18) * 0.04;
  }
  ctx.scale(sx, sy);

  if (look.cape) {
    ctx.fillStyle = look.scarfDeep;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(-w * 0.15, -h * 0.05);
    ctx.quadraticCurveTo(-w * 0.85, h * 0.05, -w * 0.55, h * 0.48);
    ctx.quadraticCurveTo(-w * 0.2, h * 0.15, w * 0.05, -h * 0.02);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = 'rgba(16, 36, 26, 0.28)';
  ctx.beginPath();
  if (look.square) {
    roundSoft(ctx, -w * 0.5, -h * 0.62, w, h * 0.95, w * 0.2);
  } else {
    ctx.ellipse(0, -h * 0.08, w * 0.52, h * 0.5, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  const body = ctx.createRadialGradient(-w * 0.15, -h * 0.28, h * 0.05, 0, -h * 0.05, h * 0.62);
  body.addColorStop(0, look.bodyHi);
  body.addColorStop(0.55, look.belly);
  body.addColorStop(1, look.bodyLo);
  ctx.fillStyle = body;
  ctx.beginPath();
  if (look.square) {
    roundSoft(ctx, -w * 0.48, -h * 0.6, w * 0.96, h * 0.9, w * 0.22);
  } else {
    ctx.ellipse(0, -h * 0.1, w * 0.48, h * 0.48, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // Rim light along the crown so the body separates from the grove.
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 246, 230, 0.72)';
  ctx.lineWidth = Math.max(2, w * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-w * 0.02, -h * 0.18, w * 0.4, -2.55, -0.35);
  ctx.stroke();
  ctx.strokeStyle = look.glow;
  ctx.globalAlpha = d.glow ? 0.55 : 0.28;
  ctx.lineWidth = Math.max(1.5, w * 0.04);
  ctx.beginPath();
  ctx.arc(-w * 0.02, -h * 0.18, w * 0.46, -2.4, -0.55);
  ctx.stroke();
  ctx.restore();

  if (d.grabTint > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.45, d.grabTint * 0.5);
    ctx.fillStyle = GROVE.pinkDeep;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.1, w * 0.48, h * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = look.belly;
  ctx.beginPath();
  ctx.ellipse(w * 0.02, -h * 0.02, w * 0.28, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  drawMotif(ctx, look, w, h, d.time, d.glow);

  ctx.fillStyle = look.scarf;
  ctx.beginPath();
  ctx.ellipse(0.02 * w, -h * 0.16, w * 0.46, h * 0.09, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.scarfDeep;
  ctx.beginPath();
  ctx.moveTo(w * 0.05, -h * 0.14);
  ctx.quadraticCurveTo(w * 0.34, -h * 0.02, w * 0.12, h * 0.08);
  ctx.quadraticCurveTo(w * 0.02, -h * 0.04, w * 0.05, -h * 0.14);
  ctx.fill();

  if (look.ears) {
    ctx.fillStyle = look.bodyLo;
    ctx.beginPath();
    ctx.ellipse(-w * 0.28, -h * 0.58, w * 0.12, h * 0.14, -0.4, 0, Math.PI * 2);
    ctx.ellipse(w * 0.22, -h * 0.6, w * 0.12, h * 0.14, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const wingSwing = d.action === 'Walk' || d.action === 'Clap' ? Math.sin(d.time * (d.action === 'Clap' ? 16 : 10)) * 0.4 : 0.15;
  ctx.save();
  ctx.translate(-w * 0.32, -h * 0.05);
  ctx.rotate(-0.4 + wingSwing);
  ctx.fillStyle = look.bodyLo;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.16, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = look.beak;
  ctx.beginPath();
  ctx.moveTo(w * 0.22, -h * 0.26);
  ctx.quadraticCurveTo(w * 0.72, -h * 0.2, w * 0.28, -h * 0.12);
  ctx.quadraticCurveTo(w * 0.4, -h * 0.16, w * 0.22, -h * 0.26);
  ctx.fill();
  ctx.fillStyle = '#c47a32';
  ctx.beginPath();
  ctx.moveTo(w * 0.26, -h * 0.16);
  ctx.quadraticCurveTo(w * 0.58, -h * 0.12, w * 0.3, -h * 0.08);
  ctx.quadraticCurveTo(w * 0.34, -h * 0.13, w * 0.26, -h * 0.16);
  ctx.fill();

  const blink = Math.sin(d.time * 0.7 + (d.who === 'p1' ? 0 : 1.3)) > 0.97;
  ctx.fillStyle = '#1a2430';
  ctx.beginPath();
  ctx.ellipse(w * 0.14, -h * 0.3, w * 0.13, blink ? w * 0.02 : w * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GROVE.cream;
  ctx.beginPath();
  ctx.ellipse(w * 0.14, -h * 0.3, w * 0.11, blink ? w * 0.015 : w * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!blink) {
    ctx.fillStyle = GROVE.ink;
    ctx.beginPath();
    ctx.arc(w * 0.17, -h * 0.29, w * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w * 0.19, -h * 0.32, w * 0.022, 0, Math.PI * 2);
    ctx.arc(w * 0.145, -h * 0.27, w * 0.012, 0, Math.PI * 2);
    ctx.fill();
    if (d.glow) {
      ctx.fillStyle = look.glow;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(w * 0.2, -h * 0.33, w * 0.028, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  ctx.fillStyle = look.beak;
  ctx.beginPath();
  ctx.ellipse(-w * 0.12, h * 0.34, w * 0.1, h * 0.045, 0.2, 0, Math.PI * 2);
  ctx.ellipse(w * 0.14, h * 0.34, w * 0.1, h * 0.045, -0.2, 0, Math.PI * 2);
  ctx.fill();

  if (look.hat) {
    ctx.fillStyle = GROVE.ink;
    ctx.fillRect(-w * 0.42, -h * 0.5, w * 0.84, h * 0.035);
    ctx.fillStyle = GROVE.amberDeep;
    roundSoft(ctx, -w * 0.22, -h * 0.72, w * 0.44, h * 0.24, 4);
    ctx.fill();
  }

  if (d.action === 'Grab') {
    const ratio = 1;
    void ratio;
  }

  ctx.restore();
}

function drawMotif(
  ctx: CanvasRenderingContext2D,
  look: SkinLook,
  w: number,
  h: number,
  time: number,
  glow: boolean,
): void {
  const cx = w * 0.02;
  const cy = -h * 0.02;
  const r = w * 0.16;
  const alpha = glow ? 0.9 : 0.65;
  switch (look.motif) {
    case 'spiral':
      goldenSpiral(ctx, cx, cy, r * 1.3, 5, look.scarfDeep, alpha, time * 0.15, 1.25);
      break;
    case 'seed':
      seedOfLife(ctx, cx, cy, r * 0.55, look.scarf, alpha, time * 0.1);
      break;
    case 'vesica':
      vesica(ctx, cx, cy, r * 0.7, time * 0.2, look.glow, alpha);
      break;
    case 'phyllotaxis':
      phyllotaxis(ctx, cx, cy, 28, r * 0.09, look.scarf, look.glow, alpha, time * 0.2);
      break;
    case 'hex': {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = look.glow;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + time * 0.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'scales':
      ctx.save();
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = look.scarfDeep;
      ctx.lineWidth = 1;
      for (let row = -1; row <= 1; row++) {
        for (let col = -1; col <= 1; col++) {
          ctx.beginPath();
          ctx.arc(cx + col * r * 0.55, cy + row * r * 0.4, r * 0.28, Math.PI, 0);
          ctx.stroke();
        }
      }
      ctx.restore();
      break;
    default:
      break;
  }
}

function roundSoft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawJeff(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ppu: number,
  time: number,
  skin: string,
): void {
  const s = ppu * 0.72;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(16,36,26,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.42, s * 0.5, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(-s * 0.2, -s * 0.2, s * 0.1, 0, 0, s * 0.7);
  g.addColorStop(0, '#f3e2c4');
  g.addColorStop(0.6, '#c4a574');
  g.addColorStop(1, '#6b4a32');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.48, s * 0.4, time * 0.05, 0, Math.PI * 2);
  ctx.fill();
  if (skin === 'Bowling') {
    ctx.fillStyle = GROVE.ink;
    ctx.beginPath();
    ctx.arc(-s * 0.08, -s * 0.05, s * 0.07, 0, Math.PI * 2);
    ctx.arc(s * 0.08, -s * 0.02, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'Scuba') {
    ctx.strokeStyle = GROVE.spore;
    ctx.lineWidth = 2;
    ctx.strokeRect(-s * 0.2, -s * 0.15, s * 0.4, s * 0.2);
  } else {
    goldenSpiral(ctx, 0, 0, s * 0.36, 4, GROVE.mossDeep, 0.8, 0.4, 1.2);
  }
  ctx.fillStyle = GROVE.moss;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(s * 0.18, s * 0.12, s * 0.12, s * 0.06, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStamina(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ratio: number,
  ppu: number,
): void {
  const h = ppu * 0.7;
  const w = Math.max(4, ppu * 0.06);
  ctx.save();
  ctx.fillStyle = 'rgba(16,36,26,0.45)';
  ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = ratio > 0.45 ? GROVE.emerald : ratio > 0.2 ? GROVE.amber : GROVE.pinkDeep;
  const fill = h * Math.max(0, Math.min(1, ratio));
  ctx.fillRect(x, y - fill, w, fill);
  ctx.restore();
}
