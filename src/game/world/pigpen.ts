import type { SpriteFrameMeta } from '../types';
import type { SolidRect } from './worldMap';

/**
 * Coordenadas exatas solicitadas pelo usuário: X -9.3 · Y -12.1 (1 unidade = 80px)
 * => centerX = -744, centerY = -968 (logo acima e levemente à esquerda da casa de Marcos).
 */
export const PIGPEN_META = {
  centerX: -744,
  centerY: -968,
  width: 736,
  height: 527,
  left: -1112, // -744 - 368
  top: -1232, // -968 - 264
  right: -376, // -1112 + 736
  bottom: -705, // -1232 + 527
  northFenceBottomOffset: 104,
  frontFenceTopOffset: 400,
  frontFenceHeight: 127,
  gateLeftOffset: 224,
  gateRightOffset: 318,
  gateTopOffset: 444,
  gateBottomOffset: 524,
  srcs: {
    north: '/assets/aistudio/pigpen/pen_north.png',
    floorClosed: '/assets/aistudio/pigpen/pen_floor_closed.png',
    floorOpen: '/assets/aistudio/pigpen/pen_floor_open.png',
    frontClosed: '/assets/aistudio/pigpen/pen_front_closed.png',
    frontOpen: '/assets/aistudio/pigpen/pen_front_open.png',
  },
} as const;

export const PIGPEN_GATE_CENTER = {
  x: PIGPEN_META.left + (PIGPEN_META.gateLeftOffset + PIGPEN_META.gateRightOffset) * 0.5,
  y: PIGPEN_META.top + (PIGPEN_META.gateTopOffset + PIGPEN_META.gateBottomOffset) * 0.5,
};

/** Caixa sólida da porteira (bloqueia somente quando a porteira está fechada) */
export const PIGPEN_GATE_RECT: SolidRect = {
  left: PIGPEN_META.left + PIGPEN_META.gateLeftOffset - 2,
  right: PIGPEN_META.left + PIGPEN_META.gateRightOffset + 2,
  top: PIGPEN_META.top + PIGPEN_META.gateTopOffset,
  bottom: PIGPEN_META.top + PIGPEN_META.gateBottomOffset,
};

/** Retângulos sólidos permanentes do cercado, cocho de comida e tigela d'água */
export function getPigpenSolidRects(): SolidRect[] {
  const L = PIGPEN_META.left;
  const T = PIGPEN_META.top;
  return [
    // Cerca norte
    { left: L, right: L + 736, top: T, bottom: T + 104 },
    // Cerca oeste
    { left: L, right: L + 34, top: T, bottom: T + 524 },
    // Cerca leste
    { left: L + 702, right: L + 736, top: T, bottom: T + 524 },
    // Cerca sul à esquerda da porteira
    { left: L, right: L + PIGPEN_META.gateLeftOffset, top: T + 444, bottom: T + 524 },
    // Cerca sul à direita da porteira
    { left: L + PIGPEN_META.gateRightOffset, right: L + 736, top: T + 444, bottom: T + 524 },
    // Cocho de ração (encostado na cerca norte)
    { left: L + 382, right: L + 560, top: T + 100, bottom: T + 178 },
    // Tigela de água (encostada na cerca norte)
    { left: L + 616, right: L + 688, top: T + 100, bottom: T + 174 },
  ];
}

export type PigVariant = 'bow' | 'boy';
export type PigAnimState = 'idle' | 'walk_right' | 'walk_left' | 'eat' | 'sleep';

export interface PigNpc {
  id: string;
  variant: PigVariant;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 'right' | 'left';
  state: PigAnimState;
  stateTimer: number;
  animTime: number;
  targetX: number;
  targetY: number;
  scale: number;
}

export interface CowNpc {
  id: string;
  x: number;
  y: number;
  facing: 'right' | 'left';
  state: PigAnimState;
  stateTimer: number;
  animTime: number;
  targetX: number;
  targetY: number;
  scale: number;
}

export interface PigpenState {
  gateOpen: boolean;
  pigs: PigNpc[];
  cow: CowNpc;
}

const PIG_SPRITE_COUNTS: Record<PigAnimState, number> = {
  idle: 4,
  walk_right: 6,
  walk_left: 6,
  eat: 4,
  sleep: 4,
};

