import type {
  ArenaConfig,
  FacingDirection,
  InputSnapshot,
  PhysicsCallbacks,
  PlayerPhysicsConfig,
  PlayerState,
} from '../types';

function approach(current: number, target: number, maxDelta: number): number {
  const diff = target - current;
  if (Math.abs(diff) <= maxDelta) return target;
  return current + Math.sign(diff) * maxDelta;
}

export type CollisionChecker = (
  x: number,
  y: number,
  footRadiusX: number,
  footRadiusY: number,
) => boolean;

/**
 * Simulação física 2.5D top-down estilo Harvest Moon / Zelda.
 * - Plano horizontal livre (X, Y) com aceleração/desaceleração suaves e diagonais normalizadas.
 * - Colisão deslizante separada em X e Y contra água, casa, cercas, árvores e rochas.
 * - Eixo vertical Z opcional para pulinho curto (sombra permanece ancorada no chão).
 */
export class PlayerPhysics {
  public state: PlayerState;
  private config: PlayerPhysicsConfig;
  private arena: ArenaConfig;
  private defaultSpawnX: number;
  private defaultSpawnY: number;

  constructor(
    config: PlayerPhysicsConfig,
    arena: ArenaConfig,
    spawnX = 0,
    spawnY = 0,
  ) {
    this.config = config;
    this.arena = arena;
    this.defaultSpawnX = spawnX;
    this.defaultSpawnY = spawnY;
    this.state = this.createInitialState(spawnX, spawnY);
  }

  public createInitialState(
    spawnX = this.defaultSpawnX,
    spawnY = this.defaultSpawnY,
  ): PlayerState {
    return {
      x: spawnX,
      y: spawnY,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: 'down',
      grounded: true,
      wasGrounded: true,
      jumpBufferTimer: 0,
      landTimer: 0,
      justJumped: false,
      justLanded: false,
      landImpactSpeed: 0,
      stepEvent: false,
      stepDistanceAccum: 0,
      isSprinting: false,
      waterDepth: 0,
      isSwimming: false,
    };
  }

  public reset(spawnX = this.defaultSpawnX, spawnY = this.defaultSpawnY): void {
    this.state = this.createInitialState(spawnX, spawnY);
  }

