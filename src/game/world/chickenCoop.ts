import type { SpriteFrameMeta } from '../types';
import type { SolidRect } from './worldMap';

/**
 * Galinheiro de madeira posicionado no lado esquerdo do mapa,
 * bem separado do cercado dos porquinhos (PIGPEN_META.left = -1112).
 * Segue exatamente o padrão 2.5D Y-sort da casa principal (HOUSE_MARCOS_META),
 * permitindo passar por trás do telhado sem atravessar as paredes sólidas.
 */
const COOP_RAW_W = 674;
const COOP_RAW_H = 719;
const COOP_SCALE = 0.72;
const COOP_WORLD_X = -1820;
const COOP_WORLD_BASE_Y = -720;
const COOP_SORT_OFFSET_Y = 520;

export const CHICKEN_COOP_META = {
  src: '/assets/aistudio/coop/chicken_coop.png',
  width: COOP_RAW_W,
  height: COOP_RAW_H,
  scale: COOP_SCALE,
  drawWidth: Math.round(COOP_RAW_W * COOP_SCALE),
  drawHeight: Math.round(COOP_RAW_H * COOP_SCALE),
  worldX: COOP_WORLD_X,
  worldBaseY: COOP_WORLD_BASE_Y,
  left: COOP_WORLD_X - COOP_RAW_W * COOP_SCALE * 0.5,
  top: COOP_WORLD_BASE_Y - COOP_RAW_H * COOP_SCALE,
  right: COOP_WORLD_X + COOP_RAW_W * COOP_SCALE * 0.5,
  bottom: COOP_WORLD_BASE_Y,
  sortOffsetY: COOP_SORT_OFFSET_Y,
  sortY: COOP_WORLD_BASE_Y - (COOP_RAW_H - COOP_SORT_OFFSET_Y) * COOP_SCALE,
} as const;

/** Caixas sólidas em pixels do PNG original (674x719), escaladas para o mundo */
export function getChickenCoopSolidRects(): SolidRect[] {
  const s = CHICKEN_COOP_META.scale;
  const L = CHICKEN_COOP_META.left;
  const T = CHICKEN_COOP_META.top;
  const box = (x1: number, y1: number, x2: number, y2: number): SolidRect => ({
    left: L + x1 * s,
    right: L + x2 * s,
    top: T + y1 * s,
    bottom: T + y2 * s,
  });

  return [
    // Ninho lateral esquerdo e pés de madeira
    box(34, 470, 210, 610),
    // Parede esquerda e pilar frontal principal
    box(185, 455, 340, 645),
    // Parede frontal direita / porta aberta
    box(330, 440, 445, 598),
    // Parede lateral direita (trecho médio, acompanhando diagonal 3/4)
    box(440, 415, 565, 555),
    // Parede lateral direita (canto traseiro)
    box(545, 395, 645, 510),
    // Rampa de madeira na frente da porta
    box(365, 575, 505, 672),
  ];
}

export type ChickenKind = 'hen' | 'chick';

export type HenAnimState =
  | 'idle'
  | 'walk_right'
  | 'walk_left'
  | 'peck_right'
  | 'peck_left'
  | 'cluck'
  | 'flap'
  | 'sit'
  | 'sleep';

export type ChickAnimState =
  | 'idle'
  | 'chirp'
  | 'hop'
  | 'walk_right'
  | 'walk_left'
  | 'peck_right'
  | 'peck_left'
  | 'sleep';

export type ChickenAnimState = HenAnimState | ChickAnimState;

export interface ChickenNpc {
  id: string;
  kind: ChickenKind;
  x: number;
  y: number;
  facing: 'right' | 'left';
  state: ChickenAnimState;
  stateTimer: number;
  animTime: number;
  targetX: number;
  targetY: number;
  scale: number;
}