export function pigFrameSrc(variant: PigVariant, state: PigAnimState, index: number): string {
  const num = String((index % PIG_SPRITE_COUNTS[state]) + 1).padStart(2, '0');
  return `/assets/aistudio/pigs/${variant}/${state}_${num}.png`;
}

export function cowFrameSrc(state: PigAnimState, index: number): string {
  const num = String((index % PIG_SPRITE_COUNTS[state]) + 1).padStart(2, '0');
  return `/assets/aistudio/cow/${state}_${num}.png`;
}

export function getPigpenSpriteFrames(): SpriteFrameMeta[] {
  const frames: SpriteFrameMeta[] = [
    { id: 'pigpen_north', src: PIGPEN_META.srcs.north, width: 736, height: 104 },
    { id: 'pigpen_floor_closed', src: PIGPEN_META.srcs.floorClosed, width: 736, height: 423 },
    { id: 'pigpen_floor_open', src: PIGPEN_META.srcs.floorOpen, width: 736, height: 423 },
    { id: 'pigpen_front_closed', src: PIGPEN_META.srcs.frontClosed, width: 736, height: 127 },
    { id: 'pigpen_front_open', src: PIGPEN_META.srcs.frontOpen, width: 736, height: 127 },
  ];

  const variants: PigVariant[] = ['bow', 'boy'];
  const states: PigAnimState[] = ['idle', 'walk_right', 'walk_left', 'eat', 'sleep'];
  for (const variant of variants) {
    for (const state of states) {
      const count = PIG_SPRITE_COUNTS[state];
      for (let i = 0; i < count; i += 1) {
        frames.push({
          id: `pig_${variant}_${state}_${i + 1}`,
          src: pigFrameSrc(variant, state, i),
          width: 176,
          height: 120,
        });
      }
    }
  }
  for (const state of states) {
    const count = PIG_SPRITE_COUNTS[state];
    for (let i = 0; i < count; i += 1) {
      frames.push({
        id: `cow_${state}_${i + 1}`,
        src: cowFrameSrc(state, i),
        width: 176,
        height: 124,
      });
    }
  }
  return frames;
}

/** Limite interno seguro onde os porquinhos podem circular sem atravessar a cerca */
const PIG_BOUNDS = {
  minX: PIGPEN_META.left + 84,
  maxX: PIGPEN_META.left + 654,
  minY: PIGPEN_META.top + 158,
  maxY: PIGPEN_META.top + 432,
};

/** Limite interno um pouco mais folgado para a vaca (maior que os porquinhos) não encostar nas cercas */
const COW_BOUNDS = {
  minX: PIGPEN_META.left + 104,
  maxX: PIGPEN_META.left + 632,
  minY: PIGPEN_META.top + 188,
  maxY: PIGPEN_META.top + 422,
};

function isPointBlockedForPig(x: number, y: number): boolean {
  const L = PIGPEN_META.left;
  const T = PIGPEN_META.top;
  const rx = 38;
  const ry = 20;
  if (x < PIG_BOUNDS.minX || x > PIG_BOUNDS.maxX || y < PIG_BOUNDS.minY || y > PIG_BOUNDS.maxY) {
    return true;
  }
  // Evita atravessar o cocho de comida e a tigela de água
  const trough = { left: L + 382, right: L + 560, top: T + 100, bottom: T + 186 };
  const bowl = { left: L + 616, right: L + 688, top: T + 100, bottom: T + 180 };
  if (x + rx > trough.left && x - rx < trough.right && y + ry > trough.top && y - ry < trough.bottom) {
    return true;
  }
  if (x + rx > bowl.left && x - rx < bowl.right && y + ry > bowl.top && y - ry < bowl.bottom) {
    return true;
  }
  return false;
}

function pickRandomPigTarget(preferTrough: boolean): { x: number; y: number } {
  const L = PIGPEN_META.left;
  const T = PIGPEN_META.top;
  if (preferTrough) {
    // Em frente ao cocho de ração ou próximo da tigela d'água
    const nearTroughX = L + 410 + Math.random() * 120;
    const nearTroughY = T + 216 + Math.random() * 28;
    return { x: nearTroughX, y: nearTroughY };
  }
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const x = PIG_BOUNDS.minX + Math.random() * (PIG_BOUNDS.maxX - PIG_BOUNDS.minX);
    const y = PIG_BOUNDS.minY + Math.random() * (PIG_BOUNDS.maxY - PIG_BOUNDS.minY);
    if (!isPointBlockedForPig(x, y)) return { x, y };
  }
  return { x: L + 300, y: T + 310 };
}

