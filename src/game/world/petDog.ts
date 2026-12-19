import type { FacingDirection, SpriteFrameMeta } from '../types';
import { HOUSE_MARCOS_META } from './worldAssets';

const D = '/assets/aistudio/dog';

const HOUSE_LEFT = HOUSE_MARCOS_META.worldX - HOUSE_MARCOS_META.width * HOUSE_MARCOS_META.scale * 0.5;
const HOUSE_TOP = HOUSE_MARCOS_META.worldBaseY - HOUSE_MARCOS_META.height * HOUSE_MARCOS_META.scale;

export const DOG_META = {
  /** Escala única para manter 100% da proporção em todas as animações */
  scale: 0.3,
  /** Centro da portinha da casinha de cachorro ao lado da casa principal */
  homeSleepX: HOUSE_LEFT + 599 * HOUSE_MARCOS_META.scale,
  homeSleepY: HOUSE_TOP + 601 * HOUSE_MARCOS_META.scale,
  /** Ponto livre na grama/terra logo à frente da casinha */
  homeExitX: HOUSE_LEFT + 599 * HOUSE_MARCOS_META.scale,
  homeExitY: HOUSE_TOP + 623 * HOUSE_MARCOS_META.scale,
  /** Distância confortável para acompanhar o personagem */
  followStopDist: 56,
  /** Velocidade da corrida reta horizontal */
  runSpeed: 235,
  /** Velocidade suave caminhando para cima/baixo */
  verticalSpeed: 196,
  /** Redução suave de velocidade em diagonais para evitar visual tremido */
  diagonalSpeedFactor: 0.72,
  /** FPS contínuo da corrida reta, vertical e diagonal */
  straightRunFps: 10.0,
  diagonalRunFps: 6.2,
  walkUpFps: 7.2,
  walkDownFps: 5.2,
  /** Zona morta horizontal para não ficar virando esquerda/direita em movimento vertical */
  facingFlipThreshold: 22,
  /** Histerese angular para entrar/sair das animações de caminhar para cima e para baixo */
  verticalEnterThreshold: 0.8,
  verticalStayThreshold: 0.62,
} as const;

export type DogBehaviorState =
  | 'sleeping_home'
  | 'waking_bark'
  | 'follow'
  | 'idle_follow'
  | 'returning_home';

export type DogMoveDir = 'right' | 'left' | 'up' | 'down';

export interface DogFrameRenderInfo {
  src: string;
  flipX: boolean;
}

export interface PetDogState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Direção visual atual (esquerda/direita usam corrida rápida; cima/baixo usam sprites dedicados) */
  facing: DogMoveDir;
  /** Última direção horizontal válida para manter transições estáveis */
  lastHorizFacing: 'right' | 'left';
  /** Cooldown curto que impede troca tremida de direção em ângulos limite */
  dirSwitchCooldown: number;
  behavior: DogBehaviorState;
  animTime: number;
  /** Acumulador contínuo dos frames (evita pulos ao mudar o FPS) */
  animPhase: number;
  stateTimer: number;
  stuckTimer: number;
  idleSubMode: 'sit_wag' | 'play_wag' | 'play_bow';
  idleSubTimer: number;
  /** Offset suavizado em relação ao jogador para não dar trancos ao virar na diagonal */
  smoothOffsetX: number;
  smoothOffsetY: number;
  /** Tempo restante da notinha musical ♪ flutuando sobre Marcos/Clara ao assoviar */
  whistleNoteTimer: number;
  /** Verdadeiro quando está fora da casinha */
  awake: boolean;
}

export function createInitialDogState(): PetDogState {
  return {
    x: DOG_META.homeSleepX,
    y: DOG_META.homeSleepY,
    vx: 0,
    vy: 0,
    facing: 'right',
    lastHorizFacing: 'right',
    dirSwitchCooldown: 0,
    behavior: 'sleeping_home',
    animTime: 0,
    animPhase: 0,
    stateTimer: 0,
    stuckTimer: 0,
    idleSubMode: 'sit_wag',
    idleSubTimer: 2.6,
    smoothOffsetX: -48,
    smoothOffsetY: 12,
    whistleNoteTimer: 0,
    awake: false,
  };
}

