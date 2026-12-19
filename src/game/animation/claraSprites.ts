import type { DirectionalFrames, MarcosAnimState, SpriteFrameMeta } from '../types';

const BASE = '/assets/aistudio/clara';

const IDLE_DOWN: SpriteFrameMeta = {
  id: 'clara_idle_down',
  src: `${BASE}/idle_down.png`,
  width: 86,
  height: 165,
};

const IDLE_UP: SpriteFrameMeta = {
  id: 'clara_idle_up',
  src: `${BASE}/idle_up.png`,
  width: 85,
  height: 166,
};

const IDLE_LEFT: SpriteFrameMeta = {
  id: 'clara_idle_left',
  src: `${BASE}/idle_left.png`,
  width: 78,
  height: 162,
  nativeFacing: 'left',
};

const IDLE_RIGHT: SpriteFrameMeta = {
  id: 'clara_idle_right',
  src: `${BASE}/idle_right.png`,
  width: 76,
  height: 162,
  nativeFacing: 'right',
};

const WALK_UP: SpriteFrameMeta[] = [
  { id: 'clara_walk_up_01', src: `${BASE}/walk_up_01.png`, width: 86, height: 168 },
  { id: 'clara_walk_up_02', src: `${BASE}/walk_up_02.png`, width: 82, height: 169 },
  { id: 'clara_walk_up_03', src: `${BASE}/walk_up_03.png`, width: 86, height: 167 },
  { id: 'clara_walk_up_04', src: `${BASE}/walk_up_04.png`, width: 81, height: 167 },
];

const RUN_DOWN: SpriteFrameMeta[] = [
  { id: 'clara_run_down_01', src: `${BASE}/run_down_01.png`, width: 92, height: 157 },
  { id: 'clara_run_down_02', src: `${BASE}/run_down_02.png`, width: 89, height: 157 },
];

const RUN_RIGHT: SpriteFrameMeta[] = [
  { id: 'clara_run_right_01', src: `${BASE}/run_right_01.png`, width: 104, height: 149, nativeFacing: 'right' },
  { id: 'clara_run_right_02', src: `${BASE}/run_right_02.png`, width: 89, height: 155, nativeFacing: 'right' },
  { id: 'clara_run_right_03', src: `${BASE}/run_right_03.png`, width: 101, height: 159, nativeFacing: 'right' },
  { id: 'clara_run_right_04', src: `${BASE}/run_right_04.png`, width: 107, height: 150, nativeFacing: 'right' },
];

const SQUAT_DOWN: SpriteFrameMeta = {
  id: 'clara_squat_down',
  src: `${BASE}/squat_down.png`,
  width: 80,
  height: 135,
};

const SQUAT_RIGHT: SpriteFrameMeta = {
  id: 'clara_squat_right',
  src: `${BASE}/squat_right.png`,
  width: 78,
  height: 133,
  nativeFacing: 'right',
};

const NEW_WALK = '/assets/aistudio/clara_walk_new';

// --- Novos sprites de caminhada de 8 quadros da Clara (sheet enviada pelo usuário, normalizados para altura visual original) ---

const NEW_WALK_DOWN: SpriteFrameMeta[] = [
  { id: 'c_new_walk_down_01', src: `${NEW_WALK}/down_01.png`, width: 90, height: 178, scale: 0.93 },
  { id: 'c_new_walk_down_02', src: `${NEW_WALK}/down_02.png`, width: 84, height: 178, scale: 0.93 },
  { id: 'c_new_walk_down_03', src: `${NEW_WALK}/down_03.png`, width: 90, height: 178, scale: 0.93 },
  { id: 'c_new_walk_down_04', src: `${NEW_WALK}/down_04.png`, width: 84, height: 178, scale: 0.93 },
  { id: 'c_new_walk_down_05', src: `${NEW_WALK}/down_05.png`, width: 90, height: 178, scale: 0.93 },
  { id: 'c_new_walk_down_06', src: `${NEW_WALK}/down_06.png`, width: 84, height: 178, scale: 0.93 },
  { id: 'c_new_walk_down_07', src: `${NEW_WALK}/down_07.png`, width: 90, height: 178, scale: 0.93 },
  { id: 'c_new_walk_down_08', src: `${NEW_WALK}/down_08.png`, width: 85, height: 178, scale: 0.93 },
];

