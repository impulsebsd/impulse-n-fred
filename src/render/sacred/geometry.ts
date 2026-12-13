// Organic sacred geometry for Impulse N-Fred.
// Golden angle, golden spiral, Seed of Life, and vesica piscis — drawn as vectors.

export const PHI = (1 + Math.sqrt(5)) / 2;
export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export const GROVE = {
  night: '#07140f',
  deep: '#0c2418',
  canopy: '#143d28',
  moss: '#5eaf62',
  mossDeep: '#2f7a45',
  emerald: '#1f9a68',
  glow: '#b8ffd8',
  mint: '#e7fff3',
  amber: '#f0b45a',
  amberDeep: '#c47a32',
  pink: '#f4b7c6',
  pinkDeep: '#e07a98',
  cream: '#f7f1e6',
  ink: '#10241a',
  gold: '#e8c97a',
  spore: '#9dffc3',
} as const;

export function seedOfLife(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha = 0.8,
  rotation = 0,
): void {
  if (r < 1.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, r * 0.045);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function vesica(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number,
  color: string,
  alpha = 0.8,
): void {
  if (r < 1.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.beginPath();
  ctx.arc(-r * 0.5, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(r * 0.5, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = alpha * 0.22;
  ctx.beginPath();
  ctx.arc(-r * 0.5, 0, r, -Math.PI / 3, Math.PI / 3);
  ctx.arc(r * 0.5, 0, r, (Math.PI * 2) / 3, (Math.PI * 4) / 3);
  ctx.fill();
  ctx.restore();
}

/** Logarithmic golden spiral. `turns` is the number of quarter-turn growth steps. */
export function goldenSpiral(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  maxR: number,
  turns: number,
  color: string,
  alpha: number,
  rotation = 0,
  width = 1.5,
): void {
  if (maxR < 2) return;
  const k = Math.log(PHI) / (Math.PI / 2);
  const thetaMax = turns * (Math.PI / 2);
  const denom = Math.exp(k * thetaMax);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const steps = Math.max(24, Math.floor(turns * 28));
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * thetaMax;
    const rad = (maxR * Math.exp(k * theta)) / denom;
    const px = Math.cos(theta) * rad;
    const py = Math.sin(theta) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

export function phyllotaxis(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  count: number,
  spacing: number,
  colorA: string,
  colorB: string,
  alpha: number,
  spin = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const ang = i * GOLDEN_ANGLE + spin;
    const rad = spacing * Math.sqrt(i + 1);
    ctx.fillStyle = i % 3 === 0 ? colorB : colorA;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad, Math.max(0.8, spacing * 0.42), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  time: number,
): void {
  if (height < 8) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.65 + x * 0.01) * 0.07);
  ctx.strokeStyle = GROVE.canopy;
  ctx.lineWidth = Math.max(1.25, height * 0.03);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(height * 0.12, -height * 0.48, 0, -height);
  ctx.stroke();
  const leaves = 6;
  for (let i = 0; i < leaves; i++) {
    const t = (i + 1) / (leaves + 1);
    const ly = -height * t;
    const side = i % 2 === 0 ? 1 : -1;
    const len = height * 0.2 * (1 - t * 0.35);
    ctx.fillStyle = i % 3 === 0 ? GROVE.moss : GROVE.emerald;
    ctx.beginPath();
    ctx.ellipse(side * len * 0.5, ly, len, len * 0.32, side * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = GROVE.pink;
  ctx.beginPath();
  ctx.arc(0, -height, Math.max(1.6, height * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