export function getDogSpriteFrames(): SpriteFrameMeta[] {
  const frames: SpriteFrameMeta[] = [];
  const push = (id: string, file: string, width: number, height: number) => {
    frames.push({ id, src: `${D}/${file}`, width, height });
  };

  // Corrida rápida horizontal/diagonal (Sheet 1)
  for (let i = 1; i <= 6; i += 1) {
    push(`dog_run_r_${i}`, `run_right_0${i}.png`, 144, 110);
    push(`dog_run_l_${i}`, `run_left_0${i}.png`, 142, 110);
  }
  // Caminhar para cima (4 frames limpos de costas) e para baixo (frente simétrica com passo alternado)
  for (let i = 1; i <= 4; i += 1) {
    push(`dog_walk_up_${i}`, `walk_up_0${i}.png`, 92, 121);
  }
  push('dog_walk_down', 'idle_01.png', 94, 113);

  // Poses calmas e dormir da Sheet 1
  push('dog_play_wag', 'play_wag.png', 144, 112);
  push('dog_play_bow', 'play_bow.png', 131, 112);
  push('dog_sit_wag', 'sit_wag.png', 133, 123);
  push('dog_sit_bark', 'sit_bark.png', 133, 123);
  push('dog_sleep_01', 'sleep_01.png', 142, 74);

  return frames;
}

export function getDogTelemetryState(
  dog: PetDogState,
): 'sleeping' | 'coming' | 'following' | 'returning' {
  if (dog.behavior === 'sleeping_home') return 'sleeping';
  if (dog.behavior === 'returning_home') return 'returning';
  if (dog.behavior === 'waking_bark' || dog.behavior === 'follow') return 'coming';
  return 'following';
}

export function whistleForDog(dog: PetDogState): void {
  dog.whistleNoteTimer = 1.35;
  dog.stuckTimer = 0;

  if (dog.behavior === 'sleeping_home') {
    dog.awake = true;
    dog.behavior = 'waking_bark';
    dog.stateTimer = 0.45;
    dog.animTime = 0;
    dog.animPhase = 0;
    dog.facing = 'right';
    dog.lastHorizFacing = 'right';
    dog.dirSwitchCooldown = 0;
    return;
  }

  if (dog.behavior === 'returning_home') {
    // Se assoviar enquanto está voltando, chama ele de volta para acompanhar
    dog.awake = true;
    dog.behavior = 'follow';
    return;
  }

  // Assoviando novamente enquanto acompanha -> volta correndo para dormir na casinha
  dog.behavior = 'returning_home';
}

function getFollowTargetOffset(facing: FacingDirection): { ox: number; oy: number } {
  switch (facing) {
    case 'right':
      return { ox: -52, oy: 12 };
    case 'left':
      return { ox: 52, oy: 12 };
    case 'up':
      return { ox: -16, oy: 54 };
    case 'down':
      return { ox: 18, oy: -42 };
    case 'down_right':
      return { ox: -42, oy: -14 };
    case 'down_left':
      return { ox: 42, oy: -14 };
    case 'up_right':
      return { ox: -42, oy: 28 };
    case 'up_left':
      return { ox: 42, oy: 28 };
  }
}

function updateDogMoveFacing(dog: PetDogState, nx: number, ny: number, dt: number): void {
  if (dog.dirSwitchCooldown > 0) {
    dog.dirSwitchCooldown = Math.max(0, dog.dirSwitchCooldown - dt);
  }

  // Atualiza referência horizontal com zona morta
  if (nx > 0.25 && dog.vx > DOG_META.facingFlipThreshold) {
    dog.lastHorizFacing = 'right';
  } else if (nx < -0.25 && dog.vx < -DOG_META.facingFlipThreshold) {
    dog.lastHorizFacing = 'left';
  }

  const isVertical = dog.facing === 'up' || dog.facing === 'down';
  const threshold = isVertical ? DOG_META.verticalStayThreshold : DOG_META.verticalEnterThreshold;

  let nextFacing: DogMoveDir = dog.facing;
  if (ny < -threshold) {
    nextFacing = 'up';
  } else if (ny > threshold) {
    nextFacing = 'down';
  } else {
    nextFacing = dog.lastHorizFacing;
  }

  if (nextFacing !== dog.facing && dog.dirSwitchCooldown <= 0) {
    dog.facing = nextFacing;
    dog.dirSwitchCooldown = 0.12;
  }
}