const NEW_WALK_UP: SpriteFrameMeta[] = [
  { id: 'c_new_walk_up_01', src: `${NEW_WALK}/up_01.png`, width: 90, height: 178, scale: 0.93 },
  { id: 'c_new_walk_up_02', src: `${NEW_WALK}/up_02.png`, width: 84, height: 178, scale: 0.93 },
  { id: 'c_new_walk_up_03', src: `${NEW_WALK}/up_03.png`, width: 90, height: 178, scale: 0.93 },
  { id: 'c_new_walk_up_04', src: `${NEW_WALK}/up_04.png`, width: 84, height: 178, scale: 0.93 },
  { id: 'c_new_walk_up_05', src: `${NEW_WALK}/up_05.png`, width: 90, height: 178, scale: 0.93 },
  { id: 'c_new_walk_up_06', src: `${NEW_WALK}/up_06.png`, width: 85, height: 178, scale: 0.93 },
  { id: 'c_new_walk_up_07', src: `${NEW_WALK}/up_07.png`, width: 90, height: 178, scale: 0.93 },
  { id: 'c_new_walk_up_08', src: `${NEW_WALK}/up_08.png`, width: 85, height: 178, scale: 0.93 },
];

const NEW_WALK_RIGHT: SpriteFrameMeta[] = [
  { id: 'c_new_walk_right_01', src: `${NEW_WALK}/right_01.png`, width: 95, height: 179, nativeFacing: 'right', scale: 0.925 },
  { id: 'c_new_walk_right_02', src: `${NEW_WALK}/right_02.png`, width: 85, height: 179, nativeFacing: 'right', scale: 0.925 },
  { id: 'c_new_walk_right_03', src: `${NEW_WALK}/right_03.png`, width: 85, height: 179, nativeFacing: 'right', scale: 0.925 },
  { id: 'c_new_walk_right_04', src: `${NEW_WALK}/right_04.png`, width: 95, height: 179, nativeFacing: 'right', scale: 0.925 },
  { id: 'c_new_walk_right_05', src: `${NEW_WALK}/right_05.png`, width: 94, height: 179, nativeFacing: 'right', scale: 0.925 },
  { id: 'c_new_walk_right_06', src: `${NEW_WALK}/right_06.png`, width: 85, height: 179, nativeFacing: 'right', scale: 0.925 },
  { id: 'c_new_walk_right_07', src: `${NEW_WALK}/right_07.png`, width: 84, height: 179, nativeFacing: 'right', scale: 0.925 },
  { id: 'c_new_walk_right_08', src: `${NEW_WALK}/right_08.png`, width: 95, height: 179, nativeFacing: 'right', scale: 0.925 },
];

const NEW_WALK_LEFT: SpriteFrameMeta[] = [
  { id: 'c_new_walk_left_01', src: `${NEW_WALK}/left_01.png`, width: 96, height: 179, nativeFacing: 'left', scale: 0.925 },
  { id: 'c_new_walk_left_02', src: `${NEW_WALK}/left_02.png`, width: 84, height: 179, nativeFacing: 'left', scale: 0.925 },
  { id: 'c_new_walk_left_03', src: `${NEW_WALK}/left_03.png`, width: 84, height: 179, nativeFacing: 'left', scale: 0.925 },
  { id: 'c_new_walk_left_04', src: `${NEW_WALK}/left_04.png`, width: 94, height: 179, nativeFacing: 'left', scale: 0.925 },
  { id: 'c_new_walk_left_05', src: `${NEW_WALK}/left_05.png`, width: 96, height: 179, nativeFacing: 'left', scale: 0.925 },
  { id: 'c_new_walk_left_06', src: `${NEW_WALK}/left_06.png`, width: 84, height: 179, nativeFacing: 'left', scale: 0.925 },
  { id: 'c_new_walk_left_07', src: `${NEW_WALK}/left_07.png`, width: 84, height: 179, nativeFacing: 'left', scale: 0.925 },
  { id: 'c_new_walk_left_08', src: `${NEW_WALK}/left_08.png`, width: 95, height: 179, nativeFacing: 'left', scale: 0.925 },
];

const DIAG = '/assets/aistudio/clara_diag';

// --- Novos sprites diagonais nativos da Clara (tamanho idêntico ao idle_down) ---

const DIAG_DOWN_RIGHT: SpriteFrameMeta[] = [
  { id: 'c_diag_dr_01', src: `${DIAG}/down_right_01.png`, width: 85, height: 165 },
  { id: 'c_diag_dr_02', src: `${DIAG}/down_right_02.png`, width: 84, height: 162 },
  { id: 'c_diag_dr_03', src: `${DIAG}/down_right_03.png`, width: 84, height: 162 },
  { id: 'c_diag_dr_04', src: `${DIAG}/down_right_04.png`, width: 87, height: 162 },
];

