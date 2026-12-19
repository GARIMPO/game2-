import type { CharacterActionId, CharacterActionMeta, SpriteFrameMeta } from '../types';

const M_BASE = '/assets/aistudio';
const M_SHEET = `${M_BASE}/marcos_sheet`;
const C_BASE = '/assets/aistudio/clara';

/**
 * Catálogo unificado de todos os comandos extras dos sprites enviados
 * (funcionam tanto em Marcos quanto em Clara via teclado e menu touch).
 */
export const CHARACTER_ACTION_LIST: CharacterActionMeta[] = [
  {
    id: 'cheer',
    label: 'Comemorar',
    keyLabel: '1',
    keyCode: 'Digit1',
    description: 'Pula e comemora com os braços para cima',
    fps: 5.5,
    loop: true,
  },
  {
    id: 'squat',
    label: 'Agachar',
    keyLabel: '2',
    keyCode: 'Digit2',
    description: 'Agacha para colher ou observar o chão',
    fps: 1,
    loop: false,
    holdLast: true,
  },
  {
    id: 'fishing',
    label: 'Pescar',
    keyLabel: '3',
    keyCode: 'Digit3',
    description: 'Animação completa lançando a vara e puxando peixe',
    fps: 3.4,
    loop: true,
    defaultFacing: 'right',
  },
  {
    id: 'swimming',
    label: 'Nadar',
    keyLabel: '4',
    keyCode: 'Digit4',
    description: 'Automático ao entrar no mar fundo',
    fps: 6.2,
    loop: true,
    allowMove: true,
    defaultFacing: 'right',
  },
  {
    id: 'carrying',
    label: 'Carregar',
    keyLabel: '5',
    keyCode: 'Digit5',
    description: 'Carrega a caixa de madeira (permite andar)',
    fps: 5.8,
    loop: true,
    allowMove: true,
    defaultFacing: 'right',
  },
  {
    id: 'gift_giving',
    label: 'Presente',
    keyLabel: '6',
    keyCode: 'Digit6',
    description: 'Estende as mãos para entregar um presente',
    fps: 3.0,
    loop: true,
  },
  {
    id: 'knocking_on_door',
    label: 'Bater na porta',
    keyLabel: '7',
    keyCode: 'Digit7',
    description: 'Bate três vezes na porta (TOC! TOC! TOC!)',
    fps: 7.5,
    loop: false,
    defaultFacing: 'right',
  },
  {
    id: 'eating',
    label: 'Comer',
    keyLabel: '8',
    keyCode: 'Digit8',
    description: 'Come para recuperar energia e stamina',
    fps: 3.8,
    loop: true,
  },
  {
    id: 'changing_clothes',
    label: 'Trocar roupa',
    keyLabel: '9',
    keyCode: 'Digit9',
    description: 'Gira com efeito poof para trocar de roupa',
    fps: 3.5,
    loop: true,
  },
  {
    id: 'waking_up',
    label: 'Espreguiçar',
    keyLabel: '0',
    keyCode: 'Digit0',
    description: 'Acorda e espreguiça os braços',
    fps: 3.0,
    loop: true,
  },
  {
    id: 'rest_sleeping',
    label: 'Dormir',
    keyLabel: 'Q',
    keyCode: 'KeyQ',
    description: 'Deita para descansar e tirar um cochilo',
    fps: 2.2,
    loop: true,
  },
  {
    id: 'fainting',
    label: 'Desmaiar',
    keyLabel: 'E',
    keyCode: 'KeyE',
    description: 'Animação de cansaço e exaustão',
    fps: 3.2,
    loop: false,
    holdLast: true,
  },
  {
    id: 'idle_pose',
    label: 'Pose extra',
    keyLabel: 'F',
    keyCode: 'KeyF',
    description: 'Alterna entre todas as poses parado extras',
    fps: 1,
    loop: false,
    cycleManual: true,
  },
];

export const CHARACTER_ACTION_MAP: Record<CharacterActionId, CharacterActionMeta> =
  CHARACTER_ACTION_LIST.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<CharacterActionId, CharacterActionMeta>,
  );

export const KEY_TO_CHARACTER_ACTION: Record<string, CharacterActionId> =
  CHARACTER_ACTION_LIST.reduce(
    (acc, item) => {
      acc[item.keyCode] = item.id;
      return acc;
    },
    {} as Record<string, CharacterActionId>,
  );

