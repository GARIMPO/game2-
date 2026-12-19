import type { FacingDirection, MarcosAnimState, SpriteFrameMeta } from '../types';

const BASE = '/assets/aistudio';
const SHEET = `${BASE}/marcos_sheet`;

type DirectionalFrames = Record<FacingDirection, SpriteFrameMeta[]>;

// --- Sprites originais (/public/assets/aistudio) ---

const IDLE_DOWN: SpriteFrameMeta = {
  id: 'idle_down',
  src: `${BASE}/idle_poses_01_04f2f7eb.png`,
  width: 86,
  height: 174,
};

const IDLE_UP: SpriteFrameMeta = {
  id: 'idle_up',
  src: `${BASE}/idle_poses_02_f9cc8971.png`,
  width: 84,
  height: 174,
};

const IDLE_RIGHT: SpriteFrameMeta = {
  id: 'idle_right',
  src: `${BASE}/idle_poses_04_5cfdbe7c.png`,
  width: 71,
  height: 173,
  nativeFacing: 'right',
};

const RUN_DOWN: SpriteFrameMeta[] = [
  { id: 'run_01', src: `${BASE}/run_01_9d8ad6f3.png`, width: 88, height: 168 },
  { id: 'run_02', src: `${BASE}/run_02_54de6b06.png`, width: 85, height: 168 },
];

const RUN_SIDE_RIGHT: SpriteFrameMeta[] = [
  { id: 'run_03', src: `${BASE}/run_03_55b65485.png`, width: 103, height: 160, nativeFacing: 'right' },
  { id: 'run_04', src: `${BASE}/run_04_156bd27f.png`, width: 88, height: 166, nativeFacing: 'right' },
  { id: 'run_05', src: `${BASE}/run_05_334ac6fc.png`, width: 96, height: 168, nativeFacing: 'right' },
  { id: 'run_06', src: `${BASE}/run_06_5b7817aa.png`, width: 106, height: 162, nativeFacing: 'right' },
];

const SQUAT_FRONT: SpriteFrameMeta = {
  id: 'squat_front',
  src: `${BASE}/squat_01_3fa32887.png`,
  width: 80,
  height: 145,
};

const SQUAT_RIGHT: SpriteFrameMeta = {
  id: 'squat_right',
  src: `${BASE}/squat_02_fd9b0043.png`,
  width: 75,
  height: 144,
  nativeFacing: 'right',
};

// --- Novos sprites separados da sprite sheet (/public/assets/aistudio/marcos_sheet) ---

const SHEET_RUN_DOWN: SpriteFrameMeta[] = [
  { id: 'sheet_down_run_01', src: `${SHEET}/down_run_01.png`, width: 90, height: 164 },
  { id: 'sheet_down_run_05', src: `${SHEET}/down_run_05.png`, width: 89, height: 165 },
];

const SHEET_RUN_UP: SpriteFrameMeta[] = [
  { id: 'sheet_up_run_01', src: `${SHEET}/up_run_01.png`, width: 79, height: 162 },
  { id: 'sheet_up_run_02', src: `${SHEET}/up_run_02.png`, width: 79, height: 161 },
];

const SHEET_RUN_LEFT: SpriteFrameMeta[] = [
  { id: 'sheet_left_run_01', src: `${SHEET}/left_run_01.png`, width: 105, height: 157, nativeFacing: 'left' },
  { id: 'sheet_left_run_02', src: `${SHEET}/left_run_02.png`, width: 95, height: 164, nativeFacing: 'left' },
];

const SHEET_RUN_RIGHT: SpriteFrameMeta[] = [
  { id: 'sheet_right_run_01', src: `${SHEET}/right_run_01.png`, width: 106, height: 157, nativeFacing: 'right' },
  { id: 'sheet_right_run_02', src: `${SHEET}/right_run_02.png`, width: 95, height: 166, nativeFacing: 'right' },
];

const NEW_WALK = `${BASE}/marcos_walk_new`;

// --- Novos sprites de caminhada de 8 quadros (sheet enviada pelo usuário, normalizados para altura visual original) ---

const NEW_WALK_DOWN: SpriteFrameMeta[] = [
  { id: 'm_new_walk_down_01', src: `${NEW_WALK}/down_01.png`, width: 86, height: 187, scale: 0.94 },
  { id: 'm_new_walk_down_02', src: `${NEW_WALK}/down_02.png`, width: 80, height: 187, scale: 0.94 },
  { id: 'm_new_walk_down_03', src: `${NEW_WALK}/down_03.png`, width: 83, height: 187, scale: 0.94 },
  { id: 'm_new_walk_down_04', src: `${NEW_WALK}/down_04.png`, width: 80, height: 187, scale: 0.94 },
  { id: 'm_new_walk_down_05', src: `${NEW_WALK}/down_05.png`, width: 83, height: 187, scale: 0.94 },
  { id: 'm_new_walk_down_06', src: `${NEW_WALK}/down_06.png`, width: 80, height: 187, scale: 0.94 },
  { id: 'm_new_walk_down_07', src: `${NEW_WALK}/down_07.png`, width: 83, height: 187, scale: 0.94 },
  { id: 'm_new_walk_down_08', src: `${NEW_WALK}/down_08.png`, width: 80, height: 187, scale: 0.94 },
];