function isPointBlockedForCow(x: number, y: number): boolean {
  const L = PIGPEN_META.left;
  const T = PIGPEN_META.top;
  const rx = 52;
  const ry = 24;
  if (x < COW_BOUNDS.minX || x > COW_BOUNDS.maxX || y < COW_BOUNDS.minY || y > COW_BOUNDS.maxY) {
    return true;
  }
  const trough = { left: L + 382, right: L + 560, top: T + 100, bottom: T + 188 };
  const bowl = { left: L + 616, right: L + 688, top: T + 100, bottom: T + 184 };
  if (x + rx > trough.left && x - rx < trough.right && y + ry > trough.top && y - ry < trough.bottom) {
    return true;
  }
  if (x + rx > bowl.left && x - rx < bowl.right && y + ry > bowl.top && y - ry < bowl.bottom) {
    return true;
  }
  return false;
}

function pickCalmCowTarget(): { x: number; y: number } {
  const L = PIGPEN_META.left;
  const T = PIGPEN_META.top;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const x = COW_BOUNDS.minX + Math.random() * (COW_BOUNDS.maxX - COW_BOUNDS.minX);
    const y = COW_BOUNDS.minY + Math.random() * (COW_BOUNDS.maxY - COW_BOUNDS.minY);
    if (!isPointBlockedForCow(x, y)) return { x, y };
  }
  return { x: L + 320, y: T + 280 };
}

export function createInitialPigpenState(): PigpenState {
  const L = PIGPEN_META.left;
  const T = PIGPEN_META.top;
  return {
    gateOpen: false,
    pigs: [
      {
        id: 'pig_bow',
        variant: 'bow',
        x: L + 225,
        y: T + 265,
        vx: 0,
        vy: 0,
        facing: 'right',
        state: 'idle',
        stateTimer: 1.8,
        animTime: 0,
        targetX: L + 225,
        targetY: T + 265,
        scale: 0.56,
      },
      {
        id: 'pig_boy',
        variant: 'boy',
        x: L + 495,
        y: T + 335,
        vx: 0,
        vy: 0,
        facing: 'left',
        state: 'eat',
        stateTimer: 3.2,
        animTime: 0.4,
        targetX: L + 495,
        targetY: T + 335,
        scale: 0.56,
      },
    ],
    cow: {
      id: 'cow_mimo',
      x: L + 565,
      y: T + 255,
      facing: 'left',
      state: 'eat',
      stateTimer: 8.5,
      animTime: 0.2,
      targetX: L + 565,
      targetY: T + 255,
      scale: 0.72,
    },
  };
}

/**
 * Atualiza a abertura automática da porteira (com histerese para não bater sem parar
 * e proteção para nunca fechar em cima do personagem) e o comportamento dos porquinhos.
 */
