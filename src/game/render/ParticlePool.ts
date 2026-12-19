import { ARENA_PALETTE } from '../config';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

const POOL_SIZE = 56;

/**
 * Pool pré-alocado de partículas sutis de poeira no plano top-down (X, Y).
 */
export class ParticlePool {
  private particles: Particle[];

  constructor() {
    this.particles = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 0,
      maxRadius: 6,
      life: 0,
      maxLife: 0.35,
      color: ARENA_PALETTE.dustLight,
    }));
  }

  public clear(): void {
    for (let i = 0; i < this.particles.length; i += 1) {
      this.particles[i].active = false;
    }
  }

  public emitJump(x: number, y: number): void {
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const speed = 26 + Math.random() * 24;
      this.spawn(
        x + Math.cos(angle) * 8,
        y + Math.sin(angle) * 4,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed * 0.55,
        4 + Math.random() * 2.5,
        0.24 + Math.random() * 0.12,
        i % 2 === 0 ? ARENA_PALETTE.dustLight : ARENA_PALETTE.dustWarm,
      );
    }
  }

  public emitLand(x: number, y: number, impactSpeed: number): void {
    const strength = Math.min(1.2, Math.max(0.45, impactSpeed / 460));
    const count = Math.round(5 + strength * 4);
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const speed = (28 + Math.random() * 34) * strength;
      this.spawn(
        x + Math.cos(angle) * 6,
        y + Math.sin(angle) * 3,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed * 0.55,
        4.2 + Math.random() * 2.8 * strength,
        0.26 + Math.random() * 0.14,
        i % 2 === 0 ? ARENA_PALETTE.dustLight : ARENA_PALETTE.dustWarm,
      );
    }
  }

  public emitStep(x: number, y: number, dirX: number, dirY: number): void {
    const backX = -dirX;
    const backY = -dirY;
    this.spawn(
      x + backX * 8 + (Math.random() - 0.5) * 6,
      y + backY * 4 + (Math.random() - 0.5) * 4,
      backX * (12 + Math.random() * 14),
      backY * (8 + Math.random() * 10),
      2.6 + Math.random() * 1.8,
      0.22 + Math.random() * 0.1,
      ARENA_PALETTE.dustWarm,
    );
  }

  public emitWaterSplash(x: number, y: number, intensity = 0.85): void {
    const count = Math.round(7 + intensity * 4);
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const speed = (28 + Math.random() * 38) * intensity;
      this.spawn(
        x + Math.cos(angle) * 10,
        y + Math.sin(angle) * 5,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed * 0.55,
        4.5 + Math.random() * 3.0 * intensity,
        0.3 + Math.random() * 0.16,
        i % 2 === 0 ? '#E8FBFF' : '#9BE0F2',
      );
    }
  }

  public emitWaterWake(x: number, y: number, dirX: number, dirY: number, isSwimming = false): void {
    const backX = -dirX;
    const backY = -dirY;
    const count = isSwimming ? 2 : 1;
    for (let i = 0; i < count; i += 1) {
      const spread = (Math.random() - 0.5) * (isSwimming ? 16 : 8);
      this.spawn(
        x + backX * (isSwimming ? 14 : 6) + spread,
        y + backY * (isSwimming ? 6 : 3) + (Math.random() - 0.5) * 5,
        backX * (10 + Math.random() * 14),
        backY * (6 + Math.random() * 10),
        isSwimming ? 4.8 + Math.random() * 2.2 : 3.2 + Math.random() * 1.8,
        isSwimming ? 0.36 + Math.random() * 0.12 : 0.28 + Math.random() * 0.1,
        Math.random() < 0.5 ? '#E6FBFF' : '#A9E5F5',
      );
    }
  }

  private spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    maxRadius: number,
    maxLife: number,
    color: string,
  ): void {
    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.radius = maxRadius * 0.5;
        p.maxRadius = maxRadius;
        p.life = maxLife;
        p.maxLife = maxLife;
        p.color = color;
        return;
      }
    }
  }

  public update(dt: number): void {
    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.06, dt);
      p.vy *= Math.pow(0.06, dt);
      const progress = 1 - p.life / p.maxLife;
      p.radius = p.maxRadius * (0.55 + progress * 0.65);
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    centerY: number,
    cameraX: number,
    cameraY: number,
  ): void {
    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      if (!p.active) continue;

      const alpha = Math.max(0, (p.life / p.maxLife) * 0.62);
      const sx = centerX + p.x - cameraX;
      const sy = centerY + p.y - cameraY;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(sx, sy, p.radius, p.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