const DIAG_DOWN_LEFT: SpriteFrameMeta[] = [
  { id: 'c_diag_dl_01', src: `${DIAG}/down_left_01.png`, width: 78, height: 165 },
  { id: 'c_diag_dl_02', src: `${DIAG}/down_left_02.png`, width: 83, height: 162 },
  { id: 'c_diag_dl_03', src: `${DIAG}/down_left_03.png`, width: 85, height: 162 },
  { id: 'c_diag_dl_04', src: `${DIAG}/down_left_04.png`, width: 87, height: 162 },
];

// Diagonais de costas apenas com quadros sem rosto (removidos 03 e 04 onde o rosto aparecia)
const DIAG_UP_RIGHT_IDLE: SpriteFrameMeta = {
  id: 'c_diag_ur_01',
  src: `${DIAG}/up_right_01.png`,
  width: 85,
  height: 165,
};
const DIAG_UP_RIGHT_STEP: SpriteFrameMeta = {
  id: 'c_diag_ur_02',
  src: `${DIAG}/up_right_02.png`,
  width: 74,
  height: 162,
};
const DIAG_UP_RIGHT: SpriteFrameMeta[] = [
  WALK_UP[1],
  DIAG_UP_RIGHT_STEP,
  WALK_UP[3],
  DIAG_UP_RIGHT_STEP,
];

const DIAG_UP_LEFT_IDLE: SpriteFrameMeta = {
  id: 'c_diag_ul_01',
  src: `${DIAG}/up_left_01.png`,
  width: 85,
  height: 165,
};
const DIAG_UP_LEFT_STEP: SpriteFrameMeta = {
  id: 'c_diag_ul_02',
  src: `${DIAG}/up_left_02.png`,
  width: 74,
  height: 161,
};
const DIAG_UP_LEFT: SpriteFrameMeta[] = [
  WALK_UP[1],
  DIAG_UP_LEFT_STEP,
  WALK_UP[3],
  DIAG_UP_LEFT_STEP,
];

/**
 * Manifesto de movimentação 8 direções da Clara (visão superior estilo Harvest Moon / Zelda).
 * Os quadros nativos da esquerda são combinados com os direitos espelhados;
 * as 4 diagonais usam os 16 novos sprites nativos em escala 1:1.
 */
export const CLARA_TOPDOWN_FRAMES: Record<MarcosAnimState, DirectionalFrames> = {
  idle: {
    down: [IDLE_DOWN],
    up: [IDLE_UP],
    left: [IDLE_LEFT],
    right: [IDLE_RIGHT],
    down_right: [DIAG_DOWN_RIGHT[0]],
    down_left: [DIAG_DOWN_LEFT[0]],
    up_right: [DIAG_UP_RIGHT_IDLE],
    up_left: [DIAG_UP_LEFT_IDLE],
  },
  walk: {
    down: NEW_WALK_DOWN,
    up: NEW_WALK_UP,
    right: NEW_WALK_RIGHT,
    left: NEW_WALK_LEFT,
    down_right: DIAG_DOWN_RIGHT,
    down_left: DIAG_DOWN_LEFT,
    up_right: DIAG_UP_RIGHT,
    up_left: DIAG_UP_LEFT,
  },
  run: {
    down: RUN_DOWN,
    up: WALK_UP,
    right: RUN_RIGHT,
    left: RUN_RIGHT,
    down_right: DIAG_DOWN_RIGHT,
    down_left: DIAG_DOWN_LEFT,
    up_right: DIAG_UP_RIGHT,
    up_left: DIAG_UP_LEFT,
  },
  jump: {
    down: [RUN_DOWN[0]],
    up: [WALK_UP[1]],
    right: [RUN_RIGHT[0]],
    left: [RUN_RIGHT[0]],
    down_right: [DIAG_DOWN_RIGHT[3]],
    down_left: [DIAG_DOWN_LEFT[3]],
    up_right: [DIAG_UP_RIGHT_STEP],
    up_left: [DIAG_UP_LEFT_STEP],
  },
  land: {
    down: [SQUAT_DOWN],
    up: [IDLE_UP],
    right: [SQUAT_RIGHT],
    left: [SQUAT_RIGHT],
    down_right: [SQUAT_RIGHT],
    down_left: [SQUAT_RIGHT],
    up_right: [DIAG_UP_RIGHT_IDLE],
    up_left: [DIAG_UP_LEFT_IDLE],
  },
};