export function updatePigpen(
  pen: PigpenState,
  playerX: number,
  playerY: number,
  footRadiusX: number,
  footRadiusY: number,
  dt: number,
  onGateToggle?: (open: boolean) => void,
): void {
  // 1. Porteira automática por proximidade do personagem
  const dxGate = Math.abs(playerX - PIGPEN_GATE_CENTER.x);
  const dyGate = Math.abs(playerY - PIGPEN_GATE_CENTER.y);

  const playerInsideDoorway =
    playerX + footRadiusX > PIGPEN_GATE_RECT.left - 8 &&
    playerX - footRadiusX < PIGPEN_GATE_RECT.right + 8 &&
    playerY + footRadiusY > PIGPEN_GATE_RECT.top - 10 &&
    playerY - footRadiusY < PIGPEN_GATE_RECT.bottom + 10;

  if (!pen.gateOpen && dxGate < 98 && dyGate < 98) {
    pen.gateOpen = true;
    onGateToggle?.(true);
  } else if (pen.gateOpen && !playerInsideDoorway && (dxGate > 122 || dyGate > 118)) {
    pen.gateOpen = false;
    onGateToggle?.(false);
  }

  // 2. Comportamento autônomo dos porquinhos confinados ao cercado
  const pigs = pen.pigs;
  for (let i = 0; i < pigs.length; i += 1) {
    const pig = pigs[i];
    pig.animTime += dt;
    pig.stateTimer -= dt;

    if (pig.state === 'walk_right' || pig.state === 'walk_left') {
      const tx = pig.targetX - pig.x;
      const ty = pig.targetY - pig.y;
      const dist = Math.hypot(tx, ty);
      if (dist < 10 || pig.stateTimer <= 0) {
        pig.vx = 0;
        pig.vy = 0;
        const nearTrough =
          pig.y < PIGPEN_META.top + 255 &&
          pig.x > PIGPEN_META.left + 380 &&
          pig.x < PIGPEN_META.left + 560;
        if (nearTrough) {
          pig.state = 'eat';
          pig.stateTimer = 3.2 + Math.random() * 2.4;
        } else {
          const r = Math.random();
          if (r < 0.35) {
            pig.state = 'eat';
            pig.stateTimer = 2.8 + Math.random() * 2.0;
          } else if (r < 0.56) {
            pig.state = 'sleep';
            pig.stateTimer = 5.0 + Math.random() * 3.5;
          } else {
            pig.state = 'idle';
            pig.stateTimer = 2.0 + Math.random() * 2.4;
          }
        }
        pig.animTime = 0;
      } else {
        const speed = 44;
        const stepX = (tx / dist) * speed;
        const stepY = (ty / dist) * speed;
        const nextX = pig.x + stepX * dt;
        const nextY = pig.y + stepY * dt;

        // Colisão suave e independente em X/Y entre porquinhos e com a vaca (evita travar se já estiverem próximos)
        const other = pigs[1 - i];
        const isCrowded = (candX: number, candY: number) => {
          const curPig = other ? Math.hypot(pig.x - other.x, pig.y - other.y) : Infinity;
          const nextPig = other ? Math.hypot(candX - other.x, candY - other.y) : Infinity;
          const curCow = Math.hypot(pig.x - pen.cow.x, pig.y - pen.cow.y);
          const nextCow = Math.hypot(candX - pen.cow.x, candY - pen.cow.y);
          return (nextPig < 70 && nextPig < curPig) || (nextCow < 86 && nextCow < curCow);
        };

        let moved = false;
        if (!isPointBlockedForPig(nextX, pig.y) && !isCrowded(nextX, pig.y)) {
          pig.x = nextX;
          moved = true;
        }
        if (!isPointBlockedForPig(pig.x, nextY) && !isCrowded(pig.x, nextY)) {
          pig.y = nextY;
          moved = true;
        }
        if (!moved) {
          pig.stateTimer = Math.min(pig.stateTimer, 0.2);
        }
        if (Math.abs(stepX) > 2) {
          pig.facing = stepX >= 0 ? 'right' : 'left';
          pig.state = pig.facing === 'right' ? 'walk_right' : 'walk_left';
        }
      }
    } else if (pig.stateTimer <= 0) {
      const roll = Math.random();
      if (roll < 0.65) {
        const preferTrough = Math.random() < 0.42;
        const target = pickRandomPigTarget(preferTrough);
        pig.targetX = target.x;
        pig.targetY = target.y;
        pig.facing = target.x >= pig.x ? 'right' : 'left';
        pig.state = pig.facing === 'right' ? 'walk_right' : 'walk_left';
        pig.stateTimer = 4.5 + Math.random() * 2.8;
      } else if (roll < 0.85) {
        pig.state = 'eat';
        pig.stateTimer = 2.8 + Math.random() * 2.2;
      } else {
        pig.state = 'sleep';
        pig.stateTimer = 5.0 + Math.random() * 3.0;
      }
      pig.animTime = 0;
    }

    // Garantia absoluta: nunca sair do cercado
    pig.x = Math.max(PIG_BOUNDS.minX, Math.min(PIG_BOUNDS.maxX, pig.x));
    pig.y = Math.max(PIG_BOUNDS.minY, Math.min(PIG_BOUNDS.maxY, pig.y));
  }

  // 3. Comportamento bem calmo e tranquilo da vaca dentro do cercado
  const cow = pen.cow;
  cow.animTime += dt;
  cow.stateTimer -= dt;

  if (cow.state === 'walk_right' || cow.state === 'walk_left') {
    const tx = cow.targetX - cow.x;
    const ty = cow.targetY - cow.y;
    const dist = Math.hypot(tx, ty);
    if (dist < 12 || cow.stateTimer <= 0) {
      const r = Math.random();
      if (r < 0.42) {
        cow.state = 'eat';
        cow.stateTimer = 7.5 + Math.random() * 5.0;
      } else if (r < 0.72) {
        cow.state = 'sleep';
        cow.stateTimer = 10.0 + Math.random() * 6.0;
      } else {
        cow.state = 'idle';
        cow.stateTimer = 6.5 + Math.random() * 5.0;
      }
      cow.animTime = 0;
    } else {
      const speed = 22;
      const stepX = (tx / dist) * speed;
      const stepY = (ty / dist) * speed;
      const nextX = cow.x + stepX * dt;
      const nextY = cow.y + stepY * dt;

      const isCowCrowded = (candX: number, candY: number) => {
        for (let i = 0; i < pigs.length; i += 1) {
          const p = pigs[i];
          const nextDist = Math.hypot(candX - p.x, candY - p.y);
          const curDist = Math.hypot(cow.x - p.x, cow.y - p.y);
          if (nextDist < 92 && nextDist < curDist) return true;
        }
        return false;
      };

      let moved = false;
      if (!isCowCrowded(nextX, cow.y) && !isPointBlockedForCow(nextX, cow.y)) {
        cow.x = nextX;
        moved = true;
      }
      if (!isCowCrowded(cow.x, nextY) && !isPointBlockedForCow(cow.x, nextY)) {
        cow.y = nextY;
        moved = true;
      }
      if (!moved) {
        cow.stateTimer = Math.min(cow.stateTimer, 0.25);
      }
      if (Math.abs(stepX) > 2) {
        cow.facing = stepX >= 0 ? 'right' : 'left';
        cow.state = cow.facing === 'right' ? 'walk_right' : 'walk_left';
      }
    }
  } else if (cow.stateTimer <= 0) {
    const roll = Math.random();
    if (roll < 0.3) {
      // Caminhada curta e bem devagar
      const target = pickCalmCowTarget();
      cow.targetX = target.x;
      cow.targetY = target.y;
      cow.facing = target.x >= cow.x ? 'right' : 'left';
      cow.state = cow.facing === 'right' ? 'walk_right' : 'walk_left';
      cow.stateTimer = 2.8 + Math.random() * 2.2;
    } else if (roll < 0.62) {
      cow.state = 'eat';
      cow.stateTimer = 7.5 + Math.random() * 5.0;
    } else if (roll < 0.84) {
      cow.state = 'idle';
      cow.stateTimer = 6.5 + Math.random() * 5.0;
    } else {
      cow.state = 'sleep';
      cow.stateTimer = 10.0 + Math.random() * 6.0;
    }
    cow.animTime = 0;
  }

  cow.x = Math.max(COW_BOUNDS.minX, Math.min(COW_BOUNDS.maxX, cow.x));
  cow.y = Math.max(COW_BOUNDS.minY, Math.min(COW_BOUNDS.maxY, cow.y));
}

export function getPigFrame(pig: PigNpc): string {
  const fps =
    pig.state === 'walk_right' || pig.state === 'walk_left'
      ? 7.5
      : pig.state === 'idle'
        ? 4.2
        : pig.state === 'eat'
          ? 2.8
          : 1.8;
  const idx = Math.floor(pig.animTime * fps) % PIG_SPRITE_COUNTS[pig.state];
  return pigFrameSrc(pig.variant, pig.state, idx);
}

export function getCowFrame(cow: CowNpc): string {
  const fps =
    cow.state === 'walk_right' || cow.state === 'walk_left'
      ? 4.6
      : cow.state === 'idle'
        ? 1.8
        : cow.state === 'eat'
          ? 1.4
          : 0.9;
  const idx = Math.floor(cow.animTime * fps) % PIG_SPRITE_COUNTS[cow.state];
  return cowFrameSrc(cow.state, idx);
}