function stepMovingToward(
  dog: PetDogState,
  targetX: number,
  targetY: number,
  dt: number,
  isBlocked?: (x: number, y: number, rx: number, ry: number) => boolean,
  getWaterDepth?: (x: number, y: number) => number,
  allowBypassWhenStuck = false,
): number {
  const moveDx = targetX - dog.x;
  const moveDy = targetY - dog.y;
  const moveDist = Math.hypot(moveDx, moveDy);
  if (moveDist < 0.001) {
    dog.vx = 0;
    dog.vy = 0;
    return 0;
  }

  const nx = moveDx / moveDist;
  const ny = moveDy / moveDist;

  // 0 nos eixos retos (horizontal/vertical), 1 em diagonal exata de 45°
  const diagonality = Math.min(1, 2 * Math.abs(nx) * Math.abs(ny));
  const isVertical = dog.facing === 'up' || dog.facing === 'down';
  const baseSpeed = isVertical
    ? DOG_META.verticalSpeed
    : DOG_META.runSpeed * (1 - diagonality * (1 - DOG_META.diagonalSpeedFactor));

  const desiredVx = nx * baseSpeed;
  const desiredVy = ny * baseSpeed;
  const velBlend = Math.min(1, dt * 10);
  dog.vx += (desiredVx - dog.vx) * velBlend;
  dog.vy += (desiredVy - dog.vy) * velBlend;

  updateDogMoveFacing(dog, nx, ny, dt);

  // Acumulador contínuo evita pular frames ao trocar direção ou velocidade
  const animFps =
    dog.facing === 'up'
      ? DOG_META.walkUpFps
      : dog.facing === 'down'
        ? DOG_META.walkDownFps
        : DOG_META.straightRunFps - diagonality * (DOG_META.straightRunFps - DOG_META.diagonalRunFps);
  dog.animPhase += dt * animFps;

  const stepX = dog.vx * dt;
  const stepY = dog.vy * dt;
  const rx = 12;
  const ry = 8;

  const canMoveTo = (px: number, py: number) => {
    if (isBlocked && isBlocked(px, py, rx, ry)) return false;
    if (getWaterDepth && getWaterDepth(px, py) > 0.25) return false;
    return true;
  };

  const nextX = dog.x + stepX;
  const nextY = dog.y + stepY;

  if (canMoveTo(nextX, nextY)) {
    dog.x = nextX;
    dog.y = nextY;
    dog.stuckTimer = 0;
  } else if (canMoveTo(nextX, dog.y)) {
    dog.x = nextX;
    dog.stuckTimer = 0;
  } else if (canMoveTo(dog.x, nextY)) {
    dog.y = nextY;
    dog.stuckTimer = 0;
  } else {
    dog.stuckTimer += dt;
    if ((allowBypassWhenStuck && dog.stuckTimer > 0.35) || moveDist > 420) {
      // Contorna suavemente cercas/paredes para não ficar preso ao voltar para a casinha
      dog.x += nx * baseSpeed * 0.9 * dt;
      dog.y += ny * baseSpeed * 0.9 * dt;
    } else {
      const slideY = dog.y + (moveDy >= 0 ? baseSpeed * 0.65 : -baseSpeed * 0.65) * dt;
      if (canMoveTo(dog.x, slideY)) {
        dog.y = slideY;
      } else {
        dog.vx *= 0.6;
        dog.vy *= 0.6;
      }
    }
  }

  return Math.hypot(targetX - dog.x, targetY - dog.y);
}