const NEW_WALK_UP: SpriteFrameMeta[] = [
  { id: 'm_new_walk_up_01', src: `${NEW_WALK}/up_01.png`, width: 86, height: 182, scale: 0.955 },
  { id: 'm_new_walk_up_02', src: `${NEW_WALK}/up_02.png`, width: 80, height: 182, scale: 0.955 },
  { id: 'm_new_walk_up_03', src: `${NEW_WALK}/up_03.png`, width: 83, height: 182, scale: 0.955 },
  { id: 'm_new_walk_up_04', src: `${NEW_WALK}/up_04.png`, width: 81, height: 182, scale: 0.955 },
  { id: 'm_new_walk_up_05', src: `${NEW_WALK}/up_05.png`, width: 86, height: 182, scale: 0.955 },
  { id: 'm_new_walk_up_06', src: `${NEW_WALK}/up_06.png`, width: 80, height: 182, scale: 0.955 },
  { id: 'm_new_walk_up_07', src: `${NEW_WALK}/up_07.png`, width: 83, height: 182, scale: 0.955 },
  { id: 'm_new_walk_up_08', src: `${NEW_WALK}/up_08.png`, width: 80, height: 182, scale: 0.955 },
];

const NEW_WALK_RIGHT: SpriteFrameMeta[] = [
  { id: 'm_new_walk_right_01', src: `${NEW_WALK}/right_01.png`, width: 89, height: 179, nativeFacing: 'right', scale: 0.955 },
  { id: 'm_new_walk_right_02', src: `${NEW_WALK}/right_02.png`, width: 73, height: 179, nativeFacing: 'right', scale: 0.955 },
  { id: 'm_new_walk_right_03', src: `${NEW_WALK}/right_03.png`, width: 87, height: 179, nativeFacing: 'right', scale: 0.955 },
  { id: 'm_new_walk_right_04', src: `${NEW_WALK}/right_04.png`, width: 89, height: 179, nativeFacing: 'right', scale: 0.955 },
  { id: 'm_new_walk_right_05', src: `${NEW_WALK}/right_05.png`, width: 88, height: 179, nativeFacing: 'right', scale: 0.955 },
  { id: 'm_new_walk_right_06', src: `${NEW_WALK}/right_06.png`, width: 73, height: 179, nativeFacing: 'right', scale: 0.955 },
  { id: 'm_new_walk_right_07', src: `${NEW_WALK}/right_07.png`, width: 87, height: 179, nativeFacing: 'right', scale: 0.955 },
  { id: 'm_new_walk_right_08', src: `${NEW_WALK}/right_08.png`, width: 90, height: 179, nativeFacing: 'right', scale: 0.955 },
];

const NEW_WALK_LEFT: SpriteFrameMeta[] = [
  { id: 'm_new_walk_left_01', src: `${NEW_WALK}/left_01.png`, width: 90, height: 181, nativeFacing: 'left', scale: 0.95 },
  { id: 'm_new_walk_left_02', src: `${NEW_WALK}/left_02.png`, width: 72, height: 181, nativeFacing: 'left', scale: 0.95 },
  { id: 'm_new_walk_left_03', src: `${NEW_WALK}/left_03.png`, width: 88, height: 181, nativeFacing: 'left', scale: 0.95 },
  { id: 'm_new_walk_left_04', src: `${NEW_WALK}/left_04.png`, width: 87, height: 181, nativeFacing: 'left', scale: 0.95 },
  { id: 'm_new_walk_left_05', src: `${NEW_WALK}/left_05.png`, width: 88, height: 181, nativeFacing: 'left', scale: 0.95 },
  { id: 'm_new_walk_left_06', src: `${NEW_WALK}/left_06.png`, width: 72, height: 181, nativeFacing: 'left', scale: 0.95 },
  { id: 'm_new_walk_left_07', src: `${NEW_WALK}/left_07.png`, width: 88, height: 181, nativeFacing: 'left', scale: 0.95 },
  { id: 'm_new_walk_left_08', src: `${NEW_WALK}/left_08.png`, width: 89, height: 181, nativeFacing: 'left', scale: 0.95 },
];

const DIAG = `${BASE}/marcos_diag`;

// --- Novos sprites diagonais de Marcos (normalizados para a altura original de 174 px) ---

const DIAG_DOWN_RIGHT: SpriteFrameMeta[] = [
  { id: 'm_diag_dr_01', src: `${DIAG}/down_right_01.png`, width: 97, height: 197, scale: 0.885 },
  { id: 'm_diag_dr_02', src: `${DIAG}/down_right_02.png`, width: 84, height: 196, scale: 0.89 },
  { id: 'm_diag_dr_03', src: `${DIAG}/down_right_03.png`, width: 91, height: 195, scale: 0.89 },
  { id: 'm_diag_dr_04', src: `${DIAG}/down_right_04.png`, width: 100, height: 196, scale: 0.89 },
];