/** Todos os sprites de ações especiais de Marcos (dimensões reais medidas dos PNGs) */
export const MARCOS_ACTION_FRAMES: Record<CharacterActionId, SpriteFrameMeta[]> = {
  cheer: [
    { id: 'm_cheer_01', src: `${M_BASE}/cheer_01_a6ffd972.png`, width: 116, height: 175, scale: 1.08 },
    { id: 'm_cheer_02', src: `${M_BASE}/cheer_02_3a157627.png`, width: 117, height: 172, scale: 1.08 },
    { id: 'm_cheer_03', src: `${M_BASE}/cheer_03_c81d0a7d.png`, width: 107, height: 174, scale: 1.08 },
  ],
  squat: [
    { id: 'm_squat_01', src: `${M_BASE}/squat_01_3fa32887.png`, width: 80, height: 145 },
    { id: 'm_squat_02', src: `${M_BASE}/squat_02_fd9b0043.png`, width: 75, height: 144, nativeFacing: 'right' },
  ],
  fishing: [
    { id: 'm_fish_01', src: `${M_BASE}/fishing_01_fa4684e6.png`, width: 108, height: 155, nativeFacing: 'right', scale: 1.25 },
    { id: 'm_fish_02', src: `${M_BASE}/fishing_02_60ce81a1.png`, width: 146, height: 148, nativeFacing: 'right', scale: 1.25 },
    { id: 'm_fish_03', src: `${M_BASE}/fishing_03_f249089f.png`, width: 162, height: 146, nativeFacing: 'right', scale: 1.25 },
    { id: 'm_fish_04', src: `${M_BASE}/fishing_04_f9be6c7c.png`, width: 137, height: 145, nativeFacing: 'right', scale: 1.25 },
    { id: 'm_fish_05', src: `${M_BASE}/fishing_05_9d346bc9.png`, width: 126, height: 155, nativeFacing: 'right', scale: 1.25 },
  ],
  swimming: [
    { id: 'm_swim_01', src: `${M_BASE}/swimming_01_da585ddc.png`, width: 119, height: 100, nativeFacing: 'right', scale: 1.2 },
    { id: 'm_swim_02', src: `${M_BASE}/swimming_02_dbb65970.png`, width: 143, height: 85, nativeFacing: 'right', scale: 1.2 },
    { id: 'm_swim_03', src: `${M_BASE}/swimming_03_2cb11aa2.png`, width: 149, height: 86, nativeFacing: 'right', scale: 1.2 },
    { id: 'm_swim_04', src: `${M_BASE}/swimming_04_f76b8bb0.png`, width: 134, height: 103, nativeFacing: 'right', scale: 1.2 },
  ],
  carrying: [
    { id: 'm_carry_01', src: `${M_BASE}/carrying_01_94d47387.png`, width: 97, height: 139, nativeFacing: 'right', scale: 1.26 },
    { id: 'm_carry_02', src: `${M_BASE}/carrying_02_78c23eba.png`, width: 72, height: 175, nativeFacing: 'right', scale: 1.26 },
    { id: 'm_carry_03', src: `${M_BASE}/carrying_03_43a45a4f.png`, width: 72, height: 173, nativeFacing: 'right', scale: 1.26 },
    { id: 'm_carry_04', src: `${M_BASE}/carrying_04_effb682a.png`, width: 99, height: 138, nativeFacing: 'right', scale: 1.26 },
  ],
  gift_giving: [
    { id: 'm_gift_01', src: `${M_BASE}/gift_giving_01_eeabc21a.png`, width: 71, height: 163, scale: 1.22 },
    { id: 'm_gift_02', src: `${M_BASE}/gift_giving_02_d6d7503a.png`, width: 91, height: 147, scale: 1.22 },
    { id: 'm_gift_03', src: `${M_BASE}/gift_giving_03_8e00fc01.png`, width: 91, height: 146, scale: 1.22 },
  ],
  knocking_on_door: [
    { id: 'm_knock_up_1', src: `${M_BASE}/marcos_knock_01.png`, width: 204, height: 328, nativeFacing: 'right', scale: 0.535 },
    { id: 'm_knock_impact_1', src: `${M_BASE}/marcos_knock_02.png`, width: 204, height: 328, nativeFacing: 'right', scale: 0.535 },
    { id: 'm_knock_up_2', src: `${M_BASE}/marcos_knock_01.png`, width: 204, height: 328, nativeFacing: 'right', scale: 0.535 },
    { id: 'm_knock_impact_2', src: `${M_BASE}/marcos_knock_02.png`, width: 204, height: 328, nativeFacing: 'right', scale: 0.535 },
    { id: 'm_knock_up_3', src: `${M_BASE}/marcos_knock_01.png`, width: 204, height: 328, nativeFacing: 'right', scale: 0.535 },
    { id: 'm_knock_impact_3', src: `${M_BASE}/marcos_knock_02.png`, width: 204, height: 328, nativeFacing: 'right', scale: 0.535 },
    { id: 'm_knock_rest', src: `${M_BASE}/marcos_knock_03.png`, width: 204, height: 328, nativeFacing: 'right', scale: 0.535 },
  ],
  eating: [
    { id: 'm_eat_01', src: `${M_BASE}/eating_recovering_stamina_01_afec4418.png`, width: 90, height: 174 },
    { id: 'm_eat_02', src: `${M_BASE}/eating_recovering_stamina_02_d109d1b3.png`, width: 89, height: 174 },
    { id: 'm_eat_03', src: `${M_BASE}/eating_recovering_stamina_03_9bc934c8.png`, width: 77, height: 174 },
    { id: 'm_eat_04', src: `${M_BASE}/eating_recovering_stamina_04_93547031.png`, width: 135, height: 174 },
  ],
  changing_clothes: [
    { id: 'm_clothes_01', src: `${M_BASE}/changing_clothes_01_7e6b4b1a.png`, width: 83, height: 175 },
    { id: 'm_clothes_02', src: `${M_BASE}/changing_clothes_02_a3fadab8.png`, width: 137, height: 175 },
    { id: 'm_clothes_03', src: `${M_BASE}/changing_clothes_03_1509d55e.png`, width: 187, height: 176 },
    { id: 'm_clothes_04', src: `${M_BASE}/changing_clothes_04_62abe85a.png`, width: 112, height: 176 },
  ],
  waking_up: [
    { id: 'm_wake_01', src: `${M_BASE}/waking_up_stretching_01_7096dc61.png`, width: 114, height: 166 },
    { id: 'm_wake_02', src: `${M_BASE}/waking_up_stretching_02_c87a36da.png`, width: 143, height: 157 },
    { id: 'm_wake_03', src: `${M_BASE}/waking_up_stretching_03_c2956046.png`, width: 107, height: 175 },
    { id: 'm_wake_04', src: `${M_BASE}/waking_up_stretching_04_501b34d9.png`, width: 92, height: 174 },
  ],
  rest_sleeping: [
    { id: 'm_sleep_01', src: `${M_BASE}/rest_sleeping_01_ec3d006e.png`, width: 172, height: 152 },
    { id: 'm_sleep_02', src: `${M_BASE}/rest_sleeping_02_3587fb5f.png`, width: 186, height: 98 },
    { id: 'm_sleep_03', src: `${M_BASE}/rest_sleeping_03_3d356cba.png`, width: 187, height: 120 },
    { id: 'm_sleep_04', src: `${M_BASE}/rest_sleeping_04_8fa9ae26.png`, width: 176, height: 106 },
  ],
  fainting: [
    { id: 'm_faint_01', src: `${M_BASE}/fainting_exhaustion_01_e21083d3.png`, width: 104, height: 166 },
    { id: 'm_faint_02', src: `${M_BASE}/fainting_exhaustion_02_27230259.png`, width: 134, height: 166 },
    { id: 'm_faint_03', src: `${M_BASE}/fainting_exhaustion_03_a270121a.png`, width: 167, height: 131 },
    { id: 'm_faint_04', src: `${M_BASE}/fainting_exhaustion_04_647b9f16.png`, width: 182, height: 125 },
  ],
  idle_pose: [
    { id: 'm_ip_01', src: `${M_BASE}/idle_poses_01_04f2f7eb.png`, width: 86, height: 174 },
    { id: 'm_ip_02', src: `${M_BASE}/idle_poses_02_f9cc8971.png`, width: 84, height: 174 },
    { id: 'm_ip_03', src: `${M_BASE}/idle_poses_03_1a16a687.png`, width: 71, height: 174 },
    { id: 'm_ip_04', src: `${M_BASE}/idle_poses_04_5cfdbe7c.png`, width: 71, height: 173 },
    { id: 'm_ip_da', src: `${M_SHEET}/down_idle_a.png`, width: 82, height: 174 },
    { id: 'm_ip_db', src: `${M_SHEET}/down_idle_b.png`, width: 82, height: 174 },
    { id: 'm_ip_ua', src: `${M_SHEET}/up_idle_alt.png`, width: 82, height: 174 },
    { id: 'm_ip_du', src: `${M_SHEET}/diag_up_left.png`, width: 80, height: 172 },
  ],
};