const HEN_FRAMES: Record<HenAnimState, readonly string[]> = {
  idle: [
    '/assets/aistudio/chickens/hen/idle_dl.png',
    '/assets/aistudio/chickens/hen/idle_front.png',
    '/assets/aistudio/chickens/hen/idle_dr.png',
  ],
  walk_right: [
    '/assets/aistudio/chickens/hen/walk_right_01.png',
    '/assets/aistudio/chickens/hen/walk_right_02.png',
    '/assets/aistudio/chickens/hen/walk_right_03.png',
    '/assets/aistudio/chickens/hen/walk_right_04.png',
    '/assets/aistudio/chickens/hen/walk_right_05.png',
    '/assets/aistudio/chickens/hen/walk_right_06.png',
  ],
  walk_left: [
    '/assets/aistudio/chickens/hen/walk_left_01.png',
    '/assets/aistudio/chickens/hen/walk_left_02.png',
    '/assets/aistudio/chickens/hen/walk_left_03.png',
    '/assets/aistudio/chickens/hen/walk_left_04.png',
    '/assets/aistudio/chickens/hen/walk_left_05.png',
    '/assets/aistudio/chickens/hen/walk_left_06.png',
  ],
  peck_right: [
    '/assets/aistudio/chickens/hen/peck_right_01.png',
    '/assets/aistudio/chickens/hen/peck_right_02.png',
  ],
  peck_left: [
    '/assets/aistudio/chickens/hen/peck_left_01.png',
    '/assets/aistudio/chickens/hen/peck_left_02.png',
  ],
  cluck: [
    '/assets/aistudio/chickens/hen/cluck_01.png',
    '/assets/aistudio/chickens/hen/cluck_02.png',
  ],
  flap: ['/assets/aistudio/chickens/hen/flap_01.png'],
  sit: [
    '/assets/aistudio/chickens/hen/sit_01.png',
    '/assets/aistudio/chickens/hen/sit_02.png',
  ],
  sleep: [
    '/assets/aistudio/chickens/hen/sleep_01.png',
    '/assets/aistudio/chickens/hen/sleep_02.png',
  ],
};

const CHICK_FRAMES: Record<ChickAnimState, readonly string[]> = {
  idle: ['/assets/aistudio/chickens/chick/idle_01.png'],
  chirp: ['/assets/aistudio/chickens/chick/chirp_01.png'],
  hop: ['/assets/aistudio/chickens/chick/hop_01.png'],
  walk_right: [
    '/assets/aistudio/chickens/chick/walk_right_01.png',
    '/assets/aistudio/chickens/chick/walk_right_02.png',
    '/assets/aistudio/chickens/chick/walk_right_03.png',
  ],
  walk_left: [
    '/assets/aistudio/chickens/chick/walk_left_01.png',
    '/assets/aistudio/chickens/chick/walk_left_02.png',
    '/assets/aistudio/chickens/chick/walk_left_03.png',
  ],
  peck_right: ['/assets/aistudio/chickens/chick/peck_right_01.png'],
  peck_left: ['/assets/aistudio/chickens/chick/peck_left_01.png'],
  sleep: ['/assets/aistudio/chickens/chick/sleep_01.png'],
};

export function getChickenCoopSpriteFrames(): SpriteFrameMeta[] {
  const frames: SpriteFrameMeta[] = [
    {
      id: 'chicken_coop',
      src: CHICKEN_COOP_META.src,
      width: CHICKEN_COOP_META.width,
      height: CHICKEN_COOP_META.height,
    },
  ];

  for (const [state, list] of Object.entries(HEN_FRAMES)) {
    list.forEach((src, idx) => {
      frames.push({
        id: `hen_${state}_${idx + 1}`,
        src,
        width: 150,
        height: 160,
      });
    });
  }

  for (const [state, list] of Object.entries(CHICK_FRAMES)) {
    list.forEach((src, idx) => {
      frames.push({
        id: `chick_${state}_${idx + 1}`,
        src,
        width: 88,
        height: 113,
      });
    });
  }

  return frames;
}

/** Área limpa do terreiro ao redor do galinheiro onde galinhas e pintinhos circulam */
const CHICKEN_YARD_BOUNDS = {
  minX: -2190,
  maxX: -1410,
  minY: -1010,
  maxY: -505,
};

const COOP_SOLID_RECTS = getChickenCoopSolidRects();

function isPointBlockedForChicken(x: number, y: number, kind: ChickenKind): boolean {
  if (
    x < CHICKEN_YARD_BOUNDS.minX ||
    x > CHICKEN_YARD_BOUNDS.maxX ||
    y < CHICKEN_YARD_BOUNDS.minY ||
    y > CHICKEN_YARD_BOUNDS.maxY
  ) {
    return true;
  }

  const rx = kind === 'hen' ? 22 : 14;
  const ry = kind === 'hen' ? 12 : 8;
  for (let i = 0; i < COOP_SOLID_RECTS.length; i += 1) {
    const r = COOP_SOLID_RECTS[i];
    if (x + rx > r.left && x - rx < r.right && y + ry > r.top && y - ry < r.bottom) {
      return true;
    }
  }
  return false;
}

