import type { ArenaConfig, FacingDirection, MarcosAnimState, PlayerPhysicsConfig } from './types';

export const PLAYER_PHYSICS_CONFIG: PlayerPhysicsConfig = {
  footRadiusX: 20,
  footRadiusY: 12,
  walkSpeed: 195,
  runSpeed: 315,
  accel: 1950,
  decel: 2150,
  jumpVelocityZ: 420,
  gravityZUp: 1380,
  gravityZDown: 1750,
  jumpCutMultiplier: 0.52,
  jumpBufferDuration: 0.12,
  autoRunStickThreshold: 0.72,
  runAnimSpeedThreshold: 235,
  landImpactThreshold: 190,
};

export const ARENA_CONFIG: ArenaConfig = {
  width: 4800,
  height: 3200,
  tileSize: 80,
  edgePadding: 34,
  frontBevelHeight: 38,
};

/** Escala visual nítida para pixel art do Marcos em visão 3/4 superior */
export const MARCOS_SPRITE_SCALE = 0.62;

/** Paleta neutra e limpa da plataforma elevada estilo Harvest Moon / Zelda (sem cenário/props) */
export const ARENA_PALETTE = {
  backdropTop: '#CBDCE9',
  backdropBottom: '#E3EEF5',
  platformDropShadow: 'rgba(15, 23, 42, 0.18)',
  tileLight: '#EFF2EC',
  tileDark: '#E5EAE2',
  tileBorder: 'rgba(71, 85, 105, 0.08)',
  innerTrim: 'rgba(255, 255, 255, 0.55)',
  outerEdgeTop: '#C9D2C4',
  edgeSideDark: '#879388',
  edgeSideBottom: '#69746B',
  edgeRimLine: 'rgba(255, 255, 255, 0.35)',
  originMark: 'rgba(51, 65, 85, 0.22)',
  originLabel: 'rgba(51, 65, 85, 0.42)',
  shadowColor: '30, 41, 59',
  dustLight: '#F8FAFC',
  dustWarm: '#D6DCD1',
};

export const ANIM_STATE_LABELS: Record<MarcosAnimState, string> = {
  idle: 'Parado',
  walk: 'Andando',
  run: 'Correndo',
  jump: 'Pulando',
  land: 'Pousando',
};

export const FACING_LABELS: Record<FacingDirection, { arrow: string; name: string }> = {
  down: { arrow: '↓', name: 'frente' },
  up: { arrow: '↑', name: 'costas' },
  left: { arrow: '←', name: 'esquerda' },
  right: { arrow: '→', name: 'direita' },
  down_right: { arrow: '↘', name: 'diag. frente direita' },
  down_left: { arrow: '↙', name: 'diag. frente esquerda' },
  up_right: { arrow: '↗', name: 'diag. costas direita' },
  up_left: { arrow: '↖', name: 'diag. costas esquerda' },
};