/** Todos os sprites de ações especiais da Clara (dimensões reais medidas dos PNGs) */
export const CLARA_ACTION_FRAMES: Record<CharacterActionId, SpriteFrameMeta[]> = {
  cheer: [
    { id: 'c_cheer_01', src: `${C_BASE}/cheer_01.png`, width: 116, height: 164 },
    { id: 'c_cheer_02', src: `${C_BASE}/cheer_02.png`, width: 118, height: 164 },
    { id: 'c_cheer_03', src: `${C_BASE}/cheer_03.png`, width: 109, height: 161 },
  ],
  squat: [
    { id: 'c_squat_down', src: `${C_BASE}/squat_down.png`, width: 80, height: 135 },
    { id: 'c_squat_right', src: `${C_BASE}/squat_right.png`, width: 78, height: 133, nativeFacing: 'right' },
  ],
  fishing: [
    { id: 'c_fish_01', src: `${C_BASE}/fishing_01.png`, width: 117, height: 139, nativeFacing: 'right', scale: 1.2 },
    { id: 'c_fish_02', src: `${C_BASE}/fishing_02.png`, width: 146, height: 147, nativeFacing: 'right', scale: 1.2 },
    { id: 'c_fish_03', src: `${C_BASE}/fishing_03.png`, width: 163, height: 141, nativeFacing: 'right', scale: 1.2 },
    { id: 'c_fish_04', src: `${C_BASE}/fishing_04.png`, width: 147, height: 141, nativeFacing: 'right', scale: 1.2 },
    { id: 'c_fish_05', src: `${C_BASE}/fishing_05.png`, width: 132, height: 155, nativeFacing: 'right', scale: 1.2 },
  ],
  swimming: [
    { id: 'c_swim_01', src: `${C_BASE}/swimming_01.png`, width: 121, height: 95, nativeFacing: 'right', scale: 1.22 },
    { id: 'c_swim_02', src: `${C_BASE}/swimming_02.png`, width: 139, height: 76, nativeFacing: 'right', scale: 1.22 },
    { id: 'c_swim_03', src: `${C_BASE}/swimming_03.png`, width: 150, height: 80, nativeFacing: 'right', scale: 1.22 },
    { id: 'c_swim_04', src: `${C_BASE}/swimming_04.png`, width: 136, height: 99, nativeFacing: 'right', scale: 1.22 },
  ],
  carrying: [
    { id: 'c_carry_01', src: `${C_BASE}/carrying_01.png`, width: 101, height: 135, nativeFacing: 'right', scale: 1.22 },
    { id: 'c_carry_02', src: `${C_BASE}/carrying_02.png`, width: 75, height: 173, nativeFacing: 'right', scale: 1.22 },
    { id: 'c_carry_03', src: `${C_BASE}/carrying_03.png`, width: 74, height: 173, nativeFacing: 'right', scale: 1.22 },
    { id: 'c_carry_04', src: `${C_BASE}/carrying_04.png`, width: 102, height: 133, nativeFacing: 'right', scale: 1.22 },
  ],
  gift_giving: [
    { id: 'c_gift_01', src: `${C_BASE}/gift_giving_01.png`, width: 71, height: 165, scale: 1.24 },
    { id: 'c_gift_02', src: `${C_BASE}/gift_giving_02.png`, width: 98, height: 142, scale: 1.24 },
    { id: 'c_gift_03', src: `${C_BASE}/gift_giving_03.png`, width: 102, height: 142, scale: 1.24 },
  ],
  knocking_on_door: [
    { id: 'c_knock_up_1', src: `${C_BASE}/knock_new_01.png`, width: 214, height: 311, nativeFacing: 'right', scale: 0.535 },
    { id: 'c_knock_impact_1', src: `${C_BASE}/knock_new_02.png`, width: 214, height: 311, nativeFacing: 'right', scale: 0.535 },
    { id: 'c_knock_up_2', src: `${C_BASE}/knock_new_01.png`, width: 214, height: 311, nativeFacing: 'right', scale: 0.535 },
    { id: 'c_knock_impact_2', src: `${C_BASE}/knock_new_02.png`, width: 214, height: 311, nativeFacing: 'right', scale: 0.535 },
    { id: 'c_knock_up_3', src: `${C_BASE}/knock_new_01.png`, width: 214, height: 311, nativeFacing: 'right', scale: 0.535 },
    { id: 'c_knock_impact_3', src: `${C_BASE}/knock_new_02.png`, width: 214, height: 311, nativeFacing: 'right', scale: 0.535 },
    { id: 'c_knock_rest', src: `${C_BASE}/knock_new_03.png`, width: 214, height: 311, nativeFacing: 'right', scale: 0.535 },
  ],
  eating: [
    { id: 'c_eat_01', src: `${C_BASE}/eating_01.png`, width: 92, height: 172 },
    { id: 'c_eat_02', src: `${C_BASE}/eating_02.png`, width: 90, height: 171 },
    { id: 'c_eat_03', src: `${C_BASE}/eating_03.png`, width: 78, height: 171 },
    { id: 'c_eat_04', src: `${C_BASE}/eating_04.png`, width: 136, height: 171 },
  ],
  changing_clothes: [
    { id: 'c_clothes_01', src: `${C_BASE}/changing_clothes_01.png`, width: 82, height: 172 },
    { id: 'c_clothes_02', src: `${C_BASE}/changing_clothes_02.png`, width: 139, height: 169 },
    { id: 'c_clothes_03', src: `${C_BASE}/changing_clothes_03.png`, width: 189, height: 175 },
    { id: 'c_clothes_04', src: `${C_BASE}/changing_clothes_04.png`, width: 114, height: 172 },
  ],
  waking_up: [
    { id: 'c_wake_01', src: `${C_BASE}/waking_up_01.png`, width: 115, height: 144 },
    { id: 'c_wake_02', src: `${C_BASE}/waking_up_02.png`, width: 144, height: 154 },
    { id: 'c_wake_03', src: `${C_BASE}/waking_up_03.png`, width: 110, height: 173 },
    { id: 'c_wake_04', src: `${C_BASE}/waking_up_04.png`, width: 92, height: 172 },
  ],
  rest_sleeping: [
    { id: 'c_sleep_01', src: `${C_BASE}/rest_sleeping_01.png`, width: 173, height: 150 },
    { id: 'c_sleep_02', src: `${C_BASE}/rest_sleeping_02.png`, width: 188, height: 86 },
    { id: 'c_sleep_03', src: `${C_BASE}/rest_sleeping_03.png`, width: 187, height: 120 },
    { id: 'c_sleep_04', src: `${C_BASE}/rest_sleeping_04.png`, width: 176, height: 103 },
  ],
  fainting: [
    { id: 'c_faint_01', src: `${C_BASE}/fainting_01.png`, width: 105, height: 161 },
    { id: 'c_faint_02', src: `${C_BASE}/fainting_02.png`, width: 135, height: 163 },
    { id: 'c_faint_03', src: `${C_BASE}/fainting_03.png`, width: 165, height: 129 },
    { id: 'c_faint_04', src: `${C_BASE}/fainting_04.png`, width: 178, height: 108 },
  ],
  idle_pose: [
    { id: 'c_ip_down', src: `${C_BASE}/idle_down.png`, width: 86, height: 165 },
    { id: 'c_ip_up', src: `${C_BASE}/idle_up.png`, width: 85, height: 166 },
    { id: 'c_ip_left', src: `${C_BASE}/idle_left.png`, width: 78, height: 162 },
    { id: 'c_ip_right', src: `${C_BASE}/idle_right.png`, width: 76, height: 162 },
  ],
};