function pickChickenTarget(kind: ChickenKind): { x: number; y: number } {
  for (let attempt = 0; attempt < 28; attempt += 1) {
    const x =
      CHICKEN_YARD_BOUNDS.minX +
      Math.random() * (CHICKEN_YARD_BOUNDS.maxX - CHICKEN_YARD_BOUNDS.minX);
    // Prefere o gramado em frente e nas laterais da casinha
    const yBase = Math.random() < 0.78 ? -735 : CHICKEN_YARD_BOUNDS.minY;
    const y = yBase + Math.random() * (CHICKEN_YARD_BOUNDS.maxY - yBase);
    if (!isPointBlockedForChicken(x, y, kind)) {
      return { x, y };
    }
  }
  return { x: -1760, y: -590 };
}

export function createInitialChickens(): ChickenNpc[] {
  return [
    {
      id: 'hen_1',
      kind: 'hen',
      x: -1565,
      y: -675,
      facing: 'right',
      state: 'peck_right',
      stateTimer: 2.4,
      animTime: 0.2,
      targetX: -1565,
      targetY: -675,
      scale: 0.39,
    },
    {
      id: 'hen_2',
      kind: 'hen',
      x: -1780,
      y: -575,
      facing: 'left',
      state: 'idle',
      stateTimer: 1.9,
      animTime: 0.6,
      targetX: -1780,
      targetY: -575,
      scale: 0.39,
    },
    {
      id: 'hen_3',
      kind: 'hen',
      x: -2020,
      y: -600,
      facing: 'right',
      state: 'walk_right',
      stateTimer: 3.1,
      animTime: 0.1,
      targetX: -1880,
      targetY: -610,
      scale: 0.38,
    },
    {
      id: 'chick_1',
      kind: 'chick',
      x: -1625,
      y: -630,
      facing: 'right',
      state: 'hop',
      stateTimer: 1.6,
      animTime: 0,
      targetX: -1625,
      targetY: -630,
      scale: 0.36,
    },
    {
      id: 'chick_2',
      kind: 'chick',
      x: -1730,
      y: -555,
      facing: 'left',
      state: 'peck_left',
      stateTimer: 2.2,
      animTime: 0.3,
      targetX: -1730,
      targetY: -555,
      scale: 0.35,
    },
    {
      id: 'chick_3',
      kind: 'chick',
      x: -1960,
      y: -565,
      facing: 'right',
      state: 'idle',
      stateTimer: 2.5,
      animTime: 0.5,
      targetX: -1960,
      targetY: -565,
      scale: 0.36,
    },
  ];
}

