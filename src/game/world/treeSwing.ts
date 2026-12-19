import { HOUSE_MARCOS_META } from './worldAssets';

const W = '/assets/aistudio/world';

const HOUSE_LEFT = HOUSE_MARCOS_META.worldX - HOUSE_MARCOS_META.width * HOUSE_MARCOS_META.scale * 0.5;
const HOUSE_TOP = HOUSE_MARCOS_META.worldBaseY - HOUSE_MARCOS_META.height * HOUSE_MARCOS_META.scale;

/** Coordenadas exatas extraídas do PNG original de house_marcos.png (1081x684) */
export const TREE_SWING_META = {
  seatSrc: `${W}/swing_seat.png`,
  seatWidth: 82,
  seatHeight: 56,
  /** Posição dos nós fixos no galho da árvore (em mundo) */
  backPivotX: HOUSE_LEFT + 920.5 * HOUSE_MARCOS_META.scale,
  backPivotY: HOUSE_TOP + 408 * HOUSE_MARCOS_META.scale,
  frontPivotX: HOUSE_LEFT + 966.5 * HOUSE_MARCOS_META.scale,
  frontPivotY: HOUSE_TOP + 407 * HOUSE_MARCOS_META.scale,
  /** Posição local das pontas das cordas em swing_seat.png */
  seatBackStubX: 17.5,
  seatBackStubY: 0,
  seatFrontStubX: 63.5,
  seatFrontStubY: 0,
  /** Centro da tábua onde o personagem senta (local em swing_seat.png) */
  seatSitLocalX: 41,
  seatSitLocalY: 31,
  /** Comprimento natural das cordas entre os nós e o topo do assento */
  ropeLength: 82.5,
  /** Raio de interação ao redor da base do balanço */
  interactRadius: 88,
  /** Ponto seguro na grama logo à frente do balanço ao descer */
  dismountX: HOUSE_LEFT + 944 * HOUSE_MARCOS_META.scale,
  dismountY: HOUSE_TOP + 572 * HOUSE_MARCOS_META.scale,
  /** Y-sort logo à frente da árvore/casa para nunca ficar escondido atrás dos galhos */
  sortY: HOUSE_MARCOS_META.sortY + 22,
} as const;

/** Centro de repouso do assento no mundo (para proximidade e sombra) */
export const SWING_REST_X = (TREE_SWING_META.backPivotX + TREE_SWING_META.frontPivotX) * 0.5;
export const SWING_REST_Y =
  (TREE_SWING_META.backPivotY + TREE_SWING_META.frontPivotY) * 0.5 +
  TREE_SWING_META.ropeLength +
  TREE_SWING_META.seatSitLocalY;

export type SwingInteractionState = 'idle' | 'near' | 'swinging';

export interface TreeSwingState {
  /** Ângulo atual do pêndulo em radianos (0 = parado na vertical) */
  angle: number;
  /** Velocidade angular (rad/s) */
  angularVel: number;
  /** Fase contínua da brisa suave quando vazio */
  breezeTime: number;
  /** Fase de impulso enquanto Marcos/Clara está balançando */
  pumpPhase: number;
  /** Se o personagem está sentado balançando */
  occupied: boolean;
  /** Se o personagem está perto o suficiente para interagir */
  playerNear: boolean;
  /** Pequeno cooldown para evitar reentrada instantânea ao descer */
  cooldown: number;
  /** Último sinal do ângulo para disparar rangido suave apenas uma vez por pico */
  lastCreakSign: number;
}

export function createInitialSwingState(): TreeSwingState {
  return {
    angle: 0.02,
    angularVel: 0,
    breezeTime: 0,
    pumpPhase: 0,
    occupied: false,
    playerNear: false,
    cooldown: 0,
    lastCreakSign: 0,
  };
}

export function getSwingInteractionState(state: TreeSwingState): SwingInteractionState {
  if (state.occupied) return 'swinging';
  if (state.playerNear) return 'near';
  return 'idle';
}

export function isPlayerNearSwing(playerX: number, playerY: number): boolean {
  const dx = playerX - SWING_REST_X;
  const dy = (playerY - (SWING_REST_Y + 26)) * 1.15;
  return Math.hypot(dx, dy) <= TREE_SWING_META.interactRadius;
}