  public update(
    dt: number,
    input: InputSnapshot,
    callbacks?: PhysicsCallbacks,
    isBlocked?: CollisionChecker,
    modifiers?: { speedMultiplier?: number; disableJump?: boolean },
  ): PlayerState {
    const s = this.state;
    const c = this.config;

    s.wasGrounded = s.grounded;
    s.justJumped = false;
    s.justLanded = false;
    s.landImpactSpeed = 0;
    s.stepEvent = false;

    if (s.landTimer > 0) {
      s.landTimer = Math.max(0, s.landTimer - dt);
    }

    if (input.jumpJustPressed) {
      s.jumpBufferTimer = c.jumpBufferDuration;
    } else {
      s.jumpBufferTimer = Math.max(0, s.jumpBufferTimer - dt);
    }

    // 1. Vetor de entrada e modo corrida (Shift / botão Correr / inclinação forte do joystick)
    const inputMag = Math.hypot(input.moveX, input.moveY);
    const hasInput = inputMag > 0.04;
    s.isSprinting = hasInput && input.sprintHeld;

    let targetVx = 0;
    let targetVy = 0;
    if (hasInput) {
      const dirX = input.moveX / inputMag;
      const dirY = input.moveY / inputMag;
      const speedMult = modifiers?.speedMultiplier ?? 1;
      const maxSpeed = (input.sprintHeld ? c.runSpeed : c.walkSpeed) * speedMult;
      const speedFactor = input.sprintHeld ? 1 : Math.min(1, Math.max(0.35, inputMag));
      targetVx = dirX * maxSpeed * speedFactor;
      targetVy = dirY * maxSpeed * speedFactor;
    }

    // 2. Aceleração / desaceleração suave em 2D
    const deltaVx = targetVx - s.vx;
    const deltaVy = targetVy - s.vy;
    const deltaMag = Math.hypot(deltaVx, deltaVy);
    const rate = hasInput ? c.accel : c.decel;

    if (deltaMag > 0.001) {
      const step = rate * dt;
      if (deltaMag <= step) {
        s.vx = targetVx;
        s.vy = targetVy;
      } else {
        s.vx += (deltaVx / deltaMag) * step;
        s.vy += (deltaVy / deltaMag) * step;
      }
    }

    if (!hasInput && Math.hypot(s.vx, s.vy) < 4) {
      s.vx = 0;
      s.vy = 0;
    }

    // 3. Direção visual (4 lados estilo Harvest Moon / Zelda, com histerese suave na diagonal)
    if (hasInput) {
      const nextFacing = this.resolveFacing(input.moveX, input.moveY, s.facing);
      if (nextFacing !== s.facing) {
        s.facing = nextFacing;
        callbacks?.onTurn?.(nextFacing);
      }
    }

    // 4. Pulinho 2.5D opcional no eixo Z (desabilitado em água funda ou nadando)
    if (s.jumpBufferTimer > 0 && s.grounded && !modifiers?.disableJump) {
      s.vz = c.jumpVelocityZ;
      s.grounded = false;
      s.jumpBufferTimer = 0;
      s.landTimer = 0;
      s.justJumped = true;
      callbacks?.onJump?.();
    } else if (modifiers?.disableJump && s.grounded) {
      s.jumpBufferTimer = 0;
    }

    if (input.jumpJustReleased && s.vz > 0) {
      s.vz *= c.jumpCutMultiplier;
    }

    if (!s.grounded) {
      const grav = s.vz > 0 ? c.gravityZUp : c.gravityZDown;
      s.vz -= grav * dt;
      s.z += s.vz * dt;

      if (s.z <= 0) {
        const impactSpeed = Math.abs(s.vz);
        s.z = 0;
        s.vz = 0;
        s.grounded = true;
        s.justLanded = true;
        s.landImpactSpeed = impactSpeed;
        if (impactSpeed >= c.landImpactThreshold) {
          s.landTimer = 0.08;
        }
        callbacks?.onLand?.(impactSpeed);
      }
    }

    // 5. Integração de posição com colisão deslizante separada (X e Y)
    const prevX = s.x;
    const prevY = s.y;
    const halfW = this.arena.width * 0.5 - this.arena.edgePadding - c.footRadiusX;
    const halfH = this.arena.height * 0.5 - this.arena.edgePadding - c.footRadiusY;

    // Eixo X
    let nextX = s.x + s.vx * dt;
    if (nextX < -halfW) {
      nextX = -halfW;
      s.vx = approach(s.vx, 0, Math.abs(s.vx));
    } else if (nextX > halfW) {
      nextX = halfW;
      s.vx = approach(s.vx, 0, Math.abs(s.vx));
    }
    if (isBlocked && isBlocked(nextX, s.y, c.footRadiusX, c.footRadiusY)) {
      s.vx = 0;
    } else {
      s.x = nextX;
    }

    // Eixo Y
    let nextY = s.y + s.vy * dt;
    if (nextY < -halfH) {
      nextY = -halfH;
      s.vy = approach(s.vy, 0, Math.abs(s.vy));
    } else if (nextY > halfH) {
      nextY = halfH;
      s.vy = approach(s.vy, 0, Math.abs(s.vy));
    }
    if (isBlocked && isBlocked(s.x, nextY, c.footRadiusX, c.footRadiusY)) {
      s.vy = 0;
    } else {
      s.y = nextY;
    }

    // 7. Eventos de passos no chão
    const moved = Math.hypot(s.x - prevX, s.y - prevY);
    const speed = Math.hypot(s.vx, s.vy);
    if (s.grounded && moved > 0.1 && speed > 28) {
      s.stepDistanceAccum += moved;
      const speedRatio = Math.min(1, speed / c.runSpeed);
      const stride = speed > c.runAnimSpeedThreshold ? 68 : 56;
      if (s.stepDistanceAccum >= stride) {
        s.stepDistanceAccum -= stride;
        s.stepEvent = true;
        callbacks?.onStep?.(speedRatio);
      }
    } else if (!s.grounded || speed <= 15) {
      s.stepDistanceAccum = 0;
    }

    return s;
  }

  private resolveFacing(mx: number, my: number, current: FacingDirection): FacingDirection {
    if (Math.hypot(mx, my) < 0.08) return current;

    const angle = Math.atan2(my, mx); // -PI..PI (0=right, PI/2=down, -PI/2=up)
    const sectors: { dir: FacingDirection; center: number }[] = [
      { dir: 'right', center: 0 },
      { dir: 'down_right', center: Math.PI * 0.25 },
      { dir: 'down', center: Math.PI * 0.5 },
      { dir: 'down_left', center: Math.PI * 0.75 },
      { dir: 'left', center: Math.PI },
      { dir: 'up_left', center: -Math.PI * 0.75 },
      { dir: 'up', center: -Math.PI * 0.5 },
      { dir: 'up_right', center: -Math.PI * 0.25 },
    ];

    const angleDiff = (a: number, b: number) => {
      let d = Math.abs(a - b);
      if (d > Math.PI) d = Math.PI * 2 - d;
      return d;
    };

    let bestDir: FacingDirection = current;
    let bestDiff = Infinity;
    for (const s of sectors) {
      let diff = angleDiff(angle, s.center);
      // Histerese sutil (~4°) para evitar oscilação na borda do joystick analógico
      if (s.dir === current) diff -= 0.07;
      if (diff < bestDiff) {
        bestDiff = diff;
        bestDir = s.dir;
      }
    }
    return bestDir;
  }

  public getConfig(): PlayerPhysicsConfig {
    return this.config;
  }

  public getArenaConfig(): ArenaConfig {
    return this.arena;
  }
}