export function updateChickens(chickens: ChickenNpc[], dt: number): void {
  for (let i = 0; i < chickens.length; i += 1) {
    const c = chickens[i];
    c.animTime += dt;
    c.stateTimer -= dt;

    if (c.state === 'walk_right' || c.state === 'walk_left') {
      const tx = c.targetX - c.x;
      const ty = c.targetY - c.y;
      const dist = Math.hypot(tx, ty);
      if (dist < 10 || c.stateTimer <= 0) {
        c.animTime = 0;
        const r = Math.random();
        if (c.kind === 'hen') {
          if (r < 0.34) {
            c.state = c.facing === 'right' ? 'peck_right' : 'peck_left';
            c.stateTimer = 2.0 + Math.random() * 2.0;
          } else if (r < 0.52) {
            c.state = 'cluck';
            c.stateTimer = 1.6 + Math.random() * 1.2;
          } else if (r < 0.64) {
            c.state = 'flap';
            c.stateTimer = 0.8 + Math.random() * 0.6;
          } else if (r < 0.78) {
            c.state = 'sit';
            c.stateTimer = 2.8 + Math.random() * 2.2;
          } else if (r < 0.86) {
            c.state = 'sleep';
            c.stateTimer = 4.2 + Math.random() * 2.8;
          } else {
            c.state = 'idle';
            c.stateTimer = 1.8 + Math.random() * 1.8;
          }
        } else {
          if (r < 0.34) {
            c.state = c.facing === 'right' ? 'peck_right' : 'peck_left';
            c.stateTimer = 1.8 + Math.random() * 1.6;
          } else if (r < 0.52) {
            c.state = 'chirp';
            c.stateTimer = 1.3 + Math.random() * 1.0;
          } else if (r < 0.68) {
            c.state = 'hop';
            c.stateTimer = 0.9 + Math.random() * 0.8;
          } else if (r < 0.8) {
            c.state = 'sleep';
            c.stateTimer = 3.5 + Math.random() * 2.5;
          } else {
            c.state = 'idle';
            c.stateTimer = 1.5 + Math.random() * 1.6;
          }
        }
      } else {
        const speed = c.kind === 'hen' ? 46 : 56;
        const stepX = (tx / dist) * speed;
        const stepY = (ty / dist) * speed;
        const nextX = c.x + stepX * dt;
        const nextY = c.y + stepY * dt;

        // Separação suave e independente em X/Y entre aves próximas
        const isCrowded = (candX: number, candY: number) => {
          for (let j = 0; j < chickens.length; j += 1) {
            if (i === j) continue;
            const other = chickens[j];
            const minSep = c.kind === 'hen' && other.kind === 'hen' ? 48 : 34;
            const nextDist = Math.hypot(candX - other.x, candY - other.y);
            const curDist = Math.hypot(c.x - other.x, c.y - other.y);
            if (nextDist < minSep && nextDist < curDist) {
              return true;
            }
          }
          return false;
        };

        let moved = false;
        if (!isCrowded(nextX, c.y) && !isPointBlockedForChicken(nextX, c.y, c.kind)) {
          c.x = nextX;
          moved = true;
        }
        if (!isCrowded(c.x, nextY) && !isPointBlockedForChicken(c.x, nextY, c.kind)) {
          c.y = nextY;
          moved = true;
        }
        if (!moved) {
          c.stateTimer = Math.min(c.stateTimer, 0.15);
        }
        if (Math.abs(stepX) > 2) {
          c.facing = stepX >= 0 ? 'right' : 'left';
          c.state = c.facing === 'right' ? 'walk_right' : 'walk_left';
        }
      }
    } else if (c.stateTimer <= 0) {
      const roll = Math.random();
      if (roll < 0.68) {
        const target = pickChickenTarget(c.kind);
        c.targetX = target.x;
        c.targetY = target.y;
        c.facing = target.x >= c.x ? 'right' : 'left';
        c.state = c.facing === 'right' ? 'walk_right' : 'walk_left';
        c.stateTimer = 3.2 + Math.random() * 2.4;
      } else if (c.kind === 'hen') {
        if (roll < 0.84) {
          c.state = c.facing === 'right' ? 'peck_right' : 'peck_left';
          c.stateTimer = 2.0 + Math.random() * 1.6;
        } else {
          c.state = 'cluck';
          c.stateTimer = 1.6 + Math.random() * 1.0;
        }
      } else {
        if (roll < 0.84) {
          c.state = 'hop';
          c.stateTimer = 0.9 + Math.random() * 0.7;
        } else {
          c.state = 'chirp';
          c.stateTimer = 1.4 + Math.random() * 0.9;
        }
      }
      c.animTime = 0;
    }

    // Garantia final dentro do terreiro
    c.x = Math.max(CHICKEN_YARD_BOUNDS.minX, Math.min(CHICKEN_YARD_BOUNDS.maxX, c.x));
    c.y = Math.max(CHICKEN_YARD_BOUNDS.minY, Math.min(CHICKEN_YARD_BOUNDS.maxY, c.y));
  }
}

export function getChickenFrame(chicken: ChickenNpc): string {
  if (chicken.kind === 'hen') {
    const state = (chicken.state in HEN_FRAMES ? chicken.state : 'idle') as HenAnimState;
    const list = HEN_FRAMES[state];
    const fps =
      state === 'walk_right' || state === 'walk_left'
        ? 8.5
        : state === 'peck_right' || state === 'peck_left'
          ? 3.8
          : state === 'cluck'
            ? 3.2
            : state === 'idle'
              ? 1.4
              : 1.8;
    return list[Math.floor(chicken.animTime * fps) % list.length];
  }

  const state = (chicken.state in CHICK_FRAMES ? chicken.state : 'idle') as ChickAnimState;
  const list = CHICK_FRAMES[state];
  const fps = state === 'walk_right' || state === 'walk_left' ? 7.5 : 2.5;
  return list[Math.floor(chicken.animTime * fps) % list.length];
}