export function mountSwing(state: TreeSwingState): void {
  state.occupied = true;
  state.playerNear = true;
  state.pumpPhase = 0;
  // Impulso inicial alegre ao subir no balanço
  state.angularVel = state.angle >= 0 ? -1.15 : 1.15;
  state.lastCreakSign = 0;
}

export function dismountSwing(state: TreeSwingState): void {
  state.occupied = false;
  state.cooldown = 0.25;
}

export function updateTreeSwing(
  state: TreeSwingState,
  playerX: number,
  playerY: number,
  dt: number,
  onCreak?: () => void,
): void {
  if (state.cooldown > 0) {
    state.cooldown = Math.max(0, state.cooldown - dt);
  }

  state.breezeTime += dt;
  state.playerNear = !state.occupied && isPlayerNearSwing(playerX, playerY);

  if (state.occupied) {
    // Pêndulo natural animado e contínuo (~±26 graus) enquanto o personagem se balança
    state.pumpPhase += dt * 2.55;
    const targetAngle = Math.sin(state.pumpPhase) * 0.44;
    const stiffness = 14.0;
    const damping = 3.2;
    const acc = (targetAngle - state.angle) * stiffness - state.angularVel * damping;
    state.angularVel += acc * dt;
    state.angle += state.angularVel * dt;

    // Rangido sutil de madeira/corda no ponto mais alto do arco
    if (Math.abs(state.angle) > 0.34) {
      const sign = state.angle > 0 ? 1 : -1;
      if (sign !== state.lastCreakSign) {
        state.lastCreakSign = sign;
        onCreak?.();
      }
    }
  } else {
    // Sem ninguém: volta suavemente para um balanço bem leve com a brisa (±2.3 graus)
    const breezeTarget =
      Math.sin(state.breezeTime * 1.15) * 0.036 + Math.sin(state.breezeTime * 0.47) * 0.012;
    const gravityK = 9.5;
    const airDamping = 1.6;
    const acc = (breezeTarget - state.angle) * gravityK - state.angularVel * airDamping;
    state.angularVel += acc * dt;
    state.angle += state.angularVel * dt;
  }
}

/**
 * Calcula a geometria exata (em mundo) do assento e dos pontos de ancoragem das duas cordas
 * para manter 0px de fresta entre os nós fixos no galho e o assento original em qualquer ângulo.
 */
export function computeSwingGeometry(state: TreeSwingState) {
  const L = TREE_SWING_META.ropeLength;
  const sinA = Math.sin(state.angle);
  const cosA = Math.cos(state.angle);

  const midPivotX = (TREE_SWING_META.backPivotX + TREE_SWING_META.frontPivotX) * 0.5;
  const midPivotY = (TREE_SWING_META.backPivotY + TREE_SWING_META.frontPivotY) * 0.5;

  // Deslocamento do topo central do assento (arco circular real!)
  const seatTopCenterX = midPivotX + sinA * L;
  const seatTopCenterY = midPivotY + cosA * L;

  // Inclinação leve e natural da tábua acompanhando o pêndulo
  const seatTilt = state.angle * 0.28;
  const cosT = Math.cos(seatTilt);
  const sinT = Math.sin(seatTilt);

  const localTopMidX = (TREE_SWING_META.seatBackStubX + TREE_SWING_META.seatFrontStubX) * 0.5;
  const localTopMidY = 0;

  const localToWorld = (lx: number, ly: number) => {
    const rx = lx - localTopMidX;
    const ry = ly - localTopMidY;
    return {
      x: seatTopCenterX + rx * cosT - ry * sinT,
      y: seatTopCenterY + rx * sinT + ry * cosT,
    };
  };

  return {
    seatTopCenterX,
    seatTopCenterY,
    seatTilt,
    localTopMidX,
    localTopMidY,
    backStubWorld: localToWorld(TREE_SWING_META.seatBackStubX, TREE_SWING_META.seatBackStubY),
    frontStubWorld: localToWorld(TREE_SWING_META.seatFrontStubX, TREE_SWING_META.seatFrontStubY),
    sitWorld: localToWorld(TREE_SWING_META.seatSitLocalX, TREE_SWING_META.seatSitLocalY),
    // Altura acima do ponto de repouso (usada para sombra realista)
    heightLift: Math.max(0, L - cosA * L),
  };
}