const DIAG_DOWN_LEFT: SpriteFrameMeta[] = [
  { id: 'm_diag_dl_01', src: `${DIAG}/down_left_01.png`, width: 85, height: 196, scale: 0.89 },
  { id: 'm_diag_dl_02', src: `${DIAG}/down_left_02.png`, width: 85, height: 194, scale: 0.895 },
  { id: 'm_diag_dl_03', src: `${DIAG}/down_left_03.png`, width: 91, height: 194, scale: 0.895 },
  { id: 'm_diag_dl_04', src: `${DIAG}/down_left_04.png`, width: 99, height: 196, scale: 0.89 },
];

// Diagonais de costas apenas com quadros sem rosto (removidos os frames de perfil que mostram o rosto)
const DIAG_UP_RIGHT_IDLE: SpriteFrameMeta = {
  id: 'm_diag_ur_01',
  src: `${DIAG}/up_right_01.png`,
  width: 97,
  height: 196,
  scale: 0.89,
};
const DIAG_UP_RIGHT: SpriteFrameMeta[] = [
  { id: 'm_diag_ur_02', src: `${DIAG}/up_right_02.png`, width: 91, height: 188, scale: 0.915 },
  { id: 'm_diag_ur_04', src: `${DIAG}/up_right_04.png`, width: 100, height: 192, scale: 0.905 },
];

const DIAG_UP_LEFT_IDLE: SpriteFrameMeta = {
  id: 'm_diag_ul_01',
  src: `${DIAG}/up_left_01.png`,
  width: 97,
  height: 194,
  scale: 0.895,
};
const DIAG_UP_LEFT: SpriteFrameMeta[] = [
  { id: 'm_diag_ul_02', src: `${DIAG}/up_left_02.png`, width: 91, height: 188, scale: 0.915 },
  { id: 'm_diag_ul_04', src: `${DIAG}/up_left_04.png`, width: 101, height: 191, scale: 0.91 },
];

/**
 * Manifesto completo de 8 direções (visão de cima estilo Harvest Moon / Zelda).
 * Combina os sprites originais com os 28 sprites da folha e os 16 diagonais nativos:
 * - Caminhada e corrida em 4 cardeais + 4 diagonais (sem espelhar diagonais!)
 * - Normalização de escala para manter a mesma altura visual em todas as direções
 */
export const MARCOS_TOPDOWN_FRAMES: Record<MarcosAnimState, DirectionalFrames> = {
  idle: {
    down: [IDLE_DOWN],
    up: [IDLE_UP],
    right: [IDLE_RIGHT],
    left: [IDLE_RIGHT],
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
    // Alternância estrita esquerda/direita: L (down_run_01) -> R (down_run_05) -> L (run_02) -> R (run_01)
    down: [
      SHEET_RUN_DOWN[0],
      SHEET_RUN_DOWN[1],
      RUN_DOWN[1],
      RUN_DOWN[0],
    ],
    // Novos sprites dedicados de corrida de costas (esquerdo e direito alternados)
    up: SHEET_RUN_UP,
    right: [
      RUN_SIDE_RIGHT[0],
      SHEET_RUN_RIGHT[1],
      RUN_SIDE_RIGHT[2],
      SHEET_RUN_RIGHT[0],
      RUN_SIDE_RIGHT[3],
      RUN_SIDE_RIGHT[1],
    ],
    // Frames nativos de corrida para a esquerda combinados com os direitos espelhados
    left: [
      SHEET_RUN_LEFT[0],
      RUN_SIDE_RIGHT[1],
      SHEET_RUN_LEFT[1],
      RUN_SIDE_RIGHT[3],
      RUN_SIDE_RIGHT[0],
      RUN_SIDE_RIGHT[2],
    ],
    down_right: DIAG_DOWN_RIGHT,
    down_left: DIAG_DOWN_LEFT,
    up_right: DIAG_UP_RIGHT,
    up_left: DIAG_UP_LEFT,
  },
  jump: {
    down: [SHEET_RUN_DOWN[1]],
    up: [SHEET_RUN_UP[0]],
    right: [SHEET_RUN_RIGHT[0]],
    left: [SHEET_RUN_LEFT[0]],
    down_right: [DIAG_DOWN_RIGHT[3]],
    down_left: [DIAG_DOWN_LEFT[3]],
    up_right: [DIAG_UP_RIGHT[1]],
    up_left: [DIAG_UP_LEFT[1]],
  },
  land: {
    down: [SQUAT_FRONT],
    up: [IDLE_UP],
    right: [SQUAT_RIGHT],
    left: [SQUAT_RIGHT],
    down_right: [SQUAT_RIGHT],
    down_left: [SQUAT_RIGHT],
    up_right: [DIAG_UP_RIGHT_IDLE],
    up_left: [DIAG_UP_LEFT_IDLE],
  },
};
