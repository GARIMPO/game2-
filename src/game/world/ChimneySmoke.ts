interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  life: number;
  wobblePhase: number;
  seed: number;
}

/**
 * Fumaça animada e harmônica da chaminé da casa de Marcos.
 * Pool fixo pré-alocado para manter 60fps constantes sem garbage collection.
 */
export class ChimneySmoke {
  private puffs: SmokePuff[] = [];
  private spawnAccum = 0;
  private readonly maxPuffs = 20;
  private originX = 0;
  private originY = 0;

  constructor(originX: number, originY: number) {
    this.originX = originX;
    this.originY = originY;
    // Pré-popula a coluna de fumaça para que já esteja viva no primeiro frame
    for (let i = 0; i < 11; i += 1) {
      const progress = i / 11;
      const life = 2.8 + (i % 3) * 0.45;
      const age = progress * life;
      this.puffs.push({
        x: originX + progress * 48 + Math.sin(i * 1.9) * 5,
        y: originY - progress * 92,
        vx: 14 + (i % 4) * 2.5,
        vy: -32 - (i % 3) * 4,
        radius: 9 + progress * 22,
        age,
        life,
        wobblePhase: i * 1.37,
        seed: i * 0.71,
      });
    }
  }

  public update(dt: number): void {
    this.spawnAccum += dt;
    if (this.spawnAccum >= 0.24 && this.puffs.length < this.maxPuffs) {
      this.spawnAccum = 0;
      const rnd = Math.random();
      this.puffs.push({
        x: this.originX + (rnd - 0.5) * 6,
        y: this.originY + (Math.random() - 0.5) * 2,
        vx: 12 + Math.random() * 8,
        vy: -28 - Math.random() * 12,
        radius: 8 + Math.random() * 3,
        age: 0,
        life: 2.7 + Math.random() * 1.1,
        wobblePhase: Math.random() * Math.PI * 2,
        seed: Math.random(),
      });
    }

    for (let i = this.puffs.length - 1; i >= 0; i -= 1) {
      const p = this.puffs[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.puffs.splice(i, 1);
        continue;
      }
      const t = p.age / p.life;
      p.wobblePhase += dt * 2.4;
      const sway = Math.sin(p.wobblePhase) * (6 + t * 10);
      p.x += (p.vx + t * 10 + sway * 0.5) * dt;
      p.y += p.vy * (1 - t * 0.28) * dt;
      p.radius = 8.5 + t * 23;
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    screenCenterX: number,
    screenCenterY: number,
    cameraX: number,
    cameraY: number,
  ): void {
    for (let i = 0; i < this.puffs.length; i += 1) {
      const p = this.puffs[i];
      const t = p.age / p.life;
      const fadeIn = Math.min(1, t / 0.14);
      const fadeOut = Math.pow(1 - t, 1.35);
      const alpha = fadeIn * fadeOut * 0.62;
      if (alpha <= 0.01) continue;

      const sx = Math.round(screenCenterX + p.x - cameraX);
      const sy = Math.round(screenCenterY + p.y - cameraY);

      // Base mais fria sombreada (combina com o traço pixel art aconchegante da casa)
      ctx.fillStyle = `rgba(182, 193, 200, ${(alpha * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx + 1, sy + 2, p.radius, 0, Math.PI * 2);
      ctx.fill();

      // Núcleo macio iluminado
      ctx.fillStyle = `rgba(241, 245, 242, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx - p.radius * 0.12, sy - p.radius * 0.1, p.radius * 0.84, 0, Math.PI * 2);
      ctx.fill();

      // Sub-bolha lateral suave para dar silhueta orgânica de nuvem
      ctx.fillStyle = `rgba(232, 238, 236, ${(alpha * 0.8).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(
        sx + p.radius * 0.44 * (p.seed > 0.5 ? 1 : -1),
        sy + p.radius * 0.14,
        p.radius * 0.58,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
}