export function updatePetDog(
  dog: PetDogState,
  playerX: number,
  playerY: number,
  playerFacing: FacingDirection,
  dt: number,
  isBlocked?: (x: number, y: number, rx: number, ry: number) => boolean,
  getWaterDepth?: (x: number, y: number) => number,
  onBark?: () => void,
): void {
  dog.animTime += dt;
  if (dog.whistleNoteTimer > 0) {
    dog.whistleNoteTimer = Math.max(0, dog.whistleNoteTimer - dt);
  }

  if (dog.behavior === 'sleeping_home') {
    dog.x = DOG_META.homeSleepX;
    dog.y = DOG_META.homeSleepY;
    dog.vx = 0;
    dog.vy = 0;
    return;
  }

  if (dog.behavior === 'waking_bark') {
    dog.stateTimer -= dt;
    dog.vx = 0;
    dog.vy = 0;
    if (dog.stateTimer <= 0) {
      dog.x = DOG_META.homeExitX;
      dog.y = DOG_META.homeExitY;
      dog.behavior = 'follow';
      dog.animPhase = 0;
      dog.stuckTimer = 0;
      onBark?.();
    }
    return;
  }

  if (dog.behavior === 'returning_home') {
    const remaining = stepMovingToward(
      dog,
      DOG_META.homeExitX,
      DOG_META.homeExitY,
      dt,
      isBlocked,
      getWaterDepth,
      true,
    );
    if (remaining <= 18) {
      dog.x = DOG_META.homeSleepX;
      dog.y = DOG_META.homeSleepY;
      dog.vx = 0;
      dog.vy = 0;
      dog.behavior = 'sleeping_home';
      dog.awake = false;
      dog.stuckTimer = 0;
      dog.animTime = 0;
    }
    return;
  }

  // Suaviza o ponto de referência atrás do jogador ao mudar de direção
  const desiredOffset = getFollowTargetOffset(playerFacing);
  const offsetBlend = Math.min(1, dt * 6);
  dog.smoothOffsetX += (desiredOffset.ox - dog.smoothOffsetX) * offsetBlend;
  dog.smoothOffsetY += (desiredOffset.oy - dog.smoothOffsetY) * offsetBlend;

  const targetX = playerX + dog.smoothOffsetX;
  const targetY = playerY + dog.smoothOffsetY;
  const distToPlayer = Math.hypot(playerX - dog.x, playerY - dog.y);

  // Não entra no mar fundo: espera alegre na beira da areia enquanto o jogador nada
  const playerInSea = (getWaterDepth?.(playerX, playerY) ?? 0) > 0.35;
  const safeTargetX = playerInSea ? Math.min(targetX, playerX - 110) : targetX;
  const moveDist = Math.hypot(safeTargetX - dog.x, targetY - dog.y);

  if (dog.behavior === 'follow') {
    if (moveDist <= 14 || (!playerInSea && distToPlayer <= DOG_META.followStopDist)) {
      dog.vx = 0;
      dog.vy = 0;
      dog.behavior = 'idle_follow';
      dog.idleSubMode = 'sit_wag';
      dog.idleSubTimer = 2.6 + Math.random() * 2.2;
      dog.stuckTimer = 0;
      return;
    }

    stepMovingToward(dog, safeTargetX, targetY, dt, isBlocked, getWaterDepth, false);
    return;
  }

  // idle_follow: volta a acompanhar quando o jogador se afasta um pouco
  if (moveDist > DOG_META.followStopDist + 16 || (!playerInSea && distToPlayer > DOG_META.followStopDist + 24)) {
    dog.behavior = 'follow';
    dog.stuckTimer = 0;
    return;
  }

  dog.vx = 0;
  dog.vy = 0;
  dog.idleSubTimer -= dt;
  if (dog.idleSubTimer <= 0) {
    const roll = Math.random();
    if (roll < 0.7) {
      dog.idleSubMode = 'sit_wag';
      dog.idleSubTimer = 2.8 + Math.random() * 2.4;
    } else if (roll < 0.88) {
      dog.idleSubMode = 'play_wag';
      dog.idleSubTimer = 1.6 + Math.random() * 1.4;
    } else {
      dog.idleSubMode = 'play_bow';
      dog.idleSubTimer = 1.4 + Math.random() * 1.2;
    }
  }
}

export function getDogFrame(dog: PetDogState): DogFrameRenderInfo {
  if (dog.behavior === 'sleeping_home') {
    return { src: `${D}/sleep_01.png`, flipX: false };
  }
  if (dog.behavior === 'waking_bark') {
    return { src: `${D}/sit_bark.png`, flipX: false };
  }
  if (dog.behavior === 'follow' || dog.behavior === 'returning_home') {
    if (dog.facing === 'up') {
      const f = (Math.floor(dog.animPhase) % 4) + 1;
      return { src: `${D}/walk_up_0${f}.png`, flipX: false };
    }
    if (dog.facing === 'down') {
      // Alterna horizontalmente a pose frontal simétrica (pata esquerda/direita) — passo suave sem bug!
      const flipX = Math.floor(dog.animPhase) % 2 === 1;
      return { src: `${D}/idle_01.png`, flipX };
    }
    const f = (Math.floor(dog.animPhase) % 6) + 1;
    return { src: `${D}/run_${dog.facing}_0${f}.png`, flipX: false };
  }

  // idle_follow (apenas sprites consistentes da Sheet 1)
  switch (dog.idleSubMode) {
    case 'play_wag':
      return { src: `${D}/play_wag.png`, flipX: false };
    case 'play_bow':
      return { src: `${D}/play_bow.png`, flipX: false };
    case 'sit_wag':
    default:
      return { src: `${D}/sit_wag.png`, flipX: false };
  }
}
